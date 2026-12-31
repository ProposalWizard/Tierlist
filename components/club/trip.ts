/**
 * AN AWAY DAY ON SCREEN. Steps the pure fight in lib/club/raid.ts along with the frames, and turns it into what the
 * picture draws. It never decides who wins: when it is over the club plays the same log again by itself.
 *
 * One signing is a few mates (MATES). In the rules they are one, so the sums stay simple; here each has his own legs,
 * and they walk off one by one as the group takes knocks.
 */
import { CAPTAIN, FOOT, LAND, MATES, PLAYER_IDS, type PlayerId } from "../../lib/club/data";
import type { Ground } from "../../lib/club/foes";
import { begin, canRally, rally, rallying, score, send, tick, type Who, STEP, type Fight, type Man, type NoSend, type Noise, type Score, type Send, type Squad } from "../../lib/club/raid";
import type { RaidPicture } from "../../lib/club/view-api";

interface Mate { id: number; of: Man; n: number; many: number; x: number; y: number; face: number; off: boolean; side: number; back: number; kick: number }
const some = (n: number) => { const h = Math.sin(n * 127.1 + 11.7) * 43758.5453; return h - Math.floor(h); };
export class Away {
  readonly f: Fight; pick: Who; fast = false; slow = 0; private left = 0; private stars = 0; private mates: Mate[] = []; private known = 0;
  constructor(readonly foe: number, readonly ground: Ground, squad: Squad, private kit: [string, string], private most: { men: number; balls: number }, private heard: (n: Noise, f: Fight) => void, private won: (s: Score, had: number) => void, /** a day that has been: who went on when, and when it stopped */ private log: Send[] | null = null, private end = 0, cap = 0) { this.f = begin(ground, squad, cap); this.pick = PLAYER_IDS.find((p) => squad[p] > 0) ?? "sunday"; this.shy = Math.min(1, most.men / Math.max(1, PLAYER_IDS.reduce((n, p) => n + squad[p] * MATES[p], 0))); }
  /** A very big squad brings fewer mates each, so the picture never has more people than it can draw. */
  private shy = 1;
  /** A day that has been plays itself. */
  start() { this.due(); }
  private due() { if (!this.log) return; while (this.log.length && this.log[0][0] <= this.f.step) { const [, p, x, y] = this.log[0]; this.log = this.log.slice(1); if (p === "rally") rally(this.f); else send(this.f, p, x / 10, y / 10); } if (this.f.step >= this.end) this.f.over = true; }
  get started() { return this.f.men.length > 0; }
  /** Press the captain. */
  rally() { if (!rally(this.f)) return false; for (const n of this.f.noise.splice(0)) this.heard(n, this.f); return true; }
  get captain(): "bench" | "ready" | "on" | "used" | "off" | null { const f = this.f; if (!f.cap) return null; if (f.capBench) return "bench"; if (rallying(f)) return "on"; if (canRally(f)) return "ready"; return f.men.some((m) => m.kind === "captain" && m.off) ? "off" : "used"; }
  /** Where he is just now, to hang his armband sign on. */
  where(): { x: number; y: number; hp: number } | null { const q = this.mates.find((k) => k.of.kind === "captain"); return q && !q.off ? { x: q.x, y: q.y, hp: Math.max(0, q.of.hp / this.f.fit.captain) } : null; }
  send(x: number, y: number): NoSend | null { const why = send(this.f, this.pick, x, y); if (!why && (this.pick === "captain" || !this.f.bench[this.pick])) this.pick = PLAYER_IDS.find((p) => this.f.bench[p] > 0) ?? this.pick; return why; }
  /** Moves on by dt seconds. A moment that matters (a building shutting) runs slow for a blink; the rules never know. */
  go(dt: number) {
    if (this.slow > 0) { this.slow -= dt; dt *= 0.25; } if (this.f.over || !this.started) { this.walk(dt); return; } this.left += dt * 1000 * (this.fast ? 2 : 1);
    while (this.left >= STEP && !this.f.over) { this.left -= STEP; tick(this.f); this.due(); for (const n of this.f.noise) { this.heard(n, this.f); if (n.what === "shot") this.threw.push(String(n.id)); } const s = score(this.f); if (s.stars > this.stars) { const had = this.stars; this.stars = s.stars; this.won(s, had); } } this.walk(dt * (this.fast ? 2 : 1));
  }
  private free(x: number, y: number) { const i = Math.floor(x), j = Math.floor(y); return i < 0 || j < 0 || i >= LAND || j >= LAND || !this.f.solid[j * LAND + i]; }
  private walk(dt: number) {
    const f = this.f, k = f.over ? 1 : this.left / STEP;
    for (; this.known < f.men.length; this.known++) { const m = f.men[this.known], many = m.kind === "captain" ? 1 : Math.max(1, Math.floor(MATES[m.kind] * this.shy)); for (let n = 0; n < many; n++) { const r = m.id * 13 + n; this.mates.push({ id: m.id * 10 + n, of: m, n, many, x: m.x + (some(r) - 0.5) * 1.2, y: m.y + (some(r + 5) - 0.5) * 1.2, face: 0, off: false, side: many > 1 ? n - (many - 1) / 2 + (some(r + 9) - 0.5) * 0.8 : 0, back: many > 1 ? (n % 2) * 0.5 + some(r + 3) * 0.5 : 0, kick: 0 }); } }
    for (const q of this.mates) {
      const m = q.of; q.kick -= dt; if (!q.off && (m.off || q.n >= Math.ceil(m.hp / f.fit[m.kind] * q.many - 1e-9))) q.off = true;
      if (q.off) { const c = LAND / 2, a = Math.atan2(q.y - c, q.x - c) + (some(q.id) - 0.5) * 0.7; q.face = a; q.x += Math.cos(a) * 1.5 * dt; q.y += Math.sin(a) * 1.5 * dt; continue; }
      const lively = rallying(f) ? CAPTAIN.rally.run : 1; const mx = m.px + (m.x - m.px) * k, my = m.py + (m.y - m.py) * k, stand = m.path.length < 2 && !!m.at, wide = stand ? 0.62 : 0.42, deep = stand ? 1.15 : 1.3; // a ragged crowd at the wall, two or three deep; a bunch on the run
      let tx = mx - m.fy * q.side * wide - m.fx * q.back * deep, ty = my + m.fx * q.side * wide - m.fy * q.back * deep; if (!this.free(tx, ty)) { tx = mx; ty = my; }
      const dx = tx - q.x, dy = ty - q.y, d = Math.hypot(dx, dy), step = Math.min(d, Math.max(1.5, d * 6) * lively * dt); if (d > 0.001) { q.x += dx / d * step; q.y += dy / d * step; }
      const to = stand || d < 0.05 ? Math.atan2(m.fy, m.fx) : Math.atan2(dy, dx); q.face += Math.atan2(Math.sin(to - q.face), Math.cos(to - q.face)) * Math.min(1, dt * 12);
      if (m.kick === 4 && q.kick < -0.1) q.kick = 0.28 + some(q.id + f.step) * 0.3; // never all together
    }
  }
  /** Where the camera would like to look: the busiest of the men still on. */
  middle(): { x: number; y: number } | null { const up = this.f.men.filter((m) => !m.off); if (!up.length) return null; const lead = up.reduce((a, b) => (up.filter((m) => Math.hypot(m.x - b.x, m.y - b.y) < 7).length > up.filter((m) => Math.hypot(m.x - a.x, m.y - a.y) < 7).length ? b : a)), near = up.filter((m) => Math.hypot(m.x - lead.x, m.y - lead.y) < 7); return { x: near.reduce((n, m) => n + m.x, 0) / near.length, y: near.reduce((n, m) => n + m.y, 0) / near.length }; }
  /** Who has fired since the last picture, so a keeper can swing his arm. */
  private threw: string[] = [];
  picture(): RaidPicture {
    const throws = this.threw; this.threw = [];
    const f = this.f, k = f.over ? 1 : this.left / STEP, hurt: Record<string, number> = {}; for (const [id, n] of Array.from(f.left)) { const p = n / f.full.get(id)!; if (p < 1) hurt[id] = p; }
    const men: RaidPicture["men"] = this.mates.map((q) => ({ id: q.id, kind: q.of.kind, x: q.x, y: q.y, face: q.face, act: q.off ? "off" : f.over ? "cheer" : q.kick > 0 && q.kick <= 0.28 ? "kick" : "run", hp: q.many > 1 || q.off ? 1 : Math.max(0, q.of.hp / f.fit[q.of.kind]) }));
    const balls: RaidPicture["balls"] = [];
    for (const b of f.balls) {
      const p = Math.min(1, Math.max(0, (b.n + k) / b.of)), arc = (x: number, y: number, tx: number, ty: number, from: number) => { if (balls.length < this.most.balls) balls.push({ x: x + (tx - x) * p, y: y + (ty - y) * p, up: from + (0.7 - from) * p + b.high * 2 * p * (1 - p) }); };
      if (b.man) { arc(b.fx, b.fy, b.man.x, b.man.y, 1.4); continue; } const s = b.stand!, [w, h] = FOOT[s.type], by = b.by ? this.mates.filter((q) => q.of === b.by && !q.off) : [];
      for (const q of by) arc(q.x, q.y, Math.min(s.x + w - 0.5, Math.max(s.x + 0.5, q.x)), Math.min(s.y + h - 0.5, Math.max(s.y + 0.5, q.y)), 0.15);
    }
    return { men: men.slice(0, this.most.men), kit: this.kit, hurt, balls, soak: f.soak.map(String), throws, ...(f.over ? {} : { edge: f.edge }) };
  }
}
