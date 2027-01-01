/** The School Playground's walls, roofs, desks and slides, built from playground.json. */
import { BALL_R } from "../../star/play3d/constants";
import { type Collider, collider, frame, type Frame } from "../shapes";
import type { SurfaceId } from "../surfaces";
import type { Ball } from "../sim";
import { ToyBody } from "../toybody";
import { cross, type Mat3, norm, sub, v3, type V3 } from "../vec";
import { PLAYGROUND_TOYS } from "../toys/playground";
import g from "./playground.json";
import { BIG_MAKERS } from "../toys/big";
import { STREET_MAKERS } from "../toys/street";
import type { SetRules } from "./rules";

export const PLAYGROUND = g;
const S = g.school, W = S.windows, A = g.annexe, D = g.desks, Y = g.yard, T = S.wall, TW = g.tower;
/** The front window that is open: x from, x to, y from, y to. */
export const OPEN_WINDOW = { x: [W.x[W.open] - W.w / 2 + 0.05, W.x[W.open] + W.w / 2 - 0.05], y: [W.y[0] + 0.05, W.y[0] + W.gap] };

const ground = {
  x0: Y.x[0] - 0.45, x1: Y.x[1] + 0.45, z0: Y.z[0] - 0.45, z1: Y.z[1] + 0.45,
  at(x: number, z: number): SurfaceId { return x > g.grass.x[0] && z > g.grass.z[0] ? "grass" : "slab"; },
};

/** A box from its corners. */
const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, toy: string, part: string, surf: SurfaceId, f: Frame = frame()): Collider =>
  collider(f, { k: "box", c: v3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), h: v3((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2) }, toy, part, surf);
const rod = (a: V3, b: V3, r: number, toy: string, part: string, surf: SurfaceId) => collider(frame(), { k: "rod", a, b, r }, toy, part, surf);
/** A frame at `a` whose z runs to `b` and whose y is as near to up as it can be. */
export function along(a: V3, b: V3): { f: Frame; L: number } { const d = sub(b, a), z = norm(d), x = norm(cross(v3(0, 1, 0), z)), y = cross(z, x), m: Mat3 = [x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z]; return { f: frame(a, m), L: Math.hypot(d.x, d.y, d.z) }; }

let made: Collider[] | null = null;
function parts(): Collider[] {
  if (made) return made;
  const out: Collider[] = [], add = (...a: Parameters<typeof slab>) => out.push(slab(...a)), [x0, x1] = S.x, [z0, z1] = S.z, F = S.floor, E = S.eave, big = 0.5;
  // the walls round the yard: brick with railings on top (the ball cannot get between them)
  const w = g.wall, side = (a: number, b: number, c: number, d: number, h: number, rail: number) => { add(a, b, 0, h, c, d, "wall", "brick", "brick"); if (rail > h) add(a, b, h, rail, c, d, "wall", "rail", "steel"); };
  side(Y.x[0] - big, Y.x[0] + w.t / 2, A.z[1], Y.z[1] + big, w.h, w.rail); side(Y.x[1] - w.t / 2, Y.x[1] + big, Y.z[0] - big, Y.z[1] + big, w.h, w.rail);
  side(Y.x[0] - big, Y.x[1] + big, Y.z[1] - w.t / 2, Y.z[1] + big, w.h, w.rail); side(x1, Y.x[1] + big, Y.z[0] - big, Y.z[0] + w.t / 2, w.back, 0);
  // the school: a floor, four walls with holes in them, and a roof
  add(x0, x1, 0, F, z0, z1, "school", "floor", "wood");
  const front = [x0, ...W.x.flatMap((x) => [x - W.w / 2, x + W.w / 2]), x1];
  for (let i = 0; i < front.length; i += 2) add(front[i], front[i + 1], F, E, z1 - T, z1, "school", "wall", "brick");
  W.x.forEach((x, i) => {
    const a = x - W.w / 2, b = x + W.w / 2; add(a, b, F, W.y[0], z1 - T, z1, "school", "wall", "brick"); add(a, b, W.y[1], E, z1 - T, z1, "school", "wall", "brick");
    add(a, b, i === W.open ? OPEN_WINDOW.y[1] : W.y[0], W.y[1], z1 - T * 0.6, z1 - T * 0.4, "school", "pane", "glass"); add(a - 0.05, b + 0.05, W.y[0] - 0.12, W.y[0], z1 - 0.05, z1 + 0.07, "school", "sill", "brick");
  });
  add(x0, x1, F, E, z0, z0 + T, "school", "wall", "brick");
  const end = (a: number, b: number, h: { z: number[]; y: number[] }) => { add(a, b, F, S.ridge, z0, h.z[0], "school", "wall", "brick"); add(a, b, F, S.ridge, h.z[1], z1, "school", "wall", "brick"); add(a, b, h.y[1], S.ridge, h.z[0], h.z[1], "school", "wall", "brick"); if (h.y[0] > F) add(a, b, F, h.y[0], h.z[0], h.z[1], "school", "wall", "brick"); };
  end(x1 - T, x1, S.door);
  // the big window over the flat roof: glass all round, and two casements pushed wide open in the middle of it
  const B = S.bay, H0 = S.gable; end(x0, x0 + T, B); const pane = (a: number, b: number, c: number, d: number) => add(x0 + T * 0.35, x0 + T * 0.55, a, b, c, d, "school", "pane", "glass");
  pane(B.y[0], B.y[1], B.z[0], H0.z[0]); pane(B.y[0], B.y[1], H0.z[1], B.z[1]); pane(H0.y[1], B.y[1], H0.z[0], H0.z[1]);
  for (const s of [1, -1]) { const h = v3(x0 - 0.01, (H0.y[0] + H0.y[1]) / 2, s > 0 ? H0.z[0] : H0.z[1]), a = (B.swing * Math.PI) / 180, { f, L } = along(h, v3(h.x - Math.sin(a) * B.leaf, h.y, h.z + s * Math.cos(a) * B.leaf)); out.push(collider(f, { k: "box", c: v3(0, 0, L / 2), h: v3(0.02, (H0.y[1] - H0.y[0]) / 2, L / 2) }, "school", "pane", "glass")); }
  const mid = (z0 + z1) / 2, rise = S.ridge - E, run = (z1 - z0) / 2, over = S.over;
  for (const s of [1, -1]) { // each slope, laid from the ridge down
    const a = v3((x0 + x1) / 2, S.ridge, mid), b = v3((x0 + x1) / 2, E - (rise * over) / run, mid + s * (run + over)), { f, L } = along(a, b);
    out.push(collider(f, { k: "box", c: v3(0, -0.07, L / 2), h: v3((x1 - x0) / 2 + 0.12, 0.09, L / 2) }, "roof", "slates", "clay"));
  }
  out.push(rod(v3(x0 - 0.1, E - 0.16, z1 + over + 0.03), v3(x1 + 0.1, E - 0.16, z1 + over + 0.03), 0.06, "roof", "gutter", "metal"));
  // the desks pushed together, books stood along both sides
  const dz = D.w / 2; add(D.x[0], D.x[1], D.top - 0.05, D.top, D.z - dz, D.z + dz, "desks", "top", "wood");
  for (const s of [-1, 1]) add(D.x[0], D.x[1], D.top, D.top + D.kerb, D.z + s * dz - (s > 0 ? 0.16 : 0), D.z + s * dz + (s < 0 ? 0.16 : 0), "desks", "books", "cloth");
  // the flat roof next door, its lip, and the corridor under it
  const [ax0, ax1] = A.x, [az0, az1] = A.z, H = A.hall, dd = A.door;
  add(ax0 - big, ax1, A.h - 0.3, A.h, az0 - big, az1, "flatroof", "roof", "felt"); add(ax0 - big, ax1, A.h, A.h + A.lip, az1 - 0.16, az1 + 0.02, "flatroof", "lip", "metal"); add(ax0 - big, ax0 + 0.12, A.h, A.h + A.lip, az0, az1, "flatroof", "lip", "metal"); add(ax0 - big, ax1, A.h, A.h + 1.2, az0 - big, az0 + 0.14, "flatroof", "back", "brick");
  add(ax0 - big, dd.x[0], 0, A.h - 0.3, az1 - 0.25, az1, "annexe", "wall", "brick"); add(dd.x[1], ax1, 0, A.h - 0.3, az1 - 0.25, az1, "annexe", "wall", "brick"); add(dd.x[0], dd.x[1], dd.h, A.h - 0.3, az1 - 0.25, az1, "annexe", "wall", "brick");
  add(ax0 - big, H.x[0], 0, A.h - 0.3, az0, az1 - 0.25, "hall", "wall", "brick"); add(H.x[1], ax1, 0, A.h - 0.3, az0, az1 - 0.25, "hall", "wall", "brick"); add(H.x[0], H.x[1], 0, A.h - 0.3, az0, H.z, "hall", "wall", "brick");
  // the landing outside the classroom door, boards down both sides that lead to the slide
  const L = g.landing; add(L.x[0], L.x[1], L.y - 0.12, L.y, L.z[0], L.z[1], "landing", "deck", "wood");
  for (const c of g.chutes) {
    const a = v3(...(c.from as [number, number, number])), b = v3(...(c.to as [number, number, number])), { f, L: n } = along(a, b), h = c.w / 2; // the same way up as the picture
    out.push(collider(f, { k: "box", c: v3(0, -0.02, n / 2), h: v3(h, 0.02, n / 2) }, c.id, "bed", "steel"), ...[-1, 1].map((s) => collider(f, { k: "box", c: v3(s * (h + 0.02), c.side / 2, n / 2), h: v3(0.02, c.side / 2 + 0.03, n / 2) }, c.id, "side", "steel")));
  }
  const lead = (z: number, to: number) => { const { f, L: n } = along(v3(L.x[0], L.y, z), v3(L.x[1], L.y, to)); out.push(collider(f, { k: "box", c: v3(0, 0.3, n / 2), h: v3(0.025, 0.3, n / 2 + 0.02) }, "landing", "side", "wood")); };
  const s0 = g.chutes[0]; lead(L.z[0] + 0.03, s0.from[2] - s0.w / 2 - 0.02); lead(L.z[1] - 0.03, s0.from[2] + s0.w / 2 + 0.02);
  // the climbing frame
  const [tx0, tx1] = TW.x, [tz0, tz1] = TW.z; add(tx0, tx1, TW.deck - 0.05, TW.deck, tz0, tz1, "tower", "deck", "wood");
  for (const x of [tx0, tx1]) for (const z of [tz0, tz1]) out.push(rod(v3(x, 0, z), v3(x, TW.top, z), TW.post, "tower", "post", "steel"));
  for (const h of [TW.rail / 2, TW.rail]) { const y = TW.deck + h; out.push(rod(v3(tx0, y, tz0), v3(tx1, y, tz0), 0.024, "tower", "rail", "steel"), rod(v3(tx0, y, tz1), v3(tx1, y, tz1), 0.024, "tower", "rail", "steel"), rod(v3(tx0, y, tz0), v3(tx0, y, tz1), 0.024, "tower", "rail", "steel")); }
  const sl = g.chutes[1], sz = sl.from[2]; for (const s of [-1, 1]) add(tx1 - 0.02, tx1 + 0.02, TW.deck, TW.deck + 0.5, s < 0 ? tz0 : sz + sl.w / 2, s < 0 ? sz - sl.w / 2 : tz1, "tower", "board", "wood");
  for (const t of g.trees) out.push(rod(v3(t.at[0], 0, t.at[1]), v3(t.at[0], 3.6, t.at[1]), t.r, "tree", "trunk", "bark"));
  return (made = out);
}

/** A hole in a wall that can be a target: in through the front window, or the one high in the gable. */
class Hole extends ToyBody {
  constructor(id: string, private p: V3, private n: V3, private half: [number, number], private u: V3, private inside: (b: Ball) => boolean) { super(id, "hole"); }
  mouth() { return { p: this.p, r: Math.min(...this.half), n: this.n, box: this.half, u: this.u }; }
  holds(b: Ball) { return this.inside(b); }
}
const holes = () => {
  const o = OPEN_WINDOW, G = S.gable;
  return [new Hole("window", v3((o.x[0] + o.x[1]) / 2, (o.y[0] + o.y[1]) / 2, S.z[1]), v3(0, 0, 1), [(o.x[1] - o.x[0]) / 2, (o.y[1] - o.y[0]) / 2], v3(1, 0, 0), (b) => b.p.z < S.z[1] - T - BALL_R * 0.4 && b.p.x > S.x[0] && b.p.x < S.x[1] && b.p.y > S.floor && b.p.y < E_),
    new Hole("gable", v3(S.x[0], (G.y[0] + G.y[1]) / 2, (G.z[0] + G.z[1]) / 2), v3(-1, 0, 0), [(G.z[1] - G.z[0]) / 2, (G.y[1] - G.y[0]) / 2], v3(0, 0, 1), (b) => b.p.x > S.x[0] + T + BALL_R * 0.4 && b.p.x < S.x[1] && b.p.z < S.z[1] && b.p.y > S.floor && b.p.y < S.ridge)];
};
const E_ = S.eave;

const inBox = (p: { x: number; z: number }, a: readonly number[], b: readonly number[], m: number) => p.x > a[0] - m && p.x < a[1] + m && p.z > b[0] - m && p.z < b[1] + m;
export const PLAYGROUND_RULES: SetRules = {
  ground, parts, always: holes, toys: { ...PLAYGROUND_TOYS, ...BIG_MAKERS, bus: STREET_MAKERS.bus, skip: STREET_MAKERS.skip }, posts: Object.fromEntries(g.trees.map((t, i) => [i ? "tree2" : "tree", [t.at[0], t.at[1]] as [number, number]])),
  room(p) {
    if (p.z < A.z[1] - 0.5 && p.y > A.h + 0.5 && p.y < 7 && p.x > -13 && p.x <= S.x[0] - 0.9 && p.z > A.z[0] - 3.5) return true; // over the flat roof, and just off the end of it
    if (p.x < Y.x[0] + 0.3 || p.x > Y.x[1] - 0.3 || p.z < Y.z[0] + 0.35 || p.z > Y.z[1] - 0.3 || p.y < 0.12) return false;
    if (inBox(p, S.x, S.z, 0.1)) { if (p.y > E_ - 0.2 && p.y < S.ridge + 0.5) return false; if (p.y < E_ && (!inBox(p, S.x, S.z, -T - 0.2) || p.y < S.floor + 0.3)) return false; if (Math.abs(p.z - D.z) < D.w / 2 + 0.15 && p.y < D.top + 0.35) return false; }
    if (inBox(p, A.x, A.z, 0.1) && p.y < A.h + 0.25) return false; if (inBox(p, TW.x, TW.z, 0.25) && p.y < TW.top + 0.1) return false;
    for (const t of g.trees) if (Math.hypot(p.x - t.at[0], p.z - t.at[1]) < 0.5) return false;
    return true;
  },
  blocks(x, y, z) {
    const p = { x, z }; if (inBox(p, A.x, A.z, 0)) return y < A.h && !(x > A.hall.x[0] && x < A.hall.x[1]);
    if (!inBox(p, S.x, S.z, 0)) return false; if (y > E_) return y < S.ridge; if (y < S.floor) return true; return !inBox(p, S.x, S.z, -T) && !(z > S.z[1] - T && W.x.some((c) => Math.abs(x - c) < W.w / 2 && y > W.y[0] && y < W.y[1])) && !(x > S.x[1] - T && z > S.door.z[0] && z < S.door.z[1] && y < S.door.y[1]);
  },
};
