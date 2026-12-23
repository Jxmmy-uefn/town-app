/**
 * Glossy 2000s art for every shop item, in a 64 x 64 box.
 * Clothes are drawn on a buddy and cropped; furniture has its own drawings.
 */
import { buddyShapes, type BuddyLook } from '@/art/buddy';
import { Ctx, D, L, heartP, shine, star, st, svgDoc } from '@/art/kit';
import { catalogItem } from '@/constants/items';

type Draw = (c: Ctx) => string;

const FURNITURE: Record<string, Draw> = {
  'room-trophy': (c) =>
    `<path d="M18 58 H46 L42 50 H22 Z" fill="${c.P('#ffc61a')}"${st}/><rect x="24" y="44" width="16" height="7" rx="2" fill="${c.P('#e0a010')}"${st}/><path d="M26 44 C20 32 24 16 28 8 H36 C40 16 44 32 38 44 Z" fill="${c.P('#ffd23f')}" fill-opacity=".75"${st}/><circle cx="31" cy="34" r="4.5" fill="${c.R('#ff9a1f')}"/><circle cx="34" cy="21" r="3" fill="${c.R('#ff9a1f')}"/><path d="M12 22 Q10 34 24 36 M52 22 Q54 34 40 36" stroke="#ffc61a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="${star(32, 4, 4)}" fill="#fff6c0"/>${shine(28, 22, 1.6, 9, 0.8)}`,
  'wooden-chair': (c) =>
    `<path d="M18 30 V56 M46 30 V56" stroke="${D('#c88a4a', 0.3)}" stroke-width="4" stroke-linecap="round"/><rect x="16" y="8" width="32" height="24" rx="6" fill="${c.P('#d9a066')}"${st}/><path d="M22 14 H42 M22 20 H42 M22 26 H42" stroke="${D('#d9a066', 0.25)}" stroke-width="1.5"/><rect x="12" y="30" width="40" height="9" rx="4.5" fill="${c.P('#e8b47a')}"${st}/>${shine(26, 12, 8, 2.5, 0.6)}`,
  'round-rug': (c) =>
    `<ellipse cx="32" cy="38" rx="28" ry="16" fill="${c.P('#ff9a1f')}"${st}/><ellipse cx="32" cy="38" rx="20" ry="11" fill="${c.P('#ffd23f')}"/><ellipse cx="32" cy="38" rx="11" ry="6" fill="${c.P('#ff5fa2')}"/><path d="${star(32, 38, 4)}" fill="#fff"/>${shine(24, 30, 10, 3, 0.5)}`,
  'potted-fern': (c) =>
    `${[-50, -20, 10, 40, -80, 70].map((a, i) => `<path d="M32 36 Q${32 + Math.sin((a * Math.PI) / 180) * 14} ${14 + (i % 2) * 4} ${32 + Math.sin((a * Math.PI) / 180) * 26} ${10 + Math.abs(a) / 6}" stroke="${c.P('#3cc24a')}" stroke-width="6" fill="none" stroke-linecap="round"/>`).join('')}<path d="M18 36 H46 L42 58 H22 Z" fill="${c.P('#2a9cff')}"${st}/>${shine(26, 42, 3, 8, 0.6)}`,
  bookshelf: (c) =>
    `<rect x="12" y="6" width="40" height="54" rx="4" fill="${c.P('#c8d2de')}"${st}/>${[10, 27, 44].map((y, r) => `<rect x="15" y="${y}" width="34" height="14" fill="#f4faff"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="${16 + i * 6.5}" y="${y + 2 + ((i + r) % 2)}" width="5" height="${12 - ((i + r) % 2)}" rx="1" fill="${c.P(['#ff3b4e', '#2a9cff', '#7ad61a', '#ffc61a', '#9b5de5'][(i + r) % 5])}"/>`).join('')}`).join('')}${shine(22, 9, 8, 2, 0.6)}`,
  'arcade-cabinet': (c) =>
    `<path d="M16 6 H48 V58 H16 Z" fill="${c.P('#5a32c8')}"${st}/><rect x="16" y="6" width="32" height="8" fill="${c.P('#ff5fa2')}"/><rect x="20" y="17" width="24" height="18" rx="2" fill="${c.R('#2a9cff')}" stroke="#fff"/><path d="${star(32, 26, 5)}" fill="#ffd23f"/><rect x="18" y="38" width="28" height="7" rx="2" fill="${c.P('#2a2f4a')}"/><circle cx="25" cy="41.5" r="2.4" fill="${c.R('#ff3b4e')}"/><circle cx="33" cy="41.5" r="2" fill="${c.R('#ffd23f')}"/><circle cx="39" cy="41.5" r="2" fill="${c.R('#7ad61a')}"/>${shine(22, 9, 6, 2, 0.6)}`,
  'inflatable-chair': (c) =>
    `<ellipse cx="32" cy="50" rx="24" ry="9" fill="${c.P('#9b5de5')}" fill-opacity=".85"${st}/><ellipse cx="14" cy="38" rx="8" ry="14" fill="${c.P('#9b5de5')}" fill-opacity=".85"${st}/><ellipse cx="50" cy="38" rx="8" ry="14" fill="${c.P('#9b5de5')}" fill-opacity=".85"${st}/><ellipse cx="32" cy="26" rx="18" ry="16" fill="${c.P('#b18cff')}" fill-opacity=".85"${st}/>${shine(26, 18, 7, 4, 0.8, -20)}${shine(12, 32, 2, 5, 0.7)}`,
  'lava-lamp': (c) =>
    `<path d="M22 58 H42 L38 48 H26 Z" fill="${c.P('#c8d2de')}"${st}/><path d="M26 48 C20 34 24 16 28 8 H36 C40 16 44 34 38 48 Z" fill="${c.P('#ff5fa2')}" fill-opacity=".55"${st}/><circle cx="31" cy="38" r="5" fill="${c.R('#ffd23f')}"/><circle cx="34" cy="24" r="3.4" fill="${c.R('#ffd23f')}"/><ellipse cx="30" cy="14" rx="2.4" ry="3" fill="${c.R('#ffd23f')}"/><rect x="27" y="4" width="10" height="5" rx="2" fill="${c.P('#c8d2de')}"${st}/>${shine(28, 26, 1.6, 9, 0.7)}`,
  'bubble-tv': (c) =>
    `<rect x="8" y="10" width="48" height="40" rx="16" fill="${c.P('#ffffff')}" fill-opacity=".9"${st}/><rect x="14" y="16" width="36" height="28" rx="10" fill="${c.R('#2a9cff')}"/><path d="M20 36 Q28 24 36 32 T48 26" stroke="#7ef0ff" stroke-width="2" fill="none"/><path d="M24 50 L20 58 M40 50 L44 58" stroke="#8a97a8" stroke-width="3" stroke-linecap="round"/><path d="M26 10 L20 2 M38 10 L44 2" stroke="#8a97a8" stroke-width="1.6"/>${shine(22, 20, 7, 3, 0.7, -20)}`,
  'bead-curtain': (c) =>
    `<rect x="8" y="6" width="48" height="5" rx="2.5" fill="${c.P('#c8d2de')}"${st}/>${Array.from({ length: 8 }, (_, i) => Array.from({ length: 7 }, (_, j) => `<circle cx="${12 + i * 5.7}" cy="${15 + j * 6.5}" r="2.2" fill="${c.R(['#ff5fa2', '#ffc61a', '#2a9cff', '#7ad61a', '#9b5de5'][(i + j) % 5])}"/>`).join('')).join('')}`,
  'halfpipe-poster': (c) =>
    `<rect x="10" y="6" width="44" height="52" rx="3" fill="${c.P('#ffffff')}"${st}/><rect x="14" y="10" width="36" height="44" fill="${c.P('#16b8c8')}"/><path d="M14 54 V40 Q32 62 50 40 V54 Z" fill="${c.P('#ff9a1f')}"/><path d="M24 32 l6 -8 l6 4" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M20 20 L44 20" stroke="#ffd23f" stroke-width="3"/><text x="32" y="17" text-anchor="middle" font-size="6" font-weight="700" fill="#fff">RAD!</text>`,
  'vinyl-beanbag': (c) =>
    `<path d="M10 54 C6 38 16 18 32 18 C48 18 58 38 54 54 Q32 62 10 54 Z" fill="${c.P('#ff3b4e')}"${st}/><path d="M24 40 Q32 34 40 40" stroke="${D('#ff3b4e', 0.3)}" stroke-width="1.6" fill="none"/>${shine(24, 28, 9, 4, 0.8, -25)}${shine(44, 44, 2, 5, 0.5)}`,
  'fiber-optic-lamp': (c) =>
    `${Array.from({ length: 13 }, (_, i) => { const a = -150 + i * 10; const r = (a * Math.PI) / 180; const x = 32 + Math.cos(r) * 26, y = 44 + Math.sin(r) * 34; return `<path d="M32 44 Q${(32 + Math.cos(r) * 10).toFixed(0)} ${(30 + Math.sin(r) * 10).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)}" stroke="#ffffff" stroke-width=".8" fill="none" opacity=".7"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="2" fill="${['#ff5fa2', '#7ef0ff', '#ffd23f', '#b18cff'][i % 4]}"/>`; }).join('')}<path d="M22 58 H42 L38 44 H26 Z" fill="${c.P('#2a2f4a')}"${st}/>${shine(28, 50, 2, 4, 0.6)}`,
  'heart-beanbag': (c) => `<path d="${heartP(32, 34, 24)}" fill="${c.P('#ff5fa2')}"${st}/>${shine(22, 22, 7, 4, 0.8, -30)}`,
  'bubble-machine': (c) =>
    `<rect x="10" y="34" width="30" height="22" rx="6" fill="${c.P('#2a9cff')}"${st}/><rect x="36" y="38" width="12" height="8" rx="3" fill="${c.P('#c8d2de')}"${st}/>${[[50, 30, 6], [56, 16, 4], [44, 12, 5], [58, 40, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#bff0ff" fill-opacity=".35" stroke="#7fd3ff"/>${shine(x - r * 0.3, y - r * 0.4, r * 0.35, r * 0.2, 0.9)}`).join('')}${shine(18, 38, 6, 2, 0.6)}`,
  'mini-disco-ball': (c) =>
    `<path d="M32 2 V12" stroke="#8a97a8" stroke-width="1.6"/><circle cx="32" cy="34" r="22" fill="${c.R('#c8d2de')}"${st}/>${Array.from({ length: 5 }, (_, i) => `<path d="M10 ${22 + i * 6} H54" stroke="#fff" stroke-width=".8" opacity=".7"/>`).join('')}${Array.from({ length: 6 }, (_, i) => `<path d="M${14 + i * 7} 14 Q${12 + i * 8} 34 ${14 + i * 7} 54" stroke="#fff" stroke-width=".8" fill="none" opacity=".6"/>`).join('')}<path d="${star(24, 26, 4)}" fill="#fff"/>`,
  'flower-lamp': (c) =>
    `<path d="M32 30 V54" stroke="${c.P('#4cc21d')}" stroke-width="4"/><ellipse cx="22" cy="44" rx="7" ry="3.5" fill="${c.P('#4cc21d')}" transform="rotate(-30 22 44)"/><rect x="22" y="52" width="20" height="8" rx="3" fill="${c.P('#ff9a1f')}"${st}/>${[0, 72, 144, 216, 288].map((a) => { const r = (a * Math.PI) / 180; return `<circle cx="${(32 + 10 * Math.cos(r)).toFixed(1)}" cy="${(20 + 10 * Math.sin(r)).toFixed(1)}" r="8" fill="${c.P('#ff5fa2')}" stroke="${D('#ff5fa2', 0.3)}"/>`; }).join('')}<circle cx="32" cy="20" r="6" fill="${c.R('#ffe680')}"/>`,
  'pool-ring': (c) =>
    `<circle cx="32" cy="34" r="24" fill="none" stroke="${D('#ff7a59', 0.3)}" stroke-width="15"/><circle cx="32" cy="34" r="24" fill="none" stroke="#ff7a59" stroke-width="12"/><circle cx="32" cy="34" r="24" fill="none" stroke="#ffffff" stroke-width="12" stroke-dasharray="12.6 12.6"/>${shine(20, 18, 7, 2.5, 0.8, -30)}`,
  'neon-sign': (c) =>
    `<rect x="6" y="14" width="52" height="36" rx="8" fill="${c.P('#2a2f4a')}"${st}/><path d="M18 40 V26 l6 -6 l6 6 V40 M34 26 h12 M40 26 V40" stroke="#ff5fa2" stroke-width="6" fill="none" opacity=".35" stroke-linecap="round"/><path d="M18 40 V26 l6 -6 l6 6 V40 M34 26 h12 M40 26 V40" stroke="#ffd0ec" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="24" cy="34" r="1.6" fill="#7ef0ff"/>`,
  'skate-ramp': (c) =>
    `<path d="M4 56 V30 H12 C16 50 48 50 52 30 H60 V56 Z" fill="${c.P('#5ab8ff')}"${st}/><path d="M12 30 C16 50 48 50 52 30" stroke="#c8d2de" stroke-width="2.4" fill="none"/><rect x="24" y="38" width="16" height="4" rx="2" fill="${c.P('#ff3b4e')}"/><circle cx="27" cy="44" r="1.8" fill="#2a2f4a"/><circle cx="37" cy="44" r="1.8" fill="#2a2f4a"/>`,
  'pumpkin-lantern': (c) =>
    `<path d="M32 10 Q34 4 38 6" stroke="${c.P('#4cc21d')}" stroke-width="3" fill="none"/><ellipse cx="22" cy="36" rx="12" ry="20" fill="${c.P('#ff9a1f')}"${st}/><ellipse cx="42" cy="36" rx="12" ry="20" fill="${c.P('#ff9a1f')}"${st}/><ellipse cx="32" cy="36" rx="12" ry="22" fill="${c.P('#ffb03f')}"${st}/><path d="M24 30 l4 -5 l4 5 Z M36 30 l4 -5 l4 5 Z" fill="#ffe680"/><path d="M22 42 Q32 52 44 42 Q32 46 22 42 Z" fill="#ffe680"/>`,
  'glow-ghost': (c) =>
    `<circle cx="32" cy="32" r="26" fill="#bff6ff" opacity=".35"/><path d="M14 56 V28 C14 14 50 14 50 28 V56 L44 50 L38 56 L32 50 L26 56 L20 50 Z" fill="${c.P('#ffffff')}" stroke="#7fd3ff" stroke-width="1.4"/><ellipse cx="26" cy="30" rx="3" ry="4.4" fill="#0d2240"/><ellipse cx="38" cy="30" rx="3" ry="4.4" fill="#0d2240"/><path d="M27 40 Q32 44 37 40" stroke="#0d2240" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="22" cy="38" rx="3" ry="2" fill="#ff6f91" opacity=".5"/><ellipse cx="42" cy="38" rx="3" ry="2" fill="#ff6f91" opacity=".5"/>`,
  'aurora-lamp': (c) =>
    `<path d="M22 58 H42 L38 50 H26 Z" fill="${c.P('#2a2f4a')}"${st}/><circle cx="32" cy="28" r="22" fill="${c.R('#3a6dff')}"${st}/><path d="M12 26 Q22 16 32 26 T52 24" stroke="#7dffb0" stroke-width="4" fill="none" opacity=".8"/><path d="M14 34 Q24 26 34 34 T50 32" stroke="#b18cff" stroke-width="3" fill="none" opacity=".8"/>${shine(24, 16, 7, 4, 0.7, -25)}`,
  'flip-phone': (c) =>
    `<rect x="20" y="4" width="24" height="26" rx="5" fill="${c.P('#c8d2de')}"${st}/><rect x="24" y="8" width="16" height="16" rx="2" fill="${c.R('#7fd3ff')}"/><rect x="20" y="32" width="24" height="28" rx="5" fill="${c.P('#c8d2de')}"${st}/>${[0, 1, 2].map((r) => [0, 1, 2].map((i) => `<rect x="${24 + i * 6}" y="${36 + r * 7}" width="4.6" height="4.6" rx="1.4" fill="${c.P('#ffffff')}"/>`).join('')).join('')}${shine(28, 10, 4, 2, 0.7)}`,
  'cd-tower': (c) =>
    `<rect x="22" y="4" width="20" height="56" rx="3" fill="${c.P('#c8d2de')}"${st}/>${Array.from({ length: 9 }, (_, i) => `<rect x="24" y="${7 + i * 5.8}" width="16" height="4" rx="1" fill="${c.P(['#ff5fa2', '#2a9cff', '#ffc61a', '#7ad61a', '#9b5de5'][i % 5])}"/>`).join('')}<circle cx="50" cy="44" r="10" fill="${c.R('#e6eef6')}" stroke="#8a97a8"/><circle cx="50" cy="44" r="3" fill="#fff" stroke="#8a97a8"/>`,
  'butterfly-chair': (c) =>
    `<path d="M14 58 L24 30 M50 58 L40 30 M22 56 L42 56" stroke="#8a97a8" stroke-width="2.4" stroke-linecap="round"/><path d="M8 14 Q32 30 56 14 Q52 44 32 46 Q12 44 8 14 Z" fill="${c.P('#16b8c8')}"${st}/>${shine(24, 22, 9, 3, 0.6, 15)}`,
  'mood-light': (c) =>
    `<rect x="18" y="50" width="28" height="8" rx="3" fill="${c.P('#c8d2de')}"${st}/><circle cx="32" cy="32" r="18" fill="${c.R('#ff5fa2')}" opacity=".9"/><circle cx="32" cy="32" r="18" fill="none" stroke="#fff" stroke-width="1.4"/><circle cx="26" cy="26" r="5" fill="#ffffff" opacity=".5"/>`,
};

const CLOTHES_VIEW: Record<string, string> = { hat: '12 -20 96 84', shirt: '8 66 104 96', shoes: '18 136 84 34' };
const NEUTRAL = '#c8e6ff';

const cache = new Map<string, string>();

/** The picture for a catalog item, or a glossy sparkle if it has none yet. */
export function itemSvg(slug: string): string {
  const hit = cache.get(slug);
  if (hit) return hit;
  const item = catalogItem(slug);
  const c = new Ctx('i');
  let svg: string;
  if (item?.category === 'clothing' && item.slot && item.art) {
    const look: BuddyLook = { body: NEUTRAL, face: 'happy' };
    if (item.slot === 'hat') {
      look.hat = item.art.hat;
      look.hatC = item.art.color;
    } else if (item.slot === 'shirt') {
      look.top = item.art.top;
      look.topC = item.art.color;
      look.topC2 = item.art.color2;
    } else {
      look.shoes = item.art.shoes;
      look.shoesC = item.art.color;
    }
    svg = svgDoc(CLOTHES_VIEW[item.slot], c, buddyShapes(c, look));
  } else {
    const draw = FURNITURE[slug] ?? ((cc: Ctx) => `<path d="${star(32, 32, 20)}" fill="${cc.P('#ffd23f')}"${st}/>`);
    svg = svgDoc('0 0 64 64', c, draw(c));
  }
  cache.set(slug, svg);
  return svg;
}

void L;
