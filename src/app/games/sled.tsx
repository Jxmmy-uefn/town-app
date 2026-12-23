import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { avatarLook } from '@/art/avatar-look';
import { buddySvg } from '@/art/buddy';
import { Ctx, shine, star, st, svgDoc } from '@/art/kit';
import { GlassWindow, GlossButton } from '@/components/aero';
import { GameOver } from '@/components/game-over';
import { HEARTS, RUN_SECONDS, SCENE_W, SLED_X, startSled, steer, stepSled, type Sled, type Thing } from '@/games/sled-logic';
import { useGameFeedback, type BuzzKind, type SoundName } from '@/lib/game-feedback';
import { useGame } from '@/lib/game-store';
import { useFinishGame } from '@/lib/use-finish-game';

const W = SCENE_W;
const H = 360;
/** Ground line of each lane, top to bottom. */
const LANE_Y = [210, 270, 330];

function slopeSvg() {
  const c = new Ctx('sl');
  c.defs.push(`<linearGradient id="${c.id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f9cf0"/><stop offset="1" stop-color="#dff4ff"/></linearGradient>`);
  let g = `<rect width="${W}" height="${H}" fill="url(#${c.id}sky)"/>`;
  g += `<path d="M-20 170 L120 40 L210 120 L320 20 L460 140 L560 70 L660 170 Z" fill="${c.P('#8fb4e0')}"/><path d="M90 68 L120 40 L150 66 L132 62 L120 74 Z M290 48 L320 20 L352 50 L334 46 L320 58 Z M538 90 L560 70 L584 92 L566 88 Z" fill="#ffffff"/>`;
  g += `<path d="M0 170 Q320 150 640 170 V360 H0 Z" fill="${c.P('#f4faff')}"/>`;
  for (const y of LANE_Y) g += `<path d="M0 ${y + 4} H${W}" stroke="#cfe6fb" stroke-width="3" stroke-dasharray="18 14"/>`;
  g += shine(320, 200, 260, 10, 0.3);
  return svgDoc(`0 0 ${W} ${H}`, c, g);
}

function thingSvg(kind: Thing) {
  const c = new Ctx('st');
  let g: string;
  if (kind === 'tree')
    g = `<rect x="22" y="48" width="8" height="12" fill="${c.P('#7a5230')}"/><path d="M4 50 L26 14 L48 50 Z" fill="${c.P('#1f9a4a')}"${st}/><path d="M10 34 L26 4 L42 34 Z" fill="${c.P('#2fae4f')}"${st}/><path d="M18 20 L26 4 L34 20 Q26 16 18 20 Z" fill="#ffffff"/>`;
  else if (kind === 'rock') g = `<path d="M6 58 Q4 36 20 30 Q30 22 42 32 Q52 40 48 58 Z" fill="${c.P('#a8b4c4')}"${st}/><path d="M14 36 Q24 28 34 32 Q26 34 14 40 Z" fill="#ffffff"/>`;
  else if (kind === 'flake')
    g = `<g transform="translate(26 34)" stroke="#2a9cff" stroke-width="3.4" stroke-linecap="round">${[0, 60, 120].map((a) => `<path d="M0 -16 V16 M-5 -11 L0 -6 L5 -11 M-5 11 L0 6 L5 11" transform="rotate(${a})"/>`).join('')}</g><circle cx="26" cy="34" r="20" fill="#bff0ff" opacity=".35"/>`;
  else g = `<path d="${star(26, 34, 18)}" fill="${c.P('#ffd23f')}" stroke="#c48a00"/>${shine(20, 26, 6, 3, 0.8)}`;
  return svgDoc('0 0 52 62', c, g);
}

const THING_ART = { tree: thingSvg('tree'), rock: thingSvg('rock'), flake: thingSvg('flake'), star: thingSvg('star') };
const FEEDBACK: Record<Thing, [SoundName, BuzzKind]> = { tree: ['rock', 'bad'], rock: ['rock', 'bad'], flake: ['catch', 'tap'], star: ['golden', 'good'] };

function sledSvg() {
  const c = new Ctx('sd');
  return svgDoc('0 0 90 30', c, `<path d="M6 22 H78 Q88 22 86 10" stroke="#8a97a8" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="6" y="8" width="70" height="11" rx="5" fill="${c.P('#ff3b4e')}"${st}/>${shine(30, 11, 18, 2, 0.6)}`);
}

export default function SledScreen() {
  const { avatar } = useGame();
  const screen = useWindowDimensions();
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const { width, height } = box ?? screen;
  const [run, setRun] = useState<Sled>(() => startSled());
  const [phase, setPhase] = useState<'ready' | 'sledding' | 'over'>('ready');
  const { finish, reset, payout, error, bestBefore } = useFinishGame('sled');
  const { play, buzz } = useGameFeedback(false);
  const runRef = useRef(run);
  const lastSeen = useRef<Sled['last']>(null);
  useEffect(() => {
    runRef.current = run;
  }, [run]);

  const bg = useMemo(() => slopeSvg(), []);
  const sled = useMemo(() => sledSvg(), []);
  const look = useMemo(() => avatarLook(avatar), [avatar]);
  const hurt = run.t < run.hurtUntil;
  const happy = run.last && run.last.points > 0 && run.t - run.last.at < 0.6;
  const buddy = useMemo(() => buddySvg(look, { pose: hurt ? 'droop' : happy ? 'cheer' : 'hips', face: hurt ? 'dizzy' : happy ? 'star' : 'grin' }), [look, hurt, happy]);

  useEffect(() => {
    if (phase !== 'sledding') return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const next = stepSled(runRef.current, dt, Math.random);
      if (next.last && next.last !== lastSeen.current) {
        lastSeen.current = next.last;
        const [sound, feel] = FEEDBACK[next.last.kind];
        play(sound);
        buzz(feel);
      }
      runRef.current = next;
      setRun(next);
      if (next.over) {
        setPhase('over');
        finish(next.score);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [buzz, finish, phase, play]);

  const begin = useCallback(() => {
    reset();
    lastSeen.current = null;
    const fresh = startSled();
    runRef.current = fresh;
    setRun(fresh);
    setPhase('sledding');
    play('go');
  }, [play, reset]);

  const move = (dir: -1 | 1) => {
    const next = steer(runRef.current, dir);
    runRef.current = next;
    setRun(next);
  };

  const k = Math.min(width / W, (height - 64) / H);
  const sceneW = W * k;
  const sceneH = H * k;
  const buddyH = 92 * k;
  const buddyW = (buddyH * 120) / 186;
  const sy = LANE_Y[run.lane];
  const bob = Math.sin(run.t * 14) * 2;

  return (
    <View style={styles.fill} onLayout={(e) => setBox(e.nativeEvent.layout)}>
      <View style={[styles.scene, { width: sceneW, height: sceneH }]}>
        <SvgXml xml={bg} width="100%" height="100%" />
        {run.things.map((o) => (
          <View key={o.id} pointerEvents="none" style={{ position: 'absolute', left: (o.x - 26) * k, top: (LANE_Y[o.lane] - 58) * k, width: 52 * k, height: 62 * k }}>
            <SvgXml xml={THING_ART[o.kind]} width="100%" height="100%" />
          </View>
        ))}
        <View pointerEvents="none" style={{ position: 'absolute', left: SLED_X * k - buddyW / 2 - 6 * k, top: (sy - 16 + bob) * k - buddyH, width: buddyW, height: buddyH, opacity: hurt && Math.floor(run.t * 10) % 2 ? 0.45 : 1 }}>
          <SvgXml xml={buddy} width="100%" height="100%" />
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', left: (SLED_X - 45) * k, top: (sy - 24 + bob) * k, width: 90 * k, height: 30 * k }}>
          <SvgXml xml={sled} width="100%" height="100%" />
        </View>
        {/* Tap the top or bottom half of the slope to change lanes. */}
        <Pressable accessibilityRole="button" accessibilityLabel="Steer up" disabled={phase !== 'sledding'} onPress={() => move(-1)} style={[styles.half, { top: 0 }]} />
        <Pressable accessibilityRole="button" accessibilityLabel="Steer down" disabled={phase !== 'sledding'} onPress={() => move(1)} style={[styles.half, { bottom: 0 }]} />
        <View style={styles.hud} pointerEvents="none">
          <Text style={styles.hudText}>Score {run.score}</Text>
          <Text style={styles.hudText}>{'♥'.repeat(Math.max(0, run.hearts))}{'♡'.repeat(HEARTS - Math.max(0, run.hearts))}</Text>
          <Text style={styles.hudText}>⏱ {Math.max(0, Math.ceil(RUN_SECONDS - run.t))}s</Text>
        </View>
      </View>
      <View style={styles.buttons}>
        <GlossButton label="▲ Up" color="blue" onPress={() => move(-1)} disabled={phase !== 'sledding'} style={styles.btn} />
        <GlossButton label="▼ Down" color="blue" onPress={() => move(1)} disabled={phase !== 'sledding'} style={styles.btn} />
      </View>
      {phase === 'ready' && (
        <View style={styles.overlay}>
          <GlassWindow title="Sled Run" style={styles.win}>
            <Text style={styles.how}>
              Race down the mountain! Tap the top or bottom of the slope, or the buttons, to switch lanes. Dodge trees and rocks, and grab snowflakes (10) and gold stars (50). Three bumps and you are out.
            </Text>
            <GlossButton label="Push off!" color="red" onPress={begin} />
          </GlassWindow>
        </View>
      )}
      {phase === 'over' && (
        <View style={styles.overlay}>
          <View style={styles.win}>
            <GameOver score={run.score} best={bestBefore} payout={payout} error={error} onPlayAgain={begin} backLabel="Back to the Mountain Top" />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#dff4ff', alignItems: 'center', justifyContent: 'center' },
  scene: { overflow: 'hidden', borderRadius: 12 },
  half: { position: 'absolute', left: 0, right: 0, height: '50%' },
  hud: { position: 'absolute', top: 8, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between' },
  hudText: { color: '#ffffff', fontWeight: 800, fontSize: 16, textShadowColor: '#0d3b66', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  buttons: { flexDirection: 'row', gap: 10, paddingHorizontal: 10, paddingVertical: 8, width: '100%' },
  btn: { flex: 1 },
  overlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00143240' },
  win: { width: 440, maxWidth: '92%' },
  how: { color: '#14304d', fontSize: 15 },
});
