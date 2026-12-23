import type { Duel } from '@/lib/social';

/** A short line about where a multiplayer game stands, from your side. */
export function duelSummary(d: Duel): string {
  if (d.status === 'invited') return d.me === 2 ? 'Wants to play!' : 'Waiting for them to accept';
  if (d.status === 'declined') return 'Said no thanks';
  if (d.status === 'cancelled') return 'Called off';
  if (d.status === 'done') {
    if (d.winner === 0) return "It's a tie!";
    return d.winner === d.me ? 'You won! 🎉' : 'They won';
  }
  if (d.kind === 'bubble-drop') return d.turn === d.me ? 'Your turn!' : 'Their turn';
  return d.myScore === null ? 'Your turn to play!' : 'Waiting for their score';
}
