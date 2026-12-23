/**
 * Preset quick-chat phrases and emotes. Chat is preset-only for safety.
 * The server only accepts phrases from this list, so any change here also needs
 * the matching row in the social_safety migration.
 */
export const CHAT_PHRASES: string[] = [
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
];

/** Feelings: change your buddy's face and play a small animation. */
export const FEELING_IDS = ['heart', 'star', 'smile', 'laugh', 'sad', 'note', 'wow', 'huh', 'cool', 'angry', 'sleepy', 'silly'] as const;
/** Moves: bigger animations. */
export const MOVE_IDS = ['dance', 'cheer', 'spin', 'flip', 'bow', 'pose'] as const;
/** Everything that can be sent as an emote, plus waving. */
export const EMOTE_IDS = [...FEELING_IDS, ...MOVE_IDS, 'wave'] as const;

export type FeelingId = (typeof FEELING_IDS)[number];
export type MoveId = (typeof MOVE_IDS)[number];
export type EmoteId = (typeof EMOTE_IDS)[number];
