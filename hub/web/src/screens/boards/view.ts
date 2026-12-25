/** Where you are looking: moving and zooming. It writes straight to the page, so nothing else has to be drawn again. */
import type { Rect } from "../../../../shared/board";
import type { Pt } from "./geo";

export const LEAST = 0.08, MOST = 3, DOTS = 24;
const STEPS = [0.1, 0.15, 0.2, 0.25, 0.33, 0.5, 0.67, 0.8, 1, 1.25, 1.5, 2, 3];
const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

export class View {
  x = 0; y = 0; k = 1; /** The size of the window onto the whiteboard. */ w = 0; h = 0;
  /** Goes up when a person moves the view, not when the hub does. */ byHand = 0;
  /** How far a change of size moved everything while it was sliding. */ private slid = { x: 0, y: 0 }; private world: HTMLElement | null = null; private dots: HTMLElement | null = null; private rest = 0; private run = 0; private ears = new Set<() => void>(); private n = 0;
  readonly on = (f: () => void) => { this.ears.add(f); return () => { this.ears.delete(f); }; };
  readonly stamp = () => this.n;
  attach(world: HTMLElement | null, dots: HTMLElement | null) { this.world = world; this.dots = dots; if (world) this.paint(); }
  /** What was in the middle stays in the middle, unless `still` (a keyboard that came up). */
  size(w: number, h: number, still = false) { if (w === this.w && h === this.h) return; const dx = this.w && !still ? (w - this.w) / 2 : 0, dy = this.h && !still ? (h - this.h) / 2 : 0; this.w = w; this.h = h; if (dx || dy) { this.x += dx; this.y += dy; this.slid.x += dx; this.slid.y += dy; this.paint(); } this.tell(); }
  private tell() { this.n++; this.ears.forEach((f) => f()); }
  private paint() {
    if (this.world) { this.world.style.transform = `translate(${this.x}px, ${this.y}px) scale(${this.k})`; this.world.dataset.far = this.k < 0.3 ? "2" : this.k < 0.6 ? "1" : "0"; }
    if (this.dots) { let s = DOTS * this.k; while (s < 14) s *= 2; const m = (v: number) => ((v % s) + s) % s; this.dots.style.backgroundSize = `${s}px ${s}px`; this.dots.style.transform = `translate(${m(this.x) - s}px, ${m(this.y) - s}px)`; }
  }
  set(x: number, y: number, k = this.k) {
    const z = Math.max(LEAST, Math.min(MOST, k)); if (![x, y, z].every(Number.isFinite) || (x === this.x && y === this.y && z === this.k)) return;
    this.x = x; this.y = y; this.k = z;
    // While it moves the picture is only slid and stretched. When it rests it is drawn sharp again.
    const lift = (v: string) => { for (const e of [this.world, this.dots]) if (e) e.style.willChange = v; }; lift("transform"); clearTimeout(this.rest); this.rest = window.setTimeout(() => lift(""), 160);
    this.paint(); this.tell();
  }
  private stop() { cancelAnimationFrame(this.run); this.run = 0; }
  hand() { this.stop(); this.byHand++; }
  by(dx: number, dy: number) { this.hand(); this.set(this.x + dx, this.y + dy); }
  /** Zooms and keeps what is under this point where it is. */
  zoomAt(p: Pt, k: number) { this.hand(); const z = Math.max(LEAST, Math.min(MOST, k)), f = z / this.k; this.set(p.x - (p.x - this.x) * f, p.y - (p.y - this.y) * f, z); }
  /** Two fingers: the board under them stays under them. */
  pinch(from: { x: number; y: number; k: number; a: Pt }, to: Pt, f: number) { this.byHand++; const k = Math.max(LEAST, Math.min(MOST, from.k * f)), z = k / from.k; this.set(to.x - (from.a.x - from.x) * z, to.y - (from.a.y - from.y) * z, k); }
  step(way: 1 | -1) { const to = way > 0 ? (STEPS.find((s) => s > this.k * 1.02) ?? MOST) : (STEPS.findLast((s) => s < this.k * 0.98) ?? LEAST), c = { x: this.w / 2, y: this.h / 2 }; this.hand(); const f = to / this.k; this.glide(c.x - (c.x - this.x) * f, c.y - (c.y - this.y) * f, to); }
  /** A short slide, so you see where you went. */
  glide(x: number, y: number, k: number, ms = 140) {
    this.stop(); if (still() || !this.w) { this.set(x, y, k); return; }
    this.slid = { x: 0, y: 0 }; const a = { x: this.x, y: this.y, k: this.k }, t0 = performance.now(), go = (now: number) => { const t = Math.min(1, (now - t0) / ms), e = 1 - (1 - t) ** 3, z = a.k * (k / a.k) ** e, f = Math.abs(k - a.k) < 1e-4 ? e : (z - a.k) / (k - a.k); this.set((t === 1 ? x : a.x + (x - a.x) * f) + this.slid.x, (t === 1 ? y : a.y + (y - a.y) * f) + this.slid.y, t === 1 ? k : z); if (t < 1) this.run = requestAnimationFrame(go); else this.run = 0; };
    this.run = requestAnimationFrame(go);
  }
  /** Where the view has to be to show all of this. */
  fitting(r: Rect, o: { pad?: number; most?: number } = {}) { const pad = Math.min(o.pad ?? 48, this.w * 0.08, this.h * 0.1), k = Math.max(LEAST, Math.min(o.most ?? 1, (this.w - pad * 2) / Math.max(1, r.w), (this.h - pad * 2) / Math.max(1, r.h))); return { x: this.w / 2 - (r.x + r.w / 2) * k, y: this.h / 2 - (r.y + r.h / 2) * k, k }; }
  fit(r: Rect | null, o: { pad?: number; most?: number; now?: boolean } = {}) { const t = r ? this.fitting(r, o) : { x: this.w / 2, y: this.h / 2, k: 1 }; if (o.now) { this.stop(); this.set(t.x, t.y, t.k); } else this.glide(t.x, t.y, t.k, 180); }
  /** Slides just far enough to bring this into sight. */
  reveal(r: Rect, pad = 24) { const a = this.toScreen(r), dx = a.w > this.w - pad * 2 ? pad - a.x : a.x < pad ? pad - a.x : a.x + a.w > this.w - pad ? this.w - pad - a.x - a.w : 0, dy = a.h > this.h - pad * 2 ? pad - a.y : a.y < pad ? pad - a.y : a.y + a.h > this.h - pad ? this.h - pad - a.y - a.h : 0; if (dx || dy) this.glide(this.x + dx, this.y + dy, this.k); }
  toBoard(p: Pt): Pt { return { x: (p.x - this.x) / this.k, y: (p.y - this.y) / this.k }; }
  toScreen(r: Rect): Rect { return { x: r.x * this.k + this.x, y: r.y * this.k + this.y, w: r.w * this.k, h: r.h * this.k }; }
  /** The part of the whiteboard you can see, and `more` times that size around it. */
  sight(more = 0): Rect { const w = this.w / this.k, h = this.h / this.k; return { x: -this.x / this.k - w * more, y: -this.y / this.k - h * more, w: w * (1 + more * 2), h: h * (1 + more * 2) }; }
}
