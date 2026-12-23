/// <reference types="node" />

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { CATALOG } from '../src/constants/items.ts';
import { CHAT_PHRASES } from '../src/constants/chat-phrases.ts';
import { botMove, drop, EMPTY_BOARD, fourAt, isFull, landingIndex, type Piece } from '../src/lib/bubble-drop.ts';
import { DEMO_NEIGHBORS, monthKey, POSTCARD_DESIGNS, POSTCARD_LINES, rankStandings } from '../src/lib/social-logic.ts';

const migration = readFileSync(
  new URL('../supabase/migrations/20261223100000_social_safety.sql', import.meta.url),
  'utf8',
);
const sqlText = (s: string) => `'${s.replace(/'/g, "''")}'`;

test('the app and the database agree on phrases and postcard designs', () => {
  for (const line of POSTCARD_LINES) assert.ok(migration.includes(`('postcard', ${sqlText(line)})`), line);
  for (const phrase of CHAT_PHRASES) assert.ok(migration.includes(sqlText(phrase)), phrase);
  for (const design of POSTCARD_DESIGNS) assert.ok(migration.includes(`'${design.id}'`), design.id);
});

test('demo neighbors only use real catalog items', () => {
  const slugs = new Set(CATALOG.map((i) => i.slug));
  for (const n of DEMO_NEIGHBORS) {
    for (const p of n.room) assert.ok(slugs.has(p.slug), p.slug);
    for (const slug of [n.avatar.hat, n.avatar.shirt, n.avatar.shoes]) if (slug) assert.ok(slugs.has(slug), slug);
  }
});

test('bubbles land at the bottom and stack up', () => {
  let board = EMPTY_BOARD;
  assert.equal(landingIndex(board, 3), 38);
  board = drop(board, 3, '1')!.board;
  assert.equal(landingIndex(board, 3), 31);
  for (let i = 0; i < 5; i++) board = drop(board, 3, '2')!.board;
  assert.equal(landingIndex(board, 3), null);
  assert.equal(drop(board, 3, '1'), null);
  assert.equal(landingIndex(board, 7), null);
});

test('four in a row in every direction', () => {
  const place = (cells: number[], piece: Piece = '1') =>
    cells.reduce((b, i) => b.slice(0, i) + piece + b.slice(i + 1), EMPTY_BOARD);
  assert.deepEqual(fourAt(place([35, 36, 37, 38]), 37), [35, 36, 37, 38]); // across
  assert.deepEqual(fourAt(place([17, 24, 31, 38]), 17), [17, 24, 31, 38]); // down
  assert.equal(fourAt(place([14, 22, 30, 38]), 22).length, 4); // diagonal
  assert.equal(fourAt(place([20, 26, 32, 38]), 26).length, 4); // other diagonal
  assert.deepEqual(fourAt(place([35, 36, 37]), 36), []);
  assert.deepEqual(fourAt(place([6, 7, 8, 9]), 7), [], 'no wrapping around the edge');
});

test('the demo bot takes a win and blocks yours', () => {
  const three = (piece: Piece) => [35, 36, 37].reduce((b, i) => b.slice(0, i) + piece + b.slice(i + 1), EMPTY_BOARD);
  assert.equal(
    botMove(three('2'), '2', () => 0.5),
    3,
    'wins',
  );
  assert.equal(
    botMove(three('1'), '2', () => 0.5),
    3,
    'blocks',
  );
  // A whole game between two bots always ends.
  let board = EMPTY_BOARD;
  let piece: Piece = '1';
  for (let turn = 0; turn < 42; turn++) {
    const next = drop(board, botMove(board, piece), piece)!;
    board = next.board;
    if (fourAt(board, next.index).length || isFull(board)) break;
    piece = piece === '1' ? '2' : '1';
  }
  assert.ok(board !== EMPTY_BOARD);
});

test('months and standings', () => {
  assert.equal(monthKey(new Date('2026-12-23T05:00:00Z')), '2026-12-01');
  assert.equal(monthKey(new Date('2026-01-10T05:00:00Z'), -1), '2025-12-01');
  const ranked = rankStandings([{ sparkles: 2 }, { sparkles: 5 }, { sparkles: 5 }, { sparkles: 1 }]);
  assert.deepEqual(
    ranked.map((r) => r.place),
    [1, 1, 3, 4],
  );
});
