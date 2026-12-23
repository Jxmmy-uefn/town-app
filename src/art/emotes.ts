/** Icons for feelings, moves and the little effects that puff out of buddies. */
import { Ctx, heartP, shine, star, svgDoc } from '@/art/kit';
import type { FxId } from '@/town/moves';

const ICONS: Record<string, () => string> = {
  heart: () => `<path d="${heartP(0, -1, 10)}" fill="#ff3b6b" stroke="#a8123a" stroke-width="1"/>${shine(-4, -6, 3, 2, 0.8, -30)}`,
  star: () => `<path d="${star(0, 0, 11)}" fill="#ffd23f" stroke="#c48a00" stroke-width="1" stroke-linejoin="round"/>${shine(-3, -4, 3, 2, 0.8)}`,
  smile: () => `<circle r="10" fill="#ffd23f" stroke="#c48a00"/><circle cx="-3.5" cy="-2" r="1.6" fill="#3a2a00"/><circle cx="3.5" cy="-2" r="1.6" fill="#3a2a00"/><path d="M-5 3 Q0 8 5 3" stroke="#3a2a00" stroke-width="1.6" fill="none" stroke-linecap="round"/>${shine(-3, -6, 4, 2, 0.7)}`,
  laugh: () => `<circle r="10" fill="#ffd23f" stroke="#c48a00"/><path d="M-6.5 -5 L-2.5 -2.5 L-6.5 0 M6.5 -5 L2.5 -2.5 L6.5 0" stroke="#3a2a00" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-6 2 Q0 11 6 2 Z" fill="#7a1f3a"/>${shine(-3, -6, 4, 2, 0.7)}`,
  sad: () => `<circle r="10" fill="#9fd8ff" stroke="#2a7ac8"/><circle cx="-3.5" cy="-2" r="1.6" fill="#0d2240"/><circle cx="3.5" cy="-2" r="1.6" fill="#0d2240"/><path d="M-5 6 Q0 1 5 6" stroke="#0d2240" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M5 1 q2 3 0 4 q-2 -1 0 -4" fill="#2a9cff"/>`,
  note: () => `<path d="M-3 6 V-9 L8 -11 V3" stroke="#6a3fd0" stroke-width="2.2" fill="none"/><ellipse cx="-6" cy="6" rx="4" ry="3" fill="#9b5de5"/><ellipse cx="5" cy="3" rx="4" ry="3" fill="#9b5de5"/>`,
  wow: () => `<rect x="-2.5" y="-11" width="5" height="14" rx="2.5" fill="#ff9a1f"/><circle cy="8" r="2.8" fill="#ff9a1f"/>`,
  huh: () => `<path d="M-5 -5 C-5 -12 6 -12 6 -5 C6 0 1 0 1 4" stroke="#2a9cff" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="1" cy="9" r="2.4" fill="#2a9cff"/>`,
  cool: () => `<circle r="10" fill="#ffd23f" stroke="#c48a00"/><rect x="-8" y="-4" width="16" height="5" rx="2.5" fill="#14213d"/><path d="M-4 4 Q1 7 5 3" stroke="#3a2a00" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  angry: () => `<circle r="10" fill="#ff7a59" stroke="#c8402a"/><path d="M-7 -5 L-2 -3 M7 -5 L2 -3" stroke="#3a1200" stroke-width="1.7" stroke-linecap="round"/><circle cx="-3.5" cy="0" r="1.5" fill="#3a1200"/><circle cx="3.5" cy="0" r="1.5" fill="#3a1200"/><path d="M-4 6 Q0 3 4 6" stroke="#3a1200" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
  sleepy: () => `<text x="-9" y="6" font-family="Verdana, sans-serif" font-weight="700" font-size="15" fill="#2a7ac8">Z</text><text x="3" y="-2" font-family="Verdana, sans-serif" font-weight="700" font-size="10" fill="#7fb8ff">z</text>`,
  silly: () => `<circle r="10" fill="#ffd23f" stroke="#c48a00"/><circle cx="-3.5" cy="-2.5" r="1.6" fill="#3a2a00"/><path d="M6 -5 L2.5 -2.5 L6 0" stroke="#3a2a00" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-5 2.5 Q0 6.5 5 2.5" stroke="#3a2a00" stroke-width="1.5" fill="none" stroke-linecap="round"/><path d="M-1 4.5 Q-1 9.5 1.5 9.5 Q4 9.5 3.5 4" fill="#ff6f91"/>`,
  dance: () => `<path d="M-6 5 V-7 L5 -9 V3" stroke="#6a3fd0" stroke-width="2" fill="none"/><ellipse cx="-8.5" cy="5" rx="3.4" ry="2.6" fill="#9b5de5"/><ellipse cx="2.5" cy="3" rx="3.4" ry="2.6" fill="#9b5de5"/><path d="M8 -4 q3 3 0 6 M10.5 -6 q4.5 5 0 10" stroke="#ff5fa2" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
  cheer: () => ([[-7, -6, 5], [6, -8, 4], [0, 4, 9]] as const).map(([x, y, r]) => `<path d="${star(x, y, r)}" fill="#ffd23f" stroke="#c48a00" stroke-width=".9" stroke-linejoin="round"/>`).join(''),
  spin: () => `<path d="M8 -3 A8.5 8.5 0 1 0 6 6" stroke="#2a9cff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M4 -7 L10 -3 L4 0" fill="none" stroke="#2a9cff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  flip: () => `<path d="M-8 8 C-12 -4 -4 -12 3 -10 C10 -8 11 0 6 4" stroke="#ff9a1f" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M1 0 L6 5 L11 1" fill="none" stroke="#ff9a1f" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
  bow: () => `<path d="M-1 0 C-8 -9 -13 -2 -11 3 C-9 7 -4 4 -1 0 Z M1 0 C8 -9 13 -2 11 3 C9 7 4 4 1 0 Z" fill="#ff5fa2" stroke="#b8236a" stroke-width="1"/><circle r="3" fill="#ff8ac0" stroke="#b8236a" stroke-width="1"/><path d="M-2 2 L-5 10 M2 2 L5 10" stroke="#ff5fa2" stroke-width="2.4" stroke-linecap="round"/>`,
  pose: () => `<path d="M0 -12 L2.5 -2.5 L12 0 L2.5 2.5 L0 12 L-2.5 2.5 L-12 0 L-2.5 -2.5 Z" fill="#7fd3ff" stroke="#2a7ac8" stroke-width="1" stroke-linejoin="round"/><circle r="2.4" fill="#fff"/>`,
  wave: () => `<path d="M-6 8 C-10 0 -8 -8 -4 -10 C-2 -11 0 -9 -1 -6 L0 -11 C1 -13 4 -13 4 -10 L4 -5 L6 -10 C7 -12 10 -11 9 -8 L6 2 C5 7 0 10 -6 8 Z" fill="#ffd0a8" stroke="#c48a5a" stroke-width="1"/><path d="M8 -12 q4 2 4 6 M11 -14 q5 3 5 9" stroke="#2a9cff" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
};

const cache = new Map<string, string>();

/** An emote icon, drawn in a 28 x 28 box. */
export function emoteIcon(id: string): string {
  const hit = cache.get(id);
  if (hit) return hit;
  const draw = ICONS[id] ?? ICONS.smile;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14 -14 28 28">${draw()}</svg>`;
  cache.set(id, svg);
  return svg;
}

const FX: Record<FxId, string> = {
  heart: `<path d="${heartP(0, 0, 5.5)}" fill="#ff3b6b" stroke="#fff" stroke-width=".9"/>`,
  note: `<path d="M-1 4 V-6 L5 -7 V2" stroke="#6a3fd0" stroke-width="1.6" fill="none"/><ellipse cx="-3" cy="4" rx="2.8" ry="2.1" fill="#9b5de5"/><ellipse cx="3" cy="2" rx="2.8" ry="2.1" fill="#9b5de5"/>`,
  tear: `<path d="M0 -4 Q3.2 1 0 3.2 Q-3.2 1 0 -4 Z" fill="#7fd3ff" stroke="#fff" stroke-width=".6"/>`,
  steam: `<circle r="4.5" fill="#fff" opacity=".95" stroke="#cfdbe8" stroke-width=".8"/>`,
  z: `<text font-family="Verdana, sans-serif" font-weight="700" font-size="12" fill="#2a7ac8" stroke="#fff" stroke-width=".8" text-anchor="middle" y="4">Z</text>`,
  sparkle: `<path d="M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3 Z" fill="#ffd23f" stroke="#fff" stroke-width=".5"/>`,
  dust: `<circle r="3.6" fill="#ffffff" opacity=".85"/>`,
};

/** An effect shape in a 16 x 16 box. */
export function fxIcon(kind: FxId): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 16 16">${FX[kind]}</svg>`;
}

/** The round glass orb for the taskbar's town map button. */
export function orbIcon(): string {
  const c = new Ctx('o');
  return svgDoc(
    '0 0 24 24',
    c,
    `<path d="M12 2 L14.2 9.8 L22 12 L14.2 14.2 L12 22 L9.8 14.2 L2 12 L9.8 9.8 Z" fill="#fff" opacity=".95"/><circle cx="12" cy="12" r="2.2" fill="#2aa8f0"/>`,
  );
}
