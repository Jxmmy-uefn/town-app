// Rules for Half-Pipe Tricks at the Skate Park. Your buddy rides back and forth on
// the half-pipe. Each time they catch air, a trick name pops up: tap that trick
// while they're in the air. Tricks in a row build a combo. Three bails ends the run.
// No imports from the app, so the tests can load this file directly.

export const RUN_SECONDS = 60;
export const MAX_BAILS = 3;
export const POINTS_PER_TRICK = 10;
export const MAX_COMBO = 5;

export const TRICKS = ['kickflip', 'grab', 'spin', 'handplant'] as const;
export type Trick = (typeof TRICKS)[number];
export const TRICK_NAMES: Record<Trick, string> = { kickflip: 'Kickflip', grab: 'Grab', spin: '360 Spin', handplant: 'Handplant' };

/** How far into the swing (0 to 1, by |sin|) the buddy is in the air. */
export const AIR_AT = 0.86;

export type Run = {
  /** Seconds since the run started. */
  t: number;
  /** Swing phase in radians; the buddy's spot is sin(phase). */
  phase: number;
  score: number;
  combo: number;
  bails: number;
  landed: number;
  /** The trick asked for in this air, if the buddy is in the air. */
  prompt: Trick | null;
  /** What happened in this air: null (not tried yet), 'landed' or 'bailed'. */
  result: 'landed' | 'bailed' | null;
  /** The trick being shown, for the animation. */
  doing: Trick | null;
  /** Counts airs, so each one gets its own prompt. */
  airs: number;
  over: boolean;
};

export function startRun(): Run {
  return { t: 0, phase: 0, score: 0, combo: 1, bails: 0, landed: 0, prompt: null, result: null, doing: null, airs: 0, over: false };
}

/** Swings get a little faster as the run goes on. */
export function swingSpeed(t: number): number {
  return 1.9 + Math.min(1.2, t / 40);
}

export function inAir(run: Run): boolean {
  return Math.abs(Math.sin(run.phase)) >= AIR_AT;
}

/** Moves the run forward by dt seconds. random() picks the next trick. */
export function step(run: Run, dt: number, random: () => number): Run {
  if (run.over) return run;
  const wasAir = inAir(run);
  const next: Run = { ...run, t: run.t + dt, phase: run.phase + swingSpeed(run.t) * dt };
  const nowAir = inAir(next);
  if (!wasAir && nowAir) {
    next.airs += 1;
    next.prompt = TRICKS[Math.floor(random() * TRICKS.length) % TRICKS.length];
    next.result = null;
    next.doing = null;
  }
  if (wasAir && !nowAir) {
    // Landed without trying: no points, and the combo starts over.
    if (next.result === null) next.combo = 1;
    next.prompt = null;
    next.doing = null;
  }
  if (next.t >= RUN_SECONDS) next.over = true;
  return next;
}

/** The player taps a trick button. */
export function tapTrick(run: Run, trick: Trick): { run: Run; outcome: 'landed' | 'bailed' | 'ignored' } {
  if (run.over || !run.prompt || run.result !== null) return { run, outcome: 'ignored' };
  if (trick === run.prompt) {
    const score = run.score + POINTS_PER_TRICK * run.combo;
    return {
      run: { ...run, score, combo: Math.min(MAX_COMBO, run.combo + 1), landed: run.landed + 1, result: 'landed', doing: trick },
      outcome: 'landed',
    };
  }
  const bails = run.bails + 1;
  return { run: { ...run, bails, combo: 1, result: 'bailed', doing: null, over: bails >= MAX_BAILS }, outcome: 'bailed' };
}
