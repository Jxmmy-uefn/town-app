/**
 * The town: a row of walkable areas, each one screen wide. Walk off an edge to reach
 * the next one. Scenes are 640 x 360; buildings stand on the line y = BASE.
 * No imports from the app, so the tests can load this file directly.
 */

export const SCENE_W = 640;
export const SCENE_H = 360;
export const BASE = 232;
/** Where buddies can walk. */
export const WALK = { minX: 30, maxX: 610, minY: 244, maxY: 348 };

export type RoomId = 'home' | 'square' | 'main' | 'park' | 'skate' | 'beach';
export type BuildingKind =
  | 'house' | 'arcade' | 'hall' | 'shop' | 'snack' | 'homestore' | 'video' | 'bench' | 'pond' | 'ramp' | 'skateshop'
  | 'hut' | 'pier';

export type Building = {
  kind: BuildingKind;
  /** Which place opens when you tap it (see PLACES). */
  place: string;
  x: number;
  /** Tap area: width, and height above the ground line. */
  w: number;
  h: number;
  roof?: string;
  you?: boolean;
  tall?: boolean;
  small?: boolean;
  wall?: string;
  curtain?: string;
};

export type ResidentSpot = { residentId: string; x: number; y: number };

export type Room = {
  id: RoomId;
  name: string;
  ground: 'grass' | 'plaza' | 'street' | 'sand' | 'concrete';
  left: RoomId | null;
  right: RoomId | null;
  lake?: boolean;
  buildings: Building[];
  /** Town residents who hang out here. */
  residents: ResidentSpot[];
  /** Extra townsfolk who wander and react, with no menu of their own. */
  extras: { name: string; x: number; y: number; look: number }[];
  blurb: string;
};

export const ROOMS: Record<RoomId, Room> = {
  home: {
    id: 'home', name: 'Maple Lane', ground: 'grass', left: null, right: 'square',
    blurb: "Your house and your friends' houses.",
    buildings: [
      { kind: 'house', place: 'house', x: 150, w: 170, h: 170, roof: '#ff5fa2', you: true },
      { kind: 'house', place: 'friends', x: 368, w: 160, h: 190, roof: '#2a9cff', tall: true, wall: '#eef8ff', curtain: '#9fd8ff' },
      { kind: 'house', place: 'mailbox', x: 545, w: 140, h: 160, roof: '#ffc61a', small: true, wall: '#fff8e6', curtain: '#c8f78a' },
    ],
    residents: [],
    extras: [{ name: 'Juniper', x: 440, y: 300, look: 0 }],
  },
  square: {
    id: 'square', name: 'Town Square', ground: 'plaza', left: 'home', right: 'main',
    blurb: 'The heart of town: Arcade, Town Hall and the Clothes Shop.',
    buildings: [
      { kind: 'arcade', place: 'arcade', x: 118, w: 170, h: 160 },
      { kind: 'hall', place: 'town-hall', x: 322, w: 190, h: 200 },
      { kind: 'shop', place: 'shop', x: 528, w: 170, h: 140 },
    ],
    residents: [
      { residentId: 'blip', x: 200, y: 322 },
      { residentId: 'mayor', x: 380, y: 290 },
      { residentId: 'gloria', x: 470, y: 312 },
    ],
    extras: [],
  },
  main: {
    id: 'main', name: 'Main Street', ground: 'street', left: 'square', right: 'park',
    blurb: 'Snacks, furniture and the Video & Game Rental.',
    buildings: [
      { kind: 'snack', place: 'snack-shack', x: 125, w: 160, h: 180 },
      { kind: 'homestore', place: 'home-store', x: 328, w: 170, h: 140 },
      { kind: 'video', place: 'video-rental', x: 530, w: 170, h: 140 },
    ],
    residents: [{ residentId: 'tater', x: 210, y: 300 }],
    extras: [{ name: 'Tango', x: 420, y: 320, look: 1 }],
  },
  park: {
    id: 'park', name: 'Bubble Park', ground: 'grass', left: 'main', right: 'skate', lake: true,
    blurb: 'Hang out on the bench, and visit your Bloop at the pond.',
    buildings: [
      { kind: 'pond', place: 'bloop', x: 130, w: 220, h: 60 },
      { kind: 'bench', place: 'park', x: 400, w: 220, h: 170 },
    ],
    residents: [{ residentId: 'skye', x: 260, y: 305 }],
    extras: [{ name: 'Sunny', x: 520, y: 325, look: 2 }],
  },
  skate: {
    id: 'skate', name: 'Skate Park', ground: 'concrete', left: 'park', right: 'beach',
    blurb: 'Drop in on the half-pipe and land some tricks.',
    buildings: [
      { kind: 'skateshop', place: 'skate-shop', x: 120, w: 160, h: 140 },
      { kind: 'ramp', place: 'skate-park', x: 410, w: 230, h: 110 },
    ],
    residents: [],
    extras: [
      { name: 'Grape', x: 260, y: 315, look: 3 },
      { name: 'Ollie', x: 560, y: 300, look: 4 },
    ],
  },
  beach: {
    id: 'beach', name: 'Lagoon Beach', ground: 'sand', left: 'skate', right: null,
    blurb: 'Sand, surf and the fishing pier.',
    buildings: [
      { kind: 'hut', place: 'beach', x: 150, w: 170, h: 140 },
      { kind: 'pier', place: 'fishing', x: 470, w: 240, h: 70 },
    ],
    residents: [],
    extras: [
      { name: 'Coral', x: 300, y: 320, look: 5 },
      { name: 'Reef', x: 560, y: 330, look: 6 },
    ],
  },
};

export const ROOM_ORDER: RoomId[] = ['home', 'square', 'main', 'park', 'skate', 'beach'];

/** What's behind each door. `href` is the app screen it opens. */
export type PlaceInfo = {
  name: string;
  text: string;
  actions: { label: string; href: string }[];
};

export const PLACES: Record<string, PlaceInfo> = {
  house: { name: 'Your House', text: 'Decorate your room with 2000s furniture.', actions: [{ label: 'Go inside', href: '/house' }, { label: 'Change your look', href: '/avatar' }] },
  friends: { name: "Friends' Houses", text: "Visit your friends' rooms and see who's online.", actions: [{ label: 'Friends list', href: '/friends' }] },
  mailbox: { name: 'Post Office', text: 'Send and read postcards from your friends.', actions: [{ label: 'Open your mailbox', href: '/mailbox' }] },
  arcade: { name: 'Arcade', text: 'Play games to earn coins, under neon lights and glowing cabinets.', actions: [{ label: 'Go inside', href: '/arcade' }, { label: 'Play Catch!', href: '/games/catch' }, { label: 'Play Fruit Match', href: '/games/match3' }] },
  'town-hall': { name: 'Town Hall', text: 'The Bubble Bulletin, the town mystery and the town rules.', actions: [{ label: 'Go inside', href: '/town-hall' }, { label: 'Mystery case file', href: '/mystery' }] },
  shop: { name: 'Clothes Shop', text: 'Tops, hats and shoes for your buddy, with a new collection each month.', actions: [{ label: 'Browse clothes', href: '/shop' }] },
  'snack-shack': { name: 'Snack Shack', text: "Slushies and snacks to fill your buddy's Food bar, plus a job.", actions: [{ label: 'Go inside', href: '/snack-shack' }, { label: 'Work a shift', href: '/games/snack-job' }] },
  'home-store': { name: 'Home Store', text: 'Furniture for your room: lava lamps, beanbags and bead curtains.', actions: [{ label: 'Browse furniture', href: '/home-store' }] },
  'video-rental': { name: 'Video & Game Rental', text: "Rent this week's featured game, and browse the staff picks.", actions: [{ label: 'Go inside', href: '/video-rental' }] },
  park: { name: 'Hangout Bench', text: 'Sit down and chat with buddies nearby.', actions: [{ label: 'Sit and chat', href: '/park' }] },
  bloop: { name: 'Bloop Pond', text: 'Your jelly pet loves it here.', actions: [{ label: 'Play with your Bloop', href: '/bloop' }] },
  'skate-shop': { name: 'Board Shack', text: 'Skate gear for your buddy and a look at the top trick scores.', actions: [{ label: 'Go inside', href: '/skate-park' }] },
  'skate-park': { name: 'Half-Pipe', text: 'Drop in and land tricks for coins.', actions: [{ label: 'Skate!', href: '/games/skate' }, { label: 'Skate Park info', href: '/skate-park' }] },
  beach: { name: 'Lifeguard Hut', text: 'Sun, sand and surf in the Lagoon.', actions: [{ label: 'Go inside', href: '/beach' }] },
  fishing: { name: 'Fishing Pier', text: 'Cast a line and catch shiny fish for coins.', actions: [{ label: 'Go fishing', href: '/games/fishing' }, { label: 'Beach info', href: '/beach' }] },
};

/** Which area each place is in. */
export function roomOfPlace(place: string): RoomId | undefined {
  return ROOM_ORDER.find((id) => ROOMS[id].buildings.some((b) => b.place === place));
}

// Tapping ------------------------------------------------------------------------

export type Tap =
  | { kind: 'door'; building: Building }
  | { kind: 'exit'; side: 'left' | 'right' }
  | { kind: 'ground'; x: number; y: number };

/** The exit signs at the edges. */
export function exitRect(side: 'left' | 'right') {
  const w = 108;
  return { x: side === 'left' ? 0 : SCENE_W - w - 12, y: 240, w: w + 12, h: 80 };
}

/** What a tap at scene point (x, y) means. Buddies are checked separately. */
export function hitTest(room: Room, x: number, y: number): Tap {
  for (const side of ['left', 'right'] as const) {
    if (!room[side]) continue;
    const r = exitRect(side);
    // Taps past the edge of the area (on wide screens) count too.
    const inX = side === 'left' ? x <= r.x + r.w : x >= r.x;
    if (inX && y >= r.y && y <= r.y + r.h) return { kind: 'exit', side };
  }
  for (const b of room.buildings) {
    if (Math.abs(x - b.x) <= b.w / 2 && y <= BASE + 8 && y >= BASE - b.h) return { kind: 'door', building: b };
  }
  return { kind: 'ground', x: clampX(x), y: clampY(y) };
}

export const clampX = (x: number) => Math.max(WALK.minX, Math.min(WALK.maxX, x));
export const clampY = (y: number) => Math.max(WALK.minY, Math.min(WALK.maxY, y));

/** Buddies further down the screen look a little bigger, for depth. */
export function depthScale(y: number) {
  'worklet';
  return 0.5 + ((Math.max(240, Math.min(350, y)) - 240) / 110) * 0.2;
}

/** Where you appear when you walk in from the other side. */
export function entryPoint(from: 'left' | 'right' | null, y: number) {
  if (from === 'left') return { x: 600, y, tx: 520 };
  if (from === 'right') return { x: 40, y, tx: 120 };
  return { x: 320, y: 318, tx: 320 };
}
