/** Which picture of a man to show: how fast he goes, which way he faces, and what he is doing. */
import type { Move, Sprite, Kit } from "@/components/readTheGame/stage";
import type { Spot } from "./view";

/** When each picture of a one-off move is shown, in seconds round the touch. */
const WHEN: Partial<Record<Move, number[]>> = { kick: [-0.3, -0.18, -0.07, 0, 0.12, 0.3], head: [-0.22, -0.09, 0, 0.16], slide: [-0.3, -0.12, 0, 0.22, 0.5], gdivel: [-9, -0.28, -0.16, -0.06, 0.04, 0.2, 0.5], gdiveh: [-9, -0.28, -0.16, -0.06, 0.04, 0.2, 0.5], gclaim: [-0.3, -0.1, 0, 0.25] };
/** How long he stays in it afterwards; a man on the grass does not jump straight up. */
const STAY: Partial<Record<Move, number>> = { kick: 0.45, head: 0.32, slide: 9, gdivel: 9, gdiveh: 9, gclaim: 9 };
const STRIDE = { walk: 2.1, jog: 3.3, run: 5.4 };
export interface Deed { move: Move; at: number; face?: Spot; mirror?: boolean }

export class Body {
  x = 0; y = 0; private vx = 0; private vy = 0; private face = 0; private phase: number; private gait: "stand" | "walk" | "jog" | "run" = "stand"; private set = false;
  readonly skin: number; readonly hair: number;
  constructor(readonly kit: Kit, seed: number) { const r = (n: number) => { const s = Math.sin(seed * 127.1 + n * 311.7) * 43758.5453; return s - Math.floor(s); }; this.phase = r(1); this.skin = [0, 0, 1, 2, 3, 4, 1, 3][Math.floor(r(2) * 8)]; this.hair = [0, 0, 1, 2, 3, 1][Math.floor(r(3) * 6)]; if (this.skin > 2) this.hair = 3; }
  get speed() { return Math.hypot(this.vx, this.vy); }
  /** Puts him there with that speed, facing the way he goes (or the ball if he stands). */
  place(p: Spot, v: Spot, look: Spot) { this.x = p.x; this.y = p.y; this.vx = v.x; this.vy = v.y; this.set = true; this.face = this.want(look).a; this.pick(); }
  private want(look: Spot) { const s = this.speed, ball = Math.atan2(look.x - this.x, look.y - this.y), way = Math.atan2(this.vx, this.vy); let d = Math.abs(way - ball); if (d > Math.PI) d = 2 * Math.PI - d; return s < 0.5 || (s < 2 && d > 1.2) ? { a: ball, back: s >= 0.5 && d > 1.9 } : { a: way, back: false }; }
  private pick() { const s = this.speed, g = this.gait; this.gait = s < (g === "stand" ? 0.55 : 0.35) ? "stand" : s < (g === "walk" ? 2.4 : 2) ? "walk" : s < (g === "jog" ? 5 : 4.4) ? "jog" : "run"; }
  step(p: Spot, dt: number, look: Spot) {
    if (!this.set) this.place(p, { x: 0, y: 0 }, look);
    if (dt <= 0) return;
    const k = Math.min(1, dt * 9); this.vx += ((p.x - this.x) / dt - this.vx) * k; this.vy += ((p.y - this.y) / dt - this.vy) * k; this.x = p.x; this.y = p.y;
    const w = this.want(look); let d = w.a - this.face; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; const most = dt * 7.5; this.face += Math.max(-most, Math.min(most, d));
    this.pick(); if (this.gait !== "stand") this.phase += ((w.back ? -1 : 1) * this.speed * dt) / STRIDE[this.gait]; else this.phase += dt * 0.55;
  }
  /** The picture for this moment. t is the time in the move; set = a keeper on his toes. */
  sprite(t: number, deed?: Deed, set = false): Sprite {
    const base = { x: this.x, y: this.y, kit: this.kit, skin: this.skin, hair: this.hair };
    if (deed) {
      const w = WHEN[deed.move], u = t - deed.at;
      if (w && u >= (w[0] < -5 ? w[1] : w[0]) - 0.04 && u < w[w.length - 1] + (STAY[deed.move] ?? 0)) {
        let f = 0; while (f < w.length - 1 && u >= w[f + 1] - 0.03) f++;
        const a = deed.face ? Math.atan2(deed.face.x - this.x, deed.face.y - this.y) : this.face, n = norm(a);
        return { ...base, move: deed.move, frame: f, turn: deed.mirror === undefined ? n.turn : 0, mirror: deed.mirror ?? n.mirror };
      }
      if (deed.move === "joy" && u >= 0) return { ...base, move: "joy", frame: [0, 1, 2, 3, 2, 1][Math.floor(u * 5) % 6], turn: Math.min(2, norm(this.face).turn), mirror: norm(this.face).mirror };
    }
    const n = norm(this.face);
    if (set && this.speed < 2.2) return { ...base, move: "gset", frame: Math.floor((((this.phase * 2) % 1) + 1) % 1 * 6), turn: Math.min(4, n.turn), mirror: n.mirror };
    return { ...base, move: this.gait, frame: Math.floor(((this.phase % 1) + 1) % 1 * (this.gait === "stand" ? 2 : 8)), turn: n.turn, mirror: n.mirror };
  }
}
/** An angle (0 = towards us, right is plus) -> which of the nine drawn sides, and mirrored or not. */
function norm(a: number) { const b = a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI; return { turn: Math.round(Math.abs(b) / (Math.PI / 8)), mirror: b < 0 }; }
