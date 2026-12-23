import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { CHAT_PHRASES } from '@/constants/chat-phrases';
import { useAuth } from '@/lib/auth';
import { botMove, drop, EMPTY_BOARD, fourAt, isFull, type Piece } from '@/lib/bubble-drop';
import { DEFAULT_AVATAR, type Avatar, type GameId, type Placement } from '@/lib/game-store';
import {
  DEMO_NEIGHBORS,
  demoNeighbor,
  monthKey,
  POSTCARD_LINES,
  POSTCARDS_PER_DAY,
  POSTCARDS_PER_FRIEND_PER_DAY,
  type DuelKind,
  type ReportCategory,
  type ReportKind,
  type RoomVisitors,
} from '@/lib/social-logic';
import { supabase } from '@/lib/supabase';

// Types ---------------------------------------------------------------------------------

export type PlayerCard = { id: string; username: string; avatar: Avatar; demo?: boolean };

export type FriendLink = PlayerCard & { status: 'friend' | 'incoming' | 'outgoing' };

export type ChatLine = { id: string; fromMe: boolean; text: string; at: string };

export type Postcard = {
  id: string;
  from: PlayerCard;
  to: PlayerCard;
  fromMe: boolean;
  design: string;
  line: string;
  readAt: string | null;
  at: string;
};

export type Duel = {
  id: string;
  kind: DuelKind;
  /** Which player you are: 1 sent the challenge, 2 got it. */
  me: 1 | 2;
  opponent: PlayerCard;
  status: 'invited' | 'playing' | 'done' | 'declined' | 'cancelled';
  board: string;
  turn: 1 | 2;
  lastMove: number | null;
  winner: 0 | 1 | 2 | null;
  myScore: number | null;
  theirScore: number | null;
  updatedAt: string;
};

export type RoomView = {
  owner: PlayerCard;
  placements: Placement[];
  sparkledThisMonth: boolean;
};

export type Standing = PlayerCard & { sparkles: number };

export type Notice = { id: string; action: string; reason: string; hours: number | null; at: string };

export type AccountStatus = {
  role: 'player' | 'moderator' | 'admin';
  banned: boolean;
  mutedUntil: string | null;
  roomVisitors: RoomVisitors;
  notices: Notice[];
};

export type ReportInput = {
  userId: string;
  kind: ReportKind;
  targetId?: string | null;
  category: ReportCategory;
  details?: string;
};

export type ModReport = {
  id: string;
  at: string;
  category: string;
  kind: string;
  reason: string;
  evidence: string | null;
  status: string;
  resolution: string | null;
  reporterName: string | null;
  target: {
    id: string;
    username: string;
    mutedUntil: string | null;
    banned: boolean;
    role: string;
    reportCount: number;
  };
};

export type ModAction = 'warn' | 'mute' | 'unmute' | 'ban' | 'unban' | 'rename' | 'clear-room' | 'dismiss' | 'set-role';

export type ModLookup = {
  id: string;
  username: string;
  role: string;
  banned: boolean;
  mutedUntil: string | null;
  joined: string;
  inviteCode: string | null;
  reports: number;
  history: { action: string; reason: string; hours: number | null; at: string; by: string | null }[];
};

/** Everything social that reads or writes the server, or the phone in demo mode. */
type Backend = {
  demo: boolean;
  status(): Promise<AccountStatus>;
  ackNotices(): Promise<void>;
  player(id: string): Promise<PlayerCard | null>;
  friends(): Promise<FriendLink[]>;
  sendFriendRequest(username: string): Promise<'sent' | 'accepted' | 'already'>;
  answerFriendRequest(fromId: string, accept: boolean): Promise<void>;
  unfriend(id: string): Promise<void>;
  blocked(): Promise<PlayerCard[]>;
  block(id: string): Promise<void>;
  unblock(id: string): Promise<void>;
  report(input: ReportInput): Promise<void>;
  chat(friendId: string): Promise<ChatLine[]>;
  sendChat(friendId: string, text: string): Promise<void>;
  postcards(): Promise<Postcard[]>;
  sendPostcard(toId: string, design: string, line: string): Promise<void>;
  markPostcardsRead(): Promise<void>;
  deletePostcard(id: string): Promise<void>;
  room(ownerId: string): Promise<RoomView | null>;
  sparkle(ownerId: string): Promise<void>;
  standings(month: string): Promise<Standing[]>;
  claimTrophy(): Promise<void>;
  setRoomVisitors(value: RoomVisitors): Promise<void>;
  duels(): Promise<Duel[]>;
  challenge(friendId: string, kind: DuelKind): Promise<string>;
  answerChallenge(duelId: string, accept: boolean): Promise<void>;
  dropBubble(duelId: string, column: number): Promise<void>;
  leaveDuel(duelId: string): Promise<void>;
  postRaceScore(game: GameId, score: number): Promise<void>;
  modReports(status: 'open' | 'resolved' | 'dismissed'): Promise<ModReport[]>;
  modLookup(username: string): Promise<ModLookup>;
  modAct(
    userId: string,
    action: ModAction,
    reason: string,
    opts?: { hours?: number; reportId?: string; role?: string },
  ): Promise<void>;
  createInvite(uses: number, note: string): Promise<string>;
  deleteAccount(): Promise<void>;
  /** Calls back when something changes on the server (or a pretend neighbor acts). */
  listen(onChange: () => void): () => void;
};

const NO_STATUS: AccountStatus = {
  role: 'player',
  banned: false,
  mutedUntil: null,
  roomVisitors: 'everyone',
  notices: [],
};

function asAvatar(value: unknown): Avatar {
  return { ...DEFAULT_AVATAR, ...(value && typeof value === 'object' ? (value as object) : {}) };
}

// Demo mode ------------------------------------------------------------------------------
// Pretend neighbors answer friend requests, send postcards back and play games,
// so every feature can be tried with no server. Saved on the phone.

const DEMO_KEY = 'demo-social-v1';

type DemoSave = {
  friends: Record<string, FriendLink['status']>;
  blocked: string[];
  chats: Record<string, ChatLine[]>;
  postcards: (Omit<Postcard, 'from' | 'to'> & { fromId: string; toId: string })[];
  sparkles: Record<string, string>;
  duels: (Omit<Duel, 'opponent'> & { opponentId: string })[];
  reports: (ModReport & { targetId: string })[];
  notices: Notice[];
  roomVisitors: RoomVisitors;
  nextId: number;
};

function newDemoSave(): DemoSave {
  return {
    // One neighbor has already asked to be friends, so there's something to try right away.
    friends: { 'demo-pixelpenny': 'incoming' },
    blocked: [],
    chats: {},
    postcards: [],
    sparkles: {},
    duels: [],
    reports: [],
    notices: [],
    roomVisitors: 'everyone',
    nextId: 1,
  };
}

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const now = () => new Date().toISOString();
const todayStart = () => new Date(new Date().setHours(0, 0, 0, 0)).toISOString();

function createDemoBackend(me: PlayerCard): Backend {
  let save = newDemoSave();
  let loaded = false;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((fn) => fn());

  async function load() {
    if (loaded) return;
    loaded = true;
    try {
      const stored = await AsyncStorage.getItem(DEMO_KEY);
      if (stored) save = { ...save, ...JSON.parse(stored) };
    } catch {
      // Start fresh.
    }
  }
  async function persist() {
    try {
      await AsyncStorage.setItem(DEMO_KEY, JSON.stringify(save));
    } catch {
      // Progress just won't survive a restart.
    }
  }
  /** A pretend neighbor does something after a short pause. */
  function later(ms: number, fn: () => void) {
    setTimeout(async () => {
      fn();
      await persist();
      notify();
    }, ms);
  }

  function card(id: string): PlayerCard {
    if (id === me.id) return me;
    const n = demoNeighbor(id);
    return n
      ? { id: n.id, username: n.username, avatar: asAvatar(n.avatar), demo: true }
      : { id, username: 'Unknown', avatar: DEFAULT_AVATAR };
  }
  const isFriend = (id: string) => save.friends[id] === 'friend';
  const id = () => String(save.nextId++);

  function botTurn(duelId: string) {
    later(900, () => {
      const d = save.duels.find((x) => x.id === duelId);
      if (!d || d.status !== 'playing' || d.turn === d.me) return;
      const them = (3 - d.me) as 1 | 2;
      const result = drop(d.board, botMove(d.board, String(them) as Piece), String(them) as Piece)!;
      Object.assign(d, finishMove(d.board, result, them), { updatedAt: now() });
    });
  }

  function finishMove(_before: string, result: { board: string; index: number }, who: 1 | 2) {
    const won = fourAt(result.board, result.index).length > 0;
    const full = isFull(result.board);
    return {
      board: result.board,
      lastMove: result.index,
      turn: (3 - who) as 1 | 2,
      status: won || full ? ('done' as const) : ('playing' as const),
      winner: won ? who : full ? (0 as const) : null,
    };
  }

  const backend: Backend = {
    demo: true,
    async status() {
      await load();
      // Demo mode makes you an admin so you can look around the Mod Desk.
      return { role: 'admin', banned: false, mutedUntil: null, roomVisitors: save.roomVisitors, notices: save.notices };
    },
    async ackNotices() {
      save.notices = [];
      await persist();
    },
    async player(playerId) {
      if (playerId === me.id) return me;
      const n = demoNeighbor(playerId);
      return n ? card(n.id) : null;
    },
    async friends() {
      await load();
      return Object.entries(save.friends).map(([fid, status]) => ({ ...card(fid), status }));
    },
    async sendFriendRequest(username) {
      await load();
      const n = demoNeighbor(username.trim());
      if (username.trim().toLowerCase() === me.username.toLowerCase()) throw new Error("That's you!");
      if (!n) {
        throw new Error(
          `No player is called that. In demo mode, try ${DEMO_NEIGHBORS.map((x) => x.username).join(', ')}.`,
        );
      }
      if (save.blocked.includes(n.id)) throw new Error("You can't add this player.");
      const status = save.friends[n.id];
      if (status === 'incoming') {
        save.friends[n.id] = 'friend';
        await persist();
        return 'accepted';
      }
      if (status) return 'already';
      save.friends[n.id] = 'outgoing';
      await persist();
      later(2500, () => {
        if (save.friends[n.id] === 'outgoing') save.friends[n.id] = 'friend';
      });
      return 'sent';
    },
    async answerFriendRequest(fromId, accept) {
      if (save.friends[fromId] !== 'incoming') return;
      if (accept) save.friends[fromId] = 'friend';
      else delete save.friends[fromId];
      await persist();
    },
    async unfriend(friendId) {
      delete save.friends[friendId];
      await persist();
    },
    async blocked() {
      await load();
      return save.blocked.map(card);
    },
    async block(blockId) {
      if (!save.blocked.includes(blockId)) save.blocked.push(blockId);
      delete save.friends[blockId];
      for (const d of save.duels) {
        if (d.opponentId === blockId && (d.status === 'invited' || d.status === 'playing')) d.status = 'cancelled';
      }
      await persist();
    },
    async unblock(blockId) {
      save.blocked = save.blocked.filter((b) => b !== blockId);
      await persist();
    },
    async report(input) {
      const target = card(input.userId);
      save.reports.push({
        id: id(),
        at: now(),
        category: input.category,
        kind: input.kind,
        reason: input.details?.trim() || input.category,
        evidence: input.kind === 'username' ? target.username : null,
        status: 'open',
        resolution: null,
        reporterName: me.username,
        targetId: input.userId,
        target: {
          id: target.id,
          username: target.username,
          mutedUntil: null,
          banned: false,
          role: 'player',
          reportCount: 1,
        },
      });
      await persist();
    },
    async chat(friendId) {
      await load();
      return save.chats[friendId] ?? [];
    },
    async sendChat(friendId, text) {
      if (!isFriend(friendId)) throw new Error('You can only chat with friends.');
      const lines = (save.chats[friendId] ??= []);
      lines.push({ id: id(), fromMe: true, text, at: now() });
      save.chats[friendId] = lines.slice(-50);
      await persist();
      later(1800, () => {
        if (!isFriend(friendId)) return;
        save.chats[friendId].push({ id: id(), fromMe: false, text: pick(CHAT_PHRASES), at: now() });
      });
    },
    async postcards() {
      await load();
      return save.postcards.map(({ fromId, toId, ...p }) => ({ ...p, from: card(fromId), to: card(toId) })).reverse();
    },
    async sendPostcard(toId, design, line) {
      if (!isFriend(toId)) throw new Error('You can only send postcards to friends.');
      const mine = save.postcards.filter((p) => p.fromMe && p.at >= todayStart());
      if (mine.length >= POSTCARDS_PER_DAY)
        throw new Error("You've sent 10 postcards today. The mail carrier needs a rest!");
      if (mine.filter((p) => p.toId === toId).length >= POSTCARDS_PER_FRIEND_PER_DAY) {
        throw new Error("You've sent this friend 3 postcards today. Send more tomorrow!");
      }
      save.postcards.push({ id: id(), fromId: me.id, toId, fromMe: true, design, line, readAt: null, at: now() });
      await persist();
      // Your pretend friend writes back.
      later(4000, () => {
        if (!isFriend(toId)) return;
        save.postcards.push({
          id: id(),
          fromId: toId,
          toId: me.id,
          fromMe: false,
          design: pick(['aqua-bubbles', 'glitter-stars', 'butterfly-garden', 'dolphin-sunset']),
          line: pick(POSTCARD_LINES),
          readAt: null,
          at: now(),
        });
      });
    },
    async markPostcardsRead() {
      for (const p of save.postcards) if (!p.fromMe && !p.readAt) p.readAt = now();
      await persist();
    },
    async deletePostcard(postcardId) {
      save.postcards = save.postcards.filter((p) => p.id !== postcardId);
      await persist();
    },
    async room(ownerId) {
      await load();
      const n = demoNeighbor(ownerId);
      if (!n || save.blocked.includes(n.id)) return null;
      return {
        owner: card(n.id),
        placements: n.room.map((p, i) => ({ inventoryId: `${n.id}-${i}`, slug: p.slug, x: p.x, y: p.y, rotation: 0 })),
        sparkledThisMonth: save.sparkles[n.id] === monthKey(),
      };
    },
    async sparkle(ownerId) {
      if (save.sparkles[ownerId] === monthKey()) throw new Error('You already sparkled this room this month.');
      save.sparkles[ownerId] = monthKey();
      await persist();
    },
    async standings(month) {
      await load();
      const isThisMonth = month === monthKey();
      return DEMO_NEIGHBORS.filter((n) => !save.blocked.includes(n.id))
        .map((n) => ({
          ...card(n.id),
          // Last month's pretend results are fixed; this month counts your sparkles too.
          sparkles: isThisMonth ? n.sparkles + (save.sparkles[n.id] === month ? 1 : 0) : n.sparkles + 3,
        }))
        .sort((a, b) => b.sparkles - a.sparkles);
    },
    async claimTrophy() {
      throw new Error("Only last month's Room of the Month can pick up the trophy.");
    },
    async setRoomVisitors(value) {
      save.roomVisitors = value;
      await persist();
    },
    async duels() {
      await load();
      return save.duels.map(({ opponentId, ...d }) => ({ ...d, opponent: card(opponentId) })).reverse();
    },
    async challenge(friendId, kind) {
      if (!isFriend(friendId)) throw new Error('You can only challenge friends.');
      const duel: DemoSave['duels'][number] = {
        id: id(),
        kind,
        me: 1,
        opponentId: friendId,
        status: 'invited',
        board: EMPTY_BOARD,
        turn: 1,
        lastMove: null,
        winner: null,
        myScore: null,
        theirScore: null,
        updatedAt: now(),
      };
      save.duels.push(duel);
      await persist();
      later(1500, () => {
        if (duel.status !== 'invited') return;
        duel.status = 'playing';
        // The pretend friend plays their race right away.
        if (kind !== 'bubble-drop') duel.theirScore = 150 + Math.floor(Math.random() * 500);
      });
      return duel.id;
    },
    async answerChallenge(duelId, accept) {
      const d = save.duels.find((x) => x.id === duelId);
      if (!d || d.status !== 'invited' || d.me !== 2) throw new Error('That challenge is no longer open.');
      d.status = accept ? 'playing' : 'declined';
      await persist();
      if (accept) botTurn(duelId);
    },
    async dropBubble(duelId, column) {
      const d = save.duels.find((x) => x.id === duelId);
      if (!d || d.kind !== 'bubble-drop' || d.status !== 'playing')
        throw new Error("This game isn't being played right now.");
      if (d.turn !== d.me) throw new Error('Wait for your turn!');
      const result = drop(d.board, column, String(d.me) as Piece);
      if (!result) throw new Error('That tube is full.');
      Object.assign(d, finishMove(d.board, result, d.me), { updatedAt: now() });
      await persist();
      botTurn(duelId);
    },
    async leaveDuel(duelId) {
      const d = save.duels.find((x) => x.id === duelId);
      if (!d || (d.status !== 'invited' && d.status !== 'playing')) throw new Error('That game is already over.');
      if (d.status === 'invited') d.status = 'cancelled';
      else Object.assign(d, { status: 'done', winner: 3 - d.me });
      await persist();
    },
    async postRaceScore(game, score) {
      await load();
      for (const d of save.duels) {
        if (d.kind === `race-${game}` && d.status === 'playing' && d.myScore === null) {
          d.myScore = score;
          if (d.theirScore !== null) {
            d.status = 'done';
            d.winner = score > d.theirScore ? d.me : score < d.theirScore ? ((3 - d.me) as 1 | 2) : 0;
          }
        }
      }
      await persist();
    },
    async modReports(status) {
      await load();
      return save.reports.filter((r) => r.status === status);
    },
    async modLookup(username) {
      const n = demoNeighbor(username.trim());
      if (!n) throw new Error('No player is called that.');
      return {
        id: n.id,
        username: n.username,
        role: 'player',
        banned: false,
        mutedUntil: null,
        joined: '2026-11-01T00:00:00Z',
        inviteCode: 'DEMO',
        reports: save.reports.filter((r) => r.targetId === n.id).length,
        history: [],
      };
    },
    async modAct(_userId, action, reason, opts) {
      if (!reason.trim()) throw new Error('Write a short reason. The player sees it for warnings, mutes and bans.');
      const report = save.reports.find((r) => r.id === opts?.reportId);
      if (report) {
        report.status = action === 'dismiss' ? 'dismissed' : 'resolved';
        report.resolution = action;
      }
      await persist();
    },
    async createInvite() {
      return `DEMO${Math.floor(1000 + Math.random() * 9000)}`;
    },
    async deleteAccount() {
      // Demo mode erases everything saved on this phone.
      await AsyncStorage.clear();
      save = newDemoSave();
    },
    listen(onChange) {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
  };
  return backend;
}

// Supabase ---------------------------------------------------------------------------------

function createSupabaseBackend(meId: string): Backend {
  const db = supabase!;
  const cards = new Map<string, PlayerCard>();
  let phrases: { id: number; text: string; category: string }[] | null = null;

  function check<T>(result: { data: T; error: { message: string } | null }): T {
    if (result.error) throw new Error(result.error.message);
    return result.data;
  }

  async function loadPhrases() {
    phrases ??= check(await db.from('chat_phrases').select('id, text, category')) ?? [];
    return phrases;
  }
  async function phraseId(text: string, postcard: boolean) {
    const found = (await loadPhrases()).find((p) => p.text === text && (p.category === 'postcard') === postcard);
    if (!found) throw new Error('That phrase is not on the list.');
    return found.id;
  }
  const phraseText = (phraseIdValue: number) => phrases?.find((p) => p.id === phraseIdValue)?.text ?? '…';

  async function cardsFor(ids: string[]) {
    const missing = [...new Set(ids)].filter((x) => !cards.has(x));
    if (missing.length) {
      const rows = check(await db.from('profiles').select('id, username, avatar').in('id', missing)) ?? [];
      for (const row of rows) cards.set(row.id, { id: row.id, username: row.username, avatar: asAvatar(row.avatar) });
    }
    return (playerId: string): PlayerCard =>
      cards.get(playerId) ?? { id: playerId, username: 'Former player', avatar: DEFAULT_AVATAR };
  }

  type DuelRow = {
    id: number;
    kind: DuelKind;
    player1: string;
    player2: string;
    status: Duel['status'];
    board: string;
    turn: 1 | 2;
    last_move: number | null;
    winner: 0 | 1 | 2 | null;
    p1_score: number | null;
    p2_score: number | null;
    updated_at: string;
  };

  return {
    demo: false,
    async status() {
      const s = check(await db.rpc('my_status'));
      if (!s) return NO_STATUS;
      return {
        role: s.role,
        banned: s.banned,
        mutedUntil: s.muted_until,
        roomVisitors: s.room_visitors,
        notices: (s.notices ?? []).map((n: Notice & { id: number }) => ({ ...n, id: String(n.id) })),
      };
    },
    async ackNotices() {
      check(await db.rpc('ack_notices'));
    },
    async player(playerId) {
      const get = await cardsFor([playerId]);
      return cards.has(playerId) ? get(playerId) : null;
    },
    async friends() {
      const rows = check(await db.from('friendships').select('user_id, friend_id, status')) ?? [];
      const get = await cardsFor(rows.map((r) => (r.user_id === meId ? r.friend_id : r.user_id)));
      return rows.map((r) => {
        const other = r.user_id === meId ? r.friend_id : r.user_id;
        const status = r.status === 'accepted' ? 'friend' : r.user_id === meId ? 'outgoing' : 'incoming';
        return { ...get(other), status };
      });
    },
    async sendFriendRequest(username) {
      return check(await db.rpc('send_friend_request', { p_username: username.trim() }));
    },
    async answerFriendRequest(fromId, accept) {
      check(await db.rpc('respond_friend_request', { p_from: fromId, p_accept: accept }));
    },
    async unfriend(friendId) {
      check(
        await db
          .from('friendships')
          .delete()
          .or(`and(user_id.eq.${meId},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${meId})`),
      );
    },
    async blocked() {
      const rows = check(await db.from('blocks').select('blocked_id')) ?? [];
      const get = await cardsFor(rows.map((r) => r.blocked_id));
      return rows.map((r) => get(r.blocked_id));
    },
    async block(blockId) {
      check(await db.from('blocks').upsert({ blocker_id: meId, blocked_id: blockId }, { ignoreDuplicates: true }));
    },
    async unblock(blockId) {
      check(await db.from('blocks').delete().eq('blocker_id', meId).eq('blocked_id', blockId));
    },
    async report(input) {
      check(
        await db.rpc('file_report', {
          p_user: input.userId,
          p_kind: input.kind,
          p_target_id: input.targetId ?? null,
          p_category: input.category,
          p_details: input.details ?? '',
        }),
      );
    },
    async chat(friendId) {
      await loadPhrases();
      const rows =
        check(
          await db
            .from('messages')
            .select('id, sender_id, phrase_id, created_at')
            .or(
              `and(sender_id.eq.${meId},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${meId})`,
            )
            .order('created_at', { ascending: false })
            .limit(50),
        ) ?? [];
      return rows.reverse().map((r) => ({
        id: String(r.id),
        fromMe: r.sender_id === meId,
        text: phraseText(r.phrase_id),
        at: r.created_at,
      }));
    },
    async sendChat(friendId, text) {
      check(await db.rpc('send_message', { p_to: friendId, p_phrase_id: await phraseId(text, false) }));
    },
    async postcards() {
      await loadPhrases();
      const rows =
        check(
          await db
            .from('postcards')
            .select('id, sender_id, recipient_id, design, phrase_id, read_at, created_at')
            .order('created_at', { ascending: false })
            .limit(100),
        ) ?? [];
      const get = await cardsFor(rows.flatMap((r) => [r.sender_id, r.recipient_id]));
      return rows.map((r) => ({
        id: String(r.id),
        from: get(r.sender_id),
        to: get(r.recipient_id),
        fromMe: r.sender_id === meId,
        design: r.design,
        line: phraseText(r.phrase_id),
        readAt: r.read_at,
        at: r.created_at,
      }));
    },
    async sendPostcard(toId, design, line) {
      check(await db.rpc('send_postcard', { p_to: toId, p_design: design, p_phrase_id: await phraseId(line, true) }));
    },
    async markPostcardsRead() {
      check(await db.rpc('mark_postcards_read'));
    },
    async deletePostcard(postcardId) {
      check(await db.from('postcards').delete().eq('id', Number(postcardId)));
    },
    async room(ownerId) {
      const [owner, items, placements, sparkled] = await Promise.all([
        cardsFor([ownerId]),
        db.from('items').select('id, slug'),
        db.from('house_placements').select('inventory_id, item_id, x, y, rotation').eq('user_id', ownerId),
        db
          .from('room_sparkles')
          .select('owner_id')
          .eq('voter_id', meId)
          .eq('owner_id', ownerId)
          .eq('month', monthKey()),
      ]);
      if (!cards.has(ownerId)) return null;
      if (!check(await db.rpc('can_visit', { p_owner: ownerId }))) return null;
      const slugs = new Map((check(items) ?? []).map((i) => [i.id, i.slug]));
      const rows = check(placements) ?? [];
      await db.rpc('record_room_visit', { p_owner: ownerId });
      return {
        owner: owner(ownerId),
        placements: rows.map((r) => ({
          inventoryId: String(r.inventory_id),
          slug: slugs.get(r.item_id) ?? '',
          x: r.x,
          y: r.y,
          rotation: r.rotation,
        })),
        sparkledThisMonth: (check(sparkled) ?? []).length > 0,
      };
    },
    async sparkle(ownerId) {
      check(await db.rpc('sparkle_room', { p_owner: ownerId }));
    },
    async standings(month) {
      const rows = check(await db.rpc('room_standings', { p_month: month })) ?? [];
      return rows.map((r: { owner_id: string; username: string; avatar: unknown; sparkles: number }) => {
        const c = { id: r.owner_id, username: r.username, avatar: asAvatar(r.avatar) };
        cards.set(c.id, c);
        return { ...c, sparkles: r.sparkles };
      });
    },
    async claimTrophy() {
      check(await db.rpc('claim_room_trophy'));
    },
    async setRoomVisitors(value) {
      check(await db.from('profiles').update({ room_visitors: value }).eq('id', meId));
    },
    async duels() {
      const rows: DuelRow[] =
        check(
          await db
            .from('duels')
            .select(
              'id, kind, player1, player2, status, board, turn, last_move, winner, p1_score, p2_score, updated_at',
            )
            .order('updated_at', { ascending: false })
            .limit(50),
        ) ?? [];
      const get = await cardsFor(rows.map((r) => (r.player1 === meId ? r.player2 : r.player1)));
      return rows.map((r) => {
        const me = r.player1 === meId ? 1 : 2;
        return {
          id: String(r.id),
          kind: r.kind,
          me,
          opponent: get(me === 1 ? r.player2 : r.player1),
          status: r.status,
          board: r.board,
          turn: r.turn,
          lastMove: r.last_move,
          winner: r.winner,
          myScore: me === 1 ? r.p1_score : r.p2_score,
          theirScore: me === 1 ? r.p2_score : r.p1_score,
          updatedAt: r.updated_at,
        };
      });
    },
    async challenge(friendId, kind) {
      return String(check(await db.rpc('challenge_friend', { p_friend: friendId, p_kind: kind })));
    },
    async answerChallenge(duelId, accept) {
      check(await db.rpc('respond_challenge', { p_duel: Number(duelId), p_accept: accept }));
    },
    async dropBubble(duelId, column) {
      check(await db.rpc('drop_bubble', { p_duel: Number(duelId), p_column: column }));
    },
    async leaveDuel(duelId) {
      check(await db.rpc('leave_duel', { p_duel: Number(duelId) }));
    },
    async postRaceScore(game, score) {
      if (game !== 'catch' && game !== 'match3') return;
      check(await db.rpc('post_race_score', { p_game: game, p_score: score }));
    },
    async modReports(status) {
      const rows = check(await db.rpc('mod_reports', { p_status: status })) ?? [];
      return rows.map(
        (r: {
          id: number;
          created_at: string;
          category: string;
          target_kind: string;
          reason: string;
          evidence: string | null;
          status: string;
          resolution: string | null;
          reporter_name: string | null;
          target_user_id: string;
          target_name: string;
          target_muted_until: string | null;
          target_banned: boolean;
          target_role: string;
          target_report_count: number;
        }) => ({
          id: String(r.id),
          at: r.created_at,
          category: r.category,
          kind: r.target_kind,
          reason: r.reason,
          evidence: r.evidence,
          status: r.status,
          resolution: r.resolution,
          reporterName: r.reporter_name,
          target: {
            id: r.target_user_id,
            username: r.target_name,
            mutedUntil: r.target_muted_until,
            banned: r.target_banned,
            role: r.target_role,
            reportCount: r.target_report_count,
          },
        }),
      );
    },
    async modLookup(username) {
      const r = check(await db.rpc('mod_lookup', { p_username: username.trim() }));
      return {
        id: r.id,
        username: r.username,
        role: r.role,
        banned: r.banned,
        mutedUntil: r.muted_until,
        joined: r.joined,
        inviteCode: r.invite_code,
        reports: r.reports,
        history: r.history,
      };
    },
    async modAct(userId, action, reason, opts) {
      check(
        await db.rpc('mod_act', {
          p_user: userId,
          p_action: action,
          p_reason: reason,
          p_hours: opts?.hours ?? null,
          p_report_id: opts?.reportId ? Number(opts.reportId) : null,
          p_role: opts?.role ?? null,
        }),
      );
    },
    async createInvite(uses, note) {
      return check(await db.rpc('create_invite', { p_uses: uses, p_note: note || null }));
    },
    async deleteAccount() {
      check(await db.rpc('delete_my_account'));
    },
    listen(onChange) {
      // Row-level security means each player only hears about their own rows.
      const channel = db.channel(`social:${meId}`);
      for (const table of ['friendships', 'postcards', 'duels', 'messages']) {
        channel.on('postgres_changes', { event: '*', schema: 'public', table }, onChange);
      }
      channel.subscribe();
      return () => {
        db.removeChannel(channel);
      };
    },
  };
}

// Provider -------------------------------------------------------------------------------------

type SocialState = {
  backend: Backend;
  demo: boolean;
  status: AccountStatus;
  isStaff: boolean;
  friends: FriendLink[];
  postcards: Postcard[];
  duels: Duel[];
  blockedIds: Set<string>;
  /** Things waiting for you: friend requests, unread postcards, challenges and your turns. */
  alerts: { requests: number; postcards: number; games: number; total: number };
  /** A counter that goes up whenever something changes, for screens that load their own data. */
  version: number;
  refresh(): Promise<void>;
  /** Runs a change, refreshes, and returns an error message or null. */
  act(fn: (b: Backend) => Promise<unknown>): Promise<string | null>;
};

const SocialContext = createContext<SocialState | null>(null);

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Check your connection.';
}

export function SocialProvider({ children }: { children: ReactNode }) {
  const { player } = useAuth();
  const playerId = player?.id;
  const username = player?.username ?? '';
  const backend = useMemo(() => {
    const me: PlayerCard = { id: playerId ?? 'demo', username, avatar: DEFAULT_AVATAR };
    return playerId && supabase && playerId !== 'demo' ? createSupabaseBackend(playerId) : createDemoBackend(me);
  }, [playerId, username]);

  const [status, setStatus] = useState<AccountStatus>(NO_STATUS);
  const [friends, setFriends] = useState<FriendLink[]>([]);
  const [postcards, setPostcards] = useState<Postcard[]>([]);
  const [duels, setDuels] = useState<Duel[]>([]);
  const [blocked, setBlocked] = useState<PlayerCard[]>([]);
  const [version, setVersion] = useState(0);
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (!playerId || busy.current) return;
    busy.current = true;
    try {
      const [s, f, p, d, b] = await Promise.allSettled([
        backend.status(),
        backend.friends(),
        backend.postcards(),
        backend.duels(),
        backend.blocked(),
      ]);
      if (s.status === 'fulfilled') setStatus(s.value);
      if (f.status === 'fulfilled') setFriends(f.value);
      if (p.status === 'fulfilled') setPostcards(p.value);
      if (d.status === 'fulfilled') setDuels(d.value);
      if (b.status === 'fulfilled') setBlocked(b.value);
      setVersion((v) => v + 1);
    } finally {
      busy.current = false;
    }
  }, [backend, playerId]);

  useEffect(() => {
    if (!playerId) return;
    refresh();
    let timer: ReturnType<typeof setTimeout> | null = null;
    // Bunch up bursts of changes into one refresh.
    const stop = backend.listen(() => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(refresh, 300);
    });
    // A slow safety net in case a live update is missed.
    const poll = setInterval(refresh, 60_000);
    return () => {
      stop();
      clearInterval(poll);
      if (timer) clearTimeout(timer);
    };
  }, [backend, playerId, refresh]);

  const act = useCallback(
    async (fn: (b: Backend) => Promise<unknown>) => {
      try {
        await fn(backend);
        await refresh();
        return null;
      } catch (error) {
        return message(error);
      }
    },
    [backend, refresh],
  );

  const blockedIds = useMemo(() => new Set(blocked.map((b) => b.id)), [blocked]);
  const alerts = useMemo(() => {
    const requests = friends.filter((f) => f.status === 'incoming').length;
    const unread = postcards.filter((p) => !p.fromMe && !p.readAt).length;
    const games = duels.filter(
      (d) =>
        (d.status === 'invited' && d.me === 2) ||
        (d.status === 'playing' && d.kind === 'bubble-drop' && d.turn === d.me) ||
        (d.status === 'playing' && d.kind !== 'bubble-drop' && d.myScore === null),
    ).length;
    return { requests, postcards: unread, games, total: requests + unread + games };
  }, [friends, postcards, duels]);

  const value: SocialState = {
    backend,
    demo: backend.demo,
    status,
    isStaff: status.role !== 'player',
    friends,
    postcards,
    duels,
    blockedIds,
    alerts,
    version,
    refresh,
    act,
  };

  return <SocialContext.Provider value={value}>{children}</SocialContext.Provider>;
}

export function useSocial() {
  const value = useContext(SocialContext);
  if (!value) throw new Error('useSocial must be used inside SocialProvider');
  return value;
}

/** Loads something from the backend, reloading when the social data changes. */
export function useSocialData<T>(load: (b: Backend) => Promise<T>, deps: unknown[]) {
  const { backend, version } = useSocial();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    load(backend)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError(null);
      })
      .catch((e) => !cancelled && setError(message(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backend, version, ...deps]);

  return { data, error, loading, setData };
}
