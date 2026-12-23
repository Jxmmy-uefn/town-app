// Shared rules and data for the social features: postcards, reports, Room of the
// Month and the pretend neighbors used in demo mode.
// No imports from the app, so the tests can load this file directly.

/** Keep in sync with the postcards.design check in the social_safety migration. */
export const POSTCARD_DESIGNS = [
  { id: 'aqua-bubbles', name: 'Aqua Bubbles', emoji: '🫧', colors: ['#7FD8FF', '#1F7AE0'] },
  { id: 'glitter-stars', name: 'Glitter Stars', emoji: '✨', colors: ['#C9A2FF', '#6A3FD6'] },
  { id: 'flame-decal', name: 'Flame Decal', emoji: '🔥', colors: ['#FFD25E', '#F2552C'] },
  { id: 'butterfly-garden', name: 'Butterfly Garden', emoji: '🦋', colors: ['#B8F28C', '#3FAE5A'] },
  { id: 'lava-lamp', name: 'Lava Lamp', emoji: '🧪', colors: ['#FF9ED2', '#D6337D'] },
  { id: 'dolphin-sunset', name: 'Dolphin Sunset', emoji: '🐬', colors: ['#FFB36B', '#2A6FDB'] },
  { id: 'flip-phone', name: 'Flip Phone', emoji: '📱', colors: ['#D9E4EE', '#7C8FA3'] },
  { id: 'disco-night', name: 'Disco Night', emoji: '🪩', colors: ['#5B5BD6', '#1B1440'] },
] as const;

export type PostcardDesign = (typeof POSTCARD_DESIGNS)[number]['id'];

export function postcardDesign(id: string) {
  return POSTCARD_DESIGNS.find((d) => d.id === id) ?? POSTCARD_DESIGNS[0];
}

/** Keep in sync with the 'postcard' chat_phrases in the social_safety migration. */
export const POSTCARD_LINES = [
  'Greetings from town!',
  'Wish you were here!',
  'Thinking of you, buddy!',
  'Come check out my room!',
  'Thanks for being my friend!',
  "Let's play Bubble Drop!",
  'Happy birthday!',
  'Have a sparkly day!',
  'See you at the party!',
  'You totally rock!',
] as const;

export const POSTCARDS_PER_DAY = 10;
export const POSTCARDS_PER_FRIEND_PER_DAY = 3;
export const SPARKLES_PER_DAY = 5;

export const REPORT_CATEGORIES = [
  { id: 'mean', label: 'Being mean or bullying' },
  { id: 'personal-info', label: 'Asking for or sharing personal info' },
  { id: 'inappropriate', label: 'Inappropriate name or room' },
  { id: 'cheating', label: 'Cheating or using a bug' },
  { id: 'other', label: 'Something else' },
] as const;

export type ReportCategory = (typeof REPORT_CATEGORIES)[number]['id'];
export type ReportKind = 'player' | 'house' | 'message' | 'postcard' | 'town-chat' | 'username';

export type RoomVisitors = 'everyone' | 'friends' | 'nobody';

export const ROOM_VISITOR_OPTIONS: { id: RoomVisitors; label: string }[] = [
  { id: 'everyone', label: 'Anyone in town' },
  { id: 'friends', label: 'Friends only' },
  { id: 'nobody', label: 'Nobody (just me)' },
];

export type DuelKind = 'bubble-drop' | 'race-catch' | 'race-match3';

export const DUEL_KINDS: { id: DuelKind; name: string; blurb: string }[] = [
  { id: 'bubble-drop', name: 'Bubble Drop', blurb: 'Take turns dropping bubbles. Four in a row wins.' },
  { id: 'race-catch', name: 'Score Race: Catch!', blurb: 'You each play one game of Catch. Higher score wins.' },
  {
    id: 'race-match3',
    name: 'Score Race: Fruit Match',
    blurb: 'You each play one game of Fruit Match. Higher score wins.',
  },
];

export function duelKind(id: string) {
  return DUEL_KINDS.find((k) => k.id === id) ?? DUEL_KINDS[0];
}

/** First day of the month, as YYYY-MM-DD, `offset` months from `now`. */
export function monthKey(now: Date = new Date(), offset = 0): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  return d.toISOString().slice(0, 10);
}

export function monthName(key: string): string {
  const [y, m] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Ranks rooms by sparkles; ties share a place. */
export function rankStandings<T extends { sparkles: number }>(rows: T[]): (T & { place: number })[] {
  const sorted = [...rows].sort((a, b) => b.sparkles - a.sparkles);
  return sorted.map((row, i) => ({
    ...row,
    place:
      i > 0 && sorted[i - 1].sparkles === row.sparkles
        ? sorted.findIndex((r) => r.sparkles === row.sparkles) + 1
        : i + 1,
  }));
}

// Demo mode neighbors ---------------------------------------------------------------
// Pretend players so every social feature can be tried without a server.
// They're always labeled as pretend in the app.

export type DemoNeighbor = {
  id: string;
  username: string;
  avatar: { skin: string; shirtColor: string; hat?: string; shirt?: string; shoes?: string };
  room: { slug: string; x: number; y: number }[];
  /** Sparkles their room got from other pretend players this month. */
  sparkles: number;
};

export const DEMO_NEIGHBORS: DemoNeighbor[] = [
  {
    id: 'demo-glitterbug',
    username: 'GlitterBug',
    avatar: { skin: '#F1C27D', shirtColor: '#FF7EC8', hat: 'butterfly-clips' },
    room: [
      { slug: 'lava-lamp', x: 0.2, y: 0.4 },
      { slug: 'inflatable-chair', x: 0.6, y: 0.6 },
      { slug: 'bead-curtain', x: 0.5, y: 0.15 },
      { slug: 'heart-beanbag', x: 0.3, y: 0.75 },
    ],
    sparkles: 7,
  },
  {
    id: 'demo-skaterkai',
    username: 'SkaterKai',
    avatar: { skin: '#C68642', shirtColor: '#3DC6F2', hat: 'trucker-hat', shoes: 'skate-shoes' },
    room: [
      { slug: 'halfpipe-poster', x: 0.3, y: 0.15 },
      { slug: 'skate-ramp', x: 0.65, y: 0.7 },
      { slug: 'bubble-tv', x: 0.25, y: 0.55 },
    ],
    sparkles: 5,
  },
  {
    id: 'demo-pixelpenny',
    username: 'PixelPenny',
    avatar: { skin: '#8D5524', shirtColor: '#8BE04E', shirt: 'graphic-tee' },
    room: [
      { slug: 'arcade-cabinet', x: 0.25, y: 0.45 },
      { slug: 'neon-sign', x: 0.6, y: 0.15 },
      { slug: 'vinyl-beanbag', x: 0.6, y: 0.65 },
      { slug: 'potted-fern', x: 0.85, y: 0.4 },
    ],
    sparkles: 4,
  },
  {
    id: 'demo-djdolphin',
    username: 'DJ_Dolphin',
    avatar: { skin: '#FFDBAC', shirtColor: '#A77BFF', hat: 'frosted-tips' },
    room: [
      { slug: 'mini-disco-ball', x: 0.5, y: 0.2 },
      { slug: 'fiber-optic-lamp', x: 0.2, y: 0.6 },
      { slug: 'round-rug', x: 0.55, y: 0.6 },
    ],
    sparkles: 2,
  },
];

export function demoNeighbor(idOrName: string) {
  const key = idOrName.toLowerCase();
  return DEMO_NEIGHBORS.find((n) => n.id === idOrName || n.username.toLowerCase() === key);
}
