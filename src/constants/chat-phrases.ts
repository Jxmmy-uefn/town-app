// Preset chat phrases and emotes. The town thread owns this file; this copy keeps
// the same exports so the social features build on their own until both merge.
// Every phrase here must also be in the database (see the social_safety migration),
// because the server only lets approved phrases through.

export const CHAT_PHRASES = [
  'Hi!',
  'Wanna be friends?',
  'Nice outfit!',
  "Let's play Catch!",
  'Race you to the Arcade!',
  'Cool!',
  'lol',
  'Brb',
  'Bye!',
  'Love your room!',
  'Follow me!',
  'Thank you!',
] as const;

export const FEELING_IDS = ['heart', 'star', 'smile', 'laugh', 'sad', 'note', 'wow', 'huh', 'cool', 'angry', 'sleepy', 'silly'] as const;
export const MOVE_IDS = ['dance', 'cheer', 'spin', 'flip', 'bow', 'pose'] as const;
export const EMOTE_IDS = [...FEELING_IDS, ...MOVE_IDS, 'wave'] as const;

export type FeelingId = (typeof FEELING_IDS)[number];
export type MoveId = (typeof MOVE_IDS)[number];
export type EmoteId = (typeof EMOTE_IDS)[number];
