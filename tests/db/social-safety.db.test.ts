/// <reference types="node" />
// Checks the safety and social rules in the database. Needs a local Supabase
// (`npx supabase start`); run with `npm run test:db`. Uses the local stack's
// default keys unless SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY are set.

import assert from 'node:assert/strict';
import { before, test } from 'node:test';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const ANON =
  process.env.SUPABASE_ANON_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const opts = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(URL, SERVICE, opts);
const run = Math.random().toString(36).slice(2, 7);

type Player = { id: string; name: string; db: SupabaseClient };

async function invite(uses = 10) {
  const code = `T${run}${Math.floor(Math.random() * 1e5)}`.toUpperCase();
  const { error } = await admin.from('invite_codes').insert({ code, max_uses: uses });
  assert.ifError(error);
  return code;
}

async function signUp(name: string, meta: Record<string, unknown>) {
  const db = createClient(URL, ANON, opts);
  const { data, error } = await db.auth.signUp({
    email: `${name.toLowerCase()}@example.com`,
    password: 'password123',
    options: { data: { username: name, birthdate: '2000-01-01', agreed_to_rules: true, ...meta } },
  });
  return { db, data, error };
}

async function player(label: string, code: string): Promise<Player> {
  const name = `${label}_${run}`;
  const { db, data, error } = await signUp(name, { invite_code: code });
  assert.ifError(error);
  return { id: data.user!.id, name, db };
}

async function rpc(p: Player, fn: string, args: Record<string, unknown> = {}) {
  const { data, error } = await p.db.rpc(fn, args);
  if (error) throw new Error(error.message);
  return data;
}

async function befriend(a: Player, b: Player) {
  assert.equal(await rpc(a, 'send_friend_request', { p_username: b.name }), 'sent');
  await rpc(b, 'respond_friend_request', { p_from: a.id, p_accept: true });
}

async function phraseId(text: string) {
  const { data } = await admin.from('chat_phrases').select('id').eq('text', text).limit(1).single();
  return data!.id as number;
}

let code: string;
let ana: Player, ben: Player, cat: Player, mod: Player, boss: Player;

before(async () => {
  code = await invite(20);
  [ana, ben, cat, mod, boss] = await Promise.all(
    ['Ana', 'Ben', 'Cat', 'Mod', 'Boss'].map((n) => player(n, code)),
  );
  await admin.from('profiles').update({ role: 'moderator' }).eq('id', mod.id);
  await admin.from('profiles').update({ role: 'admin' }).eq('id', boss.id);
});

test('sign-up needs an invite code, the rules accepted and age 13+', async () => {
  assert.ok((await signUp(`NoCode_${run}`, {})).error, 'no invite code');
  assert.ok((await signUp(`BadCode_${run}`, { invite_code: 'NOPE1234' })).error, 'bad invite code');
  assert.ok((await signUp(`NoRules_${run}`, { invite_code: code, agreed_to_rules: false })).error, 'rules not accepted');
  assert.ok((await signUp(`Young_${run}`, { invite_code: code, birthdate: '2020-01-01' })).error, 'under 13');

  const one = await invite(1);
  assert.ifError((await signUp(`Once_${run}`, { invite_code: one.toLowerCase() })).error);
  assert.ok((await signUp(`Twice_${run}`, { invite_code: one })).error, 'single-use code used twice');

  const anon = createClient(URL, ANON, opts);
  assert.equal((await anon.rpc('check_invite_code', { p_code: code })).data, true);
  assert.equal((await anon.rpc('check_invite_code', { p_code: 'NOPE1234' })).data, false);
  assert.equal((await anon.rpc('username_available', { p_username: ana.name.toUpperCase() })).data, false);
});

test('other players can never read birth dates or moderation fields', async () => {
  const { error } = await ana.db.from('profiles').select('birthdate').eq('id', ben.id);
  assert.ok(error);
  const { error: e2 } = await ana.db.from('profiles').select('is_banned, muted_until').eq('id', ben.id);
  assert.ok(e2);
});

test('friend requests, answers and the request limit', async () => {
  await assert.rejects(rpc(ana, 'send_friend_request', { p_username: ana.name }));
  await assert.rejects(rpc(ana, 'send_friend_request', { p_username: 'nobody_here_zz' }));
  assert.equal(await rpc(ana, 'send_friend_request', { p_username: ben.name }), 'sent');
  assert.equal(await rpc(ana, 'send_friend_request', { p_username: ben.name }), 'already');
  // Asking back accepts.
  assert.equal(await rpc(ben, 'send_friend_request', { p_username: ana.name }), 'accepted');
  // Players can't insert friendships directly any more.
  const { error } = await cat.db.from('friendships').insert({ user_id: cat.id, friend_id: ana.id, status: 'accepted' });
  assert.ok(error);
});

test('chat between friends uses preset phrases only, and mutes stop it', async () => {
  const hi = await phraseId('Hi!');
  await rpc(ana, 'send_message', { p_to: ben.id, p_phrase_id: hi });
  await assert.rejects(rpc(ana, 'send_message', { p_to: cat.id, p_phrase_id: hi }), /friends/);
  const postcardLine = await phraseId('Wish you were here!');
  await assert.rejects(rpc(ana, 'send_message', { p_to: ben.id, p_phrase_id: postcardLine }));

  const id = await rpc(cat, 'say_in_town', { p_room: 'square', p_text: 'Nice outfit!' });
  assert.ok(id);
  await assert.rejects(rpc(ana, 'say_in_town', { p_room: 'square', p_text: 'my number is 555' }), /unknown phrase/);
  await assert.rejects(rpc(cat, 'say_in_town', { p_room: 'square', p_text: 'Cool!' }), /Slow down/);

  const { data: seen } = await ana.db.from('town_chat').select('id').eq('id', id);
  assert.equal(seen?.length, 1);
});

test('postcards go to friends only, with daily limits', async () => {
  const line = await phraseId('Greetings from town!');
  for (let i = 0; i < 3; i++) {
    await rpc(ana, 'send_postcard', { p_to: ben.id, p_design: 'glitter-stars', p_phrase_id: line });
  }
  await assert.rejects(rpc(ana, 'send_postcard', { p_to: ben.id, p_design: 'glitter-stars', p_phrase_id: line }), /3 postcards/);
  await assert.rejects(rpc(ana, 'send_postcard', { p_to: cat.id, p_design: 'glitter-stars', p_phrase_id: line }), /friends/);
  await assert.rejects(rpc(ana, 'send_postcard', { p_to: ben.id, p_design: 'not-a-design', p_phrase_id: line }));
  const { data } = await ben.db.from('postcards').select('id, read_at').is('read_at', null);
  assert.equal(data?.length, 3);
  await rpc(ben, 'mark_postcards_read');
  const { data: after } = await ben.db.from('postcards').select('id').is('read_at', null);
  assert.equal(after?.length, 0);
});

test('room privacy, visits, sparkles and Room of the Month', async () => {
  const { data: inv } = await admin
    .from('inventory')
    .insert({ user_id: ana.id, item_id: 1 })
    .select('id')
    .single();
  await admin.from('house_placements').insert({ user_id: ana.id, inventory_id: inv!.id, item_id: 1, x: 0.5, y: 0.5 });

  const seenBy = async (p: Player) => (await p.db.from('house_placements').select('id').eq('user_id', ana.id)).data?.length;
  assert.equal(await seenBy(cat), 1);
  await ana.db.from('profiles').update({ room_visitors: 'friends' }).eq('id', ana.id);
  assert.equal(await seenBy(cat), 0, 'non-friend is kept out');
  assert.equal(await seenBy(ben), 1, 'friend can visit');
  await ana.db.from('profiles').update({ room_visitors: 'everyone' }).eq('id', ana.id);

  await rpc(cat, 'record_room_visit', { p_owner: ana.id });
  const { data: visits } = await ana.db.from('room_visits').select('visitor_id').eq('owner_id', ana.id);
  assert.deepEqual(visits?.map((v) => v.visitor_id), [cat.id]);

  await rpc(cat, 'sparkle_room', { p_owner: ana.id });
  await assert.rejects(rpc(cat, 'sparkle_room', { p_owner: ana.id }), /already/);
  await assert.rejects(rpc(ana, 'sparkle_room', { p_owner: ana.id }), /own room/);

  // Last month: Ben's room won.
  const lastMonth = new Date();
  lastMonth.setUTCDate(1);
  lastMonth.setUTCMonth(lastMonth.getUTCMonth() - 1);
  const month = lastMonth.toISOString().slice(0, 10);
  await admin.from('room_sparkles').insert([
    { voter_id: ana.id, owner_id: ben.id, month },
    { voter_id: cat.id, owner_id: ben.id, month },
    { voter_id: ana.id, owner_id: cat.id, month },
  ]);
  const standings = await rpc(ana, 'room_standings', { p_month: month });
  // Earlier test runs may have left rooms in the standings too, so look for Ben's row.
  const bens = standings.find((r: { owner_id: string }) => r.owner_id === ben.id);
  assert.equal(bens.sparkles, 2);
  assert.equal(bens.sparkles, Math.max(...standings.map((r: { sparkles: number }) => r.sparkles)));
  await assert.rejects(rpc(cat, 'claim_room_trophy'), /Only last month/);
  assert.ok(await rpc(ben, 'claim_room_trophy'));
  await assert.rejects(rpc(ben, 'claim_room_trophy'), /already/);
});

test('Bubble Drop: turns, full tubes and four in a row', async () => {
  const id = await rpc(ana, 'challenge_friend', { p_friend: ben.id, p_kind: 'bubble-drop' });
  await assert.rejects(rpc(ana, 'respond_challenge', { p_duel: id, p_accept: true }));
  await rpc(ben, 'respond_challenge', { p_duel: id, p_accept: true });
  await assert.rejects(rpc(ben, 'drop_bubble', { p_duel: id, p_column: 0 }), /turn/);
  // Ana stacks column 3, Ben column 4: Ana wins on her fourth.
  for (let i = 0; i < 3; i++) {
    await rpc(ana, 'drop_bubble', { p_duel: id, p_column: 3 });
    await rpc(ben, 'drop_bubble', { p_duel: id, p_column: 4 });
  }
  await rpc(ana, 'drop_bubble', { p_duel: id, p_column: 3 });
  const { data } = await ben.db.from('duels').select('status, winner, board').eq('id', id).single();
  assert.equal(data!.status, 'done');
  assert.equal(data!.winner, 1);
  await assert.rejects(rpc(ben, 'drop_bubble', { p_duel: id, p_column: 4 }));
  await assert.rejects(rpc(cat, 'challenge_friend', { p_friend: ana.id, p_kind: 'bubble-drop' }), /friends/);
});

test('Score Race: first score after accepting counts, higher wins', async () => {
  const id = await rpc(ana, 'challenge_friend', { p_friend: ben.id, p_kind: 'race-catch' });
  assert.equal(await rpc(ana, 'post_race_score', { p_game: 'catch', p_score: 300 }), 0, 'not accepted yet');
  await rpc(ben, 'respond_challenge', { p_duel: id, p_accept: true });
  assert.equal(await rpc(ana, 'post_race_score', { p_game: 'catch', p_score: 300 }), 1);
  assert.equal(await rpc(ana, 'post_race_score', { p_game: 'catch', p_score: 900 }), 0, 'only the first counts');
  await rpc(ben, 'post_race_score', { p_game: 'catch', p_score: 450 });
  const { data } = await ana.db.from('duels').select('status, winner, p1_score, p2_score').eq('id', id).single();
  assert.deepEqual(data, { status: 'done', winner: 2, p1_score: 300, p2_score: 450 });
});

test('blocking unfriends, ends games and stops contact', async () => {
  await befriend(cat, ben);
  const id = await rpc(cat, 'challenge_friend', { p_friend: ben.id, p_kind: 'bubble-drop' });
  const { error } = await ben.db.from('blocks').insert({ blocker_id: ben.id, blocked_id: cat.id });
  assert.ifError(error);
  const { data: duel } = await cat.db.from('duels').select('status').eq('id', id).single();
  assert.equal(duel!.status, 'cancelled');
  await assert.rejects(rpc(cat, 'send_friend_request', { p_username: ben.name }), /can't add/);
  await assert.rejects(rpc(cat, 'send_message', { p_to: ben.id, p_phrase_id: await phraseId('Hi!') }));
  // Ben no longer sees Cat's town chat.
  const { data: chat } = await ben.db.from('town_chat').select('id').eq('sender_id', cat.id);
  assert.equal(chat?.length, 0);
  // Cat can't see who blocked them.
  const { data: blocks } = await cat.db.from('blocks').select('*');
  assert.equal(blocks?.length, 0);
});

test('reports reach moderators, and moderators act within their powers', async () => {
  const reportId = await rpc(ana, 'file_report', {
    p_user: cat.id, p_kind: 'username', p_target_id: null, p_category: 'inappropriate', p_details: '',
  });
  assert.ok(reportId);
  assert.equal(
    await rpc(ana, 'file_report', { p_user: cat.id, p_kind: 'username', p_target_id: null, p_category: 'inappropriate', p_details: '' }),
    null,
    'duplicate open report is ignored',
  );
  await assert.rejects(rpc(ana, 'mod_reports'), /staff only/);
  const { data: direct } = await cat.db.from('reports').select('id');
  assert.equal(direct?.length, 0, 'reported player cannot see reports');

  const open = await rpc(mod, 'mod_reports');
  const report = open.find((r: { id: number }) => r.id === reportId);
  assert.equal(report.evidence, cat.name);
  assert.equal(report.reporter_name, ana.name);

  await assert.rejects(rpc(mod, 'mod_act', { p_user: cat.id, p_action: 'ban', p_reason: 'x' }), /admins/);
  await assert.rejects(rpc(mod, 'mod_act', { p_user: cat.id, p_action: 'mute', p_reason: 'x', p_hours: 500 }));
  await assert.rejects(rpc(mod, 'mod_act', { p_user: boss.id, p_action: 'warn', p_reason: 'x' }), /staff/);
  await rpc(mod, 'mod_act', { p_user: cat.id, p_action: 'rename', p_reason: 'Please pick a kinder name', p_report_id: reportId });
  await rpc(mod, 'mod_act', { p_user: cat.id, p_action: 'mute', p_reason: 'Spamming', p_hours: 2 });

  const status = await rpc(cat, 'my_status');
  assert.ok(status.muted_until);
  assert.deepEqual(status.notices.map((n: { action: string }) => n.action), ['rename', 'mute']);
  await assert.rejects(rpc(cat, 'say_in_town', { p_room: 'square', p_text: 'Hi!' }), /muted/);
  await rpc(cat, 'ack_notices');
  assert.equal((await rpc(cat, 'my_status')).notices.length, 0);

  const resolved = await rpc(mod, 'mod_reports', { p_status: 'resolved' });
  assert.ok(resolved.some((r: { id: number }) => r.id === reportId));

  await rpc(boss, 'mod_act', { p_user: cat.id, p_action: 'ban', p_reason: 'Repeated rule breaking' });
  assert.equal((await rpc(cat, 'my_status')).banned, true);
  await assert.rejects(rpc(cat, 'send_friend_request', { p_username: ana.name }), /suspended/);
  const lookup = await rpc(mod, 'mod_lookup', { p_username: ana.name });
  assert.equal(lookup.id, ana.id);
});

test('invite codes and the invite-only switch', async () => {
  await assert.rejects(rpc(ana, 'create_invite'), /staff only/);
  const fresh = await rpc(mod, 'create_invite', { p_uses: 2, p_note: 'cousins' });
  assert.match(fresh, /^[A-F0-9]{8}$/);
  await assert.rejects(rpc(mod, 'set_invite_only', { p_on: false }), /admins/);
});

test('players can delete their account and everything goes with it', async () => {
  const temp = await player('Temp', code);
  await rpc(temp, 'delete_my_account');
  const { data } = await admin.from('profiles').select('id').eq('id', temp.id);
  assert.equal(data?.length, 0);
});
