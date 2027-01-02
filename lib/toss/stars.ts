/** Counting the stars, live, from what the ball does. Never looks at anything but events and positions. */
import type { Ev, Level, Need, Star } from "./types";
import { forward, type Sim } from "./sim";
import { SETS } from "./sets";
import type { V3 } from "./vec";

export interface Count { done: boolean; dead: boolean; have: number; want: number }

const is = (e: { toy: string; part: string; surf: string }, name: string) => e.toy === name || e.part === name || e.surf === name;

/** Pieces of the set that are part of a target: hitting them is not a bounce. */
const SKIN: Record<string, string> = { power: "button" };

export class Judge {
  /** Is the ball in? */
  in = false;
  /** Seconds on the level's clock when this kick was struck, and how long it has been in the air. */
  from = 0; private air = 0;
  private seen = 0;
  private hits: Extract<Ev, { e: "hit" }>[] = [];
  private other: Ev[] = [];
  private side = new Map<string, "left" | "right" | "under" | "over">();
  private fx: number; private fz: number; private last = new Map<string, number>();
  constructor(private level: Level) { const { f } = forward(level); this.fx = f.x; this.fz = f.z; }

  /** Read whatever the simulation has told since last time. Call once a step. */
  read(s: Sim) {
    if (!this.in) this.air = s.air;
    for (; this.seen < s.events.length; this.seen++) {
      const e = s.events[this.seen];
      if (e.e === "hit") { if (!this.in) this.hits.push(e); } else { this.other.push(e); if (e.e === "in") this.in = true; }
    }
    if (!this.in && s.phase === "fly") for (const st of this.level.stars) for (const n of st.need) { if ("star" in n) { const p = s.ball.p; if ((p.x - n.star[0]) ** 2 + (p.y - n.star[1]) ** 2 + (p.z - n.star[2]) ** 2 < n.r * n.r) this.took.add(n); } else if ("round" in n) this.pass(n.round, s); else if ("under" in n) this.line(n.under, s); else if ("over" in n) this.line(n.over, s); }
  }
  private took = new Set<Need>();
  /** Which way past the washing line, the first time it gets there. */
  private line(id: string, s: Sim) {
    const w = s.toy(id) as unknown as { a: V3; b: V3; line(k: number): number } | undefined; if (!w || this.side.has(id)) return;
    const { x, y, z } = s.ball.p, dx = w.b.x - w.a.x, dz = w.b.z - w.a.z, L = dx * dx + dz * dz, k = ((x - w.a.x) * dx + (z - w.a.z) * dz) / L, side = (x - w.a.x) * -dz + (z - w.a.z) * dx, was = this.last.get(id); this.last.set(id, side);
    if (was !== undefined && was * side <= 0 && k > 0 && k < 1) this.side.set(id, y < w.line(k) ? "under" : "over");
  }
  private pass(id: string, s: Sim) {
    const at = postOf(id, s); if (!at) return;
    const x = s.ball.p.x - at[0], z = s.ball.p.z - at[1], ahead = x * this.fx + z * this.fz, was = this.last.get(id) ?? -1; this.last.set(id, ahead);
    if (was < 0 && ahead >= 0) this.side.set(id, x * -this.fz + z * this.fx > 0 ? "right" : "left");
  }

  private need(n: Need): Count {
    const yes = (done: boolean, dead = false): Count => ({ done, dead, have: done ? 1 : 0, want: 1 }), target = this.level.target;
    if ("off" in n) { const have = this.hits.filter((h) => is(h, n.off)).length, want = n.times ?? 1; return { done: have >= want, dead: this.in && have < want, have: Math.min(have, want), want }; }
    if ("star" in n) { const c = yes(this.took.has(n)); c.dead = this.in && !c.done; return c; }
    if ("clock" in n) { const late = this.from + this.air > n.clock; return yes(!late, late); }
    if ("not" in n) { const bad = this.hits.some((h) => n.not.some((x) => is(h, x))); return yes(!bad, bad); }
    if ("bounces" in n) { const have = this.hits.filter((h) => h.bounce && h.toy !== target && h.toy !== SKIN[target]).length; return { done: have >= n.bounces, dead: this.in && have < n.bounces, have: Math.min(have, n.bounces), want: n.bounces }; }
    if ("straight" in n || "most" in n) { const bad = this.hits.filter((h) => h.bounce && h.toy !== target && h.toy !== SKIN[target]).length > ("most" in n ? n.most : 0); return yes(!bad, bad); }
    if ("through" in n) return yes(this.other.some((e) => e.e === "through" && e.toy === n.through && this.beforeIn(e)));
    if ("topple" in n) return yes(this.other.some((e) => e.e === "topple" && e.toy === n.topple));
    if ("does" in n) return yes(this.other.some((e) => e.e === "does" && e.toy === n.does && e.what === n.what && this.beforeIn(e)));
    if ("shut" in n) return yes(this.in && this.other.some((e) => e.e === "shut" && e.toy === n.shut));
    if ("under" in n) { const s = this.side.get(n.under); return yes(s === "under", !!s && s !== "under"); }
    if ("over" in n) { const s = this.side.get(n.over); return yes(s === "over", !!s && s !== "over"); }
    if ("round" in n) { const s = this.side.get(n.round); return yes(s === n.side, !!s && s !== n.side); }
    return yes(this.other.some((e) => e.e === "land" && e.toy === n.land));
  }
  private beforeIn(e: Ev) { const i = this.other.find((x) => x.e === "in"); return !i || e.t <= i.t; }

  /** How star `i` stands right now. Done only once the ball is in. */
  star(i: number): Count {
    const st: Star = this.level.stars[i]; let done = this.in, dead = false, have = 0, want = 0;
    for (const n of st.need) { const c = this.need(n); done = done && c.done; dead = dead || c.dead; if (c.want >= want) { want = c.want; have = c.have; } }
    if (!st.need.length) { want = 1; have = this.in ? 1 : 0; }
    return { done, dead, have, want };
  }
  /** In, and no star can still change. */
  settled() { return this.in && [0, 1, 2].every((i) => { const c = this.star(i); return c.done || c.dead; }); }
  stars(): [boolean, boolean, boolean] { return [this.star(0).done, this.star(1).done, this.star(2).done]; }
}

/** Where a post stands on the ground (a toy, or a tree or lamp post of the set). */
function postOf(id: string, s: Sim): [number, number] | null {
  const post = SETS[s.level.set]!.posts?.[id]; if (post) return post;
  const t = s.toy(id), c = t?.parts[0]; return c ? [c.f.p.x, c.f.p.z] : null;
}
