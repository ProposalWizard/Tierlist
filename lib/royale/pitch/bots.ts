/** A computer thumb that plays the match, for the tests. */
import { Match, STEP } from "./match";
import { makeRng } from "../../star/play3d/rng";
/** A middling player: passes when closed down, shoots at a corner he can see, dives a little late and a little wrong. */
export class Thumb {
  private rng; private due = 0; private seen = 0; private think = 0; constructor(seed: number, private late = 0.42, private wrong = 0.5, /** how far off his aim is, and whether he shoots before he looks */ private err = 0.07, private wild = false) { this.rng = makeRng(seed); }
  step(m: Match) {
    if (m.phase !== "play") { this.due = this.seen = 0; return; } const R = this.rng; if (m.now.mine) {
      if (m.has < 0) { this.think = 0.3; return; } if ((this.think -= STEP) > 0) return; this.think = 0.12; const c = m.atk[m.has], side = m.keeper.x > 0 ? -1 : 1, spot = [side * 2.1, -side * 2.1].map((x) => ({ x, v: m.clear(x) })).sort((p, q) => q.v - p.v)[0], close = m.def.reduce((d, q) => Math.min(d, Math.hypot(q.x - c.x, q.y - c.y)), 9);
      if (this.wild && (c.y < 17 || close < 2)) { m.shoot(Math.atan2(-m.ball.x, m.ball.y) + (R() - 0.5) * this.err, 0.35 + R() * 0.8); return; }
      if ((c.y < 12.5 && spot.v > 0.6) || (c.y < 9 && spot.v > 0.4) || m.clock > 12) { m.shoot(Math.atan2(spot.x - m.ball.x, m.ball.y) + (R() - 0.5) * this.err, 0.45 + R() * 0.45); return; }
      if (close < 2.3) { let to = -1, v = 0.75; m.atk.forEach((q, i) => { if (i !== m.has && m.lane(i) > v) { v = m.lane(i); to = i; } }); if (to >= 0) m.pass(to); else if (m.press > 0.6) m.shoot(Math.atan2(spot.x - m.ball.x, m.ball.y), 0.7); }
    } else if (m.flying === "shot" && !m.keeper.dive) { this.seen += STEP; if (this.seen > this.late * 0.55 && !this.due) { this.due = 1; const p = m.meets(m.keeper); if (p) m.dive(p.side + (R() - 0.5) * this.wrong, p.z - 1 + (R() - 0.5) * this.wrong); } }
  }
}
