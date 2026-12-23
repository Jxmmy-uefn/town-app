/**
 * The town: a row of walkable areas, each one screen wide, running from Lagoon Beach
 * by the sea up to the Mountain Top. Walk off an edge to reach the next one. Scenes are 640 x 360; buildings stand on the line y = BASE.
 * No imports from the app, so the tests can load this file directly.
 */

export const SCENE_W = 640;
export const SCENE_H = 360;
/** The back row, where buildings stand. Everything in front of it is open floor. */
export const BASE = 150;
/** Buildings at the back are drawn at this size. */
export const BUILDING_SCALE = 0.75;
/** Where buddies can walk: the whole floor, seen from above. */
export const WALK = { minX: 30, maxX: 610, minY: 164, maxY: 350 };

export type RoomId = 'beach' | 'boardwalk' | 'skate' | 'park' | 'main' | 'square' | 'home' | 'trail' | 'village' | 'summit';
export type BuildingKind =
  | 'house' | 'arcade' | 'hall' | 'shop' | 'snack' | 'homestore' | 'video' | 'bench' | 'pond' | 'ramp' | 'skateshop'
  | 'hut' | 'pier' | 'lighthouse' | 'icecream' | 'cabin' | 'campfire' | 'lodge' | 'skishop' | 'sled' | 'telescope';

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
  ground: 'grass' | 'plaza' | 'street' | 'sand' | 'concrete' | 'planks' | 'forest' | 'snow';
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
    id: 'home', name: 'Maple Lane', ground: 'grass', left: 'square', right: 'trail',
    blurb: "Your house and your friends' houses.",
    buildings: [
      { kind: 'house', place: 'house', x: 150, w: 170, h: 170, roof: '#ff5fa2', you: true },
      { kind: 'house', place: 'friends', x: 368, w: 160, h: 190, roof: '#2a9cff', tall: true, wall: '#eef8ff', curtain: '#9fd8ff' },
      { kind: 'house', place: 'mailbox', x: 545, w: 140, h: 160, roof: '#ffc61a', small: true, wall: '#fff8e6', curtain: '#c8f78a' },
    ],
    residents: [],
    extras: [{ name: 'Juniper', x: 440, y: 268, look: 0 }],
  },
  square: {
    id: 'square', name: 'Town Square', ground: 'plaza', left: 'main', right: 'home',
    blurb: 'The heart of town: Arcade, Town Hall and the Clothes Shop.',
    buildings: [
      { kind: 'arcade', place: 'arcade', x: 118, w: 170, h: 160 },
      { kind: 'hall', place: 'town-hall', x: 322, w: 190, h: 200 },
      { kind: 'shop', place: 'shop', x: 528, w: 170, h: 140 },
    ],
    residents: [
      { residentId: 'blip', x: 200, y: 305 },
      { residentId: 'mayor', x: 380, y: 252 },
      { residentId: 'gloria', x: 470, y: 288 },
    ],
    extras: [],
  },
  main: {
    id: 'main', name: 'Main Street', ground: 'street', left: 'park', right: 'square',
    blurb: 'Snacks, furniture and the Video & Game Rental.',
    buildings: [
      { kind: 'snack', place: 'snack-shack', x: 125, w: 160, h: 180 },
      { kind: 'homestore', place: 'home-store', x: 328, w: 170, h: 140 },
      { kind: 'video', place: 'video-rental', x: 530, w: 170, h: 140 },
    ],
    residents: [{ residentId: 'tater', x: 210, y: 268 }],
    extras: [{ name: 'Tango', x: 420, y: 301, look: 1 }],
  },
  park: {
    id: 'park', name: 'Bubble Park', ground: 'grass', left: 'skate', right: 'main', lake: true,
    blurb: 'Hang out on the bench, and visit your Bloop at the pond.',
    buildings: [
      { kind: 'pond', place: 'bloop', x: 130, w: 220, h: 60 },
      { kind: 'bench', place: 'park', x: 400, w: 220, h: 170 },
    ],
    residents: [{ residentId: 'skye', x: 260, y: 277 }],
    extras: [{ name: 'Sunny', x: 520, y: 310, look: 2 }],
  },
  skate: {
    id: 'skate', name: 'Skate Park', ground: 'concrete', left: 'boardwalk', right: 'park',
    blurb: 'Drop in on the half-pipe and land some tricks.',
    buildings: [
      { kind: 'skateshop', place: 'skate-shop', x: 120, w: 160, h: 140 },
      { kind: 'ramp', place: 'skate-park', x: 410, w: 230, h: 110 },
    ],
    residents: [],
    extras: [
      { name: 'Grape', x: 260, y: 293, look: 3 },
      { name: 'Ollie', x: 560, y: 268, look: 4 },
    ],
  },
  beach: {
    id: 'beach', name: 'Lagoon Beach', ground: 'sand', left: null, right: 'boardwalk',
    blurb: 'Where the town meets the sea: sand, surf and the fishing pier.',
    buildings: [
      { kind: 'hut', place: 'beach', x: 150, w: 170, h: 140 },
      { kind: 'pier', place: 'fishing', x: 470, w: 240, h: 70 },
    ],
    residents: [],
    extras: [
      { name: 'Coral', x: 300, y: 301, look: 5 },
      { name: 'Reef', x: 560, y: 318, look: 6 },
    ],
  },
  boardwalk: {
    id: 'boardwalk', name: 'Boardwalk', ground: 'planks', left: 'beach', right: 'skate',
    blurb: 'A wooden walk by the waves, with the lighthouse and the ice cream cart.',
    buildings: [
      { kind: 'lighthouse', place: 'lighthouse', x: 140, w: 120, h: 210 },
      { kind: 'icecream', place: 'ice-cream', x: 440, w: 150, h: 120 },
    ],
    residents: [],
    extras: [
      { name: 'Marina', x: 280, y: 288, look: 2 },
      { name: 'Gull', x: 560, y: 318, look: 5 },
    ],
  },
  trail: {
    id: 'trail', name: 'Pine Trail', ground: 'forest', left: 'home', right: 'village',
    blurb: 'A shady path through the pines, on the way up the mountain.',
    buildings: [
      { kind: 'cabin', place: 'ranger', x: 150, w: 170, h: 140 },
      { kind: 'campfire', place: 'campfire', x: 440, w: 170, h: 70 },
    ],
    residents: [],
    extras: [
      { name: 'Hazel', x: 330, y: 268, look: 0 },
      { name: 'Birch', x: 560, y: 311, look: 3 },
    ],
  },
  village: {
    id: 'village', name: 'Ski Village', ground: 'snow', left: 'trail', right: 'summit',
    blurb: 'Snowy cabins at the foot of the mountain. Warm up in the lodge!',
    buildings: [
      { kind: 'lodge', place: 'lodge', x: 170, w: 210, h: 170 },
      { kind: 'skishop', place: 'ski-shop', x: 480, w: 160, h: 130 },
    ],
    residents: [],
    extras: [
      { name: 'Flurry', x: 330, y: 295, look: 4 },
      { name: 'Cocoa', x: 590, y: 268, look: 1 },
    ],
  },
  summit: {
    id: 'summit', name: 'Mountain Top', ground: 'snow', left: 'village', right: null,
    blurb: 'The very top of town. You can see all the way down to the beach!',
    buildings: [
      { kind: 'telescope', place: 'lookout', x: 140, w: 110, h: 110 },
      { kind: 'sled', place: 'sled', x: 440, w: 230, h: 100 },
    ],
    residents: [],
    extras: [{ name: 'Summit', x: 300, y: 301, look: 6 }],
  },
};

/** From the sea to the mountain, left to right. */
export const ROOM_ORDER: RoomId[] = ['beach', 'boardwalk', 'skate', 'park', 'main', 'square', 'home', 'trail', 'village', 'summit'];

/** Where each area sits on the town map, as fractions of its width and height. */
export const MAP_SPOTS: Record<RoomId, { x: number; y: number }> = {
  beach: { x: 0.12, y: 0.84 },
  boardwalk: { x: 0.2, y: 0.66 },
  skate: { x: 0.22, y: 0.4 },
  park: { x: 0.36, y: 0.56 },
  main: { x: 0.48, y: 0.72 },
  square: { x: 0.6, y: 0.58 },
  home: { x: 0.58, y: 0.32 },
  trail: { x: 0.72, y: 0.4 },
  village: { x: 0.82, y: 0.6 },
  summit: { x: 0.9, y: 0.22 },
};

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
  lighthouse: { name: 'Lighthouse', text: 'Climb the spiral stairs and look out over the waves. On a clear day you can see the mountain at the other end of town.', actions: [{ label: 'Beach info', href: '/beach' }] },
  'ice-cream': { name: 'Ice Cream Cart', text: 'Rainbow sherbet and soft serve. Snacks fill up your Food bar.', actions: [{ label: 'Get a snack', href: '/snack-shack' }] },
  ranger: { name: 'Ranger Cabin', text: 'The ranger writes down everything strange that happens in town.', actions: [{ label: 'Mystery case file', href: '/mystery' }, { label: 'Sticker Book', href: '/stickers' }] },
  campfire: { name: 'Campfire', text: 'Sit by the fire, toast a marshmallow and swap stories with buddies.', actions: [{ label: 'Sit and chat', href: '/park' }] },
  lodge: { name: 'Ski Lodge', text: 'Hot cocoa, a crackling fireplace and comfy beanbags.', actions: [{ label: 'Get a hot snack', href: '/snack-shack' }, { label: 'Games with Friends', href: '/duel' }] },
  'ski-shop': { name: 'Snow Gear', text: 'Puffer vests, hoodies and beanies for the cold.', actions: [{ label: 'Browse clothes', href: '/shop' }] },
  lookout: { name: 'Lookout', text: 'From up here you can see the whole town: the Ski Village, the Pine Trail, the rooftops of Town Square, and the beach far below.', actions: [] },
  sled: { name: 'Sled Run', text: 'Race down the mountain! Dodge the trees and grab the snowflakes.', actions: [{ label: 'Race down', href: '/games/sled' }] },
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
    if (Math.abs(x - b.x) <= (b.w * BUILDING_SCALE) / 2 && y <= BASE + 8 && y >= BASE - b.h * BUILDING_SCALE) return { kind: 'door', building: b };
  }
  return { kind: 'ground', x: clampX(x), y: clampY(y) };
}

export const clampX = (x: number) => Math.max(WALK.minX, Math.min(WALK.maxX, x));
export const clampY = (y: number) => Math.max(WALK.minY, Math.min(WALK.maxY, y));

/** Buddies further down the screen look a little bigger, for depth. */
export function depthScale(y: number) {
  'worklet';
  return 0.4 + ((Math.max(164, Math.min(350, y)) - 164) / 186) * 0.28;
}

/** Where you appear when you walk in from the other side. */
export function entryPoint(from: 'left' | 'right' | null, y: number) {
  if (from === 'left') return { x: 600, y, tx: 520 };
  if (from === 'right') return { x: 40, y, tx: 120 };
  return { x: 320, y: 290, tx: 320 };
}
