/**
 * Draws each town area as one SVG: sky, hills, ground and glossy 2000s buildings.
 * Ported from the Town Walkabout mock-up.
 */
import { Ctx, D, L, OUT, mix, rng, shine, st, star, svgDoc } from '@/art/kit';
import { FLAVORS, type Flavor, type FlavorId } from '@/art/flavors';
import { BASE as ROW, BUILDING_SCALE, ROOM_ORDER, ROOMS, SCENE_H, SCENE_W, exitRect, type Building, type Room, type RoomId } from '@/town/rooms';

/**
 * Buildings and the far-off scenery are drawn standing on y = 232, then shrunk into
 * place along the back of the area (y = ROW), so the area reads as a wide floor
 * seen from above, with the town around its far edge.
 */
const BASE = 232;
const BACK_K = 0.7;
const FLOOR_TOP = ROW - 4;
/** Shrinks something drawn at x on the old ground line to stand at the back of the floor. */
const atBack = (x: number, k = BUILDING_SCALE) => `translate(${x} ${ROW}) scale(${k}) translate(${-x} ${-BASE})`;

const FONT = 'Verdana, sans-serif';

function ribbon(x: number, y: number, text: string) {
  return `<rect x="${x - 46}" y="${y - 10}" width="92" height="20" rx="10" fill="#5a6b8c" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-family="${FONT}" font-size="10" fill="#fff">${text}</text>`;
}
function shadowE(x: number, w: number) {
  return `<ellipse cx="${x + 8}" cy="${BASE + 3}" rx="${w * 0.6}" ry="7" fill="#000" opacity=".14"/>`;
}
function sideFace(c: Ctx, x2: number, top: number, bot: number, d: number, col: string) {
  return `<path d="M${x2} ${top} l${d} ${-d * 0.5} V${bot - d * 0.5} L${x2} ${bot} Z" fill="${c.P(D(col, 0.24))}"${st}/>`;
}
function roofTop(c: Ctx, l: number, r: number, top: number, d: number, col: string) {
  return `<path d="M${l} ${top} l${d} ${-d * 0.5} H${r + d} L${r} ${top} Z" fill="${c.P(L(col, 0.15))}"${st}/>`;
}
let clipN = 0;
const kid = (c: Ctx) => c.id + 'k' + clipN++;

type WinOpts = { frame?: string; r?: number; glass?: string; curtain?: string; inner?: string; cross?: boolean; vbar?: boolean; sill?: boolean; box?: string };
function win(c: Ctx, v: Flavor, x: number, y: number, w: number, h: number, o: WinOpts = {}) {
  const k = kid(c);
  const night = v.dark;
  const fr = o.frame || '#ffffff';
  const r = o.r === undefined ? 4 : o.r;
  const gl = night ? '#ffd86a' : o.glass || v.glassC;
  let g = '';
  if (night) g += `<rect x="${x - 9}" y="${y - 9}" width="${w + 18}" height="${h + 18}" rx="12" fill="#ffd86a" opacity=".16"/>`;
  g += `<rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="${r + 2}" fill="${c.P(fr)}"${st}/>`;
  c.defs.push(`<clipPath id="${k}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${Math.max(0, r - 1)}"/></clipPath>`);
  g += `<g clip-path="url(#${k})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c.P(gl)}"/>`;
  if (o.curtain && !night)
    g += `<path d="M${x} ${y} h${w * 0.22} q-4 ${h * 0.5} ${-w * 0.08} ${h} H${x} Z M${x + w} ${y} h${-w * 0.22} q4 ${h * 0.5} ${w * 0.08} ${h} H${x + w} Z" fill="${c.P(o.curtain)}" opacity=".9"/>`;
  if (o.inner) g += o.inner;
  g += night
    ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff6c0" opacity=".22"/>`
    : `<path d="M${x - 4} ${y + h * 0.78} L${x + w * 0.5} ${y - 4} L${x + w * 0.7} ${y - 4} L${x - 4} ${y + h * 1.08} Z" fill="#fff" opacity=".42"/><path d="M${x + w * 0.6} ${y + h + 4} L${x + w + 4} ${y + h * 0.4} L${x + w + 4} ${y + h * 0.56} L${x + w * 0.74} ${y + h + 4} Z" fill="#fff" opacity=".28"/>`;
  g += `</g>`;
  if (o.cross) g += `<path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="${fr}" stroke-width="2.6"/>`;
  if (o.vbar) g += `<path d="M${x + w / 2} ${y} V${y + h}" stroke="${fr}" stroke-width="2.6"/>`;
  if (o.sill) g += `<rect x="${x - 6}" y="${y + h + 2}" width="${w + 12}" height="4.5" rx="2.2" fill="${c.P(fr)}"${st}/>`;
  if (o.box) {
    g += `<rect x="${x - 3}" y="${y + h + 6}" width="${w + 6}" height="8" rx="3" fill="${c.P(o.box)}"${st}/>`;
    for (let i = 0; i < 5; i++)
      g += `<circle cx="${x + 2 + (i * (w - 4)) / 4}" cy="${y + h + 5}" r="3.2" fill="${c.R(['#ff5fa2', '#ffd23f', '#ff7a59', '#c9a6ff', '#ff5fa2'][i])}"/>`;
  }
  return g;
}
function rwin(c: Ctx, v: Flavor, x: number, y: number, r: number) {
  const gl = v.dark ? '#ffd86a' : v.glassC;
  return `${v.dark ? `<circle cx="${x}" cy="${y}" r="${r + 8}" fill="#ffd86a" opacity=".18"/>` : ''}<circle cx="${x}" cy="${y}" r="${r + 3}" fill="${c.P('#ffffff')}"${st}/><circle cx="${x}" cy="${y}" r="${r}" fill="${c.R(gl)}"/><path d="M${x - r} ${y} H${x + r} M${x} ${y - r} V${y + r}" stroke="#fff" stroke-width="2"/>${v.dark ? '' : shine(x - r * 0.35, y - r * 0.4, r * 0.45, r * 0.22, 0.7, -30)}`;
}
type DoorOpts = { frame?: string; arch?: boolean; glass?: boolean; double?: boolean; open?: boolean };
function door(c: Ctx, v: Flavor, x: number, w: number, h: number, col: string, o: DoorOpts = {}) {
  const t = BASE - h;
  const l = x - w / 2;
  let g = `<rect x="${l - 4}" y="${t - 4}" width="${w + 8}" height="${h + 4}" rx="${o.arch ? w / 2 + 4 : 6}" fill="${c.P(o.frame || '#ffffff')}"${st}/>`;
  if (o.arch) g += `<path d="M${l} ${BASE} V${t + w / 2} A${w / 2} ${w / 2} 0 0 1 ${l + w} ${t + w / 2} V${BASE} Z" fill="${c.P(col)}"${st}/>`;
  else g += `<rect x="${l}" y="${t}" width="${w}" height="${h}" rx="4" fill="${c.P(col)}"${st}/>`;
  if (o.glass) {
    const gl = v.dark ? '#ffd86a' : v.glassC;
    g += `<rect x="${l + 4}" y="${t + (o.arch ? w * 0.35 : 5)}" width="${w - 8}" height="${h * 0.5}" rx="3" fill="${c.P(gl)}"/><path d="M${l + 5} ${t + h * 0.42} L${l + w * 0.6} ${t + (o.arch ? w * 0.4 : 7)}" stroke="#fff" stroke-width="3" opacity=".5"/>`;
  } else
    g += `<rect x="${l + 4}" y="${t + 6}" width="${w - 8}" height="${h * 0.38}" rx="3" fill="none" stroke="${D(col, 0.25)}" stroke-width="1.3"/><rect x="${l + 4}" y="${t + h * 0.52}" width="${w - 8}" height="${h * 0.38}" rx="3" fill="none" stroke="${D(col, 0.25)}" stroke-width="1.3"/>`;
  if (o.double)
    g += `<path d="M${x} ${t + (o.arch ? w * 0.2 : 0)} V${BASE}" stroke="${D(col, 0.3)}" stroke-width="1.6"/><circle cx="${x - 4}" cy="${t + h * 0.6}" r="2" fill="${c.P('#ffd23f')}"/><circle cx="${x + 4}" cy="${t + h * 0.6}" r="2" fill="${c.P('#ffd23f')}"/>`;
  else g += `<circle cx="${l + w - 6}" cy="${t + h * 0.6}" r="2.4" fill="${c.P('#ffd23f')}"${st}/>`;
  if (o.open)
    g += `<rect x="${x - 10}" y="${t + h * 0.2}" width="20" height="8" rx="2" fill="#fff"/><text x="${x}" y="${t + h * 0.2 + 6.4}" text-anchor="middle" font-family="${FONT}" font-size="5.5" font-weight="700" fill="#e0304e">OPEN</text>`;
  g += `<rect x="${l - 6}" y="${BASE}" width="${w + 12}" height="4" rx="2" fill="${D(col, 0.25)}" opacity=".7"/>`;
  return g;
}
function awning(c: Ctx, x: number, y: number, w: number, col: string, h = 14) {
  const k = kid(c);
  const n = Math.max(5, Math.round(w / 16));
  const sw = w / n;
  let sc = `M${x - w / 2} ${y} H${x + w / 2} V${y + h}`;
  for (let i = n - 1; i >= 0; i--) sc += ` A${sw / 2} ${(sw / 2) * 0.7} 0 0 1 ${x - w / 2 + i * sw} ${y + h}`;
  sc += ' Z';
  let stripes = '';
  for (let i = 0; i < n; i += 2) stripes += `<rect x="${x - w / 2 + i * sw}" y="${y - 2}" width="${sw}" height="${h + sw}" fill="#ffffff" opacity=".92"/>`;
  c.defs.push(`<clipPath id="${k}"><path d="${sc}"/></clipPath>`);
  return `<path d="${sc}" fill="${c.P(col)}"${st}/><g clip-path="url(#${k})">${stripes}<rect x="${x - w / 2}" y="${y}" width="${w}" height="4" fill="#fff" opacity=".4"/></g><path d="${sc}" fill="none" stroke="${OUT}" stroke-width="1.1"/><rect x="${x - w / 2 - 3}" y="${y - 4}" width="${w + 6}" height="5" rx="2.5" fill="${c.P('#c8d2de')}"${st}/>`;
}
function chromeSign(c: Ctx, v: Flavor, x: number, y: number, rx: number, ry: number, accent: string, label: string, fs: number) {
  return `<path d="M${x - rx * 0.55} ${y + ry} V${y + ry + 10} M${x + rx * 0.55} ${y + ry} V${y + ry + 10}" stroke="#8a97a8" stroke-width="3"/>${v.dark ? `<ellipse cx="${x}" cy="${y}" rx="${rx + 14}" ry="${ry + 12}" fill="${accent}" opacity=".18"/>` : ''}<ellipse cx="${x}" cy="${y}" rx="${rx + 4}" ry="${ry + 4}" fill="${c.P('#c8d2de')}"${st}/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c.P('#ffffff')}" stroke="${accent}" stroke-width="3.5"/><text x="${x}" y="${y + fs * 0.36}" text-anchor="middle" font-family="${FONT}" font-size="${fs}" font-style="italic" font-weight="700" fill="${D(accent, 0.28)}">${label}</text>${shine(x - rx * 0.25, y - ry * 0.55, rx * 0.55, ry * 0.22, 0.65)}`;
}
function dish(c: Ctx, x: number, y: number) {
  return `<path d="M${x} ${y} v-8" stroke="#8a97a8" stroke-width="2"/><ellipse cx="${x - 2}" cy="${y - 12}" rx="9" ry="6" transform="rotate(-25 ${x - 2} ${y - 12})" fill="${c.P('#eef3f8')}"${st}/><path d="M${x - 2} ${y - 12} l6 -5" stroke="#8a97a8" stroke-width="1.4"/><circle cx="${x + 4}" cy="${y - 17}" r="1.6" fill="#8a97a8"/>`;
}
function acUnit(c: Ctx, x: number, y: number) {
  return `<rect x="${x}" y="${y - 12}" width="22" height="12" rx="2" fill="${c.P('#c8d2de')}"${st}/><circle cx="${x + 11}" cy="${y - 6}" r="4" fill="none" stroke="#8a97a8" stroke-width="1.2"/><path d="M${x + 7} ${y - 6} H${x + 15} M${x + 11} ${y - 10} V${y - 2}" stroke="#8a97a8" stroke-width=".9"/>`;
}
function antenna(x: number, y: number) {
  return `<path d="M${x} ${y} V${y - 26} M${x - 7} ${y - 18} H${x + 7} M${x - 5} ${y - 23} H${x + 5}" stroke="#8a97a8" stroke-width="1.6"/><circle cx="${x}" cy="${y - 28}" r="2.6" fill="#ff3b4e"/>`;
}
function planter(c: Ctx, x: number, col?: string) {
  return `<rect x="${x - 11}" y="${BASE - 12}" width="22" height="12" rx="3" fill="${c.P(col || '#c8d2de')}"${st}/><circle cx="${x - 5}" cy="${BASE - 16}" r="7" fill="${c.R('#4cc21d')}"/><circle cx="${x + 5}" cy="${BASE - 17}" r="7.5" fill="${c.R('#3cc24a')}"/><circle cx="${x}" cy="${BASE - 22}" r="6.5" fill="${c.R('#7ad61a')}"/>${shine(x - 4, BASE - 24, 4, 2, 0.6)}`;
}
function bulbs(x1: number, x2: number, y: number, n: number) {
  let g = '';
  for (let i = 0; i < n; i++) {
    const bx = x1 + ((x2 - x1) * i) / (n - 1);
    g += `<circle cx="${bx.toFixed(1)}" cy="${y}" r="2.6" fill="${['#ffe680', '#ff8ad0', '#7ef0ff'][i % 3]}" stroke="#fff" stroke-width=".6"/>`;
  }
  return g;
}
function miniBuddy(c: Ctx, x: number, y: number, col: string, top: string, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-2 0 V-6 M2 0 V-6" stroke="#8a97a8" stroke-width="1.5"/><path d="M-10 -8 C-10 -22 10 -22 10 -8 C10 -2 6 0 0 0 C-6 0 -10 -2 -10 -8 Z" fill="${c.P(top)}"${st}/><circle cx="0" cy="-28" r="9" fill="${c.R(col)}"${st}/>${shine(-3, -32, 4, 2.4, 0.8, -20)}</g>`;
}
function palm(c: Ctx, x: number, y: number, k: number) {
  const fronds = [-150, -115, -70, -30, 10]
    .map((a) => {
      const r = (a * Math.PI) / 180;
      const ex = Math.cos(r) * 46, ey = Math.sin(r) * 30;
      return `<path d="M0 -70 Q${(ex * 0.5).toFixed(0)} ${(-84 + ey * 0.2).toFixed(0)} ${ex.toFixed(0)} ${(-70 + ey + 20).toFixed(0)} Q${(ex * 0.4).toFixed(0)} ${(-74 + ey * 0.4).toFixed(0)} 0 -70 Z" fill="${c.P('#22c48a')}" stroke="#127a50" stroke-width="1"/>`;
    })
    .join('');
  return `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-4 0 Q-10 -40 0 -70 L6 -70 Q-2 -40 4 0 Z" fill="${c.P('#b07a40')}"${st}/>${fronds}<circle cx="-3" cy="-66" r="5" fill="${c.R('#8a5a2a')}"/><circle cx="5" cy="-64" r="5" fill="${c.R('#8a5a2a')}"/></g>`;
}

// ---- Buildings ---------------------------------------------------------------------

type Draw = (c: Ctx, v: Flavor, b: Building) => string;

const B: Record<Building['kind'], Draw> = {
  house(c, v, b) {
    const P = c.P, R = c.R, x = b.x, w = b.small ? 108 : 132, h = b.tall ? 100 : 78, l = x - w / 2, top = BASE - h, d = 14;
    const wall = v.dark ? '#c8d6f0' : b.wall || '#fdfcf7';
    const roof = b.roof || '#ff5fa2';
    let g = shadowE(x, w);
    g += `<rect x="${l + w * 0.68}" y="${top - 50}" width="16" height="34" fill="${P('#d9785a')}"${st}/><rect x="${l + w * 0.68 - 2}" y="${top - 54}" width="20" height="6" rx="2" fill="${P('#8a97a8')}"${st}/>`;
    g += sideFace(c, l + w, top, BASE, d, wall);
    g += `<rect x="${l}" y="${top}" width="${w}" height="${h}" rx="3" fill="${P(wall)}"${st}/>`;
    for (let yy = top + 9; yy < BASE - 8; yy += 8) g += `<path d="M${l + 2} ${yy} H${l + w - 2}" stroke="${D(wall, 0.09)}" stroke-width="1"/>`;
    g += `<rect x="${l - 2}" y="${BASE - 9}" width="${w + 4}" height="9" rx="2" fill="${P('#c8d2de')}"${st}/>`;
    const k = kid(c);
    const rp = `M${l - 12} ${top + 5} L${x} ${top - 52} L${l + w + 12} ${top + 5} Z`;
    g += `<path d="M${x} ${top - 52} l${d} ${-d * 0.5} L${l + w + 12 + d} ${top + 5 - d * 0.5} L${l + w + 12} ${top + 5} Z" fill="${P(D(roof, 0.18))}"${st}/>`;
    c.defs.push(`<clipPath id="${k}"><path d="${rp}"/></clipPath>`);
    g += `<path d="${rp}" fill="${P(roof)}"${st}/><g clip-path="url(#${k})">${Array.from({ length: 7 }, (_, i) => `<path d="M${l - 12} ${top - 44 + i * 8} H${l + w + 12}" stroke="${D(roof, 0.22)}" stroke-width="1" opacity=".55"/>`).join('')}</g>`;
    g += `<path d="M${l - 12} ${top + 5} L${x} ${top - 52} L${l + w + 12} ${top + 5}" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linejoin="round"/>${shine(x - 24, top - 24, 20, 6, 0.5, -38)}`;
    g += rwin(c, v, x, top - 18, 8);
    const wy = top + 16, ww = 28, wh = b.tall ? 24 : 26;
    g += win(c, v, l + 12, wy, ww, wh, { cross: true, sill: true, box: roof, curtain: b.curtain || '#ffaad4' });
    g += win(c, v, l + w - 12 - ww, wy, ww, wh, { cross: true, sill: true, box: roof, curtain: b.curtain || '#ffaad4' });
    if (b.tall) {
      g += win(c, v, l + 12, wy + 40, ww, 22, { cross: true, sill: true });
      g += win(c, v, l + w - 12 - ww, wy + 40, ww, 22, { cross: true, sill: true });
    }
    g += door(c, v, x, 24, 44, D(roof, 0.05), { glass: true });
    g += `<path d="M${x - 20} ${BASE - 50} L${x} ${BASE - 62} L${x + 20} ${BASE - 50} Z" fill="${P(roof)}"${st}/>`;
    g += `<circle cx="${x + 19}" cy="${BASE - 40}" r="3.4" fill="${R(v.dark ? '#ffe680' : '#fff6c0')}" stroke="#8a97a8"/>${v.dark ? `<circle cx="${x + 19}" cy="${BASE - 40}" r="12" fill="#ffe680" opacity=".25"/>` : ''}`;
    g += `<rect x="${l + w + d + 8}" y="${BASE - 26}" width="3.5" height="26" fill="#8a97a8"/><path d="M${l + w + d + 2} ${BASE - 26} v-8 a8 6 0 0 1 16 0 v8 Z" fill="${P(roof)}"${st}/><path d="M${l + w + d + 16} ${BASE - 34} v-8 h6 v4 h-6" fill="${P('#ff3b4e')}" stroke="${OUT}" stroke-width=".8"/>`;
    g += [[0, 6], [6, 14], [-4, 22]].map(([dx, dy]) => `<ellipse cx="${x + dx}" cy="${BASE + dy}" rx="8" ry="3" fill="${P('#e4ecf3')}" stroke="#c8d2de"/>`).join('');
    g += dish(c, l + w * 0.24, top - 8);
    if (b.you)
      g += `<path d="${star(x, top - 60, 9)}" fill="${P('#ffd23f')}" stroke="${OUT}" stroke-width="1.1" stroke-linejoin="round"/><rect x="${x - 38}" y="${top - 92}" width="76" height="20" rx="10" fill="${P(roof)}" stroke="#fff" stroke-width="1.5"/><text x="${x}" y="${top - 78}" text-anchor="middle" font-family="${FONT}" font-size="10" fill="#fff">Your house</text>`;
    else g += ribbon(x, top - 74, b.place === 'mailbox' ? 'Post Office' : 'Friends');
    return g;
  },
  arcade(c, v, b) {
    const P = c.P, R = c.R, x = b.x, w = 158, h = 108, l = x - w / 2, top = BASE - h, d = 14, wall = '#5a32c8';
    let g = shadowE(x, w) + antenna(l + w - 24, top - 6) + sideFace(c, l + w, top, BASE, d, wall) + roofTop(c, l, l + w, top, d, '#c8d2de');
    g += `<rect x="${l}" y="${top}" width="${w}" height="${h}" rx="6" fill="${P(wall)}"${st}/>`;
    g += `<rect x="${l - 3}" y="${top - 3}" width="${w + 6}" height="10" rx="5" fill="${P('#c8d2de')}"${st}/>`;
    g += [l + 4, l + w - 14].map((px) => `<rect x="${px}" y="${top + 10}" width="10" height="${h - 14}" rx="4" fill="${P('#8a5cff')}"/>${shine(px + 3, top + 30, 2, 14, 0.5)}`).join('');
    let z = `M${l + 18} ${top + 20}`;
    for (let i = 1; i <= 12; i++) z += ` L${l + 18 + (i * (w - 36)) / 12} ${top + (i % 2 ? 14 : 20)}`;
    g += `<path d="${z}" stroke="#7ef0ff" stroke-width="5" fill="none" opacity="${v.dark ? 0.5 : 0.3}" stroke-linejoin="round"/><path d="${z}" stroke="#e6fdff" stroke-width="1.6" fill="none" stroke-linejoin="round"/>`;
    const cab = (cx: number, k: string) =>
      `<rect x="${cx - 9}" y="${BASE - 58}" width="18" height="30" rx="3" fill="${P('#2a2f4a')}"/><rect x="${cx - 9}" y="${BASE - 62}" width="18" height="6" rx="2" fill="${P(k)}"/><rect x="${cx - 6}" y="${BASE - 53}" width="12" height="9" rx="2" fill="${R(k)}"/><circle cx="${cx - 3}" cy="${BASE - 38}" r="1.6" fill="#ff3b4e"/><circle cx="${cx + 3}" cy="${BASE - 38}" r="1.6" fill="#ffd23f"/>`;
    g += win(c, v, l + 18, BASE - 66, 44, 44, { frame: '#c8d2de', r: 5, inner: cab(l + 30, '#2a9cff') + cab(l + 50, '#ff5fa2'), glass: '#3a2a8a' });
    g += win(c, v, l + w - 62, BASE - 66, 44, 44, { frame: '#c8d2de', r: 5, inner: cab(l + w - 50, '#7ad61a') + cab(l + w - 30, '#ffc61a'), glass: '#3a2a8a' });
    g += `<path d="M${x - 22} ${BASE + 1} L${x + 22} ${BASE + 1} L${x + 30} ${BASE + 12} L${x - 30} ${BASE + 12} Z" fill="${P('#ff3b4e')}" opacity=".85"/>`;
    g += door(c, v, x, 34, 50, '#2a2f4a', { glass: true, double: true, frame: '#c8d2de' });
    g += `<path d="${star(l + 40, top + 34, 6)}" fill="#ffd23f" stroke="#fff" stroke-width=".8"/><path d="${star(l + w - 40, top + 34, 6)}" fill="#ff8ad0" stroke="#fff" stroke-width=".8"/>`;
    g += chromeSign(c, v, x, top - 16, 62, 17, '#ff5fa2', 'Arcade', 18) + bulbs(x - 58, x + 58, top - 38, 11);
    return g;
  },
  hall(c, v, b) {
    const P = c.P, x = b.x, w = 176, l = x - w / 2, top = BASE - 100, body = v.dark ? '#d8e2f4' : '#ffffff', d = 12;
    let g = shadowE(x, w + 20);
    g += `<rect x="${x - 30}" y="${top - 60}" width="60" height="26" fill="${P(body)}"${st}/>${[-18, 0, 18].map((dx) => win(c, v, x + dx - 4, top - 54, 8, 14, { r: 4 })).join('')}`;
    const dp = `M${x - 34} ${top - 60} C${x - 34} ${top - 104} ${x + 34} ${top - 104} ${x + 34} ${top - 60} Z`;
    g += `<path d="${dp}" fill="${P(v.btn2)}"${st}/>${[-20, -8, 8, 20].map((dx) => `<path d="M${x + dx * 1.5} ${top - 60} C${x + dx * 1.2} ${top - 80} ${x + dx * 0.5} ${top - 96} ${x} ${top - 97}" stroke="${D(v.btn2, 0.2)}" stroke-width="1.2" fill="none"/>`).join('')}${shine(x - 12, top - 86, 12, 6, 0.6, -20)}`;
    g += `<rect x="${x - 5}" y="${top - 112}" width="10" height="12" rx="3" fill="${P('#ffffff')}"${st}/><path d="M${x} ${top - 112} V${top - 132}" stroke="#8a97a8" stroke-width="2"/><path d="M${x} ${top - 132} L${x + 18} ${top - 126} L${x} ${top - 120} Z" fill="${P(v.pops[1])}"/>`;
    g += sideFace(c, l + w, top, BASE - 18, d, body);
    g += `<rect x="${l}" y="${top}" width="${w}" height="82" fill="${P(body)}"${st}/>`;
    g += `<path d="M${l - 8} ${top - 4} L${x} ${top - 38} L${l + w + 8} ${top - 4} Z" fill="${P(body)}"${st}/><path d="M${l + 10} ${top - 8} L${x} ${top - 31} L${l + w - 10} ${top - 8} Z" fill="${D(body, 0.06)}"/>`;
    g += `<circle cx="${x}" cy="${top - 17}" r="10" fill="${P('#ffffff')}" stroke="${v.btn1}" stroke-width="2"/><path d="M${x} ${top - 17} V${top - 24} M${x} ${top - 17} L${x + 5} ${top - 15}" stroke="#14213d" stroke-width="1.5" stroke-linecap="round"/>`;
    g += `<rect x="${l - 8}" y="${top - 4}" width="${w + 16}" height="16" rx="3" fill="${P(v.btn1)}"${st}/><text x="${x}" y="${top + 8}" text-anchor="middle" font-family="${FONT}" font-size="10" letter-spacing="2" fill="#fff">TOWN HALL</text>`;
    for (let i = 0; i < 6; i++) {
      const cx = l + 16 + i * 28.8;
      g += `<rect x="${cx - 7}" y="${top + 14}" width="14" height="5" rx="1.5" fill="${P('#eef3f8')}" stroke="#c8d2de"/><rect x="${cx - 5}" y="${top + 19}" width="10" height="56" fill="${P('#f6f9fc')}" stroke="#c8d2de"/><rect x="${cx - 7}" y="${top + 74}" width="14" height="5" rx="1.5" fill="${P('#eef3f8')}" stroke="#c8d2de"/>`;
    }
    [l + 30.4, l + w - 30.4].forEach((bx) => {
      g += `<path d="M${bx - 7} ${top + 16} h14 v30 l-7 -5 l-7 5 Z" fill="${P(v.btn1)}"${st}/><path d="${star(bx, top + 28, 4.5)}" fill="#ffd23f"/>`;
    });
    g += door(c, v, x, 34, 52, v.btn1, { arch: true, glass: true, double: true });
    g += `<rect x="${l - 16}" y="${BASE - 6}" width="${w + 32}" height="6" rx="2" fill="${P('#e4ecf3')}"${st}/><rect x="${l - 10}" y="${BASE - 12}" width="${w + 20}" height="6" rx="2" fill="${P('#eef3f8')}"${st}/><rect x="${l - 4}" y="${BASE - 18}" width="${w + 8}" height="6" rx="2" fill="${P('#f6f9fc')}"${st}/>`;
    g += planter(c, l - 26) + planter(c, l + w + 30);
    return g;
  },
  shop(c, v, b) {
    const P = c.P, x = b.x, w = 152, h = 100, l = x - w / 2, top = BASE - h, d = 14, wall = v.dark ? '#c8d6f0' : '#f4faff';
    let g = shadowE(x, w) + sideFace(c, l + w, top, BASE, d, wall) + roofTop(c, l, l + w, top, d, '#c8d2de') + acUnit(c, l + 16, top - 4);
    g += `<rect x="${l}" y="${top}" width="${w}" height="${h}" rx="5" fill="${P(wall)}"${st}/>`;
    g += `<rect x="${l - 3}" y="${top - 3}" width="${w + 6}" height="8" rx="4" fill="${P('#c8d2de')}"${st}/><rect x="${l - 2}" y="${BASE - 8}" width="${w + 4}" height="8" rx="2" fill="${P('#c8d2de')}"${st}/>`;
    g += win(c, v, l + 10, BASE - 70, 50, 58, { frame: '#c8d2de', r: 5, inner: miniBuddy(c, l + 24, BASE - 12, '#2a9cff', '#ff3b4e') + miniBuddy(c, l + 46, BASE - 12, '#2a9cff', '#7ad61a') });
    g += win(c, v, l + w - 60, BASE - 70, 50, 58, {
      frame: '#c8d2de', r: 5,
      inner: `<path d="M${l + w - 56} ${BASE - 58} H${l + w - 14}" stroke="#8a97a8" stroke-width="1.5"/>${[0, 1, 2, 3].map((i) => `<path d="M${l + w - 52 + i * 10} ${BASE - 58} l-4 4 v16 h8 v-16 z" fill="${P(['#ffc61a', '#9b5de5', '#16b8c8', '#ff5fa2'][i])}"/>`).join('')}`,
    });
    g += `<g transform="translate(${l + w - 26} ${BASE - 64}) rotate(12)"><path d="${star(0, 0, 11)}" fill="${P('#ffd23f')}" stroke="#ff9a1f" stroke-width="1"/><text y="2.6" text-anchor="middle" font-family="${FONT}" font-size="6" font-weight="700" fill="#c4402c">NEW!</text></g>`;
    g += awning(c, x, BASE - 86, w - 8, v.btn1);
    g += door(c, v, x, 30, 52, v.btn1, { glass: true, open: true, frame: '#c8d2de' });
    g += chromeSign(c, v, x, top - 16, 60, 16, v.btn1, 'Clothes', 17);
    return g;
  },
  snack(c, v, b) {
    const P = c.P, x = b.x, w = 146, h = 94, l = x - w / 2, top = BASE - h, d = 14, acc = v.pops[1];
    const wall = v.dark ? '#e8cfe0' : L(acc, 0.72);
    let g = shadowE(x, w);
    g += `<g transform="translate(${x + 48} ${top - 58})"><path d="M-15 4 L15 4 L11 46 L-11 46 Z" fill="#ffffff" fill-opacity=".6" stroke="#fff" stroke-width="1.5"/><path d="M-13.5 18 L13.5 18 L11 46 L-11 46 Z" fill="${P('#2a9cff')}"/><path d="M-14.4 9 L14.4 9 L13.5 18 L-13.5 18 Z" fill="${P('#ff5fa2')}"/><path d="M-17 4 C-17 -10 17 -10 17 4 Z" fill="#ffffff" fill-opacity=".75" stroke="#fff" stroke-width="1.4"/><rect x="-18" y="2" width="36" height="4" rx="2" fill="${P('#ffffff')}"/><path d="M4 -6 L12 -28" stroke="${v.pops[0]}" stroke-width="3.4" stroke-linecap="round"/>${shine(-7, 26, 2.6, 12, 0.7)}</g><path d="M${x + 40} ${top - 12} V${top}" stroke="#8a97a8" stroke-width="2.5"/><path d="M${x + 56} ${top - 12} V${top}" stroke="#8a97a8" stroke-width="2.5"/>`;
    g += sideFace(c, l + w, top, BASE, d, wall) + roofTop(c, l, l + w, top, d, '#c8d2de');
    g += `<rect x="${l}" y="${top}" width="${w}" height="${h}" rx="5" fill="${P(wall)}"${st}/>`;
    g += `<rect x="${l - 3}" y="${top - 3}" width="${w + 6}" height="8" rx="4" fill="${P('#c8d2de')}"${st}/>`;
    const cups = [0, 1, 2, 3].map((i) => `<path d="M${l + 22 + i * 14} ${BASE - 50} h8 l-1.2 12 h-5.6 z" fill="${P(['#ff5fa2', '#2a9cff', '#7ad61a', '#ffc61a'][i])}" stroke="#fff" stroke-width=".6"/>`).join('');
    g += win(c, v, l + 14, BASE - 70, 72, 34, { frame: '#c8d2de', r: 4, glass: '#e6f4ff', inner: `<rect x="${l + 14}" y="${BASE - 54}" width="72" height="2" fill="#8a97a8"/>${cups}` });
    g += `<rect x="${l + 8}" y="${BASE - 36}" width="84" height="7" rx="3" fill="${P('#ffffff')}"${st}/>`;
    g += `<rect x="${l + w - 50}" y="${BASE - 80}" width="38" height="30" rx="4" fill="${P('#2a2f4a')}"${st}/>${[0, 1, 2, 3].map((i) => `<path d="M${l + w - 45} ${BASE - 73 + i * 6} h${18 + (i % 2) * 6}" stroke="${['#ffe680', '#7ef0ff', '#ff8ad0', '#c8f78a'][i]}" stroke-width="2" stroke-linecap="round"/>`).join('')}`;
    g += door(c, v, l + w - 31, 22, 40, acc, { glass: true });
    g += awning(c, x, top + 8, w - 6, acc);
    [l + 30, l + 60].forEach((sx) => {
      g += `<path d="M${sx} ${BASE + 12} V${BASE + 2}" stroke="#8a97a8" stroke-width="2"/><ellipse cx="${sx}" cy="${BASE + 1}" rx="7" ry="3" fill="${P(acc)}"${st}/>`;
    });
    g += chromeSign(c, v, x - 14, top - 14, 58, 15, acc, 'Snack Shack', 13);
    return g;
  },
  homestore(c, v, b) {
    const P = c.P, R = c.R, x = b.x, w = 152, h = 100, l = x - w / 2, top = BASE - h, d = 14, wall = v.dark ? '#d8e2f4' : '#fff8ec', acc = v.btn2;
    let g = shadowE(x, w) + sideFace(c, l + w, top, BASE, d, wall) + roofTop(c, l, l + w, top, d, '#c8d2de') + dish(c, l + w - 20, top - 4);
    g += `<rect x="${l}" y="${top}" width="${w}" height="${h}" rx="5" fill="${P(wall)}"${st}/>`;
    g += `<rect x="${l - 3}" y="${top - 3}" width="${w + 6}" height="8" rx="4" fill="${P('#c8d2de')}"${st}/><rect x="${l - 2}" y="${BASE - 8}" width="${w + 4}" height="8" rx="2" fill="${P('#c8d2de')}"${st}/>`;
    const lava = `<path d="M${l + 20} ${BASE - 14} h14 l-3 -8 h-8 z" fill="${P('#c8d2de')}"/><path d="M${l + 23} ${BASE - 22} C${l + 19} ${BASE - 32} ${l + 21} ${BASE - 44} ${l + 25} ${BASE - 52} h4 C${l + 33} ${BASE - 44} ${l + 35} ${BASE - 32} ${l + 31} ${BASE - 22} Z" fill="${v.btn1}" fill-opacity=".65"/><circle cx="${l + 27}" cy="${BASE - 34}" r="3.4" fill="${R(v.pops[0])}"/><circle cx="${l + 28}" cy="${BASE - 44}" r="2.2" fill="${R(v.pops[0])}"/>`;
    const bean = `<path d="M${l + 38} ${BASE - 14} C${l + 34} ${BASE - 26} ${l + 40} ${BASE - 40} ${l + 50} ${BASE - 38} C${l + 60} ${BASE - 40} ${l + 64} ${BASE - 26} ${l + 60} ${BASE - 14} Z" fill="${P(v.pops[1])}"/>${shine(l + 45, BASE - 32, 4, 2, 0.7)}`;
    g += win(c, v, l + 10, BASE - 70, 54, 56, { frame: '#c8d2de', r: 5, inner: lava + bean, glass: '#f0faff' });
    const curt = [0, 1, 2, 3, 4].map((i) => `<path d="M${l + w - 56 + i * 10} ${BASE - 68} V${BASE - 16}" stroke="${['#ff5fa2', '#ffc61a', '#2a9cff', '#7ad61a', '#9b5de5'][i]}" stroke-width="3" stroke-dasharray="3 2"/>`).join('');
    g += win(c, v, l + w - 62, BASE - 70, 52, 56, { frame: '#c8d2de', r: 5, inner: curt + `<rect x="${l + w - 60}" y="${BASE - 24}" width="48" height="8" rx="2" fill="${P(v.btn1)}"/>`, glass: '#f0faff' });
    g += awning(c, x, BASE - 86, w - 8, acc);
    g += door(c, v, x, 28, 52, acc, { glass: true, open: true, frame: '#c8d2de' });
    g += planter(c, l - 14, acc);
    g += chromeSign(c, v, x, top - 16, 62, 16, acc, 'Home Store', 15);
    return g;
  },
  video(c, v, b) {
    const P = c.P, x = b.x, w = 150, h = 100, l = x - w / 2, top = BASE - h, d = 14, wall = '#2a3f8a';
    let g = shadowE(x, w) + sideFace(c, l + w, top, BASE, d, wall) + roofTop(c, l, l + w, top, d, '#c8d2de') + acUnit(c, l + w - 34, top - 4);
    g += `<rect x="${l}" y="${top}" width="${w}" height="${h}" rx="5" fill="${P(wall)}"${st}/><rect x="${l - 3}" y="${top - 3}" width="${w + 6}" height="8" rx="4" fill="${P('#ffd23f')}"${st}/>`;
    ([[l + 10, '#ff3b4e'], [l + w - 30, '#16b8c8']] as [number, string][]).forEach(([px, k]) => {
      g += `<rect x="${px}" y="${top + 12}" width="20" height="28" rx="2" fill="${P(k)}" stroke="#fff"/><path d="${star(px + 10, top + 24, 5)}" fill="#ffd23f"/>`;
    });
    const tapes = [0, 1].map((r) => [0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${l + 18 + i * 8}" y="${BASE - 62 + r * 16}" width="6" height="13" rx="1" fill="${['#ff3b4e', '#2a9cff', '#ffc61a', '#7ad61a', '#9b5de5', '#ff9a1f', '#16b8c8'][(i + r * 3) % 7]}"/>`).join('')).join('');
    g += win(c, v, l + 12, BASE - 66, 62, 50, { frame: '#c8d2de', r: 4, glass: '#dfe9f2', inner: tapes });
    g += `<rect x="${l + w - 50}" y="${BASE - 56}" width="32" height="12" rx="3" fill="${P('#c8d2de')}"${st}/><rect x="${l + w - 46}" y="${BASE - 52}" width="24" height="3" rx="1.5" fill="#2a2f4a"/><text x="${l + w - 34}" y="${BASE - 60}" text-anchor="middle" font-family="${FONT}" font-size="5.5" fill="#fff">RETURNS</text>`;
    g += door(c, v, l + w - 34, 24, 38, '#ffd23f', { glass: true, open: true });
    g += chromeSign(c, v, x, top - 16, 62, 16, '#2a3f8a', 'Video & Games', 12);
    g += bulbs(l + 6, l + w - 6, top + 5, 12);
    return g;
  },
  bench(c, v, b) {
    const P = c.P, x = b.x, w = 176, l = x - w / 2, roof = v.btn2;
    let g = `<ellipse cx="${x}" cy="${BASE + 4}" rx="${w * 0.58}" ry="9" fill="#000" opacity=".13"/><path d="M${l} ${BASE} L${l + 12} ${BASE - 10} H${l + w - 12} L${l + w} ${BASE} Z" fill="${P('#e4ecf3')}"${st}/>`;
    [x - 44, x + 44].forEach((bx) => {
      g += `<rect x="${bx - 26}" y="${BASE - 34}" width="52" height="10" rx="5" fill="${P(v.pops[0])}"${st}/><rect x="${bx - 28}" y="${BASE - 20}" width="56" height="8" rx="4" fill="${P(v.pops[0])}"${st}/><rect x="${bx - 22}" y="${BASE - 12}" width="4" height="6" fill="#8a97a8"/><rect x="${bx + 18}" y="${BASE - 12}" width="4" height="6" fill="#8a97a8"/>`;
    });
    [l + 14, l + 60, l + w - 60, l + w - 14].forEach((px) => {
      g += `<rect x="${px - 4}" y="${BASE - 96}" width="8" height="88" rx="3" fill="${P('#ffffff')}"${st}/>`;
    });
    g += `<path d="M${l - 6} ${BASE - 94} C${l + 10} ${BASE - 150} ${l + w - 10} ${BASE - 150} ${l + w + 6} ${BASE - 94} Z" fill="${P(roof)}"${st}/>${shine(x - 30, BASE - 128, 30, 8, 0.55, -8)}`;
    let sc = `M${l - 6} ${BASE - 94}`;
    const n = 11, sw = (w + 12) / n;
    for (let i = 0; i < n; i++) sc += ` a${sw / 2} ${(sw / 2) * 0.8} 0 0 0 ${sw} 0`;
    g += `<path d="${sc}" fill="${P('#ffffff')}"${st}/><rect x="${x - 4}" y="${BASE - 160}" width="8" height="14" rx="3" fill="${P('#ffd23f')}"${st}/><circle cx="${x}" cy="${BASE - 163}" r="4" fill="${c.R('#ffd23f')}"/>`;
    g += `<path d="M${l + 14} ${BASE - 84} Q${x} ${BASE - 64} ${l + w - 14} ${BASE - 84}" stroke="#5a6b8c" stroke-width="1" fill="none"/>` + bulbs(l + 24, l + w - 24, BASE - 76, 9);
    g += chromeSign(c, v, l - 20, BASE - 118, 34, 12, roof, 'Hangout', 11) + `<rect x="${l - 22}" y="${BASE - 104}" width="4" height="104" fill="#8a97a8"/>`;
    return g;
  },
  pond(c, v, b) {
    const x = b.x;
    let g = `<ellipse cx="${x}" cy="${BASE + 6}" rx="104" ry="20" fill="url(#${c.id}water)" stroke="#fff" stroke-width="2"/>${shine(x - 30, BASE, 46, 4, 0.6)}`;
    g += [[-50, 2], [40, 10], [-5, -4]].map(([dx, dy]) => `<ellipse cx="${x + dx}" cy="${BASE + 6 + dy}" rx="11" ry="4" fill="${c.P('#4cc21d')}" stroke="#2f8a0c" stroke-width=".8"/><circle cx="${x + dx + 3}" cy="${BASE + 4 + dy}" r="2.4" fill="#ff8ad0"/>`).join('');
    g += `<g transform="translate(${x + 70} ${BASE - 2})"><path d="M0 0 V-48" stroke="#8a97a8" stroke-width="3"/><rect x="-28" y="-66" width="56" height="22" rx="11" fill="${c.P('#ffffff')}" stroke="${v.btn1}" stroke-width="2.5"/><text y="-51" text-anchor="middle" font-family="${FONT}" font-size="9" font-weight="700" fill="${D(v.btn1, 0.3)}">Bloop Pond</text></g>`;
    return g;
  },
  ramp(c, v, b) {
    const P = c.P, x = b.x;
    let g = `<ellipse cx="${x}" cy="${BASE + 3}" rx="114" ry="8" fill="#000" opacity=".14"/>`;
    g += `<path d="M${x - 106} ${BASE} V${BASE - 78} H${x - 82} C${x - 72} ${BASE - 14} ${x + 72} ${BASE - 14} ${x + 82} ${BASE - 78} H${x + 106} V${BASE} Z" fill="${P('#5ab8ff')}"${st}/>`;
    for (let i = 1; i < 9; i++) g += `<path d="M${x - 106 + i * 23.5} ${BASE} V${BASE - (i === 1 || i === 8 ? 78 : 26)}" stroke="${D('#5ab8ff', 0.15)}" stroke-width="1"/>`;
    g += `<path d="M${x - 82} ${BASE - 78} C${x - 72} ${BASE - 14} ${x + 72} ${BASE - 14} ${x + 82} ${BASE - 78}" stroke="#c8d2de" stroke-width="4" fill="none"/>`;
    g += `<path d="M${x - 108} ${BASE - 78} H${x - 80} M${x + 80} ${BASE - 78} H${x + 108}" stroke="#5a6b8c" stroke-width="5" stroke-linecap="round"/>`;
    [x - 104, x + 104].forEach((rx) => {
      const dir = rx < x ? 20 : -20;
      g += `<path d="M${rx} ${BASE - 78} V${BASE - 100} M${rx + dir} ${BASE - 78} V${BASE - 100} M${rx} ${BASE - 98} H${rx + dir}" stroke="#8a97a8" stroke-width="2.4"/>`;
    });
    g += `<path d="M${x - 50} ${BASE - 40} Q${x - 30} ${BASE - 56} ${x - 10} ${BASE - 40} Q${x + 10} ${BASE - 24} ${x + 30} ${BASE - 40}" stroke="#ff5fa2" stroke-width="5" fill="none" stroke-linecap="round"/><path d="${star(x + 46, BASE - 42, 8)}" fill="${P('#ffd23f')}" stroke="#c48a00"/>`;
    g += `<text x="${x}" y="${BASE - 58}" text-anchor="middle" font-family="${FONT}" font-size="13" font-style="italic" font-weight="700" fill="#ffffff" stroke="${OUT}" stroke-width=".6">RAD!</text>`;
    return g;
  },
  skateshop(c, v, b) {
    const P = c.P, x = b.x, w = 140, h = 92, l = x - w / 2, top = BASE - h, d = 14, wall = v.dark ? '#c8d6f0' : '#e8f8ff';
    let g = shadowE(x, w) + sideFace(c, l + w, top, BASE, d, wall) + roofTop(c, l, l + w, top, d, '#c8d2de');
    g += `<rect x="${l}" y="${top}" width="${w}" height="${h}" rx="5" fill="${P(wall)}"${st}/>`;
    // graffiti-style flames stripe
    g += `<path d="M${l} ${top + 18} ${Array.from({ length: 9 }, (_, i) => `Q${l + 8 + i * 15} ${top + (i % 2 ? 4 : 30)} ${l + 15 + i * 15} ${top + 18}`).join(' ')} V${top + 30} H${l} Z" fill="${P('#ff7a1f')}" opacity=".9"/>`;
    const boards = [0, 1, 2].map((i) => `<rect x="${l + 22 + i * 14}" y="${BASE - 64}" width="9" height="40" rx="4.5" fill="${P(['#ff3b4e', '#7ad61a', '#9b5de5'][i])}" stroke="#fff" stroke-width=".8"/>`).join('');
    g += win(c, v, l + 12, BASE - 70, 60, 52, { frame: '#c8d2de', r: 5, inner: boards, glass: '#f0faff' });
    g += door(c, v, l + w - 32, 26, 48, '#2a2f4a', { glass: true, open: true });
    g += chromeSign(c, v, x, top - 16, 58, 15, '#ff7a1f', 'Board Shack', 13);
    return g;
  },
  hut(c, v, b) {
    const P = c.P, x = b.x, w = 120, h = 70, l = x - w / 2, top = BASE - h - 26;
    let g = shadowE(x, w);
    [l + 10, l + w - 10, x].forEach((px) => {
      g += `<rect x="${px - 4}" y="${top + h}" width="8" height="${BASE - top - h}" fill="${P('#d9b48a')}"${st}/>`;
    });
    g += `<rect x="${l}" y="${top}" width="${w}" height="${h}" rx="5" fill="${P(v.dark ? '#c8d6f0' : '#ffffff')}"${st}/>`;
    g += [0, 1, 2, 3, 4].map((i) => `<rect x="${l}" y="${top + 8 + i * 12}" width="${w}" height="6" fill="#ff3b4e" opacity=".85"/>`).join('');
    g += win(c, v, l + 30, top + 14, 60, 30, { frame: '#ffffff', r: 4 });
    g += `<path d="M${l - 14} ${top + 4} L${x} ${top - 36} L${l + w + 14} ${top + 4} Z" fill="${P('#ffc61a')}"${st}/>${shine(x - 20, top - 16, 18, 5, 0.5, -30)}`;
    g += `<path d="M${l + w - 10} ${top + h} l20 26" stroke="${P('#d9b48a')}" stroke-width="6"/>`;
    g += `<g transform="translate(${l - 30} ${BASE - 20})"><circle r="16" fill="none" stroke="#ff3b4e" stroke-width="7"/><circle r="16" fill="none" stroke="#fff" stroke-width="7" stroke-dasharray="8 8.7"/></g>`;
    g += chromeSign(c, v, x, top - 52, 54, 14, v.btn1, 'Lifeguard', 13);
    return g;
  },
  lighthouse(c, v, b) {
    const P = c.P, x = b.x, top = BASE - 170, bw = 46, tw = 30;
    let g = shadowE(x, 70);
    g += `<path d="M${x - bw / 2} ${BASE} L${x - tw / 2} ${top} H${x + tw / 2} L${x + bw / 2} ${BASE} Z" fill="${P(v.dark ? '#c8d6f0' : '#ffffff')}"${st}/>`;
    for (let i = 0; i < 3; i++) {
      const y1 = top + 22 + i * 50, y2 = y1 + 22;
      const f = (y: number) => tw / 2 + ((bw - tw) / 2) * ((y - top) / (BASE - top));
      g += `<path d="M${x - f(y1)} ${y1} H${x + f(y1)} L${x + f(y2)} ${y2} H${x - f(y2)} Z" fill="${P('#ff3b4e')}"/>`;
    }
    g += win(c, v, x - 6, top + 58, 12, 16, { r: 6 });
    g += door(c, v, x, 16, 28, '#2a9cff', { arch: true });
    g += `<rect x="${x - 24}" y="${top - 6}" width="48" height="8" rx="3" fill="${P('#5a6b8c')}"${st}/>`;
    g += `<rect x="${x - 14}" y="${top - 30}" width="28" height="24" rx="4" fill="${P(v.dark ? '#ffd86a' : '#bff0ff')}"${st}/>`;
    if (v.dark) g += `<path d="M${x} ${top - 18} L${x - 140} ${top - 50} L${x - 140} ${top + 10} Z M${x} ${top - 18} L${x + 140} ${top - 50} L${x + 140} ${top + 10} Z" fill="#fff6c0" opacity=".18"/>`;
    g += `<path d="M${x - 18} ${top - 30} Q${x} ${top - 52} ${x + 18} ${top - 30} Z" fill="${P('#ff3b4e')}"${st}/>${shine(x - 6, top - 22, 5, 7, 0.7)}`;
    g += shine(x - 8, top + 40, 4, 40, 0.35);
    return g;
  },
  icecream(c, v, b) {
    const P = c.P, R = c.R, x = b.x, w = 110, l = x - w / 2, top = BASE - 62;
    let g = shadowE(x, w);
    g += `<circle cx="${l + 18}" cy="${BASE - 6}" r="10" fill="${R('#5a6b8c')}"${st}/><circle cx="${l + w - 18}" cy="${BASE - 6}" r="10" fill="${R('#5a6b8c')}"${st}/>`;
    g += `<rect x="${l}" y="${top}" width="${w}" height="50" rx="10" fill="${P('#9fe0ff')}"${st}/><rect x="${l + 8}" y="${top + 10}" width="${w - 16}" height="22" rx="6" fill="${P('#ffffff')}"/>`;
    g += ['#ff9ad0', '#fff2b0', '#b8f0c8', '#c9a6ff'].map((col, i) => `<circle cx="${l + 22 + i * 22}" cy="${top + 21}" r="8" fill="${R(col)}"/>`).join('');
    g += `<path d="M${l + 6} ${top} V${top - 54} M${l + w - 6} ${top} V${top - 54}" stroke="#8a97a8" stroke-width="3"/>`;
    g += `<path d="M${l - 14} ${top - 52} Q${x} ${top - 92} ${l + w + 14} ${top - 52} Z" fill="${P('#ff5fa2')}"${st}/>` + [0, 1, 2, 3].map((i) => `<path d="M${l - 14 + i * 36 + 18} ${top - 52} Q${l - 4 + i * 36 + 18} ${top - 78} ${l + 4 + i * 36 + 18} ${top - 52} Z" fill="#ffffff" opacity=".75"/>`).join('');
    g += `<g transform="translate(${x + 70} ${BASE - 70})"><path d="M-9 0 L0 26 L9 0 Z" fill="${P('#e8b47a')}"${st}/><circle cy="-6" r="11" fill="${R('#ff9ad0')}"${st}/><circle cy="-18" r="9" fill="${R('#fff2b0')}"${st}/><path d="${star(0, -30, 4)}" fill="#ff3b4e"/></g>`;
    g += chromeSign(c, v, x, top - 100, 48, 12, '#ff5fa2', 'Ice Cream', 11);
    return g;
  },
  cabin(c, v, b) {
    const P = c.P, x = b.x, w = 136, h = 74, l = x - w / 2, top = BASE - h, d = 12;
    let g = shadowE(x, w);
    const log = v.dark ? '#a8845a' : '#c8884a';
    g += sideFace(c, l + w, top, BASE, d, log);
    g += `<rect x="${l}" y="${top}" width="${w}" height="${h}" rx="4" fill="${P(log)}"${st}/>`;
    for (let yy = top + 10; yy < BASE; yy += 10) g += `<path d="M${l + 2} ${yy} H${l + w - 2}" stroke="${D(log, 0.25)}" stroke-width="2"/><circle cx="${l + 4}" cy="${yy - 5}" r="4" fill="${P(L(log, 0.2))}" stroke="${D(log, 0.3)}"/>`;
    g += `<path d="M${l - 14} ${top + 4} L${x} ${top - 44} L${l + w + 14} ${top + 4} Z" fill="${P('#2fae4f')}"${st}/>${shine(x - 22, top - 20, 18, 5, 0.5, -34)}`;
    g += `<rect x="${l + w * 0.7}" y="${top - 44}" width="14" height="28" fill="${P('#8a97a8')}"${st}/>`;
    g += win(c, v, l + 14, top + 18, 30, 24, { cross: true, sill: true, curtain: '#ffd23f' });
    g += door(c, v, x + 26, 24, 44, '#7a4a20');
    g += `<g transform="translate(${l + 20} ${BASE - 4})"><rect x="-2" y="-36" width="4" height="36" fill="#7a5230"/><rect x="-26" y="-50" width="52" height="18" rx="4" fill="${P('#2fae4f')}"${st}/><text y="-37" text-anchor="middle" font-family="${FONT}" font-size="9" font-weight="700" fill="#fff">Ranger</text></g>`;
    return g;
  },
  campfire(c, v, b) {
    const P = c.P, R = c.R, x = b.x;
    let g = `<ellipse cx="${x}" cy="${BASE + 6}" rx="${v.dark ? 120 : 70}" ry="${v.dark ? 30 : 14}" fill="#ffb84a" opacity="${v.dark ? 0.25 : 0.15}"/>`;
    g += [-56, 56].map((dx) => `<rect x="${x + dx - 30}" y="${BASE - 10}" width="60" height="14" rx="7" fill="${P('#a86a3a')}"${st}/><circle cx="${x + dx - 30}" cy="${BASE - 3}" r="7" fill="${P('#e8b47a')}"${st}/>`).join('');
    g += Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return `<circle cx="${(x + Math.cos(a) * 22).toFixed(1)}" cy="${(BASE + Math.sin(a) * 6).toFixed(1)}" r="5" fill="${R('#a8b4c4')}"/>`; }).join('');
    g += `<path d="M${x - 16} ${BASE} L${x + 16} ${BASE - 8} M${x + 16} ${BASE} L${x - 16} ${BASE - 8}" stroke="#7a4a20" stroke-width="5" stroke-linecap="round"/>`;
    g += `<path d="M${x - 14} ${BASE - 4} Q${x - 18} ${BASE - 28} ${x - 4} ${BASE - 44} Q${x - 2} ${BASE - 30} ${x + 4} ${BASE - 36} Q${x + 18} ${BASE - 22} ${x + 14} ${BASE - 4} Z" fill="${P('#ff7a1f')}"/><path d="M${x - 7} ${BASE - 4} Q${x - 8} ${BASE - 18} ${x} ${BASE - 28} Q${x + 9} ${BASE - 16} ${x + 7} ${BASE - 4} Z" fill="${P('#ffd23f')}"/>`;
    g += `<path d="M${x + 40} ${BASE - 30} L${x + 6} ${BASE - 20}" stroke="#c8d2de" stroke-width="2"/><ellipse cx="${x + 4}" cy="${BASE - 20}" rx="5" ry="4" fill="#ffffff" stroke="#e8b47a"/>`;
    return g;
  },
  lodge(c, v, b) {
    const P = c.P, x = b.x, w = 170, h = 90, l = x - w / 2, top = BASE - h, d = 14;
    const wood = v.dark ? '#a8845a' : '#b8743a';
    let g = shadowE(x, w);
    g += sideFace(c, l + w, top, BASE, d, wood);
    g += `<rect x="${l}" y="${top}" width="${w}" height="${h}" rx="4" fill="${P(wood)}"${st}/>`;
    for (let xx = l + 12; xx < l + w; xx += 12) g += `<path d="M${xx} ${top + 2} V${BASE - 2}" stroke="${D(wood, 0.2)}" stroke-width="1.5"/>`;
    g += `<rect x="${l + 12}" y="${top - 70}" width="18" height="60" fill="${P('#a8b4c4')}"${st}/>`;
    g += `<path d="M${l - 18} ${top + 6} L${x} ${top - 62} L${l + w + 18} ${top + 6} Z" fill="${P('#e0402c')}"${st}/><path d="M${l - 18} ${top + 6} L${x} ${top - 62} L${l + w + 18} ${top + 6} L${l + w + 6} ${top + 6} L${x} ${top - 50} L${l - 6} ${top + 6} Z" fill="#ffffff"/>`;
    g += `<path d="M${x - 40} ${top - 34} Q${x} ${top - 72} ${x + 40} ${top - 34}" stroke="#ffffff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".95"/>`;
    g += win(c, v, x - 26, top - 30, 52, 26, { r: 12, frame: '#ffffff', inner: `<circle cx="${x}" cy="${top - 10}" r="7" fill="#ff9a1f" opacity=".7"/>` });
    g += win(c, v, l + 14, top + 22, 34, 30, { cross: true, sill: true });
    g += win(c, v, l + w - 48, top + 22, 34, 30, { cross: true, sill: true });
    g += door(c, v, x, 34, 50, '#7a4a20', { double: true });
    g += chromeSign(c, v, x, top - 84, 50, 13, '#e0402c', 'Ski Lodge', 12);
    g += `<g transform="translate(${l + w + 30} ${BASE})"><path d="M-6 0 L-2 -60 M6 0 L2 -60" stroke="#ff3b4e" stroke-width="4" stroke-linecap="round"/><path d="M-14 -46 L14 -50" stroke="#2a9cff" stroke-width="3" stroke-linecap="round"/></g>`;
    return g;
  },
  skishop(c, v, b) {
    const P = c.P, x = b.x, w = 130, h = 80, l = x - w / 2, top = BASE - h, d = 12;
    let g = shadowE(x, w);
    const wall = v.dark ? '#c8d6f0' : '#eaf6ff';
    g += sideFace(c, l + w, top, BASE, d, wall);
    g += `<rect x="${l}" y="${top}" width="${w}" height="${h}" rx="5" fill="${P(wall)}"${st}/>`;
    g += roofTop(c, l, l + w, top, d, '#2a9cff');
    g += `<path d="M${l - 4} ${top} Q${l + 20} ${top + 10} ${l + 40} ${top} Q${l + 64} ${top + 12} ${l + 88} ${top} Q${l + 110} ${top + 10} ${l + w + 4} ${top}" fill="#ffffff" stroke="#c8e6ff"/>`;
    g += awning(c, l + 6, top + 14, w - 12, '#2a9cff');
    g += win(c, v, l + 10, top + 32, 52, 34, { r: 4, inner: `<path d="M${l + 20} ${top + 62} l10 -24 l10 24 Z" fill="#ff7a59"/><circle cx="${l + 48}" cy="${top + 50}" r="8" fill="#9b5de5"/>` });
    g += door(c, v, l + w - 30, 26, 46, '#2a9cff', { glass: true });
    g += chromeSign(c, v, x, top - 22, 50, 13, '#2a9cff', 'Snow Gear', 12);
    return g;
  },
  sled(c, v, b) {
    const P = c.P, x = b.x;
    let g = `<path d="M${x - 120} ${BASE - 90} Q${x - 40} ${BASE - 80} ${x} ${BASE - 30} T${x + 120} ${BASE + 4}" stroke="#bfe6ff" stroke-width="40" fill="none" stroke-linecap="round" opacity=".7"/>`;
    g += `<path d="M${x - 120} ${BASE - 90} Q${x - 40} ${BASE - 80} ${x} ${BASE - 30} T${x + 120} ${BASE + 4}" stroke="#ffffff" stroke-width="2" stroke-dasharray="8 8" fill="none"/>`;
    g += `<g transform="translate(${x - 96} ${BASE - 88})"><path d="M-20 0 H20 Q28 0 28 -8" stroke="#8a97a8" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="-20" y="-12" width="40" height="9" rx="4" fill="${P('#ff3b4e')}"${st}/></g>`;
    g += `<g transform="translate(${x + 76} ${BASE - 46})"><path d="M0 0 V46" stroke="#5a6b8c" stroke-width="3"/><path d="M0 0 H34 L26 9 L34 18 H0 Z" fill="${P('#ffd23f')}"${st}/><text x="14" y="13" text-anchor="middle" font-family="${FONT}" font-size="8" font-weight="700" fill="${D('#ffd23f', 0.5)}">GO!</text></g>`;
    g += `<g transform="translate(${x - 30} ${BASE - 70})"><rect x="-34" y="-22" width="68" height="22" rx="11" fill="${P('#ffffff')}" stroke="#2a9cff" stroke-width="2.5"/><text y="-7" text-anchor="middle" font-family="${FONT}" font-size="10" font-weight="700" fill="#1a5fa8">Sled Run</text></g>`;
    return g;
  },
  telescope(c, v, b) {
    const P = c.P, R = c.R, x = b.x;
    let g = shadowE(x, 40);
    g += `<path d="M${x - 16} ${BASE} L${x} ${BASE - 40} L${x + 16} ${BASE} M${x} ${BASE - 40} V${BASE}" stroke="#5a6b8c" stroke-width="3.5" stroke-linecap="round" fill="none"/>`;
    g += `<g transform="translate(${x} ${BASE - 44}) rotate(-24)"><rect x="-30" y="-9" width="60" height="18" rx="7" fill="${P('#c8d2de')}"${st}/><rect x="22" y="-12" width="14" height="24" rx="5" fill="${P('#2a9cff')}"${st}/><circle cx="-30" cy="0" r="5" fill="${R('#ffd23f')}"/>${shine(0, -4, 20, 3, 0.7)}</g>`;
    g += `<g transform="translate(${x + 54} ${BASE})"><path d="M0 0 V-90" stroke="#8a97a8" stroke-width="3"/><path d="M0 -90 Q16 -84 30 -90 V-66 Q16 -60 0 -66 Z" fill="${P('#ff5fa2')}"${st}/><path d="${star(15, -78, 6)}" fill="#ffffff"/></g>`;
    return g;
  },
  pier(c, v, b) {
    const P = c.P, x = b.x, l = x - 120;
    let g = '';
    for (let i = 0; i < 7; i++) g += `<rect x="${l + 10 + i * 36}" y="${BASE - 6}" width="7" height="40" fill="${P('#8a5a2a')}"${st}/>`;
    g += `<path d="M${l} ${BASE - 14} H${l + 240} L${l + 248} ${BASE - 4} H${l + 8} Z" fill="${P('#d9b48a')}"${st}/>`;
    for (let i = 1; i < 12; i++) g += `<path d="M${l + i * 20} ${BASE - 14} V${BASE - 4}" stroke="${D('#d9b48a', 0.2)}" stroke-width="1"/>`;
    g += `<path d="M${l + 200} ${BASE - 14} V${BASE - 66}" stroke="#8a97a8" stroke-width="3"/><path d="M${l + 200} ${BASE - 66} Q${l + 250} ${BASE - 70} ${l + 262} ${BASE + 10}" stroke="#8a97a8" stroke-width="1.6" fill="none"/><circle cx="${l + 262}" cy="${BASE + 12}" r="4" fill="${c.R('#ff3b4e')}"/>`;
    g += `<g transform="translate(${l + 40} ${BASE - 14})"><path d="M0 0 V-40" stroke="#8a97a8" stroke-width="3"/><rect x="-30" y="-58" width="60" height="20" rx="10" fill="${P('#ffffff')}" stroke="${v.btn1}" stroke-width="2.5"/><text y="-44" text-anchor="middle" font-family="${FONT}" font-size="9" font-weight="700" fill="${D(v.btn1, 0.3)}">Fishing Pier</text></g>`;
    return g;
  },
};

function tree(c: Ctx, v: Flavor, x: number, y: number, k: number) {
  return `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-5" y="0" width="10" height="40" rx="4" fill="${c.P('#7a5230')}"${st}/><circle cx="0" cy="-12" r="28" fill="${c.R(v.tree)}"${st}/>${shine(-10, -27, 13, 6, 0.55, -20)}</g>`;
}
function lamp(c: Ctx, v: Flavor, x: number) {
  return `<rect x="${x - 2}" y="${BASE - 70}" width="4" height="72" fill="${c.P('#8a97a8')}"/>${v.dark ? `<circle cx="${x}" cy="${BASE - 74}" r="22" fill="#ffe680" opacity=".22"/>` : ''}<circle cx="${x}" cy="${BASE - 74}" r="8" fill="${c.R(v.dark ? '#ffe680' : '#eaf6ff')}" stroke="#fff"/>`;
}
function exitSign(c: Ctx, v: Flavor, side: 'left' | 'right', label: string) {
  const w = 108;
  const r = exitRect(side);
  const x = side === 'left' ? 6 : SCENE_W - 6 - w;
  const ax = side === 'left' ? x + 13 : x + w - 13;
  const dir = side === 'left' ? -1 : 1;
  void r;
  return `<rect x="${x}" y="255" width="${w}" height="26" rx="13" fill="${c.P(v.btn1)}" stroke="#fff" stroke-width="1.5"/>${shine(x + w * 0.4, 261, w * 0.3, 3, 0.55)}<path d="M${ax + (side === 'left' ? -4 : 4)} 268 l${-8 * dir} -7 v14 z" fill="#fff"/><text x="${x + w / 2 + (side === 'left' ? 6 : -6)}" y="272" text-anchor="middle" font-family="${FONT}" font-size="10" fill="#fff">${label}</text>`;
}

function pine(c: Ctx, v: Flavor, x: number, y: number, k: number, snow = false) {
  const col = v.dark ? '#1f6a5a' : '#1f9a4a';
  const layer = (w: number, dy: number) => `<path d="M${-w} ${dy} L0 ${dy - w * 1.3} L${w} ${dy} Z" fill="${c.P(col)}"${st}/>${snow ? `<path d="M${-w * 0.45} ${dy - w * 0.72} L0 ${dy - w * 1.3} L${w * 0.45} ${dy - w * 0.72} Q0 ${dy - w * 0.6} ${-w * 0.45} ${dy - w * 0.72} Z" fill="#ffffff"/>` : ''}`;
  return `<g transform="translate(${x} ${y}) scale(${k})"><rect x="-4" y="-4" width="8" height="18" fill="${c.P('#7a5230')}"/>${layer(30, 0)}${layer(24, -22)}${layer(17, -42)}</g>`;
}

/** The mountain at the far end of town, seen from each area: closer the further you walk. */
function farMountain(c: Ctx, v: Flavor, roomId: RoomId) {
  const i = ROOM_ORDER.indexOf(roomId);
  if (i < 0 || ROOMS[roomId].ground === 'snow') return '';
  const k = 0.35 + (i / (ROOM_ORDER.length - 1)) * 0.75;
  const rock = v.dark ? '#5a6aa0' : mix('#8fb4e0', 0.25, 255);
  const cx = 470 + i * 8, base = 200, hgt = 150 * k, half = 220 * k;
  const peak = `M${cx - half} ${base} L${cx - half * 0.3} ${base - hgt * 0.7} L${cx - half * 0.12} ${base - hgt * 0.62} L${cx} ${base - hgt} L${cx + half * 0.28} ${base - hgt * 0.66} L${cx + half * 0.45} ${base - hgt * 0.72} L${cx + half} ${base} Z`;
  const cap = `M${cx - half * 0.2} ${base - hgt * 0.8} L${cx} ${base - hgt} L${cx + half * 0.2} ${base - hgt * 0.8} L${cx + half * 0.1} ${base - hgt * 0.74} L${cx} ${base - hgt * 0.82} L${cx - half * 0.1} ${base - hgt * 0.74} Z`;
  return `<g opacity="${(0.55 + k * 0.35).toFixed(2)}"><path d="${peak}" fill="${c.P(rock)}"/><path d="${cap}" fill="#ffffff"/></g>`;
}

/** Big snowy peaks behind the Ski Village and the Mountain Top. */
function snowPeaks(c: Ctx, v: Flavor, summit: boolean) {
  const rock = v.dark ? '#4a5a90' : '#7fa6d8';
  let g = '';
  const pk = (cx: number, h: number, w: number, o: number) =>
    `<g opacity="${o}"><path d="M${cx - w} 210 L${cx} ${210 - h} L${cx + w} 210 Z" fill="${c.P(rock)}"/><path d="M${cx - w * 0.32} ${210 - h * 0.68} L${cx} ${210 - h} L${cx + w * 0.32} ${210 - h * 0.68} L${cx + w * 0.14} ${210 - h * 0.6} L${cx} ${210 - h * 0.7} L${cx - w * 0.14} ${210 - h * 0.6} Z" fill="#ffffff"/></g>`;
  if (summit) g += pk(-180, 120, 200, 0.7) + pk(820, 130, 220, 0.7) + pk(160, 70, 160, 0.6);
  else g += pk(120, 120, 200, 0.75) + pk(470, 175, 240, 0.9) + pk(820, 110, 200, 0.7);
  return g;
}

// The floor -------------------------------------------------------------------------
// Drawn in scene coordinates, from the back row down to the bottom of the screen,
// with lines that meet far away so it reads as ground seen from above.

const VP_Y = -260;
/** x on row y of a line that hits the bottom edge at x0. */
const persp = (x0: number, y: number) => 320 + (x0 - 320) * ((y - VP_Y) / (SCENE_H - VP_Y));
/** Rows that get further apart toward the front. */
const rows = (n: number) => Array.from({ length: n }, (_, i) => FLOOR_TOP + (SCENE_H - FLOOR_TOP) * ((i + 1) / (n + 1)) ** 1.5);

function seams(step: number, col: string, w = 1.2, from = FLOOR_TOP) {
  let g = '';
  for (let x0 = -1400; x0 <= 2040; x0 += step) g += `<path d="M${persp(x0, from).toFixed(1)} ${from} L${x0} ${SCENE_H}" stroke="${col}" stroke-width="${w}"/>`;
  return g;
}
function bands(n: number, col: string, w = 1.2) {
  return rows(n).map((y) => `<path d="M-400 ${y.toFixed(1)} H1040" stroke="${col}" stroke-width="${w}"/>`).join('');
}
/** A flat ellipse lying on the floor. */
function onFloor(x: number, y: number, rx: number, body: string) {
  const squash = 0.28 + ((y - FLOOR_TOP) / (SCENE_H - FLOOR_TOP)) * 0.12;
  return `<g transform="translate(${x} ${y}) scale(${(rx / 50).toFixed(3)} ${((rx / 50) * squash).toFixed(3)})">${body}</g>`;
}

function floorFill(c: Ctx, col: string) {
  return c.def('fl' + col.slice(1), () => `<linearGradient id="{id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${L(col, 0.28)}"/><stop offset=".25" stop-color="${L(col, 0.1)}"/><stop offset="1" stop-color="${D(col, 0.1)}"/></linearGradient>`);
}

function floor(c: Ctx, v: Flavor, room: Room): string {
  const P = c.P, R = c.R;
  const T = FLOOR_TOP;
  const slab = (col: string) => `<rect x="-400" y="${T}" width="1440" height="${SCENE_H - T}" fill="${floorFill(c, col)}"/><path d="M-400 ${T} H1040" stroke="#ffffff" stroke-width="2.5" opacity=".7"/>`;
  const rr = rng(room.id.length * 7 + 3);
  const dots = (n: number, cols: string[], r0 = 1.4, r1 = 3) =>
    Array.from({ length: n }, (_, i) => { const y = T + 14 + rr() * (SCENE_H - T - 20); const k = 0.5 + (y - T) / (SCENE_H - T); return `<circle cx="${(rr() * 1040 - 200).toFixed(0)}" cy="${y.toFixed(0)}" r="${((r0 + rr() * (r1 - r0)) * k).toFixed(1)}" fill="${cols[i % cols.length]}"/>`; }).join('');
  let g = '';
  switch (room.ground) {
    case 'plaza': {
      const col = v.dark ? '#8a9ac8' : v.path;
      g += slab(col) + seams(64, D(col, 0.09)) + bands(7, D(col, 0.09));
      g += onFloor(320, 268, 190, `<circle r="50" fill="${D(col, 0.06)}"/><circle r="44" fill="none" stroke="${v.btn2}" stroke-width="4" opacity=".55"/><circle r="30" fill="${L(v.btn1, 0.55)}" opacity=".7"/><path d="${star(0, 0, 22)}" fill="${v.btn1}" opacity=".6"/>`);
      break;
    }
    case 'street': {
      const walk = v.dark ? '#9aa8d0' : v.path;
      const road = v.dark ? '#4a5878' : '#8a9ab0';
      g += slab(walk) + seams(80, D(walk, 0.1));
      g += `<path d="M-400 196 H1040 V292 H-400 Z" fill="${P(road)}"/><path d="M-400 196 H1040 M-400 292 H1040" stroke="#ffffff" stroke-width="3" opacity=".8"/>`;
      for (let x0 = -600; x0 < 1300; x0 += 90) g += `<path d="M${persp(x0, 244).toFixed(0)} 244 h34" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/>`;
      for (let i = 0; i < 6; i++) g += `<path d="M${persp(290 + i * 14, 196).toFixed(1)} 198 L${persp(290 + i * 14, 290).toFixed(1)} 290" stroke="#ffffff" stroke-width="7" opacity=".85"/>`;
      g += `<path d="M-400 ${T + 2} H1040 V${T + 8} H-400 Z" fill="${D(walk, 0.12)}"/>`;
      break;
    }
    case 'concrete': {
      const col = v.dark ? '#7a8aa8' : '#d8e2ec';
      g += slab(col) + seams(96, D(col, 0.12)) + bands(5, D(col, 0.12));
      g += onFloor(150, 300, 60, `<path d="${star(0, 0, 40)}" fill="#7ef0ff" opacity=".45"/>`) + `<path d="M420 320 Q470 290 540 312" stroke="#ff5fa2" stroke-width="5" fill="none" opacity=".45" stroke-linecap="round"/>`;
      g += `<path d="M260 210 Q320 196 380 210" stroke="#ffd23f" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round"/>`;
      break;
    }
    case 'sand': {
      const col = v.dark ? '#c8b890' : '#ffe8b0';
      g += slab(col) + dots(40, [D(col, 0.18), '#ffffff']);
      g += `<path d="M-400 ${T + 10} Q0 ${T + 2} 320 ${T + 12} T1040 ${T + 8}" stroke="${L(v.water[1], 0.3)}" stroke-width="6" fill="none" opacity=".5"/>`;
      g += onFloor(200, 300, 70, `<rect x="-50" y="-26" width="100" height="52" rx="6" fill="${P('#ff5fa2')}"/><path d="M-50 -10 H50 M-50 8 H50" stroke="#ffffff" stroke-width="6"/>`);
      g += onFloor(470, 250, 26, `<circle r="50" fill="${D(col, 0.16)}"/>`) + `<g transform="translate(470 250)"><path d="M0 0 V-46" stroke="#8a97a8" stroke-width="2.4"/><path d="M-34 -40 Q0 -70 34 -40 Z" fill="${P('#2a9cff')}"/><path d="M-12 -40 Q0 -68 12 -40 Z" fill="#ffffff" opacity=".9"/></g>`;
      g += `<g transform="translate(560 330)"><path d="${star(0, 0, 10)}" fill="${P('#ff9a1f')}" stroke="#c45a00"/></g><g transform="translate(90 220)"><path d="M-8 0 Q0 -12 8 0 Z" fill="${P('#ff9ad0')}" stroke="#d94f9a"/></g>`;
      g += `<g transform="translate(360 330)"><path d="M-22 0 V-16 H-14 V-22 H-6 V-16 H6 V-22 H14 V-16 H22 V0 Z" fill="${P(D(col, 0.08))}" stroke="${D(col, 0.3)}"/><path d="M0 -22 V-34 L10 -30 L0 -26" stroke="#8a97a8" fill="#ff3b4e"/></g>`;
      break;
    }
    case 'planks': {
      const wood = v.dark ? '#a8845a' : '#e0b07a';
      g += slab(wood) + bands(9, D(wood, 0.18), 1.4) + seams(120, D(wood, 0.14), 1);
      g += `<g transform="translate(520 300)"><ellipse rx="26" ry="7" fill="#000" opacity=".1"/><path d="M-20 0 V-26 H20 V0" fill="none" stroke="#7a4a20" stroke-width="3"/><rect x="-24" y="-30" width="48" height="8" rx="3" fill="${P('#8a5a2a')}"/></g>`;
      g += `<g transform="translate(110 320)"><ellipse rx="18" ry="5" fill="#000" opacity=".1"/><path d="M-10 0 Q-12 -18 0 -20 Q12 -18 10 0 Z" fill="${P('#2a9cff')}"/><path d="M-10 -10 H10" stroke="#ffffff" stroke-width="2"/></g>`;
      break;
    }
    case 'forest': {
      const col = v.dark ? '#2f6a3a' : '#3cae3a';
      const dirt = v.dark ? '#8a7a5a' : '#d9b48a';
      g += slab(col) + dots(30, ['#ff5fa2', '#ffd23f', '#ffffff', L(col, 0.3)], 1.6, 3.2);
      g += `<path d="M300 ${T} C250 200 460 240 360 290 C300 320 330 340 300 ${SCENE_H} H420 C440 330 420 320 470 290 C560 230 340 200 360 ${T} Z" fill="${P(dirt)}" opacity=".95"/>`;
      g += `<path d="M-400 ${T} H1040 V${T + 14} H-400 Z" fill="${P(dirt)}" opacity=".9"/>`;
      g += `<g transform="translate(560 304)"><ellipse rx="14" ry="5" fill="#000" opacity=".12"/><path d="M-10 0 Q-12 -14 0 -16 Q12 -14 10 0 Z" fill="${P('#ff3b4e')}"/><circle cx="-4" cy="-10" r="2" fill="#fff"/><rect x="-3" y="-2" width="6" height="6" fill="#fff6e0"/></g>`;
      g += `<g transform="translate(90 290)"><ellipse rx="26" ry="7" fill="#000" opacity=".12"/><ellipse cy="-8" rx="24" ry="12" fill="${R('#a8b4c4')}"/></g>`;
      break;
    }
    case 'snow': {
      const col = v.dark ? '#c8d6f0' : '#f4faff';
      g += slab(col) + dots(26, ['#ffffff', '#dceeff'], 1.4, 2.6);
      g += `<path d="M80 ${SCENE_H} C140 300 120 240 220 ${T + 10}" stroke="#cfe4f8" stroke-width="3" fill="none"/><path d="M96 ${SCENE_H} C156 300 136 240 232 ${T + 10}" stroke="#cfe4f8" stroke-width="3" fill="none"/>`;
      g += `<g transform="translate(560 316)"><ellipse rx="24" ry="6" fill="#000" opacity=".08"/><circle cy="-12" r="14" fill="${R('#ffffff')}" stroke="#c8e0f4"/><circle cy="-34" r="10" fill="${R('#ffffff')}" stroke="#c8e0f4"/><path d="M0 -32 l8 2 l-8 2 Z" fill="#ff7a1f"/><circle cx="-3" cy="-37" r="1.5" fill="#14304d"/><circle cx="4" cy="-37" r="1.5" fill="#14304d"/><path d="M-10 -24 H10" stroke="#e0402c" stroke-width="4"/></g>`;
      break;
    }
    default: {
      // Grass, with a path along the buildings and one winding to the front.
      const col = v.dark ? '#2f6a4a' : v.hill2;
      g += slab(col) + dots(34, ['#ff5fa2', '#ffd23f', '#ffffff', L(col, 0.35)], 1.6, 3.2);
      g += `<path d="M-400 ${T} H1040 V${T + 18} H-400 Z" fill="${P(v.dark ? '#9aa8d0' : v.path)}"/>`;
      g += `<path d="M290 ${T + 16} C270 230 380 260 330 300 C300 325 310 345 300 ${SCENE_H} H380 C390 340 380 325 410 300 C460 260 350 230 350 ${T + 16} Z" fill="${P(v.dark ? '#9aa8d0' : v.path)}" opacity=".95"/>`;
    }
  }
  return g;
}

function floaters(v: Flavor, n: number, seed: number, id: string) {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = r() * SCENE_W, y = 40 + r() * 200, rad = 3 + r() * 8;
    if (v.float === 'fireflies')
      out += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(rad * 0.6).toFixed(1)}" fill="${v.tint}" opacity=".22"/><circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(rad * 0.22).toFixed(1)}" fill="#f6ffc8"/>`;
    else if (v.float === 'leaves')
      out += `<ellipse cx="${x.toFixed(0)}" cy="${(y - 60).toFixed(0)}" rx="${(rad * 0.8).toFixed(1)}" ry="${(rad * 0.38).toFixed(1)}" fill="url(#${id}leaf)" stroke="#2f8a0c" stroke-width=".8" transform="rotate(${(r() * 180).toFixed(0)} ${x.toFixed(0)} ${(y - 60).toFixed(0)})"/>`;
    else
      out += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rad.toFixed(1)}" fill="url(#${id}bub)" stroke="#fff" stroke-opacity=".8" stroke-width="1"/><ellipse cx="${(x - rad * 0.35).toFixed(1)}" cy="${(y - rad * 0.4).toFixed(1)}" rx="${(rad * 0.35).toFixed(1)}" ry="${(rad * 0.2).toFixed(1)}" fill="#fff" opacity=".85"/>`;
  }
  return out;
}

const TREES: Partial<Record<RoomId, [number, number, number][]>> = {
  home: [[262, 206, 0.8], [620, 214, 0.6]],
  square: [[222, 214, 0.6], [425, 214, 0.6]],
  main: [[228, 214, 0.6], [430, 214, 0.6]],
  park: [[30, 210, 0.8], [250, 206, 0.9], [560, 206, 0.8], [630, 212, 0.6]],
  skate: [[250, 210, 0.7], [600, 214, 0.6]],
};

/** The whole background picture for an area. */
/** viewX and viewW let wide phone screens see a little past the edges of the area. */
export function roomSvg(roomId: RoomId, flavorId: FlavorId, viewX = 0, viewW: number = SCENE_W): string {
  const v = FLAVORS[flavorId];
  const room = ROOMS[roomId];
  const c = new Ctx('t');
  const P = c.P;
  const p = c.id;
  let g = `<rect x="-400" width="${SCENE_W + 800}" height="${SCENE_H}" fill="url(#${p}sky)"/>`;
  if (v.dark) {
    const r = rng(5);
    for (let i = 0; i < 60; i++) g += `<circle cx="${(r() * 1040 - 200).toFixed(0)}" cy="${(r() * 150).toFixed(0)}" r="${(0.6 + r() * 1.3).toFixed(1)}" fill="#fff" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
  }
  g += `<path d="M-320 140 C-180 100 -100 110 -20 100 C140 30 360 50 660 -10 C760 -30 860 -20 960 -40 L960 0 C860 20 760 10 660 26 C380 86 160 70 -20 140 C-100 150 -200 160 -320 180 Z" fill="url(#${p}streak)"/>`;
  g += `<circle cx="560" cy="55" r="64" fill="url(#${p}glow)"/>` + (v.orb === 'moon' ? `<circle cx="560" cy="55" r="19" fill="${c.R(v.sunC)}"/>` : `<circle cx="560" cy="55" r="21" fill="${v.sunC}"/>`);
  const cl = (x: number, y: number, k: number) =>
    `<g transform="translate(${x} ${y}) scale(${k})" opacity="${v.dark ? 0.5 : 1}"><ellipse cx="0" cy="0" rx="30" ry="17" fill="${P(v.cloud)}"/><ellipse cx="27" cy="-11" rx="24" ry="20" fill="${P(v.cloud)}"/><ellipse cx="52" cy="2" rx="25" ry="15" fill="${P(v.cloud)}"/></g>`;
  g += cl(60, 50, 0.9) + cl(300, 32, 0.7);
  g += farMountain(c, v, roomId);

  if (room.ground === 'snow') {
    g += snowPeaks(c, v, roomId === 'summit');
    const snow = v.dark ? '#c8d6f0' : '#f4faff';
    g += `<path d="M-400 200 C-260 186 -120 190 0 200 C140 184 300 186 420 198 C540 186 700 184 1040 198 V360 H-400 Z" fill="${P(snow)}"/><path d="M-400 200 C-260 186 -120 190 0 200 C140 184 300 186 420 198 C540 186 700 184 1040 198" stroke="#ffffff" stroke-width="4" fill="none"/>`;
    g += `<path d="M-400 ${BASE + 6} H1040 V${BASE + 26} H-400 Z" fill="${P(v.dark ? '#a8bce0' : '#dceeff')}"/>`;
    const r = rng(21);
    for (let i = 0; i < 30; i++) g += `<circle cx="${(r() * 1040 - 200).toFixed(0)}" cy="${(r() * 200).toFixed(0)}" r="${(1 + r() * 2).toFixed(1)}" fill="#ffffff" opacity=".8"/>`;
    g += pine(c, v, 30, 214, 0.8, true) + pine(c, v, 610, 212, 0.9, true) + pine(c, v, -80, 214, 0.9, true) + pine(c, v, 720, 214, 0.9, true) + pine(c, v, -170, 212, 0.7, true) + pine(c, v, 810, 212, 0.7, true);
    if (roomId === 'summit') {
      // Far below: the sea and the town's rooftops.
      g += `<path d="M180 196 Q320 176 470 196 Z" fill="url(#${p}water)" opacity=".8"/>`;
      g += [200, 232, 262, 300, 338, 372, 410, 440].map((hx, i) => `<rect x="${hx}" y="${186 - (i % 3) * 2}" width="9" height="7" fill="#ffffff" opacity=".9"/><path d="M${hx - 1} ${186 - (i % 3) * 2} l5.5 -5 l5.5 5 Z" fill="${['#ff5fa2', '#2a9cff', '#ffc61a', '#4cc21d'][i % 4]}"/>`).join('');
    }
  } else if (room.ground === 'planks') {
    g += `<rect x="-400" y="170" width="1440" height="60" fill="url(#${p}water)"/><path d="M-400 172 H1040" stroke="#fff" stroke-width="2" opacity=".7"/>`;
    for (let i = 0; i < 10; i++) g += `<path d="M${i * 84 - 100} ${190 + (i % 3) * 10} q10 -6 20 0 q10 6 20 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".6"/>`;
    const wood = v.dark ? '#a8845a' : '#e0b07a';
    g += `<rect x="-400" y="${BASE - 6}" width="1440" height="${SCENE_H - BASE + 6}" fill="${P(wood)}"/>`;
    for (let y = BASE + 8; y < SCENE_H; y += 16) g += `<path d="M-400 ${y} H1040" stroke="${D(wood, 0.18)}" stroke-width="1.4"/>`;
    for (let i = 0; i < 26; i++) g += `<path d="M${-400 + i * 58 + ((i % 2) * 29)} ${BASE - 6 + (i % 7) * 16} v16" stroke="${D(wood, 0.18)}" stroke-width="1.2"/>`;
    g += `<path d="M-400 ${BASE - 6} H1040" stroke="#ffffff" stroke-width="3" opacity=".6"/>`;
    for (let i = -4; i < 12; i++) g += `<rect x="${i * 80}" y="${BASE - 30}" width="5" height="26" fill="${P('#8a5a2a')}"/>`;
    g += `<path d="M-400 ${BASE - 26} H1040" stroke="#8a5a2a" stroke-width="3"/><path d="M-400 ${BASE - 16} H1040" stroke="#8a5a2a" stroke-width="2"/>`;
    g += palm(c, 290, 236, 0.75) + palm(c, -90, 240, 0.9) + palm(c, 730, 240, 0.9);
  } else if (room.ground === 'forest') {
    for (let i = 0; i < 14; i++) g += pine(c, v, -380 + i * 104, 196 - (i % 3) * 6, 0.9 + (i % 2) * 0.25);
    g += `<rect x="-400" y="200" width="1440" height="160" fill="${P(v.dark ? '#2f6a3a' : '#3cae3a')}"/>`;
    g += `<path d="M-400 ${BASE + 2} Q0 ${BASE - 10} 320 ${BASE + 4} T1040 ${BASE} V${BASE + 30} Q320 ${BASE + 40} -400 ${BASE + 28} Z" fill="${P(v.dark ? '#8a7a5a' : '#d9b48a')}"/>`;
    const r = rng(31);
    for (let i = 0; i < 16; i++) g += `<circle cx="${(r() * 640).toFixed(0)}" cy="${(270 + r() * 80).toFixed(0)}" r="${(2 + r() * 3).toFixed(1)}" fill="${['#ff5fa2', '#ffd23f', '#ffffff'][i % 3]}" opacity=".8"/>`;
    g += pine(c, v, 290, 214, 0.7) + pine(c, v, 610, 220, 0.85) + pine(c, v, 20, 222, 0.8) + pine(c, v, -80, 220, 1) + pine(c, v, 720, 220, 1);
    g += `<g transform="translate(560 300)"><ellipse rx="14" ry="5" fill="#000" opacity=".12"/><path d="M-10 0 Q-12 -14 0 -16 Q12 -14 10 0 Z" fill="${P('#ff3b4e')}"/><circle cx="-4" cy="-10" r="2" fill="#fff"/><circle cx="4" cy="-7" r="1.6" fill="#fff"/><rect x="-3" y="-2" width="6" height="6" fill="#fff6e0"/></g>`;
  } else if (room.ground === 'sand') {
    // Sea on the horizon, then sand.
    g += `<rect x="-400" y="170" width="1440" height="50" fill="url(#${p}water)"/><path d="M-400 172 H1040" stroke="#fff" stroke-width="2" opacity=".7"/>`;
    for (let i = 0; i < 8; i++) g += `<path d="M${i * 84 + 10} ${188 + (i % 3) * 8} q10 -6 20 0 q10 6 20 0" stroke="#fff" stroke-width="1.6" fill="none" opacity=".6"/>`;
    g += `<path d="M-400 212 Q-200 206 0 214 Q160 204 320 212 T640 210 Q840 206 1040 212 V360 H-400 Z" fill="${P(v.dark ? '#c8b890' : '#ffe8b0')}"/><path d="M-400 212 Q-200 206 0 214 Q160 204 320 212 T640 210 Q840 206 1040 212" stroke="#fff" stroke-width="5" fill="none" opacity=".75"/>`;
    const r = rng(11);
    for (let i = 0; i < 24; i++) g += `<circle cx="${(r() * 640).toFixed(0)}" cy="${(230 + r() * 120).toFixed(0)}" r="1.4" fill="${D('#ffe8b0', 0.2)}"/>`;
    g += palm(c, 40, 250, 1) + palm(c, 610, 240, 0.9);
    g += `<g transform="translate(330 300)"><path d="M-30 0 A30 30 0 0 1 30 0 Z" fill="${P('#ff5fa2')}"/><path d="M-30 0 A30 30 0 0 1 -10 -28 L0 0 Z M10 -28 A30 30 0 0 1 30 0 L0 0 Z" fill="#ffffff" opacity=".9"/><path d="M0 0 V-36" stroke="#8a97a8" stroke-width="2"/></g>`;
    g += `<g transform="translate(560 330)"><path d="${star(0, 0, 9)}" fill="${P('#ff9a1f')}" stroke="#c45a00"/></g>`;
  } else {
    g += `<path d="M-400 190 C-300 160 -120 160 0 200 C100 150 220 160 320 182 C430 150 540 150 640 176 C740 150 880 160 1040 190 L1040 215 L-400 215 Z" fill="${P(v.hill1)}"/><path d="M-400 190 C-300 160 -120 160 0 200 C100 150 220 160 320 182 C430 150 540 150 640 176 C740 150 880 160 1040 190" fill="none" stroke="${v.rim}" stroke-width="2.5" opacity=".6"/>`;
    if (room.ground === 'plaza') {
      g += `<rect x="-400" y="205" width="1440" height="155" fill="${P(v.path)}"/>` + [252, 276, 306, 342].map((y) => `<path d="M-400 ${y} H1040" stroke="${D(v.path, 0.1)}" stroke-width="1.2"/>`).join('') + [-3, -2, -1, 0, 1, 2, 3].map((i) => `<path d="M${320 + i * 60} 232 L${320 + i * 150} 360" stroke="${D(v.path, 0.08)}" stroke-width="1.2"/>`).join('') + `<ellipse cx="320" cy="300" rx="120" ry="26" fill="none" stroke="${D(v.path, 0.12)}" stroke-width="2"/>`;
    } else if (room.ground === 'concrete') {
      g += `<rect x="-400" y="205" width="1440" height="155" fill="${P(v.dark ? '#7a8aa8' : '#d8e2ec')}"/>` + [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => `<path d="M${i * 86} 232 L${i * 86 - 30} 360" stroke="#b8c4d0" stroke-width="1.2"/>`).join('') + `<path d="M40 330 Q80 300 140 320" stroke="#ff5fa2" stroke-width="4" fill="none" opacity=".5" stroke-linecap="round"/><path d="${star(520, 340, 10)}" fill="#7ef0ff" opacity=".5"/>`;
    } else {
      g += `<rect x="-400" y="205" width="1440" height="155" fill="${P(v.hill2)}"/><path d="M-400 ${BASE - 4} H1040 V${BASE + 30} H-400 Z" fill="${P(v.path)}"/>`;
      if (room.ground === 'street')
        g += `<path d="M-400 300 H1040 V360 H-400 Z" fill="${P(L(v.roof, 0.6))}"/>` + [-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => `<path d="M${i * 86} 300 V360" stroke="${D(L(v.roof, 0.6), 0.12)}" stroke-width="1.2"/>`).join('') + `<path d="M-400 300 H1040" stroke="#fff" stroke-width="2" opacity=".6"/>`;
    }
  }
  // The far scenery, shrunk into the strip above the floor.
  let out = `<g transform="translate(320 ${ROW}) scale(${BACK_K}) translate(-320 ${-BASE})">${g}</g>`;
  out += floor(c, v, room);
  const prop = (x: number, art: string, k = BUILDING_SCALE) => `<g transform="${atBack(x, k)}">${art}</g>`;
  (TREES[roomId] ?? []).forEach(([x, y, k]) => (out += prop(x, tree(c, v, x, y, k))));
  if (!['sand', 'snow', 'planks', 'forest'].includes(room.ground))
    for (const [x, k] of [[-60, 0.8], [-150, 0.65], [700, 0.8], [790, 0.65]] as const) out += prop(x, tree(c, v, x, 210, k));
  else if (room.ground === 'sand') for (const x of [-80, 720]) out += prop(x, palm(c, x, 246, 0.9));
  if (roomId === 'square') out += prop(222, lamp(c, v, 222)) + prop(425, lamp(c, v, 425));
  if (roomId === 'main') out += prop(228, lamp(c, v, 228));
  for (const b of room.buildings) out += prop(b.x, B[b.kind](c, v, b));
  if (room.left) out += exitSign(c, v, 'left', ROOMS[room.left].name);
  if (room.right) out += exitSign(c, v, 'right', ROOMS[room.right].name);
  out += floaters(v, v.float === 'bubbles' ? 8 : 10, 9, p);
  g = out;
  const s = v.streak;
  c.defs.push(
    `<linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${v.sky[0]}"/><stop offset=".6" stop-color="${v.sky[1]}"/><stop offset="1" stop-color="${v.sky[2]}"/></linearGradient>`,
    `<linearGradient id="${p}streak" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${s[0]}" stop-opacity="0"/><stop offset=".35" stop-color="${s[0]}" stop-opacity="${v.dark ? 0.5 : 0.38}"/><stop offset=".65" stop-color="${s[1]}" stop-opacity="${v.dark ? 0.45 : 0.4}"/><stop offset="1" stop-color="${s[2]}" stop-opacity="0"/></linearGradient>`,
    `<radialGradient id="${p}glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${v.glow}" stop-opacity=".95"/><stop offset=".4" stop-color="${v.glow}" stop-opacity=".45"/><stop offset="1" stop-color="${v.glow}" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="${p}water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${v.water[0]}"/><stop offset=".5" stop-color="${v.water[1]}"/><stop offset="1" stop-color="${v.water[2]}"/></linearGradient>`,
    `<radialGradient id="${p}bub" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="#ffffff" stop-opacity="0"/><stop offset=".92" stop-color="${v.tint}" stop-opacity=".6"/><stop offset="1" stop-color="#ffffff" stop-opacity=".9"/></radialGradient>`,
    `<radialGradient id="${p}leaf" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#d8ff9a"/><stop offset=".5" stop-color="#7ad61a"/><stop offset="1" stop-color="#3a9e10"/></radialGradient>`,
  );
  return svgDoc(`${viewX.toFixed(1)} 0 ${viewW.toFixed(1)} ${SCENE_H}`, c, g);
}

/** The town map: from the sea in the bottom left, up to the mountain in the top right. 300 x 150. */
export function townMapSvg(spots: Record<RoomId, { x: number; y: number }>): string {
  const c = new Ctx('m');
  const P = c.P;
  let g = `<rect width="300" height="150" fill="${P('#7ed36a')}"/>`;
  g += `<path d="M0 90 Q40 96 60 120 Q76 140 120 150 H0 Z" fill="${P('#3fb4ff')}"/><path d="M0 84 Q46 90 66 116 Q84 138 130 150" stroke="#ffe8b0" stroke-width="9" fill="none"/>`;
  for (let i = 0; i < 4; i++) g += `<path d="M${10 + i * 14} ${116 + i * 7} q4 -3 8 0 q4 3 8 0" stroke="#fff" stroke-width="1" fill="none" opacity=".8"/>`;
  g += `<path d="M190 150 L246 0 H300 V150 Z" fill="${P('#2f9a4a')}" opacity=".9"/>`;
  for (let i = 0; i < 9; i++) g += `<path d="M${200 + (i % 3) * 12 + Math.floor(i / 3) * 14} ${70 + (i % 3) * 18 - Math.floor(i / 3) * 6} l5 -11 l5 11 Z" fill="${P('#1f7a3a')}"/>`;
  g += `<path d="M215 150 L262 18 L300 60 V150 Z" fill="${P('#8fb4e0')}"/><path d="M246 64 L262 18 L280 44 L270 48 L262 38 L254 60 Z" fill="#ffffff"/><path d="M222 150 C240 110 250 90 300 80 V150 Z" fill="#f4faff"/>`;
  const pts = ROOM_ORDER.map((id) => `${(spots[id].x * 300).toFixed(0)} ${(spots[id].y * 150).toFixed(0)}`);
  g += `<path d="M${pts.join(' L')}" stroke="#ffffff" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/><path d="M${pts.join(' L')}" stroke="#d9b48a" stroke-width="2" fill="none" stroke-dasharray="3 4"/>`;
  g += shine(70, 20, 50, 6, 0.3);
  return svgDoc('0 0 300 150', c, g);
}
