/**
 * The little simulation behind the town: buddies walk, hop, squash and stretch,
 * play feelings and moves, chat, blink, and townsfolk react to you.
 * It has no React in it. The town screen calls step() every frame and draws what it reports.
 * Only relative imports, so the tests can load this file directly.
 */
import type { ArmPose, FaceId } from '../art/buddy.ts';
import { ANIMS, CHAT_REPLY, FEEL, FEEL_REPLY, FX_EVERY, MOVES, MOVE_REPLY, NPC_FEELS, NPC_LINES, NPC_MOVES, isFeeling, isMove, type AnimId, type FxId } from './moves.ts';
import { WALK, clampX, clampY } from './rooms.ts';

export type ActorKind = 'me' | 'npc' | 'player';

/** What the buddy picture should show right now. Changes only now and then. */
export type Visual = {
  pose: ArmPose;
  face: FaceId;
  blink: boolean;
  /** Chat text, or "@feeling" for an emote icon. */
  bubble: string | null;
};

/** Where to draw the buddy this frame, in scene units. */
export type Frame = { x: number; y: number; lift: number; sx: number; sy: number; rot: number; dx: number; piv: number; face: 1 | -1 };

export type Particle = { id: number; kind: FxId; x: number; y: number; vx: number; vy: number; g: number; life: number };

export type Actor = {
  id: string;
  name: string;
  kind: ActorKind;
  baseFace: FaceId;
  x: number;
  y: number;
  tx: number;
  ty: number;
  face: 1 | -1;
  home: { x: number; y: number };
  moving: boolean;
  jy: number;
  jv: number;
  sq: number;
  sv: number;
  seed: number;
  waving: boolean;
  greeted: boolean;
  next: number;
  anim: { k: AnimId; t0: number; hops: number; fx?: FxId; fxT: number; arms?: ArmPose; after?: FaceId; dur: number } | null;
  visual: Visual;
  faceUntil: number;
  bubbleUntil: number;
  blinkAt: number;
  blinkEnd: number;
  arrive: (() => void) | null;
  /** Timers waiting to run, in ms on the engine clock. */
  later: { at: number; run: () => void }[];
};

export type EngineEvents = {
  visual(id: string, v: Visual): void;
  particle(id: string, p: Particle): void;
};

const REST_POSE: ArmPose = 'rest';
let particleId = 1;

export class TownEngine {
  actors = new Map<string, Actor>();
  now = 0;
  reduceMotion = false;
  /** Pauses townsfolk wandering while a window is open. */
  busy = false;
  myName = 'You';

  /** Pauses resident chatter while a window is open or the area is changing. */
  setBusy(busy: boolean) {
    this.busy = busy;
  }

  setMyName(name: string) {
    this.myName = name;
  }
  private events: EngineEvents;

  constructor(events: EngineEvents) {
    this.events = events;
  }

  get me(): Actor | undefined {
    return this.actors.get('me');
  }

  add(id: string, name: string, kind: ActorKind, x: number, y: number, face: FaceId = 'happy') {
    const a: Actor = {
      id, name, kind, baseFace: face, x, y, tx: x, ty: y, face: 1, home: { x, y }, moving: false,
      jy: 0, jv: 0, sq: 0, sv: 0, seed: Math.random() * 6.28, waving: false, greeted: false,
      next: this.now + 1500 + Math.random() * 3000, anim: null,
      visual: { pose: REST_POSE, face, blink: false, bubble: null },
      faceUntil: 0, bubbleUntil: 0, blinkAt: this.now + 1000 + Math.random() * 3000, blinkEnd: 0, arrive: null, later: [],
    };
    this.actors.set(id, a);
    return a;
  }

  remove(id: string) {
    this.actors.delete(id);
  }

  clear() {
    this.actors.clear();
  }

  private paint(a: Actor, patch: Partial<Visual>) {
    const v = { ...a.visual, ...patch };
    if (v.pose === a.visual.pose && v.face === a.visual.face && v.blink === a.visual.blink && v.bubble === a.visual.bubble) return;
    a.visual = v;
    this.events.visual(a.id, v);
  }

  private after(a: Actor, ms: number, run: () => void) {
    a.later.push({ at: this.now + ms, run });
  }

  setBaseFace(id: string, face: FaceId) {
    const a = this.actors.get(id);
    if (!a) return;
    a.baseFace = face;
    if (this.now >= a.faceUntil) this.paint(a, { face });
  }

  setFace(a: Actor, face: FaceId, ms = 0) {
    a.faceUntil = ms ? this.now + ms : Infinity;
    this.paint(a, { face });
  }

  hop(a: Actor, power = 140) {
    if (a.jy === 0 && a.jv === 0) {
      a.jv = -power;
      a.jy = -0.01;
      a.sv -= power / 90;
    }
  }

  walkTo(a: Actor, x: number, y: number, arrive?: () => void) {
    if (!a.moving) a.sv -= 0.9;
    a.tx = clampX(x);
    a.ty = clampY(y);
    a.arrive = arrive ?? null;
    if (a.tx !== a.x) a.face = a.tx < a.x ? -1 : 1;
  }

  /** Places a buddy without walking (for entering a room). */
  teleport(a: Actor, x: number, y: number) {
    a.x = a.tx = x;
    a.y = a.ty = y;
  }

  say(a: Actor, text: string, ms = 2800, quiet = false) {
    this.paint(a, { bubble: text });
    a.bubbleUntil = this.now + ms;
    if (!quiet) this.hop(a, 110);
  }

  wave(a: Actor, ms = 1300) {
    a.waving = true;
    if (!a.anim?.arms) this.paint(a, { pose: 'wave' });
    this.hop(a, 110);
    a.sv += 1.4;
    this.setFace(a, 'grin', ms);
    this.after(a, ms, () => {
      a.waving = false;
      if (!a.anim?.arms) this.paint(a, { pose: REST_POSE });
    });
  }

  /** Plays a feeling (shows its icon) or a move. */
  feel(a: Actor, key: string) {
    const spec = isFeeling(key) ? FEEL[key] : isMove(key) ? MOVES[key] : null;
    if (!spec) return;
    if (isFeeling(key)) this.say(a, '@' + key, 2800, true);
    const S = ANIMS[spec.a];
    a.anim = { k: spec.a, t0: this.now, hops: 0, fx: spec.fx, fxT: 0, arms: spec.arms, after: spec.after, dur: S.dur };
    this.paint(a, { pose: spec.arms ?? (a.waving ? 'wave' : REST_POSE) });
    this.setFace(a, spec.f, S.dur * 1000 + 700);
    a.sv += 1.2;
    if (S.hop && !this.reduceMotion && a.jy === 0 && a.jv === 0) {
      this.hop(a, S.hop);
      a.anim.hops = 1;
    }
  }

  jump(a: Actor) {
    this.hop(a, 230);
    a.sv += 2.6;
    const faces: FaceId[] = ['grin', 'happy', 'silly', 'star'];
    this.setFace(a, faces[Math.floor(Math.random() * faces.length)], 900);
  }

  private spawn(a: Actor, kind: FxId, s: number) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const lift = a.jy;
    const base = { id: particleId++, kind, g: 0 } as Particle;
    let p: Particle;
    switch (kind) {
      case 'heart': p = { ...base, x: (Math.random() - 0.5) * 36, y: -150 + lift, vx: (Math.random() - 0.5) * 24, vy: -45, life: 1.4 }; break;
      case 'note': p = { ...base, x: side * 34, y: -120 + lift, vx: side * 26, vy: -38, life: 1.3 }; break;
      case 'tear': p = { ...base, x: side * 11, y: -104 + lift, vx: side * (30 + Math.random() * 25), vy: -40, g: 320, life: 0.75 }; break;
      case 'steam': p = { ...base, x: side * 27, y: -140 + lift, vx: side * 14, vy: -34, life: 0.9 }; break;
      case 'z': p = { ...base, x: a.face * 22, y: -150 + lift, vx: a.face * 14, vy: -22, life: 1.8 }; break;
      case 'sparkle': p = { ...base, x: (Math.random() - 0.5) * 90, y: -(60 + Math.random() * 120) + lift, vx: 0, vy: -12, life: 0.7 }; break;
      default: p = { ...base, x: side * (10 + Math.random() * 8), y: -1, vx: side * (38 + Math.random() * 20), vy: -14, life: 0.42 };
    }
    // Particle numbers are in buddy units; the screen scales them with the buddy.
    void s;
    this.events.particle(a.id, p);
  }

  private distance(a: Actor, b: Actor) {
    return Math.hypot(a.x - b.x, (a.y - b.y) * 1.6);
  }

  /** Townsfolk near you answer what you said or did. */
  react(kind: 'say' | 'feel' | 'wave', value = '') {
    const me = this.me;
    if (!me) return;
    const near = [...this.actors.values()].filter((n) => n.kind === 'npc' && this.distance(n, me) < 190);
    near.forEach((n, i) => {
      this.after(n, 650 + i * 550, () => {
        n.face = me.x < n.x ? -1 : 1;
        if (kind === 'feel' && isFeeling(value)) {
          if (value === 'sad' && i === 0) {
            this.walkTo(n, me.x + (me.x < n.x ? 70 : -70), me.y, () => {
              n.face = me.x < n.x ? -1 : 1;
              this.feel(n, 'heart');
              this.after(n, 1500, () => this.say(n, "Aw, it's okay!"));
            });
          } else {
            this.feel(n, FEEL_REPLY[value]);
            if (value === 'angry') this.after(n, 1300, () => this.say(n, 'You okay?'));
            if (value === 'sleepy') this.after(n, 1500, () => this.say(n, '*yawn*'));
          }
        } else if (kind === 'feel' && isMove(value)) {
          this.feel(n, MOVE_REPLY[value]);
          if (value === 'flip' || value === 'spin') this.say(n, 'Whoa!', 2000, true);
          if (value === 'bow') this.after(n, 900, () => this.say(n, '*clap clap*'));
        } else if (kind === 'wave') {
          this.wave(n);
          this.say(n, `Hi ${this.myName}!`);
        } else {
          const opts = CHAT_REPLY[value] ?? ['Cool!'];
          const r = opts[Math.floor(Math.random() * opts.length)].replace('{me}', this.myName);
          if (r.startsWith('@')) this.feel(n, r.slice(1));
          else this.say(n, r);
          if (value === 'Nice outfit!') this.setFace(n, 'shy', 2200);
          if (value === 'Bye!') this.wave(n);
          if (value === 'Wanna be friends?') this.after(n, 1700, () => this.feel(n, 'heart'));
        }
        n.next = this.now + 4000;
      });
    });
  }

  /** Moves everything forward by dt seconds and returns each buddy's frame. */
  step(dtSec: number, nowMs: number): Map<string, Frame> {
    this.now = nowMs;
    const dt = Math.min(0.05, Math.max(0, dtSec));
    const frames = new Map<string, Frame>();
    const me = this.me;
    for (const a of this.actors.values()) {
      // Timers.
      if (a.later.length) {
        const due = a.later.filter((l) => l.at <= this.now);
        if (due.length) {
          a.later = a.later.filter((l) => l.at > this.now);
          due.forEach((l) => l.run());
        }
      }
      // Walking.
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
      const speed = a.kind === 'me' ? 200 : a.kind === 'player' ? 160 : 70;
      if (d > 0.5) {
        const k = Math.min(1, (speed * dt) / d);
        a.x += dx * k;
        a.y += dy * k;
        a.moving = true;
      } else {
        a.x = a.tx;
        a.y = a.ty;
        if (a.moving) {
          a.moving = false;
          a.sv += 1.6;
        }
        if (a.arrive) {
          const cb = a.arrive;
          a.arrive = null;
          cb();
        }
      }
      // Hops, squash and stretch.
      const S = a.anim ? ANIMS[a.anim.k] : null;
      if (a.jy < 0 || a.jv < 0) {
        a.jv += 1000 * dt;
        a.jy += a.jv * dt;
        if (a.jy >= 0) {
          const imp = Math.min(5, a.jv / 55);
          a.jy = 0;
          a.jv = 0;
          a.sv += imp;
          if (imp > 2.4 && !this.reduceMotion) for (let i = 0; i < 4; i++) this.spawn(a, 'dust', 1);
        }
      } else if (S?.hop && a.anim && a.anim.hops < (S.hops ?? 1) && !this.reduceMotion && this.now - a.anim.t0 < S.dur * 1000 - 200) {
        this.hop(a, S.hop);
        a.anim.hops++;
      } else if (a.moving && !this.reduceMotion) {
        a.jv = -(a.kind === 'me' ? 100 : 72);
        a.jy = -0.01;
      }
      a.sv += (-190 * a.sq - 10 * a.sv) * dt;
      a.sq = Math.max(-0.3, Math.min(0.3, a.sq + a.sv * dt));
      // Animations and effects.
      let A: { rot?: number; sx?: number; sy?: number; dx?: number; piv?: number } = {};
      if (a.anim) {
        const e = (this.now - a.anim.t0) / 1000;
        if (!this.reduceMotion && S?.f) A = S.f(e, Math.min(1, e / a.anim.dur), a.face);
        if (a.anim.k === 'dance') this.paint(a, { pose: Math.floor((e * 7.5) / Math.PI) % 2 ? 'wave' : 'waveL' });
        if (a.anim.fx) {
          a.anim.fxT -= dt;
          if (a.anim.fxT <= 0) {
            this.spawn(a, a.anim.fx, 1);
            a.anim.fxT = FX_EVERY[a.anim.fx];
          }
        }
        if (e > a.anim.dur) {
          const after = a.anim.after;
          a.anim = null;
          this.paint(a, { pose: a.waving ? 'wave' : REST_POSE });
          if (after) {
            this.setFace(a, after, 1300);
            if (after === 'dizzy') for (let i = 0; i < 5; i++) this.spawn(a, 'sparkle', 1);
          }
        }
      }
      // Faces, bubbles and blinking.
      if (this.now >= a.faceUntil && a.visual.face !== a.baseFace) this.paint(a, { face: a.baseFace });
      if (a.visual.bubble && this.now >= a.bubbleUntil) this.paint(a, { bubble: null });
      if (!a.visual.blink && this.now >= a.blinkAt) {
        this.paint(a, { blink: true });
        a.blinkEnd = this.now + 130;
        a.blinkAt = this.now + 2200 + Math.random() * 3800;
      } else if (a.visual.blink && this.now >= a.blinkEnd) this.paint(a, { blink: false });
      // Townsfolk life.
      if (a.kind === 'npc' && !this.busy && this.now > a.next) {
        a.next = this.now + 3500 + Math.random() * 4500;
        const r = Math.random();
        if (r < 0.48) this.walkTo(a, a.home.x + (Math.random() - 0.5) * 160, a.home.y + (Math.random() - 0.5) * 40);
        else if (r < 0.72) this.feel(a, NPC_FEELS[Math.floor(Math.random() * NPC_FEELS.length)]);
        else if (r < 0.82) this.feel(a, NPC_MOVES[Math.floor(Math.random() * NPC_MOVES.length)]);
        else this.say(a, NPC_LINES[Math.floor(Math.random() * NPC_LINES.length)]);
      }
      if (a.kind === 'npc' && me && !a.greeted && this.distance(a, me) < 95) {
        a.greeted = true;
        a.face = me.x < a.x ? -1 : 1;
        this.wave(a, 1200);
        this.say(a, `Hi ${this.myName}!`);
      }
      // Idle: turn toward whoever is close.
      if (!a.moving && !a.anim && a.kind !== 'me') {
        let best: Actor | null = null;
        let bd = 160;
        for (const o of this.actors.values())
          if (o !== a) {
            const dd = this.distance(a, o);
            if (dd < bd) {
              bd = dd;
              best = o;
            }
          }
        if (best && Math.abs(best.x - a.x) > 8) a.face = best.x < a.x ? -1 : 1;
      }
      const breathe = a.moving || a.jy < 0 || this.reduceMotion ? 0 : Math.sin(this.now / 430 + a.seed) * 0.022;
      const air = a.jy < 0 ? Math.max(-0.14, Math.min(0.16, -a.jv / 800)) : 0;
      frames.set(a.id, {
        x: a.x,
        y: a.y,
        lift: a.jy,
        sy: 1 - a.sq + air + breathe + (A.sy ?? 0),
        sx: (1 + a.sq * 0.85 - air * 0.55 - breathe * 0.6) * (A.sx ?? 1),
        rot: A.rot ?? 0,
        dx: A.dx ?? 0,
        piv: A.piv ?? 0,
        face: a.face,
      });
    }
    return frames;
  }

  /** The buddy under a tap, if any. Buddies are about 110 units tall at the front. */
  actorAt(x: number, y: number, scaleAt: (y: number) => number): Actor | undefined {
    let hit: Actor | undefined;
    for (const a of this.actors.values()) {
      const s = scaleAt(a.y) / 0.6;
      if (Math.abs(x - a.x) < 30 * s && y < a.y + 8 && y > a.y - 100 * s) {
        if (!hit || a.y > hit.y) hit = a;
      }
    }
    return hit;
  }
}

export { WALK };
