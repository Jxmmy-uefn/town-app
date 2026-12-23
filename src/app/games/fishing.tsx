import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { avatarLook } from '@/art/avatar-look';
import { buddySvg } from '@/art/buddy';
import { Ctx, D, L, shine, st, svgDoc } from '@/art/kit';
import { GlassWindow, GlossButton } from '@/components/aero';
import { GameOver } from '@/components/game-over';
import {
  CATCHES,
  LINES,
  ROUND_SECONDS,
  SCENE_W,
  WATER_TOP,
  cast,
  startRound,
  step,
  type Catch,
  type Round,
} from '@/games/fishing-logic';
import { useGameFeedback, type BuzzKind, type SoundName } from '@/lib/game-feedback';
import { useGame } from '@/lib/game-store';
import { useFinishGame } from '@/lib/use-finish-game';

const W = SCENE_W;
const H = 360;
const ROD_X = 70;
const ROD_Y = 70;

function lagoonSvg() {
  const c = new Ctx('fl');
  c.defs.push(
    `<linearGradient id="${c.id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fb4ff"/><stop offset="1" stop-color="#c8f4ff"/></linearGradient>`,
    `<linearGradient id="${c.id}sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3fd6e6"/><stop offset=".5" stop-color="#1a9fd0"/><stop offset="1" stop-color="#0d5f9e"/></linearGradient>`,
  );
  let g = `<rect width="${W}" height="${H}" fill="url(#${c.id}sky)"/>`;
  g += `<circle cx="560" cy="44" r="26" fill="#fffbe0"/><circle cx="560" cy="44" r="44" fill="#ffffff" opacity=".25"/>`;
  g += `<ellipse cx="200" cy="50" rx="50" ry="14" fill="#ffffff" opacity=".85"/><ellipse cx="400" cy="70" rx="38" ry="10" fill="#ffffff" opacity=".7"/>`;
  g += `<rect y="${WATER_TOP}" width="${W}" height="${H - WATER_TOP}" fill="url(#${c.id}sea)"/>`;
  g += `<path d="M0 ${WATER_TOP} Q40 ${WATER_TOP - 6} 80 ${WATER_TOP} T160 ${WATER_TOP} T240 ${WATER_TOP} T320 ${WATER_TOP} T400 ${WATER_TOP} T480 ${WATER_TOP} T560 ${WATER_TOP} T640 ${WATER_TOP}" stroke="#ffffff" stroke-width="3" fill="none" opacity=".8"/>`;
  g += `<path d="M0 ${H} V${H - 20} Q120 ${H - 34} 260 ${H - 20} T520 ${H - 22} T640 ${H - 18} V${H} Z" fill="${c.P('#f4d58a')}"/>`;
  for (let i = 0; i < 14; i++) {
    const x = (i * 97) % W, y = WATER_TOP + 40 + ((i * 53) % 160);
    g += `<circle cx="${x}" cy="${y}" r="${2 + (i % 4)}" fill="#ffffff" opacity=".35"/>`;
  }
  // Seaweed and the pier the buddy stands on.
  for (const x of [120, 300, 470, 590]) g += `<path d="M${x} ${H - 20} q-10 -30 0 -60 q10 -30 0 -50" stroke="#2fae4f" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>`;
  g += `<rect x="0" y="${ROD_Y + 30}" width="120" height="12" rx="4" fill="${c.P('#b07a45')}"${st}/>`;
  g += `<rect x="20" y="${ROD_Y + 42}" width="10" height="${WATER_TOP - ROD_Y}" fill="#8a5a30"/><rect x="90" y="${ROD_Y + 42}" width="10" height="${WATER_TOP - ROD_Y}" fill="#8a5a30"/>`;
  g += shine(320, WATER_TOP + 30, 260, 8, 0.25);
  return svgDoc(`0 0 ${W} ${H}`, c, g);
}

const FISH_COLOR: Record<Catch, string> = { minnow: '#9fd8ff', tropical: '#ff7a1f', big: '#9b5de5', golden: '#ffd23f', boot: '#7a5a3a', jelly: '#ff5fa2' };

function catchSvg(kind: Catch): string {
  const c = new Ctx('fc');
  const col = FISH_COLOR[kind];
  let g: string;
  if (kind === 'boot') {
    g = `<path d="M14 6 H28 V26 H38 Q42 26 42 32 V36 H10 V26 Z" fill="${c.P(col)}"${st}/><path d="M14 10 H28" stroke="#ffffff" stroke-width="2" opacity=".5"/>`;
  } else if (kind === 'jelly') {
    g = `<path d="M8 22 Q8 4 24 4 Q40 4 40 22 Z" fill="${c.R(col)}"${st}/>` +
      [12, 19, 26, 33].map((x) => `<path d="M${x} 22 q-3 6 0 10 q3 4 0 8" stroke="${D(col, 0.2)}" stroke-width="2" fill="none"/>`).join('') +
      `<circle cx="18" cy="15" r="2" fill="#1a1a40"/><circle cx="30" cy="15" r="2" fill="#1a1a40"/>${shine(18, 9, 7, 3, 0.7)}`;
  } else {
    g = `<path d="M38 20 L48 10 V30 Z" fill="${c.P(D(col, 0.1))}"${st}/><ellipse cx="24" cy="20" rx="17" ry="12" fill="${c.R(col)}"${st}/>` +
      `<circle cx="14" cy="17" r="3.4" fill="#ffffff"/><circle cx="13.3" cy="17" r="2" fill="#1a1a40"/>${shine(22, 13, 10, 3.5, 0.7)}`;
    if (kind === 'tropical') g += `<path d="M26 9 V31 M32 11 V29" stroke="#ffffff" stroke-width="3" opacity=".8"/>`;
    if (kind === 'golden') g += `<path d="M24 4 l1.5 3 3 .5 -2.2 2 .6 3 -2.9 -1.5 -2.9 1.5 .6 -3 -2.2 -2 3 -.5 Z" fill="#ffffff"/>`;
    if (kind === 'big') g += `<path d="M20 30 Q24 34 28 30" stroke="${L(col, 0.4)}" stroke-width="2" fill="none"/>`;
  }
  return svgDoc('0 0 50 40', c, g);
}

const CATCH_FEEDBACK: Record<Catch, [SoundName, BuzzKind]> = {
  minnow: ['catch', 'tap'],
  tropical: ['catch', 'tap'],
  big: ['catch', 'tap'],
  golden: ['golden', 'good'],
  boot: ['beep', 'bump'],
  jelly: ['rock', 'bad'],
};

const CATCH_ART = Object.fromEntries((Object.keys(CATCHES) as Catch[]).map((k) => [k, catchSvg(k)])) as Record<Catch, string>;

function hookSvg() {
  const c = new Ctx('hk');
  return svgDoc('0 0 20 28', c, `<circle cx="10" cy="6" r="5.5" fill="${c.R('#ff3b3b')}"${st}/><path d="M10 11 V20 Q10 25 6 24 Q3 23 4 19" stroke="#8aa0b8" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
}

export default function FishingScreen() {
  const { avatar } = useGame();
  const screen = useWindowDimensions();
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const { width, height } = box ?? screen;
  const [round, setRound] = useState<Round>(() => startRound(Math.random));
  const [phase, setPhase] = useState<'ready' | 'fishing' | 'over'>('ready');
  const { finish, reset, payout, error, bestBefore } = useFinishGame('fishing');
  const { play, buzz } = useGameFeedback(false);
  const roundRef = useRef(round);
  useEffect(() => {
    roundRef.current = round;
  }, [round]);
  const lastCatch = useRef<Round['last']>(null);

  const bg = useMemo(() => lagoonSvg(), []);
  const hook = useMemo(() => hookSvg(), []);
  const look = useMemo(() => avatarLook(avatar), [avatar]);
  const reeling = round.hook.state === 'reel' && round.hook.caught;
  const face = round.last?.kind === 'jelly' ? 'dizzy' : round.last?.kind === 'golden' ? 'star' : reeling ? 'wow' : 'happy';
  const buddy = useMemo(() => buddySvg(look, { pose: reeling ? 'cheer' : 'hips', face }), [look, reeling, face]);

  useEffect(() => {
    if (phase !== 'fishing') return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const next = step(roundRef.current, dt, Math.random);
      if (next.last && next.last !== lastCatch.current) {
        lastCatch.current = next.last;
        const [sound, feel] = CATCH_FEEDBACK[next.last.kind];
        play(sound);
        buzz(feel);
      }
      roundRef.current = next;
      setRound(next);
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
    lastCatch.current = null;
    const fresh = startRound(Math.random);
    roundRef.current = fresh;
    setRound(fresh);
    setPhase('fishing');
    play('go');
  }, [play, reset]);

  const k = Math.min(width / W, height / H);
  const sceneW = W * k;
  const sceneH = H * k;
  const h = round.hook;
  const lineD = `M${ROD_X + 40} ${ROD_Y - 10} Q${(ROD_X + 40 + h.x) / 2} ${ROD_Y - 30} ${h.x} ${h.y}`;
  const last = round.last;

  return (
    <View style={styles.fill} onLayout={(e) => setBox(e.nativeEvent.layout)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Drop the hook"
        disabled={phase !== 'fishing'}
        onPress={() => {
          const next = cast(roundRef.current);
          roundRef.current = next;
          setRound(next);
        }}
        style={[styles.scene, { width: sceneW, height: sceneH }]}>
        <SvgXml xml={bg} width="100%" height="100%" />
        {round.fish.map((f) => {
          const r = CATCHES[f.kind].r * 1.6;
          return (
            <View key={f.id} style={{ position: 'absolute', left: (f.x - r) * k, top: (f.y - r * 0.8) * k, width: r * 2 * k, height: r * 1.6 * k, transform: [{ scaleX: f.dir === 1 ? -1 : 1 }] }}>
              <SvgXml xml={CATCH_ART[f.kind]} width="100%" height="100%" />
            </View>
          );
        })}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <SvgXml xml={`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><path d="M${ROD_X - 10} ${ROD_Y + 20} L${ROD_X + 40} ${ROD_Y - 10}" stroke="#7a4a20" stroke-width="5" stroke-linecap="round"/><path d="${lineD}" stroke="#ffffff" stroke-width="1.5" fill="none"/></svg>`} width="100%" height="100%" />
        </View>
        <View style={{ position: 'absolute', left: (h.x - 10) * k, top: (h.y - 6) * k, width: 20 * k, height: 28 * k }} pointerEvents="none">
          <SvgXml xml={hook} width="100%" height="100%" />
        </View>
        {h.caught && (
          <View style={{ position: 'absolute', left: (h.x - 20) * k, top: (h.y + 12) * k, width: 40 * k, height: 32 * k, transform: [{ rotate: '-80deg' }] }} pointerEvents="none">
            <SvgXml xml={CATCH_ART[h.caught.kind]} width="100%" height="100%" />
          </View>
        )}
        <View style={{ position: 'absolute', left: (ROD_X - 40) * k, top: (ROD_Y - 50) * k, width: 52 * k, height: 80 * k }} pointerEvents="none">
          <SvgXml xml={buddy} width="100%" height="100%" />
        </View>
        <View style={styles.hud} pointerEvents="none">
          <Text style={styles.hudText}>Score {round.score}</Text>
          <Text style={styles.hudText}>Streak {round.streak}</Text>
          <Text style={styles.hudText}>Lines {'●'.repeat(Math.max(0, round.lines))}{'○'.repeat(LINES - Math.max(0, round.lines))}</Text>
          <Text style={styles.hudText}>⏱ {Math.max(0, Math.ceil(ROUND_SECONDS - round.t))}s</Text>
        </View>
        {last && phase === 'fishing' && (
          <Text style={styles.flash} pointerEvents="none">
            {last.kind === 'jelly' ? 'Zap! A jellyfish snapped your line.' : last.kind === 'boot' ? 'Just an old boot…' : `${CATCHES[last.kind].name}! +${last.points}`}
          </Text>
        )}
      </Pressable>
      {phase === 'ready' && (
        <View style={styles.overlay}>
          <GlassWindow title="Bubble Fishing" style={styles.win}>
            <Text style={styles.how}>
              Your hook swings over the lagoon. Tap anywhere to drop it. Fish give points, and catching fish in a row adds a streak bonus. Golden fish are rare and worth a lot. Old boots end your streak, and jellyfish snap one of your 3 lines.
            </Text>
            <GlossButton label="Start fishing" color="teal" onPress={begin} />
          </GlassWindow>
        </View>
      )}
      {phase === 'over' && (
        <View style={styles.overlay}>
          <View style={styles.win}>
            <GameOver score={round.score} best={bestBefore} payout={payout} error={error} onPlayAgain={begin} backLabel="Back to the beach" />
          </View>
        </View>
      )}
    </View>
  );
}




const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#1a9fd0', alignItems: 'center', justifyContent: 'center' },
  scene: { overflow: 'hidden', borderRadius: 12 },
  hud: { position: 'absolute', top: 8, left: 140, right: 10, flexDirection: 'row', justifyContent: 'space-between' },
  hudText: { color: '#ffffff', fontWeight: 800, fontSize: 15, textShadowColor: '#0d3b66', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  flash: { position: 'absolute', top: 40, alignSelf: 'center', color: '#ffffff', fontWeight: 800, fontSize: 17, textShadowColor: '#0d3b66', textShadowRadius: 3 },
  overlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00143240' },
  win: { width: 460, maxWidth: '92%' },
  how: { color: '#14304d', fontSize: 15 },
});
