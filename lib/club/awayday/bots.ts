/** Two computer thumbs: one runs the line in, one plays the match. For the test and for watching a day play itself. */
import { GetIn, RUN } from "./getin";
import type { P2 } from "./ground";
import { Match, STEP } from "./match";
import { makeRng } from "../../star/play3d/rng";
/** Runs one of the ground's own ways, waiting where the way says to. */
export class Runner {
  private leg = 0; private wait = 0; constructor(private way: number) {}
  private safe(g: GetIn, what: string, to: P2): boolean {
    const n = Number(what.slice(-1)), all = g.men.filter((m) => m.state === "run").length, need = (all * 1.15 + 1.5) / RUN;
    if (what.startsWith("gate")) { const q = g.g.turnstiles[n]; return g.gateOpen(n) && g.gateLeft(n) * q.open < q.open - need - 0.35; }
    if (what.startsWith("water")) { const q = g.g.sprinklers[n]; return !g.wet(n) && g.waterLeft(n) < 0.12 && q.off > 0; }
    // a steward: go when he has just turned his back and is walking away
    const s = g.stewards[n], b = g.g.stewards[n], l = g.lead!; if (s.with >= 0) return true; if (s.busy) return false; const gone = b.path[s.leg], dx = gone[0] - s.x, dy = gone[1] - s.y, mid: P2 = [(l.x + to[0]) / 2, (l.y + to[1]) / 2], ahead = Math.sin(s.face) * (mid[0] - s.x) + Math.cos(s.face) * (mid[1] - s.y); return ahead < 0.5 && Math.hypot(dx, dy) > 2.2 && s.wait <= 0;
  }
  step(g: GetIn) { const l = g.lead; if (!l) return; const way = g.g.ways[this.way].legs, q = way[Math.min(this.leg, way.length - 1)]; if (q.clear && !this.wait) { if (!this.safe(g, q.clear, q.to)) { g.push = [0, 0]; return; } this.wait = 1; } const dx = q.to[0] - l.x, dy = q.to[1] - l.y, d = Math.hypot(dx, dy); if (d < 0.5) { this.leg++; this.wait = 0; return; } g.push = [dx / d, dy / d]; }
}
/** A middling player: passes when closed down, shoots at a corner he can see, dives a little late and a little wrong. */
export class Thumb {
  private rng; private due = 0; private seen = 0; private think = 0; constructor(seed: number, private late = 0.42, private wrong = 0.5) { this.rng = makeRng(seed); }
  step(m: Match) {
    if (m.phase !== "play") { this.due = this.seen = 0; return; } const R = this.rng; if (m.now.mine) {
      if (m.has < 0) { this.think = 0.3; return; } if ((this.think -= STEP) > 0) return; this.think = 0.12; const c = m.atk[m.has], side = m.keeper.x > 0 ? -1 : 1, spot = [side * 2.1, -side * 2.1].map((x) => ({ x, v: m.clear(x) })).sort((p, q) => q.v - p.v)[0], close = m.def.reduce((d, q) => Math.min(d, Math.hypot(q.x - c.x, q.y - c.y)), 9);
      if ((c.y < 12.5 && spot.v > 0.6) || (c.y < 9 && spot.v > 0.4) || m.clock > 12) { m.shoot(Math.atan2(spot.x - m.ball.x, m.ball.y) + (R() - 0.5) * 0.07, 0.45 + R() * 0.45); return; }
      if (close < 2.3) { let to = -1, v = 0.75; m.atk.forEach((q, i) => { if (i !== m.has && m.lane(i) > v) { v = m.lane(i); to = i; } }); if (to >= 0) m.pass(to); else if (m.press > 0.6) m.shoot(Math.atan2(spot.x - m.ball.x, m.ball.y), 0.7); }
    } else if (m.flying === "shot" && !m.keeper.dive) { this.seen += STEP; if (this.seen > this.late * 0.55 && !this.due) { this.due = 1; const p = m.meets(m.keeper); if (p) m.dive(p.side + (R() - 0.5) * this.wrong, p.z - 1 + (R() - 0.5) * this.wrong); } }
  }
}
