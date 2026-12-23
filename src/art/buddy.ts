/**
 * The glossy messenger-style buddy: a glass-ball head, a smooth one-color body,
 * round hands and a simple face. Drawn in a 120 x 168 box; feet rest at y = 157.
 */
import { Ctx, D, L, heartP, lum, partOfCurve, shine, star, svgDoc } from '@/art/kit';

export type FaceId =
  | 'happy' | 'grin' | 'wink' | 'cool' | 'love' | 'star' | 'laugh' | 'sad'
  | 'cry' | 'angry' | 'wow' | 'huh' | 'sleepy' | 'silly' | 'shy' | 'dizzy';
export type ArmPose = 'rest' | 'wave' | 'waveL' | 'cheer' | 'droop' | 'hips' | 'pose';
export type TopId =
  | 'none' | 'graphic' | 'layered' | 'rugby' | 'popped' | 'track' | 'varsity' | 'hoodie' | 'puffer' | 'argyle' | 'pajama';
export type ExtraId = 'none' | 'phones' | 'shades' | 'flower' | 'star' | 'tuft';
export type HatArt = 'cap' | 'trucker' | 'frosted' | 'butterfly' | 'shades' | 'party';
export type ShoeArt = 'sneakers' | 'boots' | 'skate' | 'slippers';

export type BuddyLook = {
  body: string;
  face?: FaceId;
  top?: TopId;
  topC?: string;
  topC2?: string;
  extra?: ExtraId;
  extraC?: string;
  cups?: string;
  hat?: HatArt;
  hatC?: string;
  shoes?: ShoeArt;
  shoesC?: string;
};

const INK = '#0d2240';

// ---- Faces ------------------------------------------------------------------

const ln = (d: string, ink: string, w = 2.6) =>
  `<path d="${d}" stroke="${ink}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const EYE = (x: number, y = 46, rx = 3.8, ry = 5.6) => (ink: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${ink}"/><circle cx="${x - 1.1}" cy="${y - ry * 0.42}" r="${(rx * 0.4).toFixed(1)}" fill="#fff"/><circle cx="${(x + rx * 0.35).toFixed(1)}" cy="${(y + ry * 0.4).toFixed(1)}" r="${(rx * 0.2).toFixed(1)}" fill="#fff" opacity=".7"/>`;
const EYES = (rx: number, ry: number, y: number) => (ink: string) => EYE(50, y, rx, ry)(ink) + EYE(70, y, rx, ry)(ink);
const OPEN = (d: string, t?: string) => (ink: string) =>
  `<path d="${d}" fill="#7a1f3a" stroke="${ink}" stroke-width="1.4" stroke-linejoin="round"/>` + (t ? `<path d="${t}" fill="#ff8aa0"/>` : '');
const BLUSH = (o: number, rx = 5, ry = 3, col = '#ff6f91') =>
  `<ellipse cx="42" cy="56" rx="${rx}" ry="${ry}" fill="${col}" opacity="${o}"/><ellipse cx="78" cy="56" rx="${rx}" ry="${ry}" fill="${col}" opacity="${o}"/>`;
const SAD_BROWS = (ink: string) => ln('M43 38 Q49 37 55 33', ink, 2.2) + ln('M77 38 Q71 37 65 33', ink, 2.2);

type FaceSpec = {
  b?: (ink: string) => string;
  e: (ink: string) => string;
  m: (ink: string) => string;
  x?: () => string;
  /** Can blink. */
  bl?: boolean;
};

const FX: Record<FaceId, FaceSpec> = {
  happy: { e: EYES(3.8, 5.6, 46), m: (ink) => ln('M50 57 Q60 66 70 57', ink), bl: true },
  grin: {
    e: (ink) => [50, 70].map((x) => ln(`M${x - 5} 47 Q${x} 40 ${x + 5} 47`, ink, 2.8)).join(''),
    m: OPEN('M49 55 Q60 70 71 55 Z', 'M54 61 Q60 65 66 61 Q60 59 54 61 Z'),
  },
  wink: { e: (ink) => EYE(50)(ink) + ln('M65 46 Q70 43 75 46', ink, 2.8), m: (ink) => ln('M51 58 Q60 64 69 56', ink) },
  cool: {
    e: (ink) => [50, 70].map((x) => `<ellipse cx="${x}" cy="47" rx="4.2" ry="3.4" fill="${ink}"/>`).join(''),
    m: (ink) => ln('M52 59 L68 57', ink),
    bl: true,
  },
  love: {
    e: () =>
      [50, 70]
        .map((x) => `<path d="${heartP(x, 46, 7)}" fill="#ff3b6b" stroke="#a8123a" stroke-width="1"/><ellipse cx="${x - 3}" cy="42" rx="2" ry="1.3" fill="#fff" opacity=".85"/>`)
        .join(''),
    m: (ink) => ln('M49 57 Q60 69 71 57', ink),
    x: () => BLUSH(0.55, 6, 3.4),
  },
  star: {
    e: () => [50, 70].map((x) => `<path d="${star(x, 46, 8)}" fill="#ffd23f" stroke="#c48a00" stroke-width="1" stroke-linejoin="round"/>`).join(''),
    m: OPEN('M48 56 Q60 72 72 56 Z', 'M54 63 Q60 67 66 63 Q60 61 54 63 Z'),
  },
  laugh: {
    e: (ink) => ln('M45 42 L53 46 L45 50', ink, 2.8) + ln('M75 42 L67 46 L75 50', ink, 2.8),
    m: OPEN('M46 55 Q60 76 74 55 Z', 'M53 64 Q60 70 67 64 Q60 61 53 64 Z'),
    x: () => `<path d="M40 49 q-3 5 0 7 q3 -2 0 -7" fill="#7fd3ff"/><path d="M80 49 q-3 5 0 7 q3 -2 0 -7" fill="#7fd3ff"/>`,
  },
  sad: { b: SAD_BROWS, e: EYES(3.6, 5, 47), m: (ink) => ln('M51 63 Q60 56 69 63', ink), bl: true },
  cry: {
    b: SAD_BROWS,
    e: (ink) => [50, 70].map((x) => ln(`M${x - 5} 45 Q${x} 49 ${x + 5} 45`, ink, 2.6)).join(''),
    m: OPEN('M51 65 Q60 54 69 65 Q60 61 51 65 Z'),
    x: () =>
      `<path d="M47 50 Q45 56 47 62" stroke="#7fd3ff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/><path d="M73 50 Q75 56 73 62" stroke="#7fd3ff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".9"/>`,
  },
  angry: {
    b: (ink) => ln('M42 35 L55 41', ink, 3.2) + ln('M78 35 L65 41', ink, 3.2),
    e: EYES(3.6, 4.4, 47),
    m: (ink) => ln('M52 62 Q60 57 68 62', ink),
    x: () => BLUSH(0.5, 6, 3.4, '#ff3b4e'),
    bl: true,
  },
  wow: {
    b: (ink) => ln('M43 34 Q49 29 55 32', ink, 2.2) + ln('M65 32 Q71 29 77 34', ink, 2.2),
    e: EYES(4.6, 6.6, 46),
    m: (ink) => `<ellipse cx="60" cy="62" rx="5" ry="6.2" fill="#7a1f3a" stroke="${ink}" stroke-width="1.4"/>`,
    bl: true,
  },
  huh: {
    b: (ink) => ln('M43 35 Q49 31 55 34', ink, 2.2) + ln('M65 39 L76 38', ink, 2.2),
    e: (ink) => EYE(50, 46, 4.2, 6)(ink) + EYE(70, 47, 3.2, 4.2)(ink),
    m: (ink) => ln('M51 61 Q55.5 57 60 61 Q64.5 65 69 60', ink),
    bl: true,
  },
  sleepy: {
    e: (ink) => [50, 70].map((x) => ln(`M${x - 5} 47 Q${x} 51 ${x + 5} 47`, ink, 2.6)).join(''),
    m: (ink) => `<ellipse cx="61" cy="61" rx="2.8" ry="3.4" fill="#7a1f3a" stroke="${ink}" stroke-width="1.2"/>`,
  },
  silly: {
    e: (ink) => EYE(50)(ink) + ln('M75 42 L67 46 L75 50', ink, 2.8),
    m: (ink) =>
      ln('M49 57 Q60 66 71 57', ink) +
      `<path d="M57 61 Q56.5 70 61.5 70 Q66.5 70 65.5 60.5 Z" fill="#ff6f91" stroke="${ink}" stroke-width="1.2" stroke-linejoin="round"/><path d="M61.4 62.5 V67" stroke="#d84a72" stroke-width="1" stroke-linecap="round"/>`,
  },
  shy: {
    e: EYES(3.2, 4.4, 49),
    m: (ink) => ln('M55 61 Q60 64.5 65 61', ink, 2.2),
    x: () =>
      BLUSH(0.6, 7, 4) +
      `<path d="M37 53 l3 -3 M41 54 l3 -3 M77 54 l3 -3 M81 53 l3 -3" stroke="#e8467a" stroke-width="1.2" stroke-linecap="round"/>`,
    bl: true,
  },
  dizzy: {
    e: (ink) => [50, 70].map((x) => ln(`M${x - 4.5} 41.5 L${x + 4.5} 50.5 M${x + 4.5} 41.5 L${x - 4.5} 50.5`, ink, 2.6)).join(''),
    m: (ink) => ln('M50 61 Q53 58 56 61 T62 61 T68 61', ink, 2.2),
  },
};

export const FACE_IDS = Object.keys(FX) as FaceId[];
export const FACE_NAMES: Record<FaceId, string> = {
  happy: 'Happy', grin: 'Grin', wink: 'Wink', cool: 'Cool', love: 'Love', star: 'Star eyes', laugh: 'Laugh', sad: 'Sad',
  cry: 'Cry', angry: 'Grumpy', wow: 'Wow', huh: 'Huh?', sleepy: 'Sleepy', silly: 'Silly', shy: 'Shy', dizzy: 'Dizzy',
};
/** Faces a player can pick as their everyday face. */
export const PICKABLE_FACES: FaceId[] = ['happy', 'grin', 'wink', 'cool', 'silly', 'shy', 'star', 'love'];

const closedEyes = (ink: string) => [50, 70].map((x) => ln(`M${x - 4.5} 47 Q${x} 49.5 ${x + 4.5} 47`, ink, 2.6)).join('');

export function faceSvg(k: FaceId, blink = false): string {
  const f = FX[k] ?? FX.happy;
  const eyes = blink && f.bl ? closedEyes(INK) : f.e(INK);
  return (f.b ? f.b(INK) : '') + eyes + f.m(INK) + (f.x ? f.x() : '');
}

// ---- Tops ---------------------------------------------------------------------

function trimFor(hex: string) {
  return lum(hex) > 0.78 ? '#2a9cff' : '#ffffff';
}
function underFor(tc: string) {
  return lum(tc) > 0.78 ? '#9fd8ff' : '#ffffff';
}
const neck = (c: Ctx, col: string, te: string) =>
  `<path d="M47 78 Q60 92 73 78 Z" fill="${c.P(col)}"/><path d="M47 78 Q60 92 73 78" stroke="${te}" stroke-width="2.2" fill="none"/>`;

type TopSpec = {
  name: string;
  sleeve?: number;
  under?: number;
  stripe?: boolean;
  sleeveTrim?: boolean;
  hem: number;
  draw: (c: Ctx, tc: string, te: string, tr: string, col: string, h: number, uw: string) => string;
  outer?: (c: Ctx, tc: string, te: string, tr: string) => string;
};

const TOPS: Record<Exclude<TopId, 'none'>, TopSpec> = {
  graphic: {
    name: 'Graphic tee',
    sleeve: 36,
    hem: 138,
    draw: (c, tc, te, tr, col) =>
      neck(c, col, te) +
      `<circle cx="60" cy="113" r="15" fill="${c.P(tr)}" opacity=".92"/><path d="${star(60, 113, 11)}" fill="${c.P(lum(tc) > 0.78 ? '#ff3b4e' : tc)}" stroke="${te}" stroke-width="1"/><path d="M60 93 V96 M60 130 V133 M40 113 H43 M77 113 H80" stroke="${tr}" stroke-width="2" stroke-linecap="round"/>`,
  },
  layered: {
    name: 'Layered tee',
    sleeve: 34,
    under: 90,
    hem: 134,
    draw: (c, tc, te, tr, col, h, uw) =>
      `<path d="M14 ${h} Q60 ${h + 9} 106 ${h} V${h + 8} Q60 ${h + 17} 14 ${h + 8} Z" fill="${c.P(uw)}"/><path d="M47 78 Q60 92 73 78 Z" fill="${c.P(uw)}"/><path d="M47 78 Q60 92 73 78" stroke="${te}" stroke-width="2.2" fill="none"/><path d="M40 116 C44 106 52 108 50 100 C58 106 58 116 54 122 C50 126 42 124 40 116 Z" fill="${c.P('#ff9a1f')}" stroke="${te}" stroke-width=".9"/><path d="M45 118 C47 112 51 113 50 109 C54 113 53 119 50 121 Z" fill="#ffe680"/>`,
  },
  rugby: {
    name: 'Rugby stripe',
    sleeve: 40,
    hem: 140,
    draw: (c, tc, te, tr, col) =>
      [94, 110, 126].map((y) => `<rect x="14" y="${y}" width="92" height="9" fill="${c.P(tr)}"/>`).join('') +
      neck(c, col, te) +
      `<path d="M60 89 V104" stroke="${te}" stroke-width="1.4"/>`,
    outer: (c, tc, te) =>
      `<path d="M46 78 L57 90 L50 97 L41 84 Z" fill="${c.P('#ffffff')}" stroke="${te}" stroke-width="1.2" stroke-linejoin="round"/><path d="M74 78 L63 90 L70 97 L79 84 Z" fill="${c.P('#ffffff')}" stroke="${te}" stroke-width="1.2" stroke-linejoin="round"/>`,
  },
  popped: {
    name: 'Popped-collar polo',
    sleeve: 36,
    hem: 136,
    draw: (c, tc, te, tr, col) =>
      neck(c, col, te) +
      `<path d="M60 89 V108" stroke="${te}" stroke-width="1.4"/><circle cx="60" cy="96" r="1.7" fill="${tr}"/><circle cx="60" cy="103" r="1.7" fill="${tr}"/><circle cx="76" cy="100" r="3.2" fill="${c.P(tr)}"/>`,
    outer: (c, tc, te) =>
      `<path d="M46 92 L38 68 L56 80 Z" fill="${c.P(L(tc, 0.12))}" stroke="${te}" stroke-width="1.3" stroke-linejoin="round"/><path d="M74 92 L82 68 L64 80 Z" fill="${c.P(L(tc, 0.12))}" stroke="${te}" stroke-width="1.3" stroke-linejoin="round"/>`,
  },
  track: {
    name: 'Track jacket',
    sleeve: 90,
    stripe: true,
    hem: 146,
    draw: (c, tc, te, tr) =>
      `<rect x="31" y="70" width="5" height="90" fill="${tr}"/><rect x="84" y="70" width="5" height="90" fill="${tr}"/><path d="M60 80 V160" stroke="${te}" stroke-width="1.6"/><path d="M61.4 82 V160" stroke="#dfe7ef" stroke-width="1.2" stroke-dasharray="2 2"/><rect x="57" y="96" width="6" height="9" rx="2" fill="#eef3f8" stroke="${te}" stroke-width=".8"/>`,
    outer: (c, tc, te, tr) =>
      `<rect x="41" y="71" width="38" height="13" rx="6.5" fill="${c.P(tc)}" stroke="${te}" stroke-width="1.3"/><path d="M45 75 H75" stroke="${tr}" stroke-width="2" stroke-linecap="round"/>`,
  },
  varsity: {
    name: 'Varsity jacket',
    sleeve: 90,
    sleeveTrim: true,
    hem: 146,
    draw: (c, tc, te, tr, col, h) =>
      `<path d="M60 82 V150" stroke="${te}" stroke-width="1.4"/>${[96, 110, 124, 138].map((y) => `<circle cx="60" cy="${y}" r="2.1" fill="${c.P(tr)}"/>`).join('')}<path d="M35 94 h16 v6 h-5 v18 h-6 v-18 h-5 z" fill="${c.P(tr)}" stroke="${te}" stroke-width="1"/><path d="M14 ${h - 6} Q60 ${h + 3} 106 ${h - 6}" stroke="${tr}" stroke-width="2.6" fill="none"/><path d="M14 ${h - 2} Q60 ${h + 7} 106 ${h - 2}" stroke="${tr}" stroke-width="1.4" fill="none"/>`,
    outer: (c, tc, te, tr) =>
      `<path d="M44 79 Q60 92 76 79" stroke="${D(tr, 0.3)}" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M44 79 Q60 92 76 79" stroke="${tr}" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M46 80 Q60 91 74 80" stroke="${tc}" stroke-width="1.4" fill="none"/>`,
  },
  hoodie: {
    name: 'Hoodie',
    sleeve: 86,
    hem: 146,
    draw: (c, tc, te, tr) =>
      `<path d="M38 124 H82 Q86 124 87 128 L90 142 H30 L33 128 Q34 124 38 124 Z" fill="${c.P(D(tc, 0.06))}" stroke="${te}" stroke-width="1.6"/><path d="M54 86 V104 M66 86 V104" stroke="${tr}" stroke-width="2.2" stroke-linecap="round"/><circle cx="54" cy="105" r="2.2" fill="${tr}"/><circle cx="66" cy="105" r="2.2" fill="${tr}"/>`,
    outer: (c, tc, te) => `<path d="M27 95 C19 61 101 61 93 95 C85 81 35 81 27 95 Z" fill="${c.P(tc)}" stroke="${te}" stroke-width="1.4"/>`,
  },
  puffer: {
    name: 'Puffer vest',
    sleeve: 0,
    hem: 144,
    draw: (c, tc, te) =>
      [99, 113, 127]
        .map(
          (y) =>
            `<path d="M14 ${y} Q60 ${y + 7} 106 ${y}" stroke="${te}" stroke-width="1.5" fill="none" opacity=".7"/><path d="M14 ${y - 5} Q60 ${y + 2} 106 ${y - 5}" stroke="#fff" stroke-width="2" fill="none" opacity=".35"/>`,
        )
        .join('') + `<path d="M60 84 V160" stroke="${te}" stroke-width="1.4"/>`,
    outer: (c, tc, te) => `<rect x="40" y="71" width="40" height="15" rx="7.5" fill="${c.P(tc)}" stroke="${te}" stroke-width="1.4"/>`,
  },
  argyle: {
    name: 'Argyle sweater vest',
    sleeve: 0,
    under: 34,
    hem: 142,
    draw: (c, tc, te, tr, col, h, uw) => {
      let d = '';
      const rows: [number, number[]][] = [[112, [30, 60, 90]], [130, [45, 75]], [94, [45, 75]]];
      rows.forEach(([y, xs], r) =>
        xs.forEach((x, i) => {
          d += `<path d="M${x} ${y - 10} L${x + 11} ${y} L${x} ${y + 10} L${x - 11} ${y} Z" fill="${(r + i) % 2 ? L(tc, 0.3) : D(tc, 0.18)}"/>`;
        }),
      );
      return (
        d +
        `<path d="M20 86 L80 150 M40 80 L100 140 M100 86 L40 150 M80 80 L20 140" stroke="${tr}" stroke-width=".9" stroke-dasharray="3 3" opacity=".8"/><path d="M46 76 L60 101 L74 76 Z" fill="${c.P(uw)}"/><path d="M46 76 L60 101 L74 76" stroke="${te}" stroke-width="2.6" fill="none" stroke-linejoin="round"/>` +
        Array.from({ length: 18 }, (_, i) => `<path d="M${17 + i * 5} ${h - 6} V${h + 9}" stroke="${te}" stroke-width=".9" opacity=".45"/>`).join('')
      );
    },
  },
  pajama: {
    name: 'Pajama tee',
    sleeve: 40,
    hem: 140,
    draw: (c, tc, te, tr, col) => {
      let d = neck(c, col, te);
      const spots: [number, number][] = [[34, 100], [60, 112], [84, 98], [44, 128], [78, 130], [62, 140]];
      spots.forEach(([x, y], i) => {
        d +=
          i % 2
            ? `<path d="${star(x, y, 5)}" fill="#ffe680" stroke="${te}" stroke-width=".6"/>`
            : `<path d="M${x} ${y - 5} A5 5 0 1 0 ${x + 4} ${y + 3} A4 4 0 1 1 ${x} ${y - 5} Z" fill="#ffe680" stroke="${te}" stroke-width=".6"/>`;
      });
      return d;
    },
  },
};

export const TOP_NAMES: Record<TopId, string> = {
  none: 'No top',
  ...(Object.fromEntries(Object.entries(TOPS).map(([k, v]) => [k, v.name])) as Record<Exclude<TopId, 'none'>, string>),
};

// ---- Hats and shoes (shop items) ------------------------------------------------

function hatArt(c: Ctx, kind: HatArt, col: string): string {
  const e = D(col, 0.38);
  switch (kind) {
    case 'cap':
      return `<path d="M30 34 C30 6 90 6 90 34 Z" fill="${c.P(col)}" stroke="${e}" stroke-width="1.3"/><path d="M84 30 C98 28 108 32 110 37 C100 39 90 37 84 35 Z" fill="${c.P(D(col, 0.1))}" stroke="${e}" stroke-width="1.2"/><circle cx="60" cy="9" r="3" fill="${c.P(col)}" stroke="${e}"/>${shine(46, 18, 9, 4, 0.6, -20)}`;
    case 'trucker':
      return `<path d="M30 34 C30 6 90 6 90 34 Z" fill="${c.P('#ffffff')}" stroke="${e}" stroke-width="1.3"/><path d="M30 34 C30 18 44 9 60 8 C58 18 58 26 60 34 Z" fill="${c.P(col)}"/><path d="M60 8 C76 9 90 18 90 34 L60 34 Z" fill="none" stroke="${e}" stroke-width=".8" stroke-dasharray="1.5 2"/><path d="M84 30 C98 28 108 32 110 37 C100 39 90 37 84 35 Z" fill="${c.P(col)}" stroke="${e}" stroke-width="1.2"/><path d="${star(45, 22, 6)}" fill="#ffd23f" stroke="${e}" stroke-width=".7"/>`;
    case 'frosted':
      return [36, 46, 56, 66, 76, 84]
        .map((x, i) => `<path d="M${x - 7} 22 L${x + 1} ${-2 + (i % 2) * 6} L${x + 7} 20 Z" fill="${c.P(i % 2 ? '#fff6c0' : '#8a5a2a')}" stroke="${D('#8a5a2a', 0.3)}" stroke-width="1"/>`)
        .join('');
    case 'butterfly':
      return [[38, 22, -20], [82, 22, 20]]
        .map(
          ([x, y, r]) =>
            `<g transform="rotate(${r} ${x} ${y})"><path d="M${x} ${y} C${x - 9} ${y - 10} ${x - 12} ${y + 2} ${x} ${y} C${x - 9} ${y + 9} ${x - 4} ${y + 10} ${x} ${y} C${x + 9} ${y - 10} ${x + 12} ${y + 2} ${x} ${y} C${x + 9} ${y + 9} ${x + 4} ${y + 10} ${x} ${y} Z" fill="${c.P(col)}" stroke="${e}" stroke-width="1"/></g>`,
        )
        .join('');
    case 'shades':
      return `<rect x="36" y="37" width="48" height="16" rx="8" fill="${col}" fill-opacity=".8" stroke="#fff" stroke-width="1.6"/><path d="M41 41 L57 41" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/><rect x="36" y="37" width="48" height="16" rx="8" fill="none" stroke="#7ef0ff" stroke-width="4" opacity=".35"/>`;
    case 'party':
      return `<path d="M44 18 L60 -14 L76 18 Z" fill="${c.P(col)}" stroke="${e}" stroke-width="1.2"/><path d="M50 6 L70 6 M47 12 L73 12" stroke="#ffd23f" stroke-width="2.4"/><circle cx="60" cy="-15" r="5" fill="${c.R('#ffd23f')}"/><text x="60" y="1" text-anchor="middle" font-size="7" font-weight="700" fill="#fff">Y2K</text>`;
  }
}

function shoesArt(c: Ctx, kind: ShoeArt, col: string): string {
  const e = D(col, 0.38);
  const pair = (draw: (x: number) => string) => draw(42) + draw(78);
  switch (kind) {
    case 'sneakers':
      return pair((x) => `<path d="M${x - 15} 160 C${x - 15} 148 ${x + 13} 148 ${x + 15} 158 L${x + 15} 162 H${x - 15} Z" fill="${c.P(col)}" stroke="${e}" stroke-width="1.2"/><rect x="${x - 16}" y="159" width="32" height="5" rx="2.5" fill="#ffffff" stroke="${e}" stroke-width="1"/><path d="M${x - 6} 151 l6 4 M${x} 150 l6 4" stroke="#fff" stroke-width="1.6"/>`);
    case 'boots':
      return pair((x) => `<path d="M${x - 11} 142 H${x + 9} V156 C${x + 15} 156 ${x + 16} 160 ${x + 15} 163 H${x - 12} Z" fill="${c.P(col)}" stroke="${e}" stroke-width="1.2"/>${shine(x - 5, 148, 2, 5, 0.6)}`);
    case 'skate':
      return pair((x) => `<path d="M${x - 14} 162 C${x - 14} 150 ${x + 12} 150 ${x + 14} 160 V163 H${x - 14} Z" fill="${c.P(col)}" stroke="${e}" stroke-width="1.2"/><path d="M${x - 13} 158 H${x + 13}" stroke="#fff" stroke-width="2.4"/><path d="${star(x, 155, 3)}" fill="#ffd23f"/>`);
    case 'slippers':
      return pair((x) => `<ellipse cx="${x}" cy="158" rx="16" ry="7" fill="${c.P(col)}" stroke="${e}" stroke-width="1.2"/>${[-8, -3, 2, 7].map((dx) => `<circle cx="${x + dx}" cy="${152 + (dx % 2)}" r="3.6" fill="${L(col, 0.35)}"/>`).join('')}`);
  }
}

// ---- The buddy ------------------------------------------------------------------

const ARMS: Record<ArmPose, [string, string]> = {
  rest: ['M33 98 C21 108 16 120 19 132', 'M87 98 C99 108 104 120 101 132'],
  wave: ['M33 98 C21 108 16 120 19 132', 'M86 96 C101 88 108 74 104 58'],
  waveL: ['M34 96 C19 88 12 74 16 58', 'M87 98 C99 108 104 120 101 132'],
  cheer: ['M34 96 C19 88 12 74 16 58', 'M86 96 C101 88 108 74 104 58'],
  droop: ['M35 100 C30 114 31 126 34 138', 'M85 100 C90 114 89 126 86 138'],
  hips: ['M34 100 C16 102 12 116 24 126', 'M86 100 C104 102 108 116 96 126'],
  pose: ['M34 100 C16 102 12 116 24 126', 'M86 96 C101 88 108 74 104 58'],
};
const BODY = 'M28 102 C28 86 42 78 60 78 C78 78 92 86 92 102 L95 130 C97 148 82 156 60 156 C38 156 23 148 25 130 Z';

/** The buddy's shapes (no <svg> wrapper), for use inside bigger pictures. */
export function buddyShapes(c: Ctx, look: BuddyLook, pose: ArmPose = 'rest', faceOverride?: FaceId, blink = false): string {
  const col = look.body;
  const edge = D(col, 0.38);
  const P = c.P;
  const arm = (d: string) =>
    `<path d="${d}" stroke="${edge}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${P(col)}" stroke-width="12.4" fill="none" stroke-linecap="round"/>`;
  const [A1, A2] = ARMS[pose] ?? ARMS.rest;
  const upR = pose === 'wave' || pose === 'cheer' || pose === 'pose';
  const upL = pose === 'waveL' || pose === 'cheer';
  const topId = look.top && look.top !== 'none' ? look.top : null;
  const T = topId ? TOPS[topId] : null;
  const tc = look.topC || '#ffffff';
  const te = D(tc, 0.38);
  const tr = look.topC2 || trimFor(tc);
  let g = '';
  if (look.shoes) g += shoesArt(c, look.shoes, look.shoesC || '#ff3b4e');
  g += arm(A1) + arm(A2);
  if (!(T && Math.max(T.sleeve || 0, T.under || 0) > 60)) {
    if (upR) g += shine(100, 64, 3, 7, 0.6, 15);
    if (upL) g += shine(20, 64, 3, 7, 0.6, -15);
  }
  const uw = look.topC2 || underFor(tc);
  if (T) {
    const sl = (a: string, len: number, k: string) => {
      const part = partOfCurve(a, len / 100);
      return `<path d="${part}" stroke="${D(k, 0.38)}" stroke-width="16.6" fill="none" stroke-linecap="round"/><path d="${part}" stroke="${P(k)}" stroke-width="14" fill="none" stroke-linecap="round"/>`;
    };
    if (T.under) g += sl(A1, T.under, uw) + sl(A2, T.under, uw);
    if (T.sleeve) {
      const sk = T.sleeveTrim ? tr : tc;
      g += sl(A1, T.sleeve, sk) + sl(A2, T.sleeve, sk);
      if (T.stripe)
        g += [A1, A2]
          .map((a) => `<path d="${partOfCurve(a, (T.sleeve! - 4) / 100)}" stroke="${tr}" stroke-width="3" fill="none" stroke-linecap="round"/>`)
          .join('');
    }
  }
  const tip = (d: string) => d.trim().split(/[ ,A-Z]+/).filter(Boolean).slice(-2).map(Number);
  [A1, A2].forEach((d, i) => {
    const [hx, hy] = tip(d);
    const up = i ? upR : upL;
    g +=
      `<circle cx="${hx}" cy="${hy}" r="8.4" fill="${c.R(L(col, 0.08))}" stroke="${edge}" stroke-width="1.3"/>` +
      (up ? `<ellipse cx="${hx - 2.4}" cy="${hy - 3}" rx="3.2" ry="2" fill="#fff" opacity=".75" transform="rotate(-30 ${hx - 2.4} ${hy - 3})"/>` : '');
  });
  const side = c.def(
    'sd',
    () =>
      `<linearGradient id="{id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#001a33" stop-opacity=".22"/><stop offset=".22" stop-color="#001a33" stop-opacity="0"/><stop offset=".62" stop-color="#001a33" stop-opacity="0"/><stop offset="1" stop-color="#001a33" stop-opacity=".26"/></linearGradient>`,
  );
  const sideH = c.def(
    'sdh',
    () =>
      `<radialGradient id="{id}" cx=".4" cy=".36" r=".66"><stop offset=".62" stop-color="#001a33" stop-opacity="0"/><stop offset="1" stop-color="#001a33" stop-opacity=".2"/></radialGradient>`,
  );
  g += `<path d="${BODY}" fill="${P(col)}" stroke="${edge}" stroke-width="1.4"/><ellipse cx="60" cy="149" rx="24" ry="4" fill="#fff" opacity=".22"/>`;
  if (T) {
    const k = c.id + 't' + topId;
    const h = T.hem;
    const shape = `M14 70 H106 V${h} Q60 ${h + 9} 14 ${h} Z`;
    if (!c.defs.some((d) => d.includes(`id="${k}b"`)))
      c.defs.push(`<clipPath id="${k}b"><path d="${BODY}"/></clipPath><clipPath id="${k}h"><path d="${shape}"/></clipPath>`);
    g += `<g clip-path="url(#${k}b)"><path d="${shape}" fill="${P(tc)}"/>${T.draw(c, tc, te, tr, col, h, uw)}<path d="M14 ${h} Q60 ${h + 9} 106 ${h}" stroke="${te}" stroke-width="1.6" fill="none"/></g>`;
    if (T.outer) g += T.outer(c, tc, te, tr);
  }
  g += `<path d="${BODY}" fill="${side}"/><path d="M89 109 C91.5 122 92 135 87.5 146" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".38"/>`;
  g += `<ellipse cx="45" cy="96" rx="11" ry="7" fill="${c.hl()}" opacity=".85" transform="rotate(-25 45 96)"/>`;
  g += `<ellipse cx="60" cy="80" rx="18" ry="5" fill="${T ? te : edge}" opacity=".35"/>`;
  const extra = look.extra ?? 'none';
  const accC = look.extraC || '#c8d2de';
  if (extra === 'tuft')
    g += `<path d="M42 22 C46 4 70 -2 80 10 C72 8 62 10 56 20 Z" fill="${P(D(col, 0.2))}" stroke="${edge}" stroke-width="1.2"/>`;
  const hc = c.id + 'hc';
  if (!c.defs.some((d) => d.includes(`id="${hc}"`))) c.defs.push(`<clipPath id="${hc}"><circle cx="60" cy="44" r="29.8"/></clipPath>`);
  g += `<circle cx="60" cy="44" r="31" fill="${c.R(L(col, 0.1))}" stroke="${edge}" stroke-width="1.4"/><g clip-path="url(#${hc})"><circle cx="60" cy="44" r="30.3" fill="${sideH}"/><path d="M81.2 62.6 A27.5 27.5 0 0 1 54 70.8" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".5"/><ellipse cx="60" cy="67" rx="17" ry="4.5" fill="#fff" opacity=".32"/><ellipse cx="50" cy="27" rx="17.5" ry="9.5" fill="${c.hl()}" transform="rotate(-18 50 27)"/></g>`;
  g += `<ellipse cx="42" cy="55" rx="5" ry="3" fill="#ff6f91" opacity=".35"/><ellipse cx="78" cy="55" rx="5" ry="3" fill="#ff6f91" opacity=".35"/>`;
  g += faceSvg(faceOverride ?? look.face ?? 'happy', blink);
  if (extra === 'phones') {
    const cups = look.cups || '#ff9a1f';
    g += `<path d="M30 44 C27 4 93 4 90 44" stroke="${D(accC, 0.42)}" stroke-width="8.6" fill="none" stroke-linecap="round"/><path d="M30 44 C27 4 93 4 90 44" stroke="${D(accC, 0.08)}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M31.5 40 C30 10 90 10 88.5 40" stroke="#fff" stroke-width="1.6" fill="none" opacity=".75" stroke-linecap="round"/><rect x="21" y="34" width="15" height="25" rx="7.5" fill="${P(cups)}" stroke="${D(cups, 0.35)}" stroke-width="1.2"/><rect x="84" y="34" width="15" height="25" rx="7.5" fill="${P(cups)}" stroke="${D(cups, 0.35)}" stroke-width="1.2"/>${shine(26, 40, 2.6, 5, 0.75)}${shine(89, 40, 2.6, 5, 0.75)}`;
  }
  if (extra === 'shades')
    g += `<rect x="38" y="38" width="44" height="15" rx="7.5" fill="${accC}" fill-opacity=".72" stroke="#fff" stroke-width="1.6"/><path d="M42 42 L56 42" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>`;
  if (extra === 'flower')
    g +=
      [0, 72, 144, 216, 288]
        .map((a) => {
          const r = (a * Math.PI) / 180;
          return `<circle cx="${(84 + 7 * Math.cos(r)).toFixed(1)}" cy="${(18 + 7 * Math.sin(r)).toFixed(1)}" r="5.6" fill="${P(accC)}" stroke="${D(accC, 0.3)}" stroke-width="1"/>`;
        })
        .join('') + `<circle cx="84" cy="18" r="4" fill="${P('#ffd23f')}"/>`;
  if (extra === 'star')
    g += `<path d="${star(86, 16, 9)}" fill="${P(accC)}" stroke="${D(accC, 0.35)}" stroke-width="1.2" stroke-linejoin="round"/>`;
  if (look.hat) g += hatArt(c, look.hat, look.hatC || '#ff3b4e');
  return g;
}

/** A little glass stand the buddy stands on in menus. */
export function discShapes(c: Ctx, col = '#7fd3ff') {
  return `<ellipse cx="60" cy="157" rx="42" ry="8.5" fill="${c.R(col)}" opacity=".9" stroke="#fff" stroke-width="1.5"/>${shine(48, 154, 17, 2.6, 0.8)}`;
}

/** A whole buddy picture. viewBox leaves room above for hats. */
export function buddySvg(look: BuddyLook, opts: { pose?: ArmPose; face?: FaceId; blink?: boolean; disc?: boolean } = {}) {
  const c = new Ctx('b');
  const g = buddyShapes(c, look, opts.pose ?? 'rest', opts.face, opts.blink);
  return svgDoc('0 -18 120 186', c, (opts.disc ? discShapes(c) : '') + g);
}

export const BUDDY_VIEW = { x: 0, y: -18, w: 120, h: 186, feetY: 157 };

/** 24 body colors: brights, pastels and neutrals. */
export const BODY_COLORS = [
  '#2a9cff', '#16b8c8', '#4cc21d', '#7ad61a', '#ffc61a', '#ff9a1f', '#ff7a59', '#ff3b4e',
  '#ff5fa2', '#9b5de5', '#6a5cff', '#2a3fd0', '#9fd8ff', '#a8f0d8', '#c8f78a', '#fff07a',
  '#ffd0a8', '#ffb3c8', '#e0c8ff', '#c8d2de', '#ffffff', '#8a97a8', '#2a2f4a', '#8a5a2a',
];
