/**
 * The five Aero "flavors" (color sets) and the time-of-day cycle.
 * Picked 2026-11-03: Classic Aero by day, Sunrise Pop at sunrise and sunset,
 * Aurora Night at night. Lagoon Beach uses the Lagoon look in the daytime.
 */

export type FlavorId = 'classic' | 'lagoon' | 'night' | 'eco' | 'sunrise';

export type Flavor = {
  name: string;
  dark?: boolean;
  sky: [string, string, string];
  hill1: string;
  hill2: string;
  rim: string;
  path: string;
  water: [string, string, string];
  orb: 'sun' | 'moon';
  sunC: string;
  glow: string;
  cloud: string;
  streak: [string, string, string];
  roof: string;
  glassC: string;
  tree: string;
  float: 'bubbles' | 'fireflies' | 'leaves';
  tint: string;
  btn1: string;
  btn2: string;
  pops: [string, string];
  /** Page background behind menus, top to bottom. */
  page: [string, string, string];
};

export const FLAVORS: Record<FlavorId, Flavor> = {
  classic: {
    name: 'Classic Aero',
    sky: ['#0a5fc8', '#4fb8ff', '#d8f6ff'], hill1: '#7fdc6a', hill2: '#36b14a', rim: '#ffffff', path: '#eaf6ff',
    water: ['#bff6ff', '#2aa8f0', '#0a6fd8'], orb: 'sun', sunC: '#fffbe0', glow: '#ffffff', cloud: '#ffffff',
    streak: ['#ffffff', '#ffffff', '#ffffff'], roof: '#5ccf24', glassC: '#7fd3ff', tree: '#3cc24a', float: 'bubbles',
    tint: '#bff0ff', btn1: '#2a9cff', btn2: '#5ccf24', pops: ['#ff9a1f', '#ff5fa2'], page: ['#9fdcff', '#dff6ff', '#e9fbe3'],
  },
  lagoon: {
    name: 'Lagoon',
    sky: ['#0a7fb0', '#3fd0e0', '#dffffb'], hill1: '#6fe0b8', hill2: '#22b894', rim: '#ffffff', path: '#fff2cc',
    water: ['#c8fff6', '#1fc8d8', '#0a8fb0'], orb: 'sun', sunC: '#fffbe0', glow: '#ffffff', cloud: '#ffffff',
    streak: ['#ffffff', '#ffffff', '#ffffff'], roof: '#ff7a59', glassC: '#7fe6e8', tree: '#22c48a', float: 'bubbles',
    tint: '#c8fff6', btn1: '#16b8c8', btn2: '#ff7a59', pops: ['#ffd23f', '#ff7a59'], page: ['#7fe6e8', '#d8fffb', '#fff6dc'],
  },
  night: {
    name: 'Aurora Night',
    dark: true,
    sky: ['#060d2e', '#15307a', '#2f6ac8'], hill1: '#1f9e88', hill2: '#127060', rim: '#7dffb0', path: '#a8c4e8',
    water: ['#7fb8ff', '#2a5fc8', '#0b2a6e'], orb: 'moon', sunC: '#eef4ff', glow: '#b8d8ff', cloud: '#5b77b8',
    streak: ['#7dffb0', '#7ef0ff', '#b18cff'], roof: '#7a5cff', glassC: '#6fa8ff', tree: '#1fae7a', float: 'fireflies',
    tint: '#e8ff9a', btn1: '#3a6dff', btn2: '#22c6a8', pops: ['#ffe680', '#b18cff'], page: ['#0b1640', '#16306e', '#1f4f8a'],
  },
  eco: {
    name: 'Eco Leaf',
    sky: ['#2f9cf0', '#9fe0ff', '#f0ffe0'], hill1: '#a8e85a', hill2: '#4cb52a', rim: '#f0ffd0', path: '#f4ffe6',
    water: ['#d8fff0', '#4fd0a8', '#1a9e7a'], orb: 'sun', sunC: '#fffbe0', glow: '#ffffff', cloud: '#ffffff',
    streak: ['#ffffff', '#f0ffd0', '#ffffff'], roof: '#4cb52a', glassC: '#b8f0c8', tree: '#2fae3a', float: 'leaves',
    tint: '#d8fff0', btn1: '#4cc21d', btn2: '#2a9cff', pops: ['#ffc61a', '#ff7a59'], page: ['#bdf0a0', '#eaffdf', '#f6ffe8'],
  },
  sunrise: {
    name: 'Sunrise Pop',
    sky: ['#ff6fae', '#ffad8a', '#fff0c8'], hill1: '#9ef0b8', hill2: '#4fd18a', rim: '#ffffff', path: '#fff6ea',
    water: ['#ffe0f0', '#ff8ac0', '#d94f9a'], orb: 'sun', sunC: '#fff2b0', glow: '#fff2b0', cloud: '#fff4f0',
    streak: ['#ffffff', '#ffffff', '#ffffff'], roof: '#ff5fa2', glassC: '#ffc8e6', tree: '#3fcf8a', float: 'bubbles',
    tint: '#ffd0ea', btn1: '#ff5fa2', btn2: '#ff9a1f', pops: ['#9b5de5', '#ffd23f'], page: ['#ffc2dc', '#ffe6d2', '#fff6dc'],
  },
};

export type TimeOfDay = 'sunrise' | 'day' | 'sunset' | 'night';

/** Sunrise 6-9am, daytime 9am-6pm, sunset 6-8pm, night 8pm-6am, on the phone's clock. */
export function timeOfDay(now: Date = new Date()): TimeOfDay {
  const h = now.getHours();
  if (h >= 6 && h < 9) return 'sunrise';
  if (h >= 9 && h < 18) return 'day';
  if (h >= 18 && h < 20) return 'sunset';
  return 'night';
}

export const TIME_NAMES: Record<TimeOfDay, string> = { sunrise: 'Sunrise', day: 'Daytime', sunset: 'Sunset', night: 'Night' };

/** Which flavor an area uses at a time of day. */
export function flavorFor(time: TimeOfDay, area?: string): FlavorId {
  if (time === 'night') return 'night';
  if (time === 'sunrise' || time === 'sunset') return 'sunrise';
  if (area === 'beach' || area === 'boardwalk') return 'lagoon';
  if (area === 'trail') return 'eco';
  if (area === 'skate') return 'eco';
  return 'classic';
}
