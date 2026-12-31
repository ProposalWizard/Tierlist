/**
 * THE CAMERA COMES IN FOR A SKILL (Harry, 31 Dec 2026: "maybe it should zoom slow if your doing a skill"; RUL-3D-049). While a move
 * is on the picture comes slowly in and a little lower and time eases down, so you see it done; then both let go as he bursts away.
 * A big move has all of it, a simple one half. One move after another is one zoom: it stays in and lets go once.
 *
 * It reads the move that is on from the run (carry.ts `move`) and changes nothing there: the match runs the run's clock at `rate`.
 */
import { skillMove } from "./skillMoves";

export const SKILL_ZOOM = {
  /** In over this long, out over this long (s, real time). */
  inS: 0.4, outS: 0.6,
  /** It waits this long after a move before it lets go: another may follow (s). */
  holdS: 0.16,
  /** A move this hard to learn, or harder, is a big one; a simple one gets this much of it. */
  big: 66, simple: 0.5,
  /** Time at its slowest, in a big move. */
  slow: 0.7,
};
const ease = (u: number) => u * u * (3 - 2 * u);

export class SkillZoom {
  private from = 0; private to = 0; private t = 1; private since = 9; private k = 0;
  /** 0 (not at all) .. 1 (all the way in, for a big move). */
  get in(): number { return this.k; }
  /** How fast the run's own clock goes now. */
  get rate(): number { return 1 - (1 - SKILL_ZOOM.slow) * this.k; }
  /** `move`: the one that is on, or null. `more`: another is asked for already. `off`: you are aiming, or it is lost. */
  step(dt: number, move: { id: string; turn?: boolean } | null, more = false, off = false): void {
    const Z = SKILL_ZOOM, big = move && !move.turn && (skillMove(move.id)?.technique ?? 0) >= Z.big;
    this.since = move || more ? 0 : this.since + dt;
    const to = off ? 0 : move ? Math.max(big ? 1 : Z.simple, this.to) : this.since < Z.holdS ? this.to : 0;
    if (to !== this.to) { this.from = this.k; this.to = to; this.t = 0; }
    this.t = Math.min(1, this.t + dt / (this.to > this.from ? Z.inS : Z.outS));
    this.k = this.from + (this.to - this.from) * ease(this.t);
  }
}
