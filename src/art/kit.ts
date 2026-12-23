/**
 * Small helpers for drawing the glossy Aqua / Frutiger Aero art as SVG strings.
 * Every picture in the app is built from these, then drawn with react-native-svg's SvgXml.
 */

/** Blends a #rrggbb color toward another channel value (255 = white, 0 = black). */
export function mix(hex: string, t: number, to: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(v + (to - v) * t);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join('');
}
/** Lighter. */
export const L = (hex: string, t: number) => mix(hex, t, 255);
/** Darker. */
export const D = (hex: string, t: number) => mix(hex, t, 0);

/** 0 (black) to 1 (white). */
export function lum(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
}

let uid = 0;
export function nextId(prefix = 'u') {
  uid = (uid + 1) % 1_000_000;
  return prefix + uid;
}

/** Collects gradient definitions for one picture so shapes can share them. */
export class Ctx {
  readonly id: string;
  readonly defs: string[] = [];
  private seen = new Set<string>();

  constructor(prefix = 'q') {
    this.id = nextId(prefix);
  }

  private once(key: string, def: () => string) {
    if (!this.seen.has(key)) {
      this.seen.add(key);
      this.defs.push(def());
    }
    return `url(#${key})`;
  }

  /** Glossy two-tone fill: light top half, rich bottom half. */
  P = (hex: string) => {
    const k = this.id + 'p' + hex.slice(1);
    return this.once(
      k,
      () =>
        `<linearGradient id="${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L(hex, 0.55)}"/><stop offset=".46" stop-color="${L(hex, 0.14)}"/><stop offset=".54" stop-color="${hex}"/><stop offset="1" stop-color="${D(hex, 0.22)}"/></linearGradient>`,
    );
  };

  /** Round glass-ball fill. */
  R = (hex: string) => {
    const k = this.id + 'r' + hex.slice(1);
    return this.once(
      k,
      () =>
        `<radialGradient id="${k}" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="${L(hex, 0.6)}"/><stop offset=".45" stop-color="${hex}"/><stop offset="1" stop-color="${D(hex, 0.3)}"/></radialGradient>`,
    );
  };

  /** White highlight that fades out downward. */
  hl = () => {
    const k = this.id + 'hl';
    return this.once(
      k,
      () =>
        `<linearGradient id="${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    );
  };

  /** Adds a raw definition once under the given key. */
  def(key: string, def: () => string) {
    return this.once(this.id + key, () => def().replaceAll('{id}', this.id + key));
  }
}

export const OUT = '#1a4d80';
export const st = ` stroke="${OUT}" stroke-width="1.1" stroke-linejoin="round"`;

export function star(cx: number, cy: number, r: number): string {
  let p = '';
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    p += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1);
  }
  return p + 'Z';
}

export function heartP(x: number, y: number, r: number): string {
  return `M${x} ${y + r * 0.8} C${x - r * 1.2} ${y - r * 0.1} ${x - r} ${y - r} ${x - r * 0.5} ${y - r} C${x - r * 0.2} ${y - r} ${x} ${y - r * 0.7} ${x} ${y - r * 0.6} C${x} ${y - r * 0.7} ${x + r * 0.2} ${y - r} ${x + r * 0.5} ${y - r} C${x + r} ${y - r} ${x + r * 1.2} ${y - r * 0.1} ${x} ${y + r * 0.8} Z`;
}

export function shine(cx: number, cy: number, rx: number, ry: number, o = 0.55, rot = 0): string {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" opacity="${o}" transform="rotate(${rot} ${cx} ${cy})"/>`;
}

/** Repeatable pseudo-random numbers, so a scene looks the same every time. */
export function rng(seed: number) {
  let r = seed;
  return () => {
    r = (r * 9301 + 49297) % 233280;
    return r / 233280;
  };
}

export function esc(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Wraps shapes and their definitions into a full SVG document. */
export function svgDoc(viewBox: string, c: Ctx, body: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><defs>${c.defs.join('')}</defs>${body}</svg>`;
}

/**
 * The first part of a one-curve path "M x y C x1 y1 x2 y2 x y", cut at `frac` (0 to 1).
 * Used for sleeves, since react-native-svg has no pathLength.
 */
export function partOfCurve(d: string, frac: number): string {
  const n = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  if (n.length < 8) return d;
  const [x0, y0, x1, y1, x2, y2, x3, y3] = n;
  const t = Math.max(0, Math.min(1, frac));
  const lerp = (a: number, b: number) => a + (b - a) * t;
  const ax = lerp(x0, x1), ay = lerp(y0, y1);
  const bx = lerp(x1, x2), by = lerp(y1, y2);
  const cx = lerp(x2, x3), cy = lerp(y2, y3);
  const dx = lerp(ax, bx), dy = lerp(ay, by);
  const ex = lerp(bx, cx), ey = lerp(by, cy);
  const fx = lerp(dx, ex), fy = lerp(dy, ey);
  const f = (v: number) => v.toFixed(1);
  return `M${x0} ${y0} C${f(ax)} ${f(ay)} ${f(dx)} ${f(dy)} ${f(fx)} ${f(fy)}`;
}
