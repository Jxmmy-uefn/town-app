import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { avatarLook } from '@/art/avatar-look';
import { buddySvg } from '@/art/buddy';
import { Ctx, D, shine, star, st, svgDoc } from '@/art/kit';
import { GlassWindow, GlossButton } from '@/components/aero';
import { GameOver } from '@/components/game-over';
import { useGame } from '@/lib/game-store';
import { useGameFeedback } from '@/lib/game-feedback';
import { useFinishGame } from '@/lib/use-finish-game';
import { MAX_BAILS, RUN_SECONDS, TRICKS, TRICK_NAMES, inAir, startRun, step, tapTrick, type Run, type Trick } from '@/games/skate-logic';

const W = 640;
const H = 360;
const CX = 320;
const CY = 40;
const R = 250;
const SWING = 1.18;

function pipeSvg() {
  const c = new Ctx('sk');
  let g = `<rect width="${W}" height="${H}" fill="url(#${c.id}sky)"/>`;
  g += `<circle cx="540" cy="60" r="50" fill="#ffffff" opacity=".5"/><circle cx="540" cy="60" r="20" fill="#fffbe0"/>`;
  g += `<path d="M0 150 C120 110 260 120 340 140 C440 110 560 110 640 130 V360 H0 Z" fill="${c.P('#a8e85a')}"/>`;
  // The half-pipe: a big glossy U.
  const a = SWING;
  const lx = CX - R * Math.sin(a), ly = CY + R * Math.cos(a);
  const rx = CX + R * Math.sin(a);
  g += `<path d="M${lx - 40} ${ly} H${lx} A${R} ${R} 0 0 0 ${rx} ${ly} H${rx + 40} V360 H${lx - 40} Z" fill="${c.P('#5ab8ff')}"${st}/>`;
  g += `<path d="M${lx} ${ly} A${R} ${R} 0 0 0 ${rx} ${ly}" stroke="#ffffff" stroke-width="5" fill="none" opacity=".8"/>`;
  for (let i = 1; i < 10; i++) g += `<path d="M${lx - 40 + i * ((rx - lx + 80) / 10)} 360 V${CY + R - 6}" stroke="${D('#5ab8ff', 0.15)}" stroke-width="1"/>`;
  g += `<path d="M${lx - 44} ${ly} H${lx + 2} M${rx - 2} ${ly} H${rx + 44}" stroke="#5a6b8c" stroke-width="6" stroke-linecap="round"/>`;
  g += `<text x="${CX}" y="${CY + R - 40}" text-anchor="middle" font-family="Verdana, sans-serif" font-size="30" font-style="italic" font-weight="700" fill="#ffffff" opacity=".85">RAD!</text>`;
  g += `<path d="${star(CX - 120, CY + R - 30, 10)}" fill="#ffd23f" opacity=".8"/><path d="${star(CX + 120, CY + R - 30, 10)}" fill="#ff5fa2" opacity=".8"/>`;
  g += shine(CX - 100, CY + R - 70, 60, 8, 0.4);
  c.defs.push(`<linearGradient id="${c.id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f9cf0"/><stop offset=".6" stop-color="#9fe0ff"/><stop offset="1" stop-color="#f0ffe0"/></linearGradient>`);
  return svgDoc(`0 0 ${W} ${H}`, c, g);
}

function boardSvg() {
  const c = new Ctx('bd');
  return svgDoc('0 0 80 24', c, `<path d="M4 8 Q40 16 76 8 L74 13 Q40 21 6 13 Z" fill="${c.P('#ff7a1f')}"${st}/><path d="${star(40, 12, 4)}" fill="#ffd23f"/><circle cx="20" cy="18" r="4" fill="${c.R('#ffd23f')}"/><circle cx="60" cy="18" r="4" fill="${c.R('#ffd23f')}"/>`);
}

const TRICK_COLOR: Record<Trick, string> = { kickflip: 'orange', grab: 'pink', spin: 'blue', handplant: 'green' };

export default function SkateScreen() {
  const { avatar } = useGame();
  const screen = useWindowDimensions();
  const [box, setBox] = useState<{ width: number; height: number } | null>(null);
  const { width, height } = box ?? screen;
  const [run, setRun] = useState<Run>(() => startRun());
  const [phase, setPhase] = useState<'ready' | 'riding' | 'over'>('ready');
  const [flash, setFlash] = useState<string | null>(null);
  const { finish, reset, payout, error, bestBefore } = useFinishGame('skate');
  const { play, buzz } = useGameFeedback(false);
  const runRef = useRef(run);
  useEffect(() => {
    runRef.current = run;
  }, [run]);

  const bg = useMemo(() => pipeSvg(), []);
  const board = useMemo(() => boardSvg(), []);
  const look = useMemo(() => avatarLook(avatar), [avatar]);
  const pose = run.doing === 'grab' || run.doing === 'handplant' ? 'cheer' : inAir(run) ? 'waveL' : 'hips';
  const face = run.result === 'bailed' ? 'dizzy' : run.doing ? 'star' : 'grin';
  const buddy = useMemo(() => buddySvg(look, { pose, face }), [look, pose, face]);

  useEffect(() => {
    if (phase !== 'riding') return;
    let raf = 0;
    let last = performance.now();
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      const next = step(runRef.current, dt, Math.random);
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
  }, [finish, phase]);

  const begin = useCallback(() => {
    reset();
    const fresh = startRun();
    runRef.current = fresh;
    setRun(fresh);
    setFlash(null);
    setPhase('riding');
    play('go');
  }, [play, reset]);

  function onTrick(t: Trick) {
    const res = tapTrick(runRef.current, t);
    if (res.outcome === 'ignored') return;
    const before = runRef.current.score;
    runRef.current = res.run;
    setRun(res.run);
    if (res.outcome === 'landed') {
      setFlash(`${TRICK_NAMES[t]}! +${res.run.score - before}`);
      play('combo');
      buzz('good');
    } else {
      setFlash('Bail!');
      play('rock');
      buzz('bad');
    }
    if (res.run.over) {
      setPhase('over');
      finish(res.run.score);
    }
  }

  // Fit the scene above the trick buttons.
  const k = Math.min(width / W, (height - 70) / H);
  const sceneW = W * k;
  const sceneH = H * k;

  // Where the buddy is on the pipe.
  const s = Math.sin(run.phase);
  const ang = s * SWING;
  const air = Math.max(0, (Math.abs(s) - 0.86) / 0.14);
  const px = CX + R * Math.sin(ang);
  const py = CY + R * Math.cos(ang) - air * 70;
  const spin = run.doing === 'spin' ? air * 360 : 0;
  const flip = run.doing === 'kickflip' ? air * 360 : 0;
  const buddyH = 120 * k;
  const buddyW = (buddyH * 120) / 186;

  return (
    <View style={styles.fill} onLayout={(e) => setBox(e.nativeEvent.layout)}>
      <View style={[styles.scene, { width: sceneW, height: sceneH }]}>
        <SvgXml xml={bg} width="100%" height="100%" />
        <View
          style={{
            position: 'absolute',
            left: px * k - buddyW / 2,
            top: py * k - buddyH,
            width: buddyW,
            height: buddyH + 14 * k,
            transformOrigin: ['50%', '100%', 0],
            transform: [{ rotate: `${-ang * 57.3 + spin}deg` }],
          }}>
          <View style={{ width: buddyW, height: buddyH, transform: [{ scaleX: Math.cos(run.phase) >= 0 ? 1 : -1 }] }}>
            <SvgXml xml={buddy} width="100%" height="100%" />
          </View>
          <View style={{ position: 'absolute', bottom: 0, left: buddyW / 2 - 30 * k, width: 60 * k, height: 18 * k, transform: [{ rotate: `${flip}deg` }] }}>
            <SvgXml xml={board} width="100%" height="100%" />
          </View>
        </View>
        <View style={styles.hud}>
          <Text style={styles.hudText}>Score {run.score}</Text>
          <Text style={styles.hudText}>Combo x{run.combo}</Text>
          <Text style={styles.hudText}>Bails {run.bails}/{MAX_BAILS}</Text>
          <Text style={styles.hudText}>⏱ {Math.max(0, Math.ceil(RUN_SECONDS - run.t))}s</Text>
        </View>
        {run.prompt && phase === 'riding' && (
          <View style={styles.prompt}>
            <Text style={styles.promptText}>{run.result === 'landed' ? 'Nice!' : TRICK_NAMES[run.prompt] + '!'}</Text>
          </View>
        )}
        {flash && phase === 'riding' && <Text style={styles.flash}>{flash}</Text>}
      </View>
      <View style={styles.buttons}>
        {TRICKS.map((t) => (
          <GlossButton key={t} label={TRICK_NAMES[t]} color={TRICK_COLOR[t]} onPress={() => onTrick(t)} disabled={phase !== 'riding'} style={styles.trick} />
        ))}
      </View>
      {phase === 'ready' && (
        <View style={styles.overlay}>
          <GlassWindow title="Half-Pipe Tricks" style={styles.win}>
            <Text style={styles.how}>
              Your buddy rides the half-pipe. When they catch air, a trick name pops up. Tap that trick before they land! Tricks in a row build your combo. Three bails and you{"'"}re out.
            </Text>
            <GlossButton label="Drop in!" color="green" onPress={begin} />
          </GlassWindow>
        </View>
      )}
      {phase === 'over' && (
        <View style={styles.overlay}>
          <View style={styles.win}>
            <GameOver score={run.score} best={bestBefore} payout={payout} error={error} onPlayAgain={begin} backLabel="Back to the Skate Park" />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#9fe0ff', alignItems: 'center', justifyContent: 'center' },
  scene: { overflow: 'hidden', borderRadius: 12 },
  hud: { position: 'absolute', top: 8, left: 10, right: 10, flexDirection: 'row', justifyContent: 'space-between' },
  hudText: { color: '#ffffff', fontWeight: 800, fontSize: 15, textShadowColor: '#0d3b66', textShadowRadius: 3, textShadowOffset: { width: 0, height: 1 } },
  prompt: { position: 'absolute', top: 40, alignSelf: 'center', paddingHorizontal: 18, paddingVertical: 6, borderRadius: 999, backgroundColor: '#ffffffdd', borderWidth: 2, borderColor: '#ff7a1f' },
  promptText: { color: '#c4402c', fontWeight: 800, fontSize: 20 },
  flash: { position: 'absolute', top: 86, alignSelf: 'center', color: '#ffffff', fontWeight: 800, fontSize: 18, textShadowColor: '#0d3b66', textShadowRadius: 3 },
  buttons: { flexDirection: 'row', gap: 8, paddingHorizontal: 10, paddingVertical: 8, width: '100%' },
  trick: { flex: 1 },
  overlay: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#00143240' },
  win: { width: 440, maxWidth: '92%' },
  how: { color: '#14304d', fontSize: 15 },
});
