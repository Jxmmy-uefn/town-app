import { useRouter, useSitemap, type Href, type SitemapType } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

import { avatarLook } from '@/art/avatar-look';
import type { BuddyLook } from '@/art/buddy';
import { FLAVORS, flavorFor, type TimeOfDay } from '@/art/flavors';
import { roomSvg } from '@/art/town-art';
import { ActorView, type ActorHooks } from '@/components/town/actor-view';
import { Balloon, ChatMenu, EmoteMenu, PlaceWindow, StartMenu, TASKBAR_H, Taskbar, type StartItem } from '@/components/town/town-ui';
import type { EmoteId } from '@/constants/chat-phrases';
import { ResidentCard } from '@/components/resident-card';
import { useTimeOfDay } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { useSocial } from '@/lib/social';
import { dayKey } from '@/lib/daily-logic';
import { useGame } from '@/lib/game-store';
import { currentParty } from '@/lib/party-logic';
import { dailyLine, resident } from '@/lib/resident-logic';
import { useTownLife } from '@/lib/town-life';
import { TownEngine, type ActorKind, type Frame, type Visual } from '@/town/engine';
import { CHAT_FACE } from '@/town/moves';
import { useTownPresenceBridge } from '@/town/presence-bridge';
import { BASE, PLACES, ROOMS, SCENE_H, SCENE_W, depthScale, entryPoint, hitTest, roomOfPlace, type RoomId } from '@/town/rooms';
import { EXTRA_LOOKS, RESIDENT_LOOKS } from '@/town/townsfolk';

type ActorInfo = { id: string; name: string; kind: ActorKind; look: BuddyLook; frame: Frame; visual: Visual };

const TIME_CYCLE: (TimeOfDay | 'auto')[] = ['auto', 'sunrise', 'day', 'sunset', 'night'];

/** Checks whether a screen exists in this build, so buttons for later updates stay greyed out. */
function useRouteExists() {
  const sitemap = useSitemap();
  const known = useMemo(() => {
    const set = new Set<string>();
    const walk = (node: SitemapType) => {
      const href = typeof node.href === 'string' ? node.href : (node.href as { pathname?: string }).pathname;
      if (href) set.add(href);
      node.children.forEach(walk);
    };
    if (sitemap) walk(sitemap);
    return set;
  }, [sitemap]);
  return useCallback(
    (href: string) => known.size === 0 || known.has(href) || known.has(href.replace(/\/[^/]+$/, '/[id]')),
    [known],
  );
}

function clockText(d: Date) {
  return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export default function TownScreen() {
  const router = useRouter();
  const routeExists = useRouteExists();
  const { player } = useAuth();
  const { alerts, isStaff } = useSocial();
  const { coins, avatar } = useGame();
  const life = useTownLife();
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const realTime = useTimeOfDay();
  const [timeOverride, setTimeOverride] = useState<TimeOfDay | 'auto'>('auto');
  const time = timeOverride === 'auto' ? realTime : timeOverride;

  const [room, setRoom] = useState<RoomId>('square');
  const [actors, setActors] = useState<ActorInfo[]>([]);
  const [order, setOrder] = useState<string[]>([]);
  const [menu, setMenu] = useState<'start' | 'chat' | 'emotes' | null>(null);
  const [placeOpen, setPlaceOpen] = useState<string | null>(null);
  const [residentOpen, setResidentOpen] = useState<string | null>(null);
  const [tip, setTip] = useState<{ title: string; body: string } | null>({
    title: 'Welcome to Town Square',
    body: 'Tap the ground to walk. Tap a building to go inside, and the signs at the edges to walk to the next area.',
  });
  const [clock, setClock] = useState(() => clockText(new Date()));
  const presence = useTownPresenceBridge(room);
  const presenceRef = useRef(presence);
  useEffect(() => {
    presenceRef.current = presence;
  }, [presence]);

  useEffect(() => {
    const id = setInterval(() => setClock(clockText(new Date())), 20_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!tip) return;
    const id = setTimeout(() => setTip(null), 6000);
    return () => clearTimeout(id);
  }, [tip]);

  // Scene layout: fit the area's height above the taskbar. On wide phones you see
  // a little past its edges; on narrow screens it fits the width instead.
  const stageH = Math.max(1, H - TASKBAR_H);
  const k = Math.min(stageH / SCENE_H, Math.max(W / SCENE_W, (stageH / SCENE_H) * 0.82));
  const offX = (W - SCENE_W * k) / 2;
  const offY = stageH - SCENE_H * k;
  const viewX = -offX / k;
  const viewW = W / k;

  // The engine and the actor views it drives.
  const [hooks] = useState(() => new Map<string, ActorHooks>());
  const [engine] = useState(
    () =>
      new TownEngine({
        visual: (id, v) => hooks.get(id)?.onVisual(v),
        particle: (id, p) => hooks.get(id)?.onParticle(p),
      }),
  );
  useEffect(() => {
    engine.setMyName(player?.username ?? 'You');
  }, [engine, player?.username]);
  const register = useCallback((id: string, h: ActorHooks | null) => {
    if (h) hooks.set(id, h);
    else hooks.delete(id);
  }, [hooks]);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((on) => (engine.reduceMotion = on)).catch(() => {});
  }, [engine]);

  useEffect(() => {
    engine.setBusy(!!placeOpen || !!residentOpen);
  }, [engine, placeOpen, residentOpen]);

  const myLook = useMemo(() => avatarLook(avatar), [avatar]);
  useEffect(() => {
    engine.setBaseFace('me', myLook.face ?? 'happy');
  }, [engine, myLook.face]);

  // Fill a room with buddies.
  const fade = useSharedValue(1);
  const buildRoom = useCallback(
    (id: RoomId, spawn: { x: number; y: number; tx: number }) => {
      engine.clear();
      const r = ROOMS[id];
      const list: ActorInfo[] = [];
      const add = (aid: string, name: string, kind: ActorKind, look: BuddyLook, x: number, y: number) => {
        const a = engine.add(aid, name, kind, x, y, look.face ?? 'happy');
        list.push({ id: aid, name, kind, look, frame: { x, y, lift: 0, sx: 1, sy: 1, rot: 0, dx: 0, piv: 0, face: 1 }, visual: a.visual });
        return a;
      };
      r.residents.forEach((s) => {
        const info = resident(s.residentId);
        if (info) add(`r:${s.residentId}`, info.name, 'npc', RESIDENT_LOOKS[s.residentId] ?? { body: info.color }, s.x, s.y);
      });
      r.extras.forEach((e, i) => add(`x:${i}`, e.name, 'npc', EXTRA_LOOKS[e.look % EXTRA_LOOKS.length], e.x, e.y));
      const me = add('me', player?.username ?? 'You', 'me', myLook, spawn.x, spawn.y);
      engine.walkTo(me, spawn.tx, spawn.y);
      setActors(list);
      setRoom(id);
      presenceRef.current.moveTo(spawn.tx, spawn.y);
    },
    // myLook is read fresh through the actors list; rebuilding rooms on outfit changes isn't needed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [engine, player?.username],
  );

  useEffect(() => {
    // The engine lives outside React, so the first room is built once it exists.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    buildRoom('square', entryPoint(null, 318));
  }, [buildRoom]);

  const go = useCallback(
    (to: RoomId, from: 'left' | 'right' | null) => {
      engine.setBusy(true);
      fade.set(withTiming(0, { duration: 260 }));
      setTimeout(() => {
        const y = engine.me?.y ?? 318;
        buildRoom(to, entryPoint(from, from ? y : 318));
        engine.setBusy(false);
        fade.set(withTiming(1, { duration: 260 }));
        setTip({ title: ROOMS[to].name, body: ROOMS[to].blurb });
        if (to === 'summit') life.record('visit:summit');
      }, 280);
    },
    [buildRoom, engine, fade, life],
  );

  // Other players from presence.
  const seen = useRef(new Map<string, { say?: string; emote?: string }>());
  useEffect(() => {
    const present = new Set<string>();
    let changed = false;
    for (const o of presence.others) {
      const id = `p:${o.id}`;
      present.add(id);
      let a = engine.actors.get(id);
      if (!a) {
        a = engine.add(id, o.name, 'player', o.x, o.y, o.avatar.face ?? 'happy');
        changed = true;
      } else engine.walkTo(a, o.x, o.y);
      const last = seen.current.get(id) ?? {};
      if (o.say && o.say !== last.say) engine.say(a, o.say);
      if (o.emote && o.emote !== last.emote) {
        if (o.emote === 'wave') engine.wave(a);
        else engine.feel(a, o.emote);
      }
      seen.current.set(id, { say: o.say, emote: o.emote });
    }
    for (const id of [...engine.actors.keys()]) {
      if (id.startsWith('p:') && !present.has(id)) {
        engine.remove(id);
        changed = true;
      }
    }
    if (changed) {
      // Presence is an outside system: mirror who is here into the actor list.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActors((list) => {
        const keep = list.filter((a) => !a.id.startsWith('p:') || present.has(a.id));
        const have = new Set(keep.map((a) => a.id));
        for (const o of presence.others) {
          const id = `p:${o.id}`;
          const a = engine.actors.get(id);
          if (!have.has(id) && a) keep.push({ id, name: o.name, kind: 'player', look: avatarLook(o.avatar), frame: { x: o.x, y: o.y, lift: 0, sx: 1, sy: 1, rot: 0, dx: 0, piv: 0, face: 1 }, visual: a.visual });
        }
        return keep;
      });
    }
  }, [engine, presence.others]);

  // The frame loop.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let n = 0;
    let lastOrder = '';
    const tick = (t: number) => {
      const frames = engine.step((t - last) / 1000, t);
      last = t;
      frames.forEach((f, id) => {
        const h = hooks.get(id);
        if (h) h.frame.value = f;
      });
      if (++n % 8 === 0) {
        const ids = [...frames.entries()].sort((a, b) => a[1].y - b[1].y).map(([id]) => id);
        const key = ids.join('|');
        if (key !== lastOrder) {
          lastOrder = key;
          setOrder(ids);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engine, hooks]);

  const closeAll = () => setMenu(null);

  const openRoute = useCallback(
    (href: string) => {
      setPlaceOpen(null);
      setResidentOpen(null);
      setMenu(null);
      router.push(href as Href);
    },
    [router],
  );

  function onTap(px: number, py: number) {
    if (menu) return setMenu(null);
    if (engine.busy) return;
    const me = engine.me;
    if (!me) return;
    const x = (px - offX) / k;
    const y = (py - offY) / k;
    const who = engine.actorAt(x, y, depthScale);
    if (who?.kind === 'me') return engine.jump(me);
    if (who) {
      engine.walkTo(me, who.x + (me.x < who.x ? -60 : 60), who.y, () => {
        me.face = who.x < me.x ? -1 : 1;
        if (who.kind === 'player') {
          const pid = who.id.slice(2);
          if (routeExists(`/player/${pid}`)) openRoute(`/player/${pid}`);
          else {
            engine.wave(me);
            presence.emote('wave');
          }
          return;
        }
        engine.say(me, 'Hi!');
        presence.say('Hi!').catch(() => {});
        if (who.id.startsWith('r:')) {
          const r = resident(who.id.slice(2));
          if (r) {
            who.face = me.x < who.x ? -1 : 1;
            engine.say(who, dailyLine(r, dayKey()), 3200);
            setTimeout(() => setResidentOpen(r.id), 700);
          }
        } else engine.react('say', 'Hi!');
      });
      presence.moveTo(who.x + (me.x < who.x ? -60 : 60), who.y);
      return;
    }
    const hit = hitTest(ROOMS[room], x, y);
    if (hit.kind === 'door') {
      const b = hit.building;
      engine.walkTo(me, b.x, BASE + 16, () => setPlaceOpen(b.place));
      presence.moveTo(b.x, BASE + 16);
    } else if (hit.kind === 'exit') {
      const to = ROOMS[room][hit.side];
      if (!to) return;
      engine.walkTo(me, hit.side === 'left' ? 30 : 610, me.y, () => go(to, hit.side));
    } else {
      engine.walkTo(me, hit.x, hit.y);
      presence.moveTo(hit.x, hit.y);
    }
  }

  const sayPhrase = (text: string) => {
    const me = engine.me;
    setMenu(null);
    if (!me) return;
    engine.say(me, text);
    const f = CHAT_FACE[text];
    if (f) engine.setFace(me, f, 1800);
    engine.react('say', text);
    presence.say(text).then((err) => {
      if (err) setTip({ title: "Your message wasn't sent", body: err });
    });
  };
  const emote = (id: EmoteId) => {
    const me = engine.me;
    setMenu(null);
    if (!me) return;
    engine.feel(me, id);
    engine.react('feel', id);
    presence.emote(id);
  };
  const wave = () => {
    const me = engine.me;
    setMenu(null);
    if (!me) return;
    engine.wave(me, 1400);
    engine.react('wave');
    presence.emote('wave');
  };

  const travel = (to: RoomId) => {
    setMenu(null);
    if (to !== room) go(to, null);
  };

  const party = currentParty();
  const choresDone = life.chores.filter((c) => c.claimed).length;
  const startItems: StartItem[] = [
    { label: 'Today in Town', sub: `${life.gumballReady ? 'Free gumball ready! · ' : ''}Chores ${choresDone}/${life.chores.length}`, onPress: () => openRoute('/daily') },
    ...(party ? [{ label: `🎉 ${party.name}`, sub: 'Pick up your free party gift', onPress: () => openRoute('/party') }] : []),
    { label: 'Your Look', sub: 'Colors, face and clothes', onPress: () => openRoute('/avatar') },
    { label: 'Sticker Book', onPress: () => openRoute('/stickers') },
    { label: life.bloop ? `Your Bloop: ${life.bloop.name}` : 'Adopt a Bloop', onPress: () => openRoute('/bloop') },
    { label: 'Town Mystery', onPress: () => openRoute('/mystery') },
    ...(
      [
        ['/friends', 'Friends', alerts.requests ? `${alerts.requests} new friend request${alerts.requests === 1 ? '' : 's'}` : 'Chat and see who is online'],
        ['/mailbox', 'Mailbox', alerts.postcards ? `${alerts.postcards} new postcard${alerts.postcards === 1 ? '' : 's'}` : undefined],
        ['/duel', 'Games with Friends', alerts.games ? `${alerts.games} waiting for you` : 'Score races'],
        ['/room-of-the-month', 'Room of the Month', undefined],
        ['/settings', 'Settings & Safety', 'Room privacy, blocks, account'],
        ['/rules', 'Town Rules', undefined],
        ...(isStaff ? ([['/mod', 'Moderator Desk', undefined]] as const) : []),
      ] as const
    )
      .filter(([h]) => routeExists(h))
      .map(([h, label, sub]) => ({ label, sub, onPress: () => openRoute(h) })),
    {
      label: `Time of day: ${timeOverride === 'auto' ? 'Use my clock' : timeOverride}`,
      sub: 'Tap to preview other times',
      onPress: () => setTimeOverride((t) => TIME_CYCLE[(TIME_CYCLE.indexOf(t) + 1) % TIME_CYCLE.length]),
    },
  ];

  const flavor = flavorFor(time, room);
  const bg = useMemo(() => roomSvg(room, flavor, viewX, viewW), [room, flavor, viewX, viewW]);
  const fadeStyle = useAnimatedStyle(() => ({ opacity: fade.value }));
  const byId = useMemo(() => new Map(actors.map((a) => [a.id, a])), [actors]);
  const drawOrder = order.filter((id) => byId.has(id));
  for (const a of actors) if (!drawOrder.includes(a.id)) drawOrder.push(a.id);

  const place = placeOpen ? PLACES[placeOpen] : null;
  const res = residentOpen ? resident(residentOpen) : null;
  const menuLeft = 6 + insets.left;

  return (
    <View style={styles.fill}>
      <StatusBar hidden />
      <View style={[styles.stage, { height: stageH, backgroundColor: FLAVORS[flavor].sky[0] }]}>
        <Animated.View style={[StyleSheet.absoluteFill, fadeStyle]}>
          <View style={{ position: 'absolute', left: 0, top: offY, width: W, height: SCENE_H * k }}>
            <SvgXml xml={bg} width="100%" height="100%" />
          </View>
          <View style={{ position: 'absolute', left: offX, top: offY, width: SCENE_W * k, height: SCENE_H * k }}>
            {drawOrder.map((id) => {
              const a = byId.get(id)!;
              return (
                <ActorView
                  key={id}
                  id={id}
                  name={a.name}
                  isMe={a.kind === 'me'}
                  look={a.kind === 'me' ? myLook : a.look}
                  k={k}
                  initial={a.frame}
                  initialVisual={a.visual}
                  register={register}
                />
              );
            })}
          </View>
        </Animated.View>
        <View
          style={StyleSheet.absoluteFill}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={`${ROOMS[room].name}. Tap to walk. Use the start menu to travel.`}
          onStartShouldSetResponder={() => true}
          onResponderRelease={(e) => onTap(e.nativeEvent.locationX, e.nativeEvent.locationY)}
        />
        <View style={[styles.chip, { left: 10 + insets.left }]} pointerEvents="none">
          <Text style={styles.chipText}>{ROOMS[room].name}</Text>
        </View>
        {party && (
          <Pressable accessibilityRole="button" onPress={() => openRoute('/party')} style={[styles.party, { backgroundColor: party.accent, right: 10 + insets.right }]}>
            <Text style={styles.partyText}>🎉 {party.name} is on! Free gift</Text>
          </Pressable>
        )}
      </View>

      {tip && <Balloon title={tip.title} body={tip.body} onClose={() => setTip(null)} right={8 + insets.right} />}
      {menu === 'chat' && <ChatMenu onSay={sayPhrase} left={menuLeft + 40} />}
      {menu === 'emotes' && <EmoteMenu onPick={emote} left={menuLeft + 40} />}
      {menu === 'start' && <StartMenu items={startItems} here={room} onTravel={travel} left={menuLeft} />}

      {place && placeOpen && (
        <PlaceWindow
          title={place.name}
          text={place.text}
          actions={place.actions.map((a) => ({ label: a.label, onPress: routeExists(a.href) ? () => openRoute(a.href) : undefined }))}
          onClose={() => {
            setPlaceOpen(null);
            const me = engine.me;
            if (me) engine.walkTo(me, me.x, BASE + 44);
          }}
        />
      )}
      {res && (
        <PlaceWindow title={res.name} text={res.about} actions={[]} onClose={() => setResidentOpen(null)}>
          <ResidentCard place={res.place} />
        </PlaceWindow>
      )}

      <Taskbar
        badge={alerts.total}
        open={menu}
        onToggle={(m) => setMenu((cur) => (cur === m ? null : m))}
        onWave={wave}
        coins={coins}
        clock={clock}
        time={time}
        compact={W < 640}
        padLeft={insets.left}
        padRight={insets.right}
        food={<FoodChip food={life.food} onPress={() => openRoute('/snack-shack')} />}
      />
      {menu && <Pressable style={[styles.menuCatcher, { bottom: TASKBAR_H }]} onPress={closeAll} accessibilityLabel="Close menu" />}
    </View>
  );
}

function FoodChip({ food, onPress }: { food: number; onPress: () => void }) {
  const pct = Math.max(0, Math.min(100, food));
  const color = pct > 60 ? '#3dbb5c' : pct > 25 ? '#f2b84b' : '#e8735a';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Food ${Math.round(pct)} percent. Open the Snack Shack`} onPress={onPress} style={styles.food}>
      <Text style={styles.foodLabel}>Food</Text>
      <View style={styles.foodTrack}>
        <View style={[styles.foodFill, { width: `${pct}%`, backgroundColor: color }]} />
        <View style={styles.foodShine} />
      </View>
    </Pressable>
  );
}

// roomOfPlace is used by screens that send you back to a place's area.
void roomOfPlace;

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#0b2540' },
  stage: { overflow: 'hidden' },
  chip: { position: 'absolute', top: 10, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: '#001e4659', borderWidth: 1, borderColor: '#ffffff99' },
  chipText: { color: '#ffffff', fontSize: 14, fontWeight: 600, textShadowColor: '#00000066', textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } },
  party: { position: 'absolute', top: 10, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1, borderColor: '#ffffff' },
  partyText: { color: '#ffffff', fontWeight: 700, fontSize: 13, textShadowColor: '#00000066', textShadowRadius: 2, textShadowOffset: { width: 0, height: 1 } },
  menuCatcher: { position: 'absolute', left: 0, right: 0, top: 0, zIndex: 10 },
  food: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  foodLabel: { color: '#ffffff', fontSize: 11 },
  foodTrack: { width: 54, height: 10, borderRadius: 5, backgroundColor: '#ffffff33', overflow: 'hidden', borderWidth: 1, borderColor: '#ffffff66' },
  foodFill: { height: '100%' },
  foodShine: { position: 'absolute', left: 0, right: 0, top: 0, height: 4, backgroundColor: '#ffffff55' },
});
