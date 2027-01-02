/** WHEN THEY COME TO YOU: who turns up, and how they go about it. Pure and seeded, like the raid itself. */
import { LAD_IDS, THINGS, type Lad } from "./data";
import type { Base, Raid } from "./raid";
const R = (s: number) => () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x7fffffff; };
/** A squad as strong as the ground it visits: more guns and a bigger stadium bring more men. */
export function visitors(base: Base, seed: number, K = 0.7): Record<Lad, number> {
  const r = R(seed * 31 + 7), lvl = base.things.find((t) => t.kind === "stadium")?.level ?? 1, guns = base.things.filter((t) => THINGS[t.kind].gun).reduce((n, t) => n + (t.kind === "flag" ? 0 : 0.6 + t.level * 0.4), 0), walls = base.things.filter((t) => t.kind === "wall").length, things = base.things.filter((t) => t.kind !== "wall" && t.kind !== "flag").length;
  let room = Math.round(K * (5 + guns * 3.1 + lvl * 2 + things * 0.35 + Math.min(walls, 60) * 0.06) * (0.92 + r() * 0.16)); const a = Object.fromEntries(LAD_IDS.map((l) => [l, 0])) as Record<Lad, number>, add = (l: Lad, s: number, n: number) => { while (n-- > 0 && room >= s) { a[l]++; room -= s; } };
  add("half", 5, Math.max(1, Math.floor(room / 16))); if (walls > 8) add("header", 2, lvl); if (lvl > 1) { add("kicker", 2, Math.floor(room / 8)); add("winger", 2, 1); } add("leaguer", 1, 99); return a;
}
/** The man who sends them: picks a side with little in the way, big men first, then the rest, and calls when it helps. */
export class Sender {
  private a = 0; private next = 0; private r: () => number; private wide = 0.35;
  constructor(private raid: Raid, seed: number) { this.r = R(seed * 97 + 13); let b = 1e9; for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, x = 20 + Math.cos(a) * 14, y = 20 + Math.sin(a) * 14; let v = this.r() * 5; for (const q of raid.blocks) { const d = Math.hypot(q.cx - x, q.cy - y), g = THINGS[q.kind].gun; if (g && q.kind !== "flag") v += d < g.range ? 3 : 0; } if (v < b) { b = v; this.a = a; } } }
  private put(l: Lad) { const r = this.raid, a = this.a + (this.r() - 0.5) * this.wide; for (let d = 26; d > 6; d -= 0.5) { const x = Math.max(-4, Math.min(44, 20 + Math.cos(a) * d)), y = Math.max(-4, Math.min(44, 20 + Math.sin(a) * d)), e = d - 0.5; if (!r.free(20 + Math.cos(a) * e, 20 + Math.sin(a) * e)) return r.free(x, y) ? r.drop(l, x, y) : this.any(l); } return this.any(l); }
  private any(l: Lad) { const r = this.raid; for (let i = 0; i < 40; i++) { const a = this.a + i * 0.16, x = 20 + Math.cos(a) * 23, y = 20 + Math.sin(a) * 23; if (r.free(Math.max(-4, Math.min(44, x)), Math.max(-4, Math.min(44, y)))) return r.drop(l, Math.max(-4, Math.min(44, x)), Math.max(-4, Math.min(44, y))); } return false; }
  step() {
    const r = this.raid; if (r.over) return; if (r.t >= this.next || !r.started) for (const [l, t] of [["half", 0], ["header", 2.4], ["leaguer", 2.8], ["kicker", 3.6], ["winger", 7]] as [Lad, number][]) if (r.army[l] && (r.t >= t || !r.started)) { this.put(l); this.next = r.t + 0.16; break; }
    if (r.t < 5) return; const up = r.standing; if (up.length < 3) return; const x = up.reduce((n, m) => n + m.x, 0) / up.length, y = up.reduce((n, m) => n + m.y, 0) / up.length; if (r.calls.sponge && up.filter((m) => m.hp < m.max * 0.6).length > up.length * 0.35) r.call("sponge", x, y); else if (r.calls.roar && r.t > 16) r.call("roar", x, y);
  }
}
