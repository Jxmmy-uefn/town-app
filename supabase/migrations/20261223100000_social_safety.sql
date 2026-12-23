-- Safety, friends, postcards, room visits, Room of the Month, other players in
-- town and multiplayer games.
--
-- Rules of thumb used everywhere below:
-- * Anything one player sends to another goes through a function here, never a
--   direct insert, so blocks, mutes, bans and daily limits are always checked.
-- * Players only ever send preset phrases. There is no free text between players.
-- * Birth dates and moderation details are never shown to other players.

-- Shared checks --------------------------------------------------------------------------

create function public.is_admin()
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create function public.require_player()
returns uuid
language plpgsql stable
security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  return auth.uid();
end;
$$;

-- Raises a friendly error when a muted or banned player tries to talk to others.
create function public.require_can_talk()
returns void
language plpgsql stable
security definer set search_path = ''
as $$
declare
  until timestamptz;
  banned boolean;
begin
  select muted_until, is_banned into until, banned from public.profiles where id = auth.uid();
  if banned then
    raise exception 'Your account is suspended.';
  end if;
  if until > now() then
    raise exception 'You are muted until %. You can still play games and decorate.',
      to_char(until at time zone 'UTC', 'Mon DD, HH24:MI "UTC"');
  end if;
end;
$$;

-- Settings and invite-only beta ------------------------------------------------------------

create table public.app_settings (
  id integer primary key default 1 check (id = 1),
  invite_only boolean not null default true
);
insert into public.app_settings default values;
alter table public.app_settings enable row level security;
create policy "settings are visible" on public.app_settings for select using (true);

create table public.invite_codes (
  code text primary key check (code ~ '^[A-Z0-9]{4,16}$'),
  max_uses integer not null default 1 check (max_uses between 1 and 1000),
  uses integer not null default 0,
  note text check (char_length(note) <= 100),
  created_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.invite_codes enable row level security;
create policy "staff see invite codes" on public.invite_codes
  for select to authenticated using (public.is_staff());

alter table public.profiles
  add column invite_code text,
  add column agreed_at timestamptz,
  add column room_visitors text not null default 'everyone'
    check (room_visitors in ('everyone', 'friends', 'nobody'));

grant select (room_visitors) on public.profiles to authenticated;
grant update (room_visitors) on public.profiles to authenticated;

-- Lets the sign-up screen give a clear message before creating the account.
create function public.check_invite_code(p_code text)
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select not (select invite_only from public.app_settings)
    or exists (
      select 1 from public.invite_codes
      where code = upper(trim(p_code)) and uses < max_uses
        and (expires_at is null or expires_at > now())
    );
$$;

create function public.username_available(p_username text)
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select not exists (select 1 from public.profiles where lower(username::text) = lower(p_username));
$$;

grant execute on function public.check_invite_code(text) to anon;
grant execute on function public.username_available(text) to anon;

-- Sign-up now also needs the rules accepted and, during the beta, a working invite code.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
declare
  v_code text := upper(trim(coalesce(new.raw_user_meta_data ->> 'invite_code', '')));
begin
  if coalesce((new.raw_user_meta_data ->> 'agreed_to_rules')::boolean, false) is not true then
    raise exception 'Please agree to the town rules, privacy notice and terms.';
  end if;

  if (select invite_only from public.app_settings) then
    update public.invite_codes set uses = uses + 1
    where code = v_code and uses < max_uses and (expires_at is null or expires_at > now());
    if not found then
      raise exception 'That invite code is not valid.';
    end if;
  end if;

  insert into public.profiles (id, username, birthdate, invite_code, agreed_at)
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    (new.raw_user_meta_data ->> 'birthdate')::date,
    nullif(v_code, ''),
    now()
  );
  return new;
end;
$$;

-- Blocking ---------------------------------------------------------------------------------

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.blocks enable row level security;
create policy "players see their blocks" on public.blocks
  for select to authenticated using (blocker_id = auth.uid());
create policy "players block others" on public.blocks
  for insert to authenticated with check (blocker_id = auth.uid());
create policy "players unblock others" on public.blocks
  for delete to authenticated using (blocker_id = auth.uid());

-- True when either player has blocked the other.
create function public.is_blocked(a uuid, b uuid)
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;

-- Blocking someone also unfriends them and ends any games between you.
create function public.after_block()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  delete from public.friendships
  where (user_id = new.blocker_id and friend_id = new.blocked_id)
     or (user_id = new.blocked_id and friend_id = new.blocker_id);
  update public.duels set status = 'cancelled', updated_at = now()
  where status in ('invited', 'playing')
    and ((player1 = new.blocker_id and player2 = new.blocked_id)
      or (player1 = new.blocked_id and player2 = new.blocker_id));
  return new;
end;
$$;

-- Friends ------------------------------------------------------------------------------------

-- Requests and answers go through the functions below so blocks and limits are checked.
drop policy "players send friend requests" on public.friendships;
drop policy "players accept requests sent to them" on public.friendships;

create function public.send_friend_request(p_username text)
returns text
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
  them uuid;
begin
  perform public.require_can_talk();
  select id into them from public.profiles where lower(username::text) = lower(p_username) and not is_banned;
  if them is null then
    raise exception 'No player is called that.';
  end if;
  if them = me then
    raise exception 'That''s you!';
  end if;
  if public.is_blocked(me, them) then
    raise exception 'You can''t add this player.';
  end if;

  -- They already asked you, so this accepts.
  update public.friendships set status = 'accepted'
  where user_id = them and friend_id = me and status = 'pending';
  if found then
    return 'accepted';
  end if;

  if exists (
    select 1 from public.friendships
    where (user_id = me and friend_id = them) or (user_id = them and friend_id = me)
  ) then
    return 'already';
  end if;

  if (select count(*) from public.friendships where user_id = me and status = 'pending') >= 20 then
    raise exception 'You have 20 friend requests waiting. Wait for some answers first.';
  end if;
  if (select count(*) from public.friendships where me in (user_id, friend_id) and status = 'accepted') >= 200 then
    raise exception 'Your friends list is full (200).';
  end if;

  insert into public.friendships (user_id, friend_id) values (me, them);
  return 'sent';
end;
$$;

create function public.respond_friend_request(p_from uuid, p_accept boolean)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
begin
  if p_accept then
    if public.is_blocked(me, p_from) then
      raise exception 'You can''t add this player.';
    end if;
    update public.friendships set status = 'accepted'
    where user_id = p_from and friend_id = me and status = 'pending';
  else
    delete from public.friendships where user_id = p_from and friend_id = me and status = 'pending';
  end if;
end;
$$;

-- Preset-phrase chat between friends --------------------------------------------------------------

drop policy "players message friends" on public.messages;

create function public.phrase_id_for(p_text text)
returns integer
language sql stable
security definer set search_path = ''
as $$
  select id from public.chat_phrases where text = p_text and category <> 'postcard' limit 1;
$$;

create function public.send_message(p_to uuid, p_phrase_id integer)
returns bigint
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
  new_id bigint;
begin
  perform public.require_can_talk();
  if not public.are_friends(me, p_to) or public.is_blocked(me, p_to) then
    raise exception 'You can only chat with friends.';
  end if;
  if not exists (select 1 from public.chat_phrases where id = p_phrase_id and category <> 'postcard') then
    raise exception 'unknown phrase';
  end if;
  if (select count(*) from public.messages where sender_id = me and created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Slow down a little!';
  end if;
  insert into public.messages (sender_id, recipient_id, phrase_id) values (me, p_to, p_phrase_id)
  returning id into new_id;
  return new_id;
end;
$$;

-- Chat bubbles in town. Positions travel over Realtime presence, but anything said
-- goes through here so mutes, bans and the phrase list apply. ---------------------------------

create table public.town_chat (
  id bigserial primary key,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  room text not null check (room ~ '^[a-z0-9-]{1,30}$'),
  phrase_id integer not null references public.chat_phrases (id),
  created_at timestamptz not null default now()
);
create index on public.town_chat (sender_id, created_at desc);
create index on public.town_chat (created_at desc);
alter table public.town_chat enable row level security;
create policy "recent town chat is visible" on public.town_chat
  for select to authenticated using (
    created_at > now() - interval '10 minutes'
    and not public.is_blocked(auth.uid(), sender_id)
  );

create function public.say_in_town(p_room text, p_text text)
returns bigint
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
  phrase integer := public.phrase_id_for(p_text);
  new_id bigint;
begin
  perform public.require_can_talk();
  if phrase is null then
    raise exception 'unknown phrase';
  end if;
  if exists (select 1 from public.town_chat where sender_id = me and created_at > now() - interval '2 seconds') then
    raise exception 'Slow down a little!';
  end if;
  insert into public.town_chat (sender_id, room, phrase_id) values (me, p_room, phrase)
  returning id into new_id;
  return new_id;
end;
$$;

-- Postcards ----------------------------------------------------------------------------------------

create table public.postcards (
  id bigserial primary key,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  -- Keep in sync with POSTCARD_DESIGNS in src/lib/social-logic.ts.
  design text not null check (design in ('aqua-bubbles', 'glitter-stars', 'flame-decal', 'butterfly-garden', 'lava-lamp', 'dolphin-sunset', 'flip-phone', 'disco-night')),
  phrase_id integer not null references public.chat_phrases (id),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.postcards (recipient_id, created_at desc);
create index on public.postcards (sender_id, created_at desc);
alter table public.postcards enable row level security;
create policy "players see postcards they sent or got" on public.postcards
  for select to authenticated using (auth.uid() in (sender_id, recipient_id));
create policy "players throw away postcards they got" on public.postcards
  for delete to authenticated using (recipient_id = auth.uid());

create function public.send_postcard(p_to uuid, p_design text, p_phrase_id integer)
returns bigint
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
  new_id bigint;
begin
  perform public.require_can_talk();
  if not public.are_friends(me, p_to) or public.is_blocked(me, p_to) then
    raise exception 'You can only send postcards to friends.';
  end if;
  if not exists (select 1 from public.chat_phrases where id = p_phrase_id and category = 'postcard') then
    raise exception 'unknown postcard message';
  end if;
  if (select count(*) from public.postcards where sender_id = me and created_at >= date_trunc('day', now())) >= 10 then
    raise exception 'You''ve sent 10 postcards today. The mail carrier needs a rest!';
  end if;
  if (select count(*) from public.postcards
      where sender_id = me and recipient_id = p_to and created_at >= date_trunc('day', now())) >= 3 then
    raise exception 'You''ve sent this friend 3 postcards today. Send more tomorrow!';
  end if;
  insert into public.postcards (sender_id, recipient_id, design, phrase_id)
  values (me, p_to, p_design, p_phrase_id)
  returning id into new_id;
  return new_id;
end;
$$;

create function public.mark_postcards_read()
returns void
language sql
security definer set search_path = ''
as $$
  update public.postcards set read_at = now() where recipient_id = auth.uid() and read_at is null;
$$;

-- Room visits and Room of the Month ------------------------------------------------------------------

-- Whether the signed-in player may look inside this player's room.
create function public.can_visit(p_owner uuid)
returns boolean
language sql stable
security definer set search_path = ''
as $$
  select p_owner = auth.uid() or public.is_staff() or exists (
    select 1 from public.profiles p
    where p.id = p_owner and not p.is_banned
      and not public.is_blocked(auth.uid(), p_owner)
      and (p.room_visitors = 'everyone'
        or (p.room_visitors = 'friends' and public.are_friends(auth.uid(), p_owner)))
  );
$$;

drop policy "houses are visible to players" on public.house_placements;
create policy "rooms are visible to allowed visitors" on public.house_placements
  for select to authenticated using (public.can_visit(user_id));

create table public.room_visits (
  visitor_id uuid not null references public.profiles (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default current_date,
  primary key (owner_id, day, visitor_id)
);
alter table public.room_visits enable row level security;
create policy "owners see who visited" on public.room_visits
  for select to authenticated using (owner_id = auth.uid() or visitor_id = auth.uid());

create function public.record_room_visit(p_owner uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
begin
  if p_owner = me or not public.can_visit(p_owner) then
    return;
  end if;
  insert into public.room_visits (visitor_id, owner_id) values (me, p_owner) on conflict do nothing;
end;
$$;

create table public.room_sparkles (
  voter_id uuid not null references public.profiles (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  month date not null default date_trunc('month', now())::date,
  created_at timestamptz not null default now(),
  primary key (owner_id, month, voter_id)
);
create index on public.room_sparkles (voter_id, created_at desc);
alter table public.room_sparkles enable row level security;
create policy "players see their sparkles" on public.room_sparkles
  for select to authenticated using (voter_id = auth.uid() or owner_id = auth.uid());

-- One sparkle per room per month, up to 5 sparkles a day.
create function public.sparkle_room(p_owner uuid)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
begin
  if p_owner = me then
    raise exception 'You can''t sparkle your own room.';
  end if;
  if not public.can_visit(p_owner) then
    raise exception 'You can''t visit this room.';
  end if;
  if exists (
    select 1 from public.room_sparkles
    where voter_id = me and owner_id = p_owner and month = date_trunc('month', now())::date
  ) then
    raise exception 'You already sparkled this room this month.';
  end if;
  if (select count(*) from public.room_sparkles where voter_id = me and created_at >= date_trunc('day', now())) >= 5 then
    raise exception 'You''ve given out 5 sparkles today. More tomorrow!';
  end if;
  insert into public.room_sparkles (voter_id, owner_id) values (me, p_owner);
end;
$$;

-- The rooms with the most sparkles in a month. Private and banned players' rooms don't take part.
create function public.room_standings(p_month date)
returns table (owner_id uuid, username text, avatar jsonb, sparkles integer)
language sql stable
security definer set search_path = ''
as $$
  select p.id, p.username::text, p.avatar, count(*)::integer
  from public.room_sparkles s
  join public.profiles p on p.id = s.owner_id
  where s.month = date_trunc('month', p_month)::date
    and not p.is_banned and p.room_visitors <> 'nobody'
    and not public.is_blocked(auth.uid(), p.id)
  group by p.id
  order by count(*) desc, min(s.created_at)
  limit 10;
$$;

insert into public.items (slug, name, category, price, party) values
  ('room-trophy', 'Golden Lava Lamp Trophy', 'furniture', 0, true);

create table public.room_trophies (
  owner_id uuid not null references public.profiles (id) on delete cascade,
  month date not null,
  primary key (owner_id, month)
);
alter table public.room_trophies enable row level security;
create policy "trophies are visible" on public.room_trophies for select to authenticated using (true);

-- Last month's top room (ties count) picks up a trophy for their room.
create function public.claim_room_trophy()
returns bigint
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
  last_month date := (date_trunc('month', now()) - interval '1 month')::date;
  top integer;
  mine integer;
  new_id bigint;
begin
  select max(sparkles) into top from public.room_standings(last_month);
  select sparkles into mine from public.room_standings(last_month) where owner_id = me;
  if top is null or mine is distinct from top then
    raise exception 'Only last month''s Room of the Month can pick up the trophy.';
  end if;
  insert into public.room_trophies (owner_id, month) values (me, last_month)
  on conflict do nothing;
  if not found then
    raise exception 'You already picked up this trophy.';
  end if;
  insert into public.inventory (user_id, item_id)
  select me, id from public.items where slug = 'room-trophy'
  returning id into new_id;
  return new_id;
end;
$$;

-- Multiplayer games ------------------------------------------------------------------------------
-- Bubble Drop: take turns dropping bubbles into a 7-wide, 6-tall tube; four in a row wins.
-- Score Race: both players play Catch or Fruit Match once; the higher score wins.
-- No coins are paid for multiplayer wins, so nobody can farm coins with a second account.

create table public.duels (
  id bigserial primary key,
  kind text not null check (kind in ('bubble-drop', 'race-catch', 'race-match3')),
  player1 uuid not null references public.profiles (id) on delete cascade,
  player2 uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'invited' check (status in ('invited', 'playing', 'done', 'declined', 'cancelled')),
  -- Bubble Drop board: 42 characters, row by row from the top. 0 empty, 1 and 2 the players.
  board text not null default repeat('0', 42) check (board ~ '^[012]{42}$'),
  turn smallint not null default 1 check (turn in (1, 2)),
  last_move smallint,
  -- 0 for a draw, otherwise the winning player's number.
  winner smallint check (winner in (0, 1, 2)),
  p1_score integer,
  p2_score integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (player1 <> player2)
);
create index on public.duels (player1, status);
create index on public.duels (player2, status);
alter table public.duels enable row level security;
create policy "players see their games" on public.duels
  for select to authenticated using (auth.uid() in (player1, player2));

create trigger after_block
  after insert on public.blocks
  for each row execute function public.after_block();

create function public.challenge_friend(p_friend uuid, p_kind text)
returns bigint
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
  new_id bigint;
begin
  perform public.require_can_talk();
  if not public.are_friends(me, p_friend) or public.is_blocked(me, p_friend) then
    raise exception 'You can only challenge friends.';
  end if;
  if (select count(*) from public.duels
      where me in (player1, player2) and status in ('invited', 'playing')) >= 10 then
    raise exception 'You have 10 games going. Finish some first!';
  end if;
  insert into public.duels (kind, player1, player2) values (p_kind, me, p_friend)
  returning id into new_id;
  return new_id;
end;
$$;

create function public.respond_challenge(p_duel bigint, p_accept boolean)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
begin
  if p_accept then
    perform public.require_can_talk();
  end if;
  update public.duels
  set status = case when p_accept then 'playing' else 'declined' end, updated_at = now()
  where id = p_duel and player2 = me and status = 'invited';
  if not found then
    raise exception 'That challenge is no longer open.';
  end if;
end;
$$;

-- Whether the bubble at p_index makes four in a row. Mirrors hasFourAt in src/lib/bubble-drop.ts.
create function public.bubble_drop_four(p_board text, p_index integer)
returns boolean
language plpgsql immutable
set search_path = ''
as $$
declare
  piece text := substr(p_board, p_index + 1, 1);
  r integer := p_index / 7;
  c integer := p_index % 7;
  dirs integer[] := array[[0, 1], [1, 0], [1, 1], [1, -1]];
  dr integer;
  dc integer;
  sign integer;
  rr integer;
  cc integer;
  run integer;
begin
  for d in 1..4 loop
    dr := dirs[d][1];
    dc := dirs[d][2];
    run := 1;
    foreach sign in array array[1, -1] loop
      rr := r + dr * sign;
      cc := c + dc * sign;
      while rr between 0 and 5 and cc between 0 and 6 and substr(p_board, rr * 7 + cc + 1, 1) = piece loop
        run := run + 1;
        rr := rr + dr * sign;
        cc := cc + dc * sign;
      end loop;
    end loop;
    if run >= 4 then
      return true;
    end if;
  end loop;
  return false;
end;
$$;

create function public.drop_bubble(p_duel bigint, p_column integer)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
  d public.duels;
  mine smallint;
  idx integer := null;
  new_board text;
begin
  select * into d from public.duels where id = p_duel for update;
  if d.id is null or me not in (d.player1, d.player2) then
    raise exception 'game not found';
  end if;
  if d.kind <> 'bubble-drop' or d.status <> 'playing' then
    raise exception 'This game isn''t being played right now.';
  end if;
  mine := case when me = d.player1 then 1 else 2 end;
  if d.turn <> mine then
    raise exception 'Wait for your turn!';
  end if;
  if p_column not between 0 and 6 then
    raise exception 'bad column';
  end if;
  for r in reverse 5..0 loop
    if substr(d.board, r * 7 + p_column + 1, 1) = '0' then
      idx := r * 7 + p_column;
      exit;
    end if;
  end loop;
  if idx is null then
    raise exception 'That tube is full.';
  end if;

  new_board := overlay(d.board placing mine::text from idx + 1 for 1);
  update public.duels set
    board = new_board,
    last_move = idx,
    turn = 3 - mine,
    status = case
      when public.bubble_drop_four(new_board, idx) or position('0' in new_board) = 0 then 'done'
      else 'playing' end,
    winner = case
      when public.bubble_drop_four(new_board, idx) then mine
      when position('0' in new_board) = 0 then 0
      else null end,
    updated_at = now()
  where id = p_duel;
end;
$$;

-- Cancels a challenge you sent, or gives up a game you're in.
create function public.leave_duel(p_duel bigint)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
begin
  update public.duels set
    status = case when status = 'invited' then 'cancelled' else 'done' end,
    winner = case when status = 'invited' then null when me = player1 then 2 else 1 end,
    updated_at = now()
  where id = p_duel and me in (player1, player2) and status in ('invited', 'playing');
  if not found then
    raise exception 'That game is already over.';
  end if;
end;
$$;

-- Records your first score after accepting a Score Race for this game. Called right
-- after submit_score. Returns how many races it counted toward.
create function public.post_race_score(p_game text, p_score integer)
returns integer
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
  n integer;
begin
  if p_score < 0 then
    raise exception 'bad score';
  end if;
  update public.duels set
    p1_score = case when me = player1 then p_score else p1_score end,
    p2_score = case when me = player2 then p_score else p2_score end,
    updated_at = now()
  where kind = 'race-' || p_game and status = 'playing'
    and ((me = player1 and p1_score is null) or (me = player2 and p2_score is null));
  get diagnostics n = row_count;

  update public.duels set
    status = 'done',
    winner = case when p1_score > p2_score then 1 when p2_score > p1_score then 2 else 0 end
  where kind = 'race-' || p_game and status = 'playing' and me in (player1, player2)
    and p1_score is not null and p2_score is not null;
  return n;
end;
$$;

-- Reports and moderation ------------------------------------------------------------------------------

alter table public.reports drop constraint reports_target_kind_check;
alter table public.reports
  add constraint reports_target_kind_check
    check (target_kind in ('player', 'house', 'message', 'postcard', 'town-chat', 'username')),
  add column category text not null default 'other'
    check (category in ('mean', 'personal-info', 'inappropriate', 'cheating', 'other')),
  -- What was said, copied when the report is filed so it survives deletes.
  add column evidence text,
  add column resolution text;

alter table public.reports drop constraint reports_resolved_by_fkey;
alter table public.reports add constraint reports_resolved_by_fkey
  foreign key (resolved_by) references public.profiles (id) on delete set null;

drop policy "players file reports" on public.reports;

create function public.file_report(
  p_user uuid, p_kind text, p_target_id text, p_category text, p_details text
)
returns bigint
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
  v_evidence text;
  new_id bigint;
begin
  if p_user = me then
    raise exception 'You can''t report yourself.';
  end if;
  if (select count(*) from public.reports where reporter_id = me and created_at >= date_trunc('day', now())) >= 20 then
    raise exception 'You''ve sent a lot of reports today. Our moderators will look at them soon.';
  end if;
  if exists (
    select 1 from public.reports
    where reporter_id = me and target_user_id = p_user and target_kind = p_kind
      and coalesce(target_id, '') = coalesce(p_target_id, '') and status = 'open'
  ) then
    return null;
  end if;

  if p_kind = 'message' then
    select ph.text into v_evidence from public.messages m join public.chat_phrases ph on ph.id = m.phrase_id
    where m.id = p_target_id::bigint and m.sender_id = p_user and m.recipient_id = me;
  elsif p_kind = 'postcard' then
    select pc.design || ': ' || ph.text into v_evidence from public.postcards pc
    join public.chat_phrases ph on ph.id = pc.phrase_id
    where pc.id = p_target_id::bigint and pc.sender_id = p_user and pc.recipient_id = me;
  elsif p_kind = 'town-chat' then
    select t.room || ': ' || ph.text into v_evidence from public.town_chat t
    join public.chat_phrases ph on ph.id = t.phrase_id
    where t.id = p_target_id::bigint and t.sender_id = p_user;
  elsif p_kind = 'username' then
    select username::text into v_evidence from public.profiles where id = p_user;
  end if;

  insert into public.reports (reporter_id, target_user_id, target_kind, target_id, category, reason, evidence)
  values (me, p_user, p_kind, p_target_id, p_category,
    coalesce(nullif(trim(left(p_details, 500)), ''), p_category), v_evidence)
  returning id into new_id;
  return new_id;
end;
$$;

create table public.moderation_actions (
  id bigserial primary key,
  moderator_id uuid references public.profiles (id) on delete set null,
  target_user_id uuid not null references public.profiles (id) on delete cascade,
  action text not null check (action in ('warn', 'mute', 'unmute', 'ban', 'unban', 'rename', 'clear-room', 'dismiss', 'set-role')),
  reason text not null check (char_length(reason) between 1 and 300),
  hours integer,
  report_id bigint references public.reports (id) on delete set null,
  seen_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.moderation_actions (target_user_id, created_at desc);
alter table public.moderation_actions enable row level security;
create policy "staff see all actions, players see their own" on public.moderation_actions
  for select to authenticated using (
    public.is_staff() or (target_user_id = auth.uid() and action in ('warn', 'mute', 'ban', 'rename', 'clear-room'))
  );

-- What the signed-in player needs to know about their own account.
create function public.my_status()
returns jsonb
language sql stable
security definer set search_path = ''
as $$
  select jsonb_build_object(
    'role', p.role,
    'banned', p.is_banned,
    'muted_until', case when p.muted_until > now() then p.muted_until end,
    'room_visitors', p.room_visitors,
    'notices', coalesce((
      select jsonb_agg(jsonb_build_object('id', a.id, 'action', a.action, 'reason', a.reason, 'hours', a.hours, 'at', a.created_at) order by a.created_at)
      from public.moderation_actions a
      where a.target_user_id = p.id and a.seen_at is null and a.action in ('warn', 'mute', 'ban', 'rename', 'clear-room')
    ), '[]'::jsonb)
  )
  from public.profiles p where p.id = auth.uid();
$$;

create function public.ack_notices()
returns void
language sql
security definer set search_path = ''
as $$
  update public.moderation_actions set seen_at = now() where target_user_id = auth.uid() and seen_at is null;
$$;

-- Open reports with the names and history a moderator needs.
create function public.mod_reports(p_status text default 'open')
returns table (
  id bigint, created_at timestamptz, category text, target_kind text, target_id text, reason text,
  evidence text, status text, resolution text, reporter_name text, target_user_id uuid, target_name text,
  target_muted_until timestamptz, target_banned boolean, target_role text, target_report_count integer
)
language plpgsql stable
security definer set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;
  return query
  select r.id, r.created_at, r.category, r.target_kind, r.target_id, r.reason, r.evidence, r.status,
    r.resolution, rp.username::text, t.id, t.username::text, t.muted_until, t.is_banned, t.role,
    (select count(*)::integer from public.reports x where x.target_user_id = t.id)
  from public.reports r
  join public.profiles t on t.id = r.target_user_id
  left join public.profiles rp on rp.id = r.reporter_id
  where r.status = p_status
  order by r.created_at
  limit 200;
end;
$$;

create function public.mod_lookup(p_username text)
returns jsonb
language plpgsql stable
security definer set search_path = ''
as $$
declare
  t public.profiles;
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;
  select * into t from public.profiles where lower(username::text) = lower(p_username);
  if t.id is null then
    raise exception 'No player is called that.';
  end if;
  return jsonb_build_object(
    'id', t.id, 'username', t.username, 'role', t.role, 'banned', t.is_banned,
    'muted_until', t.muted_until, 'joined', t.created_at, 'invite_code', t.invite_code,
    'reports', (select count(*) from public.reports where target_user_id = t.id),
    'history', coalesce((
      select jsonb_agg(jsonb_build_object('action', a.action, 'reason', a.reason, 'hours', a.hours, 'at', a.created_at,
        'by', (select username from public.profiles m where m.id = a.moderator_id)) order by a.created_at desc)
      from public.moderation_actions a where a.target_user_id = t.id
    ), '[]'::jsonb)
  );
end;
$$;

-- Every moderator action. Moderators can warn, mute (up to 3 days), unmute, rename,
-- clear a room and dismiss reports. Only admins can ban, unban and change roles.
create function public.mod_act(
  p_user uuid, p_action text, p_reason text, p_hours integer default null,
  p_report_id bigint default null, p_role text default null
)
returns void
language plpgsql
security definer set search_path = ''
as $$
declare
  me uuid := public.require_player();
  target_role text;
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;
  if p_action in ('ban', 'unban', 'set-role') and not public.is_admin() then
    raise exception 'Only admins can do that.';
  end if;
  if coalesce(trim(p_reason), '') = '' then
    raise exception 'Write a short reason. The player sees it for warnings, mutes and bans.';
  end if;
  select role into target_role from public.profiles where id = p_user;
  if target_role is null then
    raise exception 'player not found';
  end if;
  if p_user = me and p_action <> 'dismiss' then
    raise exception 'You can''t moderate yourself.';
  end if;
  if target_role <> 'player' and not public.is_admin() and p_action <> 'dismiss' then
    raise exception 'Only admins can act on staff.';
  end if;

  if p_action = 'mute' then
    if p_hours is null or p_hours < 1 or (p_hours > 72 and not public.is_admin()) then
      raise exception 'Mutes are 1 to 72 hours (admins can go longer).';
    end if;
    update public.profiles set muted_until = now() + make_interval(hours => p_hours) where id = p_user;
  elsif p_action = 'unmute' then
    update public.profiles set muted_until = null where id = p_user;
  elsif p_action = 'ban' then
    update public.profiles set is_banned = true where id = p_user;
    delete from public.friendships where p_user in (user_id, friend_id) and status = 'pending';
  elsif p_action = 'unban' then
    update public.profiles set is_banned = false where id = p_user;
  elsif p_action = 'rename' then
    update public.profiles set username = 'Buddy_' || substr(md5(random()::text), 1, 8)
    where id = p_user;
  elsif p_action = 'clear-room' then
    delete from public.house_placements where user_id = p_user;
  elsif p_action = 'set-role' then
    if p_role not in ('player', 'moderator', 'admin') then
      raise exception 'bad role';
    end if;
    update public.profiles set role = p_role where id = p_user;
  elsif p_action not in ('warn', 'dismiss') then
    raise exception 'unknown action';
  end if;

  insert into public.moderation_actions (moderator_id, target_user_id, action, reason, hours, report_id)
  values (me, p_user, p_action, left(trim(p_reason), 300), p_hours, p_report_id);

  if p_report_id is not null then
    update public.reports set
      status = case when p_action = 'dismiss' then 'dismissed' else 'resolved' end,
      resolution = p_action, resolved_by = me
    where id = p_report_id;
  end if;
end;
$$;

-- Invite codes for the beta. Staff make them; admins can open sign-up to everyone.
create function public.create_invite(p_uses integer default 1, p_note text default null)
returns text
language plpgsql
security definer set search_path = ''
as $$
declare
  v_code text := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
begin
  if not public.is_staff() then
    raise exception 'staff only';
  end if;
  insert into public.invite_codes (code, max_uses, note, created_by)
  values (v_code, least(greatest(coalesce(p_uses, 1), 1), 100), p_note, auth.uid());
  return v_code;
end;
$$;

create function public.set_invite_only(p_on boolean)
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can do that.';
  end if;
  update public.app_settings set invite_only = p_on;
end;
$$;

-- Account deletion (required by the app stores). Removes everything tied to the account.
create function public.delete_my_account()
returns void
language plpgsql
security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

-- Postcard messages ---------------------------------------------------------------------------------
-- Keep in sync with POSTCARD_LINES in src/lib/social-logic.ts.
insert into public.chat_phrases (category, text) values
  ('postcard', 'Greetings from town!'),
  ('postcard', 'Wish you were here!'),
  ('postcard', 'Thinking of you, buddy!'),
  ('postcard', 'Come check out my room!'),
  ('postcard', 'Thanks for being my friend!'),
  ('postcard', 'Let''s play Bubble Drop!'),
  ('postcard', 'Happy birthday!'),
  ('postcard', 'Have a sparkly day!'),
  ('postcard', 'See you at the party!'),
  ('postcard', 'You totally rock!');

-- Town chat phrases. Keep in sync with CHAT_PHRASES in src/constants/chat-phrases.ts.
insert into public.chat_phrases (category, text)
select 'town', t from unnest(array[
  'Hi!', 'Wanna be friends?', 'Nice outfit!', 'Let''s play Catch!', 'Race you to the Arcade!', 'Cool!',
  'lol', 'Brb', 'Bye!', 'Love your room!', 'Follow me!', 'Thank you!'
]) as t
where not exists (select 1 from public.chat_phrases p where p.text = t and p.category <> 'postcard');

-- Live updates -----------------------------------------------------------------------------------------

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table
      public.duels, public.town_chat, public.messages, public.postcards, public.friendships;
  end if;
end;
$$;

-- Functions only signed-in players should call.
revoke execute on function
  public.send_friend_request(text), public.respond_friend_request(uuid, boolean),
  public.send_message(uuid, integer), public.say_in_town(text, text),
  public.send_postcard(uuid, text, integer), public.mark_postcards_read(),
  public.record_room_visit(uuid), public.sparkle_room(uuid), public.room_standings(date),
  public.claim_room_trophy(), public.challenge_friend(uuid, text), public.respond_challenge(bigint, boolean),
  public.drop_bubble(bigint, integer), public.leave_duel(bigint), public.post_race_score(text, integer),
  public.file_report(uuid, text, text, text, text), public.my_status(), public.ack_notices(),
  public.mod_reports(text), public.mod_lookup(text),
  public.mod_act(uuid, text, text, integer, bigint, text), public.create_invite(integer, text),
  public.set_invite_only(boolean), public.delete_my_account()
from public, anon;
