// Rules for Bubble Fishing at Lagoon Beach. A hook swings along the top of the
// water; tap to drop it. It hooks the first thing it touches: fish are points,
// a golden fish is a big prize, an old boot breaks your streak, and a jellyfish
// costs one of your three lines. No imports from the app, so the tests can load it.

export const ROUND_SECONDS = 60;
export const LINES = 3;
export const WATER_TOP = 120;
export const WATER_BOTTOM = 340;
export const SCENE_W = 640;

export type Catch = 'minnow' | 'tropical' | 'big' | 'golden' | 'boot' | 'jelly';

export const CATCHES: Record<Catch, { points: number; r: number; speed: number; name: string }> = {
  minnow: { points: 10, r: 12, speed: 70, name: 'Minnow' },
  tropical: { points: 20, r: 15, speed: 90, name: 'Tropical fish' },
  big: { points: 30, r: 22, speed: 45, name: 'Big bubble fish' },
  golden: { points: 80, r: 13, speed: 150, name: 'Golden fish' },
  boot: { points: 0, r: 15, speed: 25, name: 'Old boot' },
  jelly: { points: 0, r: 16, speed: 30, name: 'Jellyfish' },
};

export type Swimmer = { id: number; kind: Catch; x: number; y: number; dir: 1 | -1 };

export type Hook = { x: number; y: number; dir: 1 | -1; state: 'swing' | 'drop' | 'reel'; caught: Swimmer | null };

export type Round = {
  t: number;
  score: number;
  streak: number;
  lines: number;
  hook: Hook;
  fish: Swimmer[];
  nextId: number;
  spawnIn: number;
  last: { kind: Catch; points: number } | null;
  over: boolean;
};

const HOOK_TOP = 90;
const SWING_SPEED = 170;
const DROP_SPEED = 260;
const REEL_SPEED = 300;

export function startRound(random: () => number): Round {
  let r: Round = {
    t: 0, score: 0, streak: 0, lines: LINES, hook: { x: 320, y: HOOK_TOP, dir: 1, state: 'swing', caught: null },
    fish: [], nextId: 1, spawnIn: 0, last: null, over: false,
  };
  for (let i = 0; i < 6; i++) r = spawn(r, random, random() * SCENE_W);
  return r;
}

export function pickKind(roll: number): Catch {
  if (roll < 0.34) return 'minnow';
  if (roll < 0.6) return 'tropical';
  if (roll < 0.74) return 'big';
  if (roll < 0.8) return 'golden';
  if (roll < 0.9) return 'boot';
  return 'jelly';
}

function spawn(r: Round, random: () => number, x?: number): Round {
  const dir: 1 | -1 = random() < 0.5 ? 1 : -1;
  const kind = pickKind(random());
  const y = WATER_TOP + 30 + random() * (WATER_BOTTOM - WATER_TOP - 50);
  const f: Swimmer = { id: r.nextId, kind, x: x ?? (dir === 1 ? -30 : SCENE_W + 30), y, dir };
  return { ...r, fish: [...r.fish, f], nextId: r.nextId + 1 };
}

/** Points for a catch: fish are worth more while your streak is going. */
export function pointsFor(kind: Catch, streak: number): number {
  const base = CATCHES[kind].points;
  return base === 0 ? 0 : base + Math.min(4, streak) * 5;
}

export function cast(r: Round): Round {
  if (r.over || r.hook.state !== 'swing') return r;
  return { ...r, hook: { ...r.hook, state: 'drop' } };
}

export function step(r: Round, dt: number, random: () => number): Round {
  if (r.over) return r;
  let next: Round = { ...r, t: r.t + dt, spawnIn: r.spawnIn - dt };
  next.fish = next.fish
    .map((f) => ({ ...f, x: f.x + f.dir * CATCHES[f.kind].speed * dt * (f.kind === 'jelly' ? 1 + 0.3 * Math.sin(next.t * 3 + f.id) : 1) }))
    .filter((f) => f.x > -60 && f.x < SCENE_W + 60);
  if (next.spawnIn <= 0 || next.fish.length < 5) {
    next = spawn(next, random);
    next.spawnIn = 0.9 + random() * 0.8;
  }
  const h = { ...next.hook };
  if (h.state === 'swing') {
    h.x += h.dir * SWING_SPEED * dt;
    if (h.x > SCENE_W - 40) {
      h.x = SCENE_W - 40;
      h.dir = -1;
    }
    if (h.x < 40) {
      h.x = 40;
      h.dir = 1;
    }
  } else if (h.state === 'drop') {
    h.y += DROP_SPEED * dt;
    const hit = next.fish.find((f) => Math.hypot(f.x - h.x, f.y - h.y) < CATCHES[f.kind].r + 6);
    if (hit) {
      h.caught = hit;
      h.state = 'reel';
      next.fish = next.fish.filter((f) => f.id !== hit.id);
    } else if (h.y >= WATER_BOTTOM) h.state = 'reel';
  } else {
    h.y -= REEL_SPEED * dt;
    if (h.caught) h.caught = { ...h.caught, x: h.x, y: h.y + 10 };
    if (h.y <= HOOK_TOP) {
      h.y = HOOK_TOP;
      h.state = 'swing';
      if (h.caught) {
        const kind = h.caught.kind;
        if (kind === 'jelly') {
          next.lines -= 1;
          next.streak = 0;
          next.last = { kind, points: 0 };
        } else if (kind === 'boot') {
          next.streak = 0;
          next.last = { kind, points: 0 };
        } else {
          const pts = pointsFor(kind, next.streak);
          next.score += pts;
          next.streak += 1;
          next.last = { kind, points: pts };
        }
      }
      h.caught = null;
    }
  }
  next.hook = h;
  if (next.t >= ROUND_SECONDS || next.lines <= 0) next.over = true;
  return next;
}
