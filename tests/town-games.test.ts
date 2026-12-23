import assert from 'node:assert/strict';
import test from 'node:test';

import { MAX_BAILS, POINTS_PER_TRICK, RUN_SECONDS, inAir, startRun, step as skateStep, tapTrick } from '../src/games/skate-logic.ts';
import { LINES, cast, pickKind, pointsFor, startRound, step as fishStep } from '../src/games/fishing-logic.ts';
import { BASE, ROOMS, ROOM_ORDER, entryPoint, hitTest } from '../src/town/rooms.ts';
import { TownEngine } from '../src/town/engine.ts';

const fixed = (v: number) => () => v;

function untilAir(run = startRun()) {
  let r = run;
  for (let i = 0; i < 2000 && !(inAir(r) && r.prompt); i++) r = skateStep(r, 1 / 60, fixed(0));
  return r;
}

test('a skate trick lands only when it matches the prompt', () => {
  const r = untilAir();
  assert.equal(r.prompt, 'kickflip');
  const good = tapTrick(r, 'kickflip');
  assert.equal(good.outcome, 'landed');
  assert.equal(good.run.score, POINTS_PER_TRICK);
  assert.equal(good.run.combo, 2);
  assert.equal(tapTrick(good.run, 'kickflip').outcome, 'ignored', 'only one try per air');
  const bad = tapTrick(r, 'grab');
  assert.equal(bad.outcome, 'bailed');
  assert.equal(bad.run.combo, 1);
});

test('three bails or the clock end a skate run', () => {
  let r = startRun();
  for (let i = 0; i < MAX_BAILS; i++) {
    r = untilAir(r);
    r = tapTrick(r, 'grab').run;
    while (inAir(r) && !r.over) r = skateStep(r, 1 / 60, fixed(0));
  }
  assert.equal(r.over, true);
  let timed = startRun();
  for (let i = 0; i < RUN_SECONDS * 60 + 5; i++) timed = skateStep(timed, 1 / 60, fixed(0.5));
  assert.equal(timed.over, true);
});

test('fishing: casting hooks a fish and scores it on the way up', () => {
  let r = startRound(fixed(0.1));
  r = { ...r, fish: [{ id: 99, kind: 'tropical', x: r.hook.x, y: 200, dir: 1 }], spawnIn: 99 };
  r = cast(r);
  for (let i = 0; i < 600 && r.score === 0; i++) r = fishStep({ ...r, fish: r.fish.filter((f) => f.id === 99).map((f) => ({ ...f, x: r.hook.x })), spawnIn: 99 }, 1 / 60, fixed(0.1));
  assert.equal(r.score, pointsFor('tropical', 0));
  assert.equal(r.streak, 1);
});

test('fishing: jellyfish cost a line and the round ends with none left', () => {
  assert.equal(pickKind(0.95), 'jelly');
  let r = startRound(fixed(0.1));
  for (let n = 0; n < LINES; n++) {
    r = { ...r, fish: [{ id: 100 + n, kind: 'jelly', x: r.hook.x, y: 160, dir: 1 }], spawnIn: 99 };
    r = cast(r);
    for (let i = 0; i < 600 && r.hook.state !== 'swing'; i++) r = fishStep({ ...r, spawnIn: 99, fish: r.fish.map((f) => ({ ...f, x: r.hook.x })) }, 1 / 60, fixed(0.1));
    for (let i = 0; i < 5; i++) r = fishStep({ ...r, spawnIn: 99 }, 1 / 60, fixed(0.1));
  }
  assert.equal(r.lines, 0);
  assert.equal(r.over, true);
});

test('every area connects both ways and taps on exits are found', () => {
  ROOM_ORDER.forEach((id, i) => {
    const room = ROOMS[id];
    assert.equal(room.left, ROOM_ORDER[i - 1] ?? null);
    assert.equal(room.right, ROOM_ORDER[i + 1] ?? null);
    if (room.right) assert.deepEqual(hitTest(room, 700, 270), { kind: 'exit', side: 'right' });
    if (room.left) assert.deepEqual(hitTest(room, -20, 270), { kind: 'exit', side: 'left' });
    for (const b of room.buildings) {
      const hit = hitTest(room, b.x, BASE - 20);
      assert.equal(hit.kind, 'door', `${id}: ${b.place}`);
    }
  });
  assert.equal(entryPoint('right', 300).x, 40);
});

test('buddies walk to a tapped spot and the townsfolk answer a wave', () => {
  const said: string[] = [];
  const engine = new TownEngine({ visual: (id, v) => v.bubble && said.push(`${id}:${v.bubble}`), particle: () => {} });
  const me = engine.add('me', 'Pip', 'me', 100, 300);
  engine.add('n', 'Coral', 'npc', 160, 300);
  engine.myName = 'Pip';
  engine.walkTo(me, 300, 320);
  let t = 0;
  for (let i = 0; i < 120; i++) engine.step(1 / 60, (t += 1000 / 60));
  assert.ok(Math.abs(me.x - 300) < 1 && Math.abs(me.y - 320) < 1);
  engine.react('wave');
  for (let i = 0; i < 120; i++) engine.step(1 / 60, (t += 1000 / 60));
  assert.ok(said.some((s) => s === 'n:Hi Pip!'));
});

import { HEARTS, SLED_X, startSled, steer, stepSled } from '../src/games/sled-logic.ts';

test('sled: steering, pickups and bumps', () => {
  let s = startSled();
  s = steer(steer(steer(s, 1), 1), 1);
  assert.equal(s.lane, 2);
  s = steer(s, -1);
  assert.equal(s.lane, 1);
  s = { ...s, spawnIn: 99, things: [{ id: 50, kind: 'flake', lane: 1, x: SLED_X + 10 }, { id: 51, kind: 'tree', lane: 1, x: SLED_X + 200 }] };
  s = stepSled(s, 0.02, () => 0.5);
  assert.equal(s.score, 10);
  for (let i = 0; i < 60 && s.hearts === HEARTS; i++) s = stepSled({ ...s, spawnIn: 99 }, 0.05, () => 0.5);
  assert.equal(s.hearts, HEARTS - 1);
  // The same tree doesn't hurt twice.
  for (let i = 0; i < 5; i++) s = stepSled({ ...s, spawnIn: 99 }, 0.02, () => 0.5);
  assert.equal(s.hearts, HEARTS - 1);
  let end = startSled();
  while (!end.over) end = stepSled(end, 0.05, Math.random);
  assert.ok(end.t >= 60 || end.hearts <= 0);
});
