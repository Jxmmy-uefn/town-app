/**
 * Feelings, moves and their animations for buddies in town.
 * No imports from the app (only relative ones), so the tests can load this file directly.
 */
import type { ArmPose, FaceId } from '../art/buddy.ts';
import type { FeelingId, MoveId } from '../constants/chat-phrases.ts';

export type AnimId =
  | 'sway' | 'jumpjoy' | 'bounce' | 'shake' | 'sob' | 'dance' | 'startle' | 'tilt' | 'lean' | 'stomp' | 'doze' | 'wiggle'
  | 'spin' | 'flip' | 'bow' | 'pose';
export type FxId = 'heart' | 'note' | 'tear' | 'steam' | 'z' | 'sparkle' | 'dust';

export type Spec = { f: FaceId; a: AnimId; arms?: ArmPose; fx?: FxId; after?: FaceId };

export const FEEL: Record<FeelingId, Spec & { name: string }> = {
  heart: { name: 'Love', f: 'love', a: 'sway', fx: 'heart' },
  star: { name: 'Excited', f: 'star', a: 'jumpjoy', arms: 'cheer', fx: 'sparkle' },
  smile: { name: 'Happy', f: 'happy', a: 'bounce' },
  laugh: { name: 'Laugh', f: 'laugh', a: 'shake' },
  sad: { name: 'Sad', f: 'cry', a: 'sob', arms: 'droop', fx: 'tear' },
  note: { name: 'Music', f: 'grin', a: 'dance', fx: 'note' },
  wow: { name: 'Wow', f: 'wow', a: 'startle' },
  huh: { name: 'Huh?', f: 'huh', a: 'tilt' },
  cool: { name: 'Cool', f: 'cool', a: 'lean', arms: 'hips' },
  angry: { name: 'Grumpy', f: 'angry', a: 'stomp', arms: 'hips', fx: 'steam' },
  sleepy: { name: 'Sleepy', f: 'sleepy', a: 'doze', arms: 'droop', fx: 'z' },
  silly: { name: 'Silly', f: 'silly', a: 'wiggle', arms: 'cheer' },
};

export const MOVES: Record<MoveId, Spec & { name: string }> = {
  dance: { name: 'Dance', f: 'grin', a: 'dance', fx: 'note' },
  cheer: { name: 'Cheer', f: 'star', a: 'jumpjoy', arms: 'cheer', fx: 'sparkle' },
  spin: { name: 'Spin', f: 'grin', a: 'spin', after: 'dizzy' },
  flip: { name: 'Flip', f: 'wow', a: 'flip', after: 'grin', fx: 'sparkle' },
  bow: { name: 'Bow', f: 'shy', a: 'bow' },
  pose: { name: 'Pose', f: 'cool', a: 'pose', arms: 'pose', fx: 'sparkle' },
};

/** How a buddy's body moves during an animation. e = seconds in, p = 0..1, face = 1 or -1. */
export type Frame = { rot?: number; sx?: number; sy?: number; dx?: number; piv?: number };
type AnimSpec = { dur: number; hop?: number; hops?: number; f?: (e: number, p: number, face: number) => Frame };

export const ANIMS: Record<AnimId, AnimSpec> = {
  sway: { dur: 2, f: (e) => ({ rot: Math.sin(e * 5) * 7 }) },
  jumpjoy: { dur: 1.1, hop: 170, hops: 3 },
  bounce: { dur: 0.6, hop: 120, hops: 1 },
  shake: { dur: 1.4, hop: 100, hops: 1, f: (e, p) => ({ rot: Math.sin(e * 38) * 5 * (1 - p * 0.6), sy: Math.sin(e * 30) * 0.04 }) },
  sob: { dur: 2.4, f: (e) => ({ rot: Math.sin(e * 16) * 2.5, sy: -0.06 + Math.sin(e * 16) * 0.02 }) },
  dance: { dur: 3, hop: 85, hops: 99, f: (e) => ({ rot: Math.sin(e * 7.5) * 12, dx: Math.sin(e * 3.75) * 10 }) },
  startle: { dur: 0.8, hop: 240, hops: 1, f: (e, p, face) => ({ dx: -face * 14 * Math.sin((Math.min(1, p * 2) * Math.PI) / 2), sy: 0.08 * (1 - p) }) },
  tilt: { dur: 1.6, f: (e, p) => ({ rot: 14 * Math.sin(p * Math.PI) }) },
  lean: { dur: 1.8, f: (e, p, face) => ({ rot: -face * 9 * Math.sin(p * Math.PI) }) },
  stomp: { dur: 1.6, hop: 80, hops: 99, f: (e) => ({ rot: Math.sin(e * 20) * 2 }) },
  doze: {
    dur: 3.2,
    f: (e, p, face) => ({ rot: face * 10 * Math.sin((Math.min(1, p * 3) * Math.PI) / 2) * (p > 0.85 ? (1 - p) / 0.15 : 1), sy: Math.sin(e * 2.5) * 0.04 }),
  },
  wiggle: { dur: 1.3, hop: 90, hops: 1, f: (e) => ({ rot: Math.sin(e * 14) * 11, dx: Math.sin(e * 7) * 4 }) },
  spin: {
    dur: 0.9,
    hop: 150,
    hops: 1,
    f: (e, p) => {
      let c = Math.cos(p * 4 * Math.PI);
      if (Math.abs(c) < 0.1) c = c < 0 ? -0.1 : 0.1;
      return { sx: c };
    },
  },
  flip: { dur: 0.68, hop: 330, hops: 1, f: (e, p, face) => ({ rot: -face * 360 * Math.min(1, p), piv: 0.5 }) },
  bow: { dur: 1.4, f: (e, p, face) => ({ rot: face * 28 * Math.sin(p * Math.PI) }) },
  pose: { dur: 1.8, hop: 120, hops: 1, f: (e, p, face) => ({ rot: -face * 6 * Math.min(1, p * 5), sy: 0.05 * Math.min(1, p * 5) }) },
};

/** How often each effect puffs out while an animation plays, in seconds. */
export const FX_EVERY: Record<FxId, number> = { heart: 0.32, note: 0.42, tear: 0.16, steam: 0.28, z: 0.7, sparkle: 0.12, dust: 1 };

/** How nearby buddies answer your feeling or move. */
export const FEEL_REPLY: Record<FeelingId, FeelingId> = {
  heart: 'heart', star: 'star', smile: 'smile', laugh: 'laugh', sad: 'heart', note: 'note', wow: 'wow', huh: 'huh', cool: 'cool',
  angry: 'huh', sleepy: 'sleepy', silly: 'laugh',
};
export const MOVE_REPLY: Record<MoveId, FeelingId | MoveId> = { dance: 'dance', cheer: 'cheer', spin: 'wow', flip: 'cheer', bow: 'bow', pose: 'pose' };

/** What townsfolk say back to a quick-chat phrase. "@x" means play feeling x. */
export const CHAT_REPLY: Record<string, string[]> = {
  'Hi!': ['Hi {me}!', 'Hey there!'],
  'Wanna be friends?': ['Sure!', 'Yes!'],
  'Nice outfit!': ['Thanks!', 'Yours too!'],
  "Let's play Catch!": ['Race you to the Arcade!', 'Okay!'],
  'Race you to the Arcade!': ['You’re on!', 'Ready, set, go!'],
  'Cool!': ['Totally!'],
  lol: ['@laugh'],
  Brb: ['Okay!'],
  'Bye!': ['See ya!', 'Bye {me}!'],
  'Love your room!': ['Aw, thanks!'],
  'Follow me!': ['Right behind you!'],
  'Thank you!': ['Anytime!'],
};
/** The face your own buddy makes when you say a phrase. */
export const CHAT_FACE: Record<string, FaceId> = { lol: 'laugh', 'Cool!': 'cool', 'Wanna be friends?': 'shy', 'Bye!': 'happy', 'Nice outfit!': 'star', 'Thank you!': 'grin' };

export const NPC_FEELS: FeelingId[] = ['heart', 'star', 'smile', 'laugh', 'note', 'wow', 'huh', 'cool', 'silly', 'sleepy'];
export const NPC_MOVES: MoveId[] = ['dance', 'cheer', 'spin', 'pose', 'flip'];
export const NPC_LINES = ['Hi!', 'Cool!', 'lol', 'Nice day!', 'Anyone up for Catch?'];

export function isFeeling(id: string): id is FeelingId {
  return id in FEEL;
}
export function isMove(id: string): id is MoveId {
  return id in MOVES;
}
