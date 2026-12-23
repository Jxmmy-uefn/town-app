// Bubble Drop: two players take turns dropping glossy bubbles into a tube 7 wide
// and 6 tall. Four of your color in a row (across, down or diagonal) wins.
// The board is a 42-character string, row by row from the top: '0' is empty,
// '1' and '2' are the players. The database checks every move the same way
// (drop_bubble in supabase/migrations/20261223100000_social_safety.sql).
// No imports from the app, so the tests can load this file directly.

export const COLS = 7;
export const ROWS = 6;
export const EMPTY_BOARD = '0'.repeat(COLS * ROWS);

export type Piece = '1' | '2';

/** The cell a bubble dropped in this column lands in, or null when the tube is full. */
export function landingIndex(board: string, column: number): number | null {
  if (column < 0 || column >= COLS) return null;
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row * COLS + column] === '0') return row * COLS + column;
  }
  return null;
}

export function drop(board: string, column: number, piece: Piece): { board: string; index: number } | null {
  const index = landingIndex(board, column);
  if (index === null) return null;
  return { board: board.slice(0, index) + piece + board.slice(index + 1), index };
}

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/** The cells in a line of four or more through this cell, or [] when there's no such line. */
export function fourAt(board: string, index: number): number[] {
  const piece = board[index];
  if (piece !== '1' && piece !== '2') return [];
  const r = Math.floor(index / COLS);
  const c = index % COLS;
  for (const [dr, dc] of DIRECTIONS) {
    const line = [index];
    for (const sign of [1, -1]) {
      let rr = r + dr * sign;
      let cc = c + dc * sign;
      while (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS && board[rr * COLS + cc] === piece) {
        line.push(rr * COLS + cc);
        rr += dr * sign;
        cc += dc * sign;
      }
    }
    if (line.length >= 4) return line.sort((a, b) => a - b);
  }
  return [];
}

export function isFull(board: string): boolean {
  return !board.includes('0');
}

/**
 * A friendly computer opponent for demo mode: wins if it can, blocks your win,
 * otherwise prefers the middle with a little randomness so it can be beaten.
 */
export function botMove(board: string, me: Piece, random: () => number = Math.random): number {
  const them: Piece = me === '1' ? '2' : '1';
  const open = [...Array(COLS).keys()].filter((c) => landingIndex(board, c) !== null);
  for (const piece of [me, them]) {
    for (const c of open) {
      const next = drop(board, c, piece)!;
      if (fourAt(next.board, next.index).length) return c;
    }
  }
  // Avoid handing over a win by playing under the opponent's winning spot.
  const safe = open.filter((c) => {
    const next = drop(board, c, me)!;
    const above = drop(next.board, c, them);
    return !above || !fourAt(above.board, above.index).length;
  });
  const choices = safe.length ? safe : open;
  const weighted = choices.flatMap((c) => Array(4 - Math.abs(3 - c)).fill(c) as number[]);
  return weighted[Math.floor(random() * weighted.length)];
}
