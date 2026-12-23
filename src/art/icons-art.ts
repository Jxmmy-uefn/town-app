/** Glossy pictures for snacks and minigames, in a 64 x 64 box. */
import { Ctx, D, shine, star, st, svgDoc } from '@/art/kit';

type Draw = (c: Ctx) => string;

const ICONS: Record<string, Draw> = {
  // Snacks
  'fruit-pouch': (c) =>
    `<path d="M16 10 H48 L52 56 H12 Z" fill="${c.P('#ff5fa2')}"${st}/><path d="M16 10 H48 V16 H16 Z" fill="${c.P('#ffffff')}"/><circle cx="26" cy="36" r="7" fill="${c.R('#ff3b4e')}"/><circle cx="38" cy="40" r="6" fill="${c.R('#9b5de5')}"/><circle cx="33" cy="28" r="5" fill="${c.R('#ffd23f')}"/>${shine(20, 24, 2.5, 10, 0.6)}`,
  'gummy-worms': (c) =>
    [['#ff3b4e', '#ffd23f', 18], ['#2a9cff', '#7ad61a', 32], ['#ff9a1f', '#ff5fa2', 46]]
      .map(([a, b, y]) => `<path d="M10 ${y} q9 -10 18 0 t18 0 t14 -2" stroke="${a}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M10 ${y} q9 -10 18 0" stroke="${b}" stroke-width="8" fill="none" stroke-linecap="round"/>`)
      .join('') + shine(20, 14, 6, 2, 0.6),
  'cheesy-puffs': (c) =>
    `<path d="M14 18 H50 L46 58 H18 Z" fill="${c.P('#2a9cff')}"${st}/>${[[22, 14], [32, 10], [42, 14], [27, 6], [37, 4]].map(([x, y]) => `<ellipse cx="${x}" cy="${y + 6}" rx="6" ry="4" fill="${c.R('#ff9a1f')}" transform="rotate(${x - 30} ${x} ${y + 6})"/>`).join('')}<path d="${star(32, 38, 9)}" fill="${c.P('#ffd23f')}" stroke="#c48a00"/>`,
  'blue-slushie': (c) =>
    `<path d="M18 14 H46 L42 60 H22 Z" fill="#ffffff" fill-opacity=".6" stroke="#fff" stroke-width="1.5"/><path d="M19.5 28 H44.5 L42 60 H22 Z" fill="${c.P('#2a9cff')}"/><path d="M15 14 C15 0 49 0 49 14 Z" fill="#ffffff" fill-opacity=".75" stroke="#fff"/><rect x="14" y="12" width="36" height="4" rx="2" fill="${c.P('#ffffff')}"/><path d="M36 8 L44 -6" stroke="#ff5fa2" stroke-width="3.4" stroke-linecap="round"/>${shine(25, 40, 2.6, 12, 0.7)}`,
  'toaster-tart': (c) =>
    `<rect x="10" y="12" width="44" height="40" rx="6" fill="${c.P('#e8b47a')}"${st}/><rect x="16" y="18" width="32" height="28" rx="4" fill="${c.P('#ff8ad0')}"/>${[[22, 24, '#ffd23f'], [36, 22, '#7ef0ff'], [28, 36, '#7ad61a'], [42, 38, '#ffffff'], [20, 40, '#9b5de5']].map(([x, y, k]) => `<rect x="${x}" y="${y}" width="5" height="2.4" rx="1.2" fill="${k}" transform="rotate(${(x as number) * 7} ${x} ${y})"/>`).join('')}${shine(24, 20, 9, 2.5, 0.6)}`,
  'pizza-bagel': (c) =>
    `<circle cx="32" cy="34" r="24" fill="${c.R('#e8b47a')}"${st}/><circle cx="32" cy="34" r="18" fill="${c.R('#ff7a1f')}"/><circle cx="32" cy="34" r="7" fill="${D('#e8b47a', 0.3)}"/>${[[22, 26], [42, 28], [24, 44], [42, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${c.R('#ff3b4e')}"/>`).join('')}${shine(24, 18, 8, 3, 0.6, -20)}`,
  // Minigames
  catch: (c) =>
    `<path d="M10 34 H54 L48 58 H16 Z" fill="${c.P('#e8b47a')}"${st}/><path d="M14 42 H50 M16 50 H48" stroke="${D('#e8b47a', 0.3)}" stroke-width="1.6"/><circle cx="24" cy="20" r="8" fill="${c.R('#ff3b4e')}"/><circle cx="42" cy="12" r="7" fill="${c.R('#ffd23f')}"/><path d="${star(36, 28, 6)}" fill="${c.P('#7ef0ff')}"/>`,
  match3: (c) =>
    [[0, 0, '#ff3b4e'], [1, 0, '#9b5de5'], [2, 0, '#ffd23f'], [0, 1, '#7ad61a'], [1, 1, '#ff3b4e'], [2, 1, '#2a9cff'], [0, 2, '#ffd23f'], [1, 2, '#ff3b4e'], [2, 2, '#7ad61a']]
      .map(([x, y, k]) => `<circle cx="${14 + (x as number) * 18}" cy="${14 + (y as number) * 18}" r="7.5" fill="${c.R(k as string)}" stroke="#fff"/>`)
      .join(''),
  'snack-job': (c) =>
    `<rect x="8" y="38" width="48" height="8" rx="4" fill="${c.P('#c8d2de')}"${st}/><path d="M18 14 h12 l-2 24 h-8 z" fill="${c.P('#ff5fa2')}"${st}/><path d="M36 22 h14 l-2 16 h-10 z" fill="${c.P('#2a9cff')}"${st}/><path d="M16 50 H48 L44 58 H20 Z" fill="${c.P('#ffd23f')}"${st}/>`,
  skate: (c) =>
    `<path d="M6 30 Q32 44 58 30" stroke="${c.P('#ff7a1f')}" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M8 28 Q32 42 56 28" stroke="#ffffff" stroke-width="2" fill="none" opacity=".6"/><circle cx="18" cy="44" r="5" fill="${c.R('#ffd23f')}"/><circle cx="46" cy="44" r="5" fill="${c.R('#ffd23f')}"/><path d="${star(32, 16, 8)}" fill="${c.P('#7ef0ff')}" stroke="#2a7ac8"/>`,
  sled: (c) =>
    `<path d="M4 44 L60 20 V60 H4 Z" fill="${c.P('#f4faff')}" stroke="#c8e6ff"/><path d="M10 40 H48 Q56 40 54 32" stroke="#8a97a8" stroke-width="3" fill="none" stroke-linecap="round" transform="rotate(-18 32 36)"/><rect x="10" y="28" width="38" height="8" rx="4" fill="${c.P('#ff3b4e')}" transform="rotate(-18 32 36)"${st}/><path d="M44 4 L54 22 H34 Z" fill="${c.P('#2fae4f')}"${st}/><path d="${star(18, 14, 7)}" fill="${c.P('#ffd23f')}" stroke="#c48a00"/>`,
  fishing: (c) =>
    `<path d="M8 40 Q20 34 32 40 T56 40 V60 H8 Z" fill="${c.P('#16b8c8')}"/><path d="M14 8 Q40 4 50 30" stroke="#8a97a8" stroke-width="2.4" fill="none"/><path d="M50 30 V40" stroke="#8a97a8" stroke-width="1"/><path d="M20 46 C26 38 38 38 42 46 C38 54 26 54 20 46 Z M42 46 L50 40 V52 Z" fill="${c.P('#ff9a1f')}"${st}/><circle cx="26" cy="45" r="1.6" fill="#0d2240"/>${shine(30, 42, 5, 1.6, 0.7)}`,
};

const cache = new Map<string, string>();

export function iconSvg(id: string): string {
  const hit = cache.get(id);
  if (hit) return hit;
  const c = new Ctx('n');
  const draw = ICONS[id] ?? ((cc: Ctx) => `<path d="${star(32, 32, 20)}" fill="${cc.P('#ffd23f')}"${st}/>`);
  const svg = svgDoc('0 -6 64 70', c, draw(c));
  cache.set(id, svg);
  return svg;
}
