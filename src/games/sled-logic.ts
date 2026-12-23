// Rules for Sled Run on the Mountain Top. Your buddy sleds down the mountain in one
// of three lanes. Switch lanes to dodge trees and rocks, and grab snowflakes and
// stars. Three bumps and the run is over. No imports from the app, so the tests
// can load this file directly.

export const RUN_SECONDS = 60;
export const HEARTS = 3;
export const LANES = 3;
export const SLED_X = 120;
export const SCENE_W = 640;
const HIT_RANGE = 28;
const HURT_SECONDS = 1.2;

export type Thing = 'tree' | 'rock' | 'flake' | 'star';
export const THING_POINTS: Record<Thing, number> = { tree: 0, rock: 0, flake: 10, star: 50 };

export type Obstacle = { id: number; kind: Thing; lane: number; x: number };

export type Sled = {
  t: number;
  lane: number;
  score: number;
  hearts: number;
  things: Obstacle[];
  nextId: number;
  spawnIn: number;
  /** Bumps don't count again until this time, so one tree costs one heart. */
  hurtUntil: number;
  last: { kind: Thing; points: number; at: number } | null;
  over: boolean;
};

export function startSled(): Sled {
  return { t: 0, lane: 1, score: 0, hearts: HEARTS, things: [], nextId: 1, spawnIn: 1, hurtUntil: 0, last: null, over: false };
}

/** The slope gets steeper as you go. */
export function speedAt(t: number): number {
  return 220 + Math.min(200, t * 4);
}

export function pickThing(roll: number): Thing {
  if (roll < 0.36) return 'tree';
  if (roll < 0.56) return 'rock';
  if (roll < 0.93) return 'flake';
  return 'star';
}

export function steer(s: Sled, dir: -1 | 1): Sled {
  if (s.over) return s;
  return { ...s, lane: Math.max(0, Math.min(LANES - 1, s.lane + dir)) };
}

export function stepSled(s: Sled, dt: number, random: () => number): Sled {
  if (s.over) return s;
  const t = s.t + dt;
  const speed = speedAt(t);
  const next: Sled = { ...s, t, spawnIn: s.spawnIn - dt };
  let things = s.things.map((o) => ({ ...o, x: o.x - speed * dt })).filter((o) => o.x > -40);
  const keep: Obstacle[] = [];
  for (const o of things) {
    const hit = o.lane === next.lane && Math.abs(o.x - SLED_X) < HIT_RANGE;
    if (!hit) {
      keep.push(o);
      continue;
    }
    if (o.kind === 'tree' || o.kind === 'rock') {
      if (t >= next.hurtUntil) {
        next.hearts -= 1;
        next.hurtUntil = t + HURT_SECONDS;
        next.last = { kind: o.kind, points: 0, at: t };
      }
      keep.push(o);
    } else {
      next.score += THING_POINTS[o.kind];
      next.last = { kind: o.kind, points: THING_POINTS[o.kind], at: t };
    }
  }
  things = keep;
  if (next.spawnIn <= 0) {
    things = [...things, { id: next.nextId, kind: pickThing(random()), lane: Math.floor(random() * LANES) % LANES, x: SCENE_W + 30 }];
    next.nextId += 1;
    next.spawnIn = Math.max(0.35, 0.8 - t / 150) + random() * 0.3;
  }
  next.things = things;
  if (t >= RUN_SECONDS || next.hearts <= 0) next.over = true;
  return next;
}
