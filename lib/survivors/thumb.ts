/** A computer's thumb, for the tests: looks round it every so often and runs for the best gap. `skill` 0 is a first go, 1 knows the game. */
import { makeRng } from "../star/play3d/rng";
import { KINDS, MOVES, type MoveId } from "./data";
import { Do, Drop, type Pick, type Run } from "./run";
export class Thumb {
  private next = 0; private R; constructor(private skill: number, seed = 1, private likes: MoveId[] = []) { this.R = makeRng(seed * 77 + 5); }
  /** `hi`: which of the footballers he plays */
  step(r: Run, hi = r.me) {
    const h = r.heroes[hi]; if (r.phase === "level") { if (!h.picked) r.take(this.choose(r, hi), hi); return; } if (r.phase === "bag") { r.carryOn(hi); return; } this.next -= 1 / 60; if (this.next > 0) return; const s = this.skill; this.next = 0.42 - s * 0.32 + this.R() * 0.1; let best = -1e9, bx = 0, by = 0; const g = r.goal, loot = r.loot;
    let tx = 0, ty = 0, bd = 1e9; for (const l of loot) { if (!l.on) continue; const d = Math.hypot(l.x - h.x, l.y - h.y) / (l.what === Drop.Golden ? 7 : l.what === Drop.Bag ? 5 : l.what >= Drop.Orange ? 2 : 1); if (d < bd) { bd = d; tx = l.x - h.x; ty = l.y - h.y; } } const goes = g.on && g.scored < 0 && (s > 0.25 || g.left < 20); let gx = 0, gy = 0, gd = 1; if (goes) { const ly = g.y - h.y, lx = h.x - g.x, near = ly > 3 && ly < 14 && Math.abs(lx) < 9; if (near) { const c = g.keeper.x > 0 ? -3.4 : 3.4; gx = c - lx; gy = ly; } else { gx = g.x - h.x; gy = g.y - 11 - h.y; if (ly < 0 && Math.abs(lx) < 8) gx = lx > 0 ? 9 : -9; } gd = Math.hypot(gx, gy) || 1; }
    for (const q of r.heroes) if (q !== h && q.out && !q.gone && h.hp > h.max * 0.3) { const d = Math.hypot(q.x - h.x, q.y - h.y); tx = q.x - h.x; ty = q.y - h.y; bd = 1; if (d < 2 && s > 0.3) { h.ix = h.iy = 0; return; } }
    const td = Math.hypot(tx, ty) || 1, see = 4.5 + s * 3; for (let i = 0; i <= 16; i++) { const a = (i / 16) * Math.PI * 2, c = i === 16 ? 0 : Math.cos(a), q = i === 16 ? 0 : Math.sin(a); let v = this.R() * (1.4 - s); for (const look of [1.1, 2.6, 4.6]) { const x = h.x + c * look, y = h.y + q * look; for (let k = 0; k < r.n; k++) { const m = r.men[k]; if (Math.abs(m.x - h.x) > see || Math.abs(m.y - h.y) > see || m.act === Do.Down) continue; const l = look / 5, d = Math.hypot(m.x + m.vx * l * s - x, m.y + m.vy * l * s - y) - m.r; if (d < 1.9) v -= (1.9 - d) * (KINDS[m.kind].boss ? 5 : 1.5) * (0.35 + s * 0.65); } }
      const b = r.boss; if (b && b.act === Do.Wind && s > 0.3) { const d = Math.hypot(b.tx - h.x - c * 4, b.ty - h.y - q * 4); if (b.slid) v -= Math.max(0, 5 - d) * 2; else { const ax = b.tx - b.x, ay = b.ty - b.y, l = Math.hypot(ax, ay) || 1; v += Math.abs((h.x + c * 4 - b.x) * -ay + (h.y + q * 4 - b.y) * ax) / l; } }
      if (bd < 12) v += ((tx * c + ty * q) / td) * (1.5 + s * 0.8); if (goes) v += ((gx * c + gy * q) / gd) * (2 + s * 1.8); v += (c * h.vx + q * h.vy) * 0.07; if (i === 16) v -= 0.5 + s; if (v > best) { best = v; bx = c; by = q; } }
    h.ix = bx; h.iy = by;
  }
  private choose(r: Run, hi: number) { const me = r.heroes[hi]; const w = (p: Pick) => { let v = this.R() * (3.2 - this.skill * 2); if (p.what === "move") { v += me.moves.length < 4 && p.lv === 1 ? 2.2 : 1.4 + p.lv * 0.25; if (this.likes.length) v += this.likes.includes(p.id) ? 9 : p.lv === 1 ? -9 : 0; } else if (p.what === "passive") v += me.moves.some((m) => MOVES[m.id].needs === p.id) ? 1.7 : 0.8; return v; }; let b = 0, bv = -1e9; me.choices.forEach((p, i) => { const v = w(p); if (v > bv) { bv = v; b = i; } }); return b; }
}
