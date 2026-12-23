import type { BuddyLook } from '@/art/buddy';

/** How the town residents look as buddies (see src/lib/resident-logic.ts for who they are). */
export const RESIDENT_LOOKS: Record<string, BuddyLook> = {
  blip: { body: '#3db2ff', face: 'cool', top: 'track', topC: '#2a2f4a', topC2: '#7ef0ff', hat: 'trucker', hatC: '#ff3b4e', shoes: 'sneakers', shoesC: '#ffffff' },
  gloria: { body: '#ff7ec8', face: 'wink', top: 'popped', topC: '#ffffff', hat: 'butterfly', hatC: '#9b5de5', shoes: 'boots', shoesC: '#ff5fa2' },
  mayor: { body: '#8c7ae6', face: 'happy', top: 'argyle', topC: '#2a3fd0', topC2: '#ffd23f', hat: 'party', hatC: '#ffd23f' },
  skye: { body: '#5dd39e', face: 'grin', top: 'layered', topC: '#fff07a', extra: 'flower', extraC: '#ffffff' },
  tater: { body: '#f2b84b', face: 'happy', top: 'rugby', topC: '#ff3b4e', topC2: '#ffffff', extra: 'tuft' },
};

/** Extra townsfolk who wander and react. */
export const EXTRA_LOOKS: BuddyLook[] = [
  { body: '#4cc21d', extra: 'flower', extraC: '#ffd23f', face: 'happy', top: 'layered', topC: '#2a2f4a' },
  { body: '#16b8c8', extra: 'shades', extraC: '#ff7a59', face: 'cool', top: 'varsity', topC: '#2a3fd0' },
  { body: '#ffc61a', extra: 'star', extraC: '#ff5fa2', face: 'grin', top: 'argyle', topC: '#ff3b4e' },
  { body: '#9b5de5', extra: 'tuft', face: 'happy', top: 'puffer', topC: '#3fe0a8', shoes: 'skate', shoesC: '#2a2f4a' },
  { body: '#ff7a1f', face: 'grin', top: 'hoodie', topC: '#2a2f4a', hat: 'trucker', hatC: '#7ad61a', shoes: 'skate', shoesC: '#ffffff' },
  { body: '#ff5fa2', extra: 'flower', extraC: '#ffffff', face: 'wink', top: 'rugby', topC: '#16b8c8' },
  { body: '#2a9cff', extra: 'shades', extraC: '#ffd23f', face: 'cool', top: 'graphic', topC: '#ffffff', hat: 'cap', hatC: '#ff9a1f' },
];
