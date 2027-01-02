/** The hand of cards moves like cards: each one is pulled to its place on a spring, leans as it goes, and can be picked up and put down somewhere else. Moves elements only. */
export interface Place { x: number; y: number; r: number; s: number; z: number; dim?: number; wait?: number }
interface Body { el: HTMLElement; x: number; y: number; r: number; s: number; vx: number; vy: number; vr: number; vs: number; to: Place; tx: number; ty: number; hx: number; hy: number; over: boolean; from: number }
export class Springs {
  private b = new Map<number, Body>(); private raf = 0; private last = 0; private drag: { id: number; ox: number; oy: number; x: number; y: number; sx: number; sy: number; moved: boolean } | null = null; calm = false; start: { x: number; y: number } = { x: 0, y: 0 };
  constructor(private box: HTMLElement, private on: { tap(id: number): void; order(id: number, x: number, y: number): void; lift(): void; hover(id: number | null): void; free(id: number): boolean }) { this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches; }
  /** The cards on the table now: new ones come in from the side of the pack. */
  keep(here: Map<number, HTMLElement>) { for (const id of Array.from(this.b.keys())) if (!here.has(id)) this.b.delete(id); here.forEach((el, id) => { const had = this.b.get(id); if (had) { had.el = el; return; } this.b.set(id, { el, x: this.start.x, y: this.start.y, r: 24, s: 0.8, vx: 0, vy: 0, vr: 0, vs: 0, to: { x: 0, y: 0, r: 0, s: 1, z: 0 }, tx: 0, ty: 0, hx: 0, hy: 0, over: false, from: 0 }); }); }
  place(id: number, p: Place) { const q = this.b.get(id); if (!q) return; q.to = p; q.from = performance.now() + (p.wait ?? 0); this.go(); }
  jolt(id: number, k = 1) { const q = this.b.get(id); if (!q || this.calm) return; q.vs += 3.4 * k; q.vr += (id % 2 ? 1 : -1) * 190 * k; q.vy -= 260 * k; this.go(); }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
  private go() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.step); } }
  private step = (now: number) => {
    const dt = Math.min(0.032, Math.max(0.001, (now - this.last) / 1000)); this.last = now; let busy = false;
    for (const [id, q] of Array.from(this.b)) {
      const d = this.drag?.id === id && this.drag.moved ? this.drag : null, t = q.to; let tx = t.x, ty = t.y, tr = t.r, ts = t.s * (q.over && !d ? 1.05 : 1); if (d) { tx = d.x - d.ox; ty = d.y - d.oy; tr = Math.max(-22, Math.min(22, q.vx * 0.016)); ts = t.s * 1.1; } else if (now < q.from) { busy = true; continue; }
      const n = 3, h = dt / n, K = d ? 900 : 330, C = d ? 46 : 25; for (let i = 0; i < n; i++) { q.vx += ((tx - q.x) * K - q.vx * C) * h; q.vy += ((ty - q.y) * K - q.vy * C) * h; q.vr += ((tr - q.r) * 260 - q.vr * 20) * h; q.vs += ((ts - q.s) * 420 - q.vs * 22) * h; q.x += q.vx * h; q.y += q.vy * h; q.r += q.vr * h; q.s += q.vs * h; }
      if (this.calm) { q.x = tx; q.y = ty; q.r = tr; q.s = ts; q.vx = q.vy = q.vr = q.vs = 0; } q.hx += (q.tx - q.hx) * Math.min(1, dt * 14); q.hy += (q.ty - q.hy) * Math.min(1, dt * 14);
      const lean = d ? 0 : Math.max(-14, Math.min(14, q.vx * 0.012)); q.el.style.transform = `translate3d(${q.x.toFixed(2)}px,${q.y.toFixed(2)}px,0) rotate(${(q.r + lean).toFixed(2)}deg) scale(${q.s.toFixed(3)})`; q.el.style.zIndex = String(d ? 99 : t.z + (q.over ? 40 : 0)); q.el.style.opacity = String(t.dim ?? 1); q.el.style.setProperty("--tx", (q.hx * 15).toFixed(2)); q.el.style.setProperty("--ty", (q.hy * 15).toFixed(2)); q.el.style.setProperty("--gx", `${(50 + q.hx * 90 + q.vx * 0.02).toFixed(1)}%`); q.el.style.setProperty("--gy", `${(40 + q.hy * 80).toFixed(1)}%`); q.el.style.setProperty("--up", String(d ? 1 : Math.max(0, Math.min(1, (q.s / Math.max(0.01, t.s) - 1) * 6 + Math.abs(q.vy) * 0.0006)).toFixed(2)));
      if (d || Math.abs(q.vx) + Math.abs(q.vy) > 2 || Math.abs(tx - q.x) + Math.abs(ty - q.y) > 0.3 || Math.abs(q.vr) > 1 || Math.abs(ts - q.s) > 0.002 || Math.abs(q.tx - q.hx) + Math.abs(q.ty - q.hy) > 0.01) busy = true;
    }
    this.raf = busy ? requestAnimationFrame(this.step) : 0;
  };
  /* ---------- fingers ---------- */
  private at(e: PointerEvent) { const o = this.box.getBoundingClientRect(); return { x: e.clientX - o.left, y: e.clientY - o.top }; }
  down(id: number, e: PointerEvent) { const q = this.b.get(id); if (!q || e.button > 0) return; const p = this.at(e); (e.currentTarget as HTMLElement | null)?.setPointerCapture?.(e.pointerId); this.drag = { id, ox: p.x - q.x, oy: p.y - q.y, x: p.x, y: p.y, sx: p.x, sy: p.y, moved: false }; }
  move(id: number, e: PointerEvent) {
    const q = this.b.get(id), d = this.drag; if (!q) return; if (d && d.id === id) { const p = this.at(e); d.x = p.x; d.y = p.y; if (!d.moved && Math.hypot(p.x - d.sx, p.y - d.sy) > 9 && this.on.free(id)) { d.moved = true; this.on.lift(); } if (d.moved) { this.on.order(id, p.x, p.y); this.go(); } return; }
    if (e.pointerType !== "mouse") return; const w = q.el.offsetWidth, h = q.el.offsetHeight, r = q.el.getBoundingClientRect(); q.tx = Math.max(-1, Math.min(1, (e.clientX - r.left) / r.width - 0.5)) * 1; q.ty = Math.max(-1, Math.min(1, (e.clientY - r.top) / r.height - 0.5)); void w; void h; if (!q.over) { q.over = true; this.on.hover(id); } this.go();
  }
  up(id: number, e: PointerEvent) { const d = this.drag; this.drag = null; void e; if (!d || d.id !== id) return; if (!d.moved) this.on.tap(id); this.go(); }
  cancel() { this.drag = null; this.go(); }
  leave(id: number) { const q = this.b.get(id); if (!q) return; q.tx = q.ty = 0; if (q.over) { q.over = false; this.on.hover(null); } this.go(); }
}
