/**
 * lib/mb/feel.ts — the heroes notice where they are (Mikey, 29 Dec 2026, from the plan "Give every level one great idea"):
 * they wobble on the edge of a drop, lean into a wall, look round at danger and at each other, shiver, wipe their brow, and
 * shake the water off. Only what it looks like: nothing here changes how anybody moves. view.ts puts it on the body.
 */
import { foeAt, type Player, type World } from "./sim"; import { damp } from "./clay";
export interface Mood { /** -1 or 1: which side the drop is */ edge: number; teeter: number; push: number; /** how frightened, and where of */ fear: number; dread: number; /** a friend beside you */ pal: number; side: number; cold: number; hot: number; /** seconds since the water */ dry: number; shake: number; five: number; /** how far off that friend is */ gap: number }
export const calm = (): Mood => ({ edge: 1, teeter: 0, push: 0, fear: 0, dread: 1, pal: 0, side: 1, cold: 0, hot: 0, dry: 9, shake: 9, five: 0, gap: 9 });
const COLD = new Set(["snow", "ice", "frost"]), HOT = new Set(["hearth", "flue", "dragon", "keep"]);
export function feel(m: Mood, w: World, p: Player, idle: number, dt: number) {
  const still = p.ground && idle > 0, on = (x: number) => { for (let k = 0; k < 3; k++) { const y = Math.floor(p.y - 0.3 - k), c = w.tile(Math.floor(x), y); if (c === "=" || w.solid(Math.floor(x), y) || w.surf(x, p.y - k)) return true; } return false; };
  let edge = 0; if (still && idle > 0.12 && p.lift < 0 && !p.slope) for (const s of [1, -1]) if (!on(p.x + s * 0.36) && on(p.x - s * 0.3)) edge = s; if (edge) m.edge = edge; m.teeter = damp(m.teeter, edge ? 1 : 0, 9, dt); m.push = damp(m.push, p.ground && p.shove > 0 ? 1 : 0, 14, dt);
  // What is coming: a creature on its way here, a boulder, or whatever fills the screen behind you.
  let best = 6.5, from = 0; const see = (x: number, y: number, r: number) => { const d = Math.hypot(x - p.x, (y - p.y) * 1.4) - r; if (d < best) { best = d; from = Math.sign(x - p.x) || 1; } }; w.lv.foes.forEach((f, i) => { if (Math.abs(f.a - p.x) > 30 && Math.abs(f.b - p.x) > 30) return; if (w.deadAt.has(i)) return; const o = w.foe(i) as ReturnType<typeof foeAt>; if (!o.hide && Math.abs(o.x - p.x) < 5.5 && (o.x - p.x) * o.dir < 0) see(o.x, o.y, 1.6); });
  for (let i = 0; i < (w.lv.chases?.length ?? 0); i++) { const o = w.run_(i); if (o) see(o.x, p.y, 8); } for (let i = 0; i < (w.lv.rollers?.length ?? 0); i++) { const o = w.roller(i); if (o && !o.hide) see(o.x, o.y, 6); } if (from) m.dread = from; m.fear = damp(m.fear, from && p.inv <= 0 ? Math.min(1, (6.5 - best) / 2.5) : 0, 8, dt);
  let near = 3.6, side = 0; for (const q of w.p) if (q !== p && !q.off && !q.gone && !q.away && q.out <= 0) { const d = Math.abs(q.x - p.x); if (d < near && Math.abs(q.y - p.y) < 1.6) { near = d; side = Math.sign(q.x - p.x) || 1; } } if (side) m.side = side; m.pal = damp(m.pal, side && still && idle > 1 ? 1 : 0, 7, dt); m.gap = near; m.five = side && near < 2.6 && w.won ? m.five + dt : 0;
  const rest = still && idle > 1.4 ? 1 : 0; m.cold = damp(m.cold, COLD.has(w.lv.theme) ? rest : 0, 4, dt); m.hot = damp(m.hot, HOT.has(w.lv.theme) ? rest : 0, 4, dt); m.dry = p.swim ? 0 : m.dry + dt; if (p.swim) m.shake = 0; else if (m.shake < 0.8 && still && idle > 0.2) m.shake += dt; else if (m.dry > 6) m.shake = 9;
}
