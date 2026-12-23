import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { CHAT_PHRASES, EMOTE_IDS, type EmoteId } from '@/constants/chat-phrases';
import { useAuth } from '@/lib/auth';
import { useGame, type Avatar } from '@/lib/game-store';
import { DEMO_NEIGHBORS } from '@/lib/social-logic';
import { useSocial } from '@/lib/social';
import { supabase } from '@/lib/supabase';

/** Another player's buddy in the same part of town. x and y are in the 640x360 town scene. */
export type TownBuddy = {
  id: string;
  name: string;
  avatar: Avatar;
  x: number;
  y: number;
  /** A chat bubble, shown for a few seconds. */
  say?: string;
  /** The town chat line's id, for reporting it. */
  sayId?: string;
  emote?: EmoteId;
  /** A pretend neighbor in demo mode. */
  demo?: boolean;
};

export type TownPresence = {
  others: TownBuddy[];
  /** Call when your buddy starts walking somewhere. */
  moveTo(x: number, y: number): void;
  /** Says a preset phrase. Returns an error message (for example when muted), or null. */
  say(text: string): Promise<string | null>;
  emote(id: EmoteId): void;
};

const BUBBLE_MS = 6000;
const EMOTE_MS = 4000;
const SCENE = { width: 640, height: 360 };
const START = { x: SCENE.width / 2, y: 300 };

const clampX = (x: number) => Math.min(SCENE.width - 20, Math.max(20, x));
const clampY = (y: number) => Math.min(SCENE.height - 10, Math.max(180, y));
const isEmote = (id: unknown): id is EmoteId => typeof id === 'string' && (EMOTE_IDS as readonly string[]).includes(id);

/**
 * Who else is in this part of town, live. Positions and emotes travel over
 * Supabase Realtime presence; anything said goes through the server so mutes,
 * bans and the preset phrase list always apply. Blocked players are hidden.
 * In demo mode a few pretend neighbors wander around instead.
 */
export function useTownPresence(room: string): TownPresence {
  const { player } = useAuth();
  const { avatar } = useGame();
  const { backend, blockedIds, demo } = useSocial();
  const [others, setOthers] = useState<TownBuddy[]>([]);
  const me = useRef({ ...START, emote: null as EmoteId | null, emoteAt: 0 });
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const blockedRef = useRef(blockedIds);
  useEffect(() => {
    blockedRef.current = blockedIds;
  }, [blockedIds]);

  /** Shows a bubble or emote on one buddy, then clears it. */
  const flash = useCallback((id: string, patch: Partial<TownBuddy>, ms: number) => {
    setOthers((list) => list.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    setTimeout(() => {
      setOthers((list) =>
        list.map((b) => {
          if (b.id !== id) return b;
          const next = { ...b };
          for (const key of Object.keys(patch) as (keyof TownBuddy)[]) {
            if (next[key] === patch[key]) delete next[key];
          }
          return next;
        }),
      );
    }, ms);
  }, []);

  // Online ------------------------------------------------------------------------------
  useEffect(() => {
    if (demo || !supabase || !player) return;
    const db = supabase;
    const names = new Map<string, string>();
    const seenEmote = new Map<string, number>();
    let phrases: Map<number, string> | null = null;
    let cancelled = false;

    db.from('chat_phrases')
      .select('id, text')
      .then(({ data }) => {
        phrases = new Map((data ?? []).map((p) => [p.id, p.text]));
      });

    const channel = db.channel(`town:${room}`, { config: { presence: { key: player.id } } });
    channelRef.current = channel;

    async function sync() {
      const state = channel.presenceState<{ x: number; y: number; avatar: Avatar; emote?: string; emoteAt?: number }>();
      const ids = Object.keys(state).filter((id) => id !== player!.id && !blockedRef.current.has(id));
      // Names come from the server, not from what other apps send, so nobody can pretend to be someone else.
      await Promise.all(
        ids
          .filter((id) => !names.has(id))
          .map(async (id) => {
            const card = await backend.player(id).catch(() => null);
            if (card) names.set(id, card.username);
          }),
      );
      if (cancelled) return;
      setOthers((prev) =>
        ids.flatMap((id) => {
          const meta = state[id]?.[state[id].length - 1];
          const name = names.get(id);
          if (!meta || !name) return [];
          const old = prev.find((b) => b.id === id);
          const buddy: TownBuddy = {
            id,
            name,
            avatar: meta.avatar,
            x: clampX(Number(meta.x) || START.x),
            y: clampY(Number(meta.y) || START.y),
            say: old?.say,
            sayId: old?.sayId,
            emote: old?.emote,
          };
          if (
            isEmote(meta.emote) &&
            meta.emoteAt &&
            meta.emoteAt !== seenEmote.get(id) &&
            Date.now() - meta.emoteAt < EMOTE_MS
          ) {
            seenEmote.set(id, meta.emoteAt);
            buddy.emote = meta.emote;
            setTimeout(
              () =>
                setOthers((list) =>
                  list.map((b) => (b.id === id && b.emote === meta.emote ? { ...b, emote: undefined } : b)),
                ),
              EMOTE_MS,
            );
          }
          return [buddy];
        }),
      );
    }

    channel
      .on('presence', { event: 'sync' }, () => {
        sync();
      })
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'town_chat', filter: `room=eq.${room}` },
        (payload) => {
          const row = payload.new as { id: number; sender_id: string; phrase_id: number };
          const text = phrases?.get(row.phrase_id);
          if (!text || row.sender_id === player.id || blockedRef.current.has(row.sender_id)) return;
          flash(row.sender_id, { say: text, sayId: String(row.id) }, BUBBLE_MS);
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') channel.track({ ...me.current, avatar });
      });

    return () => {
      cancelled = true;
      channelRef.current = null;
      db.removeChannel(channel);
    };
    // The avatar is sent with each move, so it doesn't need to restart the channel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, player?.id, room, backend, flash]);

  // Demo mode: pretend neighbors wander and chat. -------------------------------------------
  useEffect(() => {
    if (!demo) return;
    const crowd = DEMO_NEIGHBORS.filter((n) => !blockedRef.current.has(n.id)).slice(0, 3);
    setOthers(
      crowd.map((n, i) => ({
        id: n.id,
        name: n.username,
        avatar: n.avatar as Avatar,
        x: 140 + i * 180,
        y: 250 + (i % 2) * 50,
        demo: true,
      })),
    );
    const timers = crowd.map((n) =>
      setInterval(
        () => {
          const roll = Math.random();
          if (roll < 0.55) {
            setOthers((list) =>
              list.map((b) =>
                b.id === n.id
                  ? { ...b, x: clampX(b.x + (Math.random() - 0.5) * 260), y: clampY(b.y + (Math.random() - 0.5) * 90) }
                  : b,
              ),
            );
          } else if (roll < 0.8) {
            flash(n.id, { say: CHAT_PHRASES[Math.floor(Math.random() * CHAT_PHRASES.length)] }, BUBBLE_MS);
          } else {
            flash(n.id, { emote: EMOTE_IDS[Math.floor(Math.random() * EMOTE_IDS.length)] }, EMOTE_MS);
          }
        },
        3500 + Math.random() * 3000,
      ),
    );
    return () => timers.forEach(clearInterval);
  }, [demo, room, flash]);

  const lastTrack = useRef(0);
  const moveTo = useCallback(
    (x: number, y: number) => {
      me.current = { ...me.current, x: clampX(x), y: clampY(y) };
      const now = Date.now();
      if (now - lastTrack.current < 150) return;
      lastTrack.current = now;
      channelRef.current?.track({ ...me.current, avatar });
    },
    [avatar],
  );

  const say = useCallback(
    async (text: string) => {
      if (!(CHAT_PHRASES as readonly string[]).includes(text)) return 'That phrase is not on the list.';
      if (demo || !supabase) return null;
      const { error } = await supabase.rpc('say_in_town', { p_room: room, p_text: text });
      return error?.message ?? null;
    },
    [demo, room],
  );

  const emote = useCallback(
    (id: EmoteId) => {
      me.current = { ...me.current, emote: id, emoteAt: Date.now() };
      channelRef.current?.track({ ...me.current, avatar });
    },
    [avatar],
  );

  // Anyone you block disappears straight away.
  const visible = useMemo(() => others.filter((b) => !blockedIds.has(b.id)), [others, blockedIds]);

  return { others: visible, moveTo, say, emote };
}
