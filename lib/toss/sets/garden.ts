/** The Back Garden's walls, ground and still things, built from garden.json. */
import { BALL_R, G } from "../../star/play3d/constants";
import { type Collider, collider, frame, type Frame } from "../shapes";
import type { SurfaceId } from "../surfaces";
import type { Ball, Sim } from "../sim";
import { ToyBody } from "../toybody";
import { axisMat, DEG, v3, yawMat, type V3 } from "../vec";
import g from "./garden.json";
import { BIG_MAKERS } from "../toys/big";
import type { SetRules } from "./rules";

export const GARDEN = g;
const [LX0, LX1] = g.lawn.x, HZ = g.house.z, K = g.kitchen, OPEN = g.house.opening;

const ground = {
  x0: LX0 - 0.35, x1: LX1 + 0.35, z0: g.fence.back - 0.35, z1: HZ + g.house.wall + K.depth + 0.2,
  at(x: number, z: number): SurfaceId {
    if (z > g.patio.z[0]) return "slab";
    for (const b of g.beds) if (x > b.x[0] && x < b.x[1] && z > b.z[0] && z < b.z[1]) return "soil";
    return "grass";
  },
};

/** A box from its corners. */
const slab = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, toy: string, part: string, surf: SurfaceId, f: Frame = frame()): Collider =>
  collider(f, { k: "box", c: v3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), h: v3((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2) }, toy, part, surf);

let made: Collider[] | null = null;
function parts(): Collider[] {
  if (made) return made;
  const out: Collider[] = [], F = g.fence, H = g.house, W = H.window, D = H.door, S = g.shed, T = g.tree;
  // fences (a thick back so a full-power ball can never slip through)
  out.push(slab(F.left - 0.4, F.left + F.t / 2, 0, F.h, F.back - 0.4, HZ, "fence", "left", "fence"));
  out.push(slab(F.right - F.t / 2, F.right + 0.4, 0, F.h, F.back - 0.4, HZ, "fence", "right", "fence"));
  out.push(slab(F.left - 0.4, F.right + 0.4, 0, F.h, F.back - 0.4, F.back + F.t / 2, "fence", "back", "fence"));
  // shed
  const lo = Math.min(S.front, S.back) - 0.03, deep = S.z[1] - S.z[0], tilt = Math.atan2(S.front - S.back, deep), o = S.over;
  out.push(slab(S.x[0], S.x[1], 0, lo, S.z[0], S.z[1], "shed", "wall", "shed"));
  out.push(slab(-(S.x[1] - S.x[0]) / 2 - o, (S.x[1] - S.x[0]) / 2 + o, -0.06, 0, -deep / 2 / Math.cos(tilt) - o, deep / 2 / Math.cos(tilt) + o, "shed", "roof", "felt",
    frame(v3((S.x[0] + S.x[1]) / 2, (S.front + S.back) / 2 + 0.03, (S.z[0] + S.z[1]) / 2), axisMat(v3(1, 0, 0), -tilt))));
  // tree
  const w = frame(), bf = T.branch.from, bt = T.branch.to;
  out.push(collider(w, { k: "rod", a: v3(T.at[0], 0, T.at[1]), b: v3(T.at[0], T.h, T.at[1]), r: T.r }, "tree", "trunk", "bark"));
  out.push(collider(w, { k: "rod", a: v3(bf[0], bf[1], bf[2]), b: v3(bt[0], bt[1], bt[2]), r: T.branch.r }, "tree", "branch", "bark"));
  // house: brick round a door and a window, glass where there is glass
  const z1 = HZ + H.wall, brick = (x0: number, x1: number, y0: number, y1: number) => out.push(slab(x0, x1, y0, y1, HZ, z1, "house", "wall", "brick"));
  brick(H.x[0] - 0.4, D.x[0], 0, H.h); brick(D.x[0], D.x[1], D.y[1], H.h); brick(D.x[1], W.x[0], 0, H.h);
  brick(W.x[0], W.x[1], 0, W.y[0]); brick(W.x[0], W.x[1], W.y[1], H.h); brick(W.x[1], H.x[1] + 0.4, 0, H.h);
  out.push(slab(D.x[0], D.x[1], 0, D.y[1], HZ + 0.06, z1, "house", "door", "glass"));
  out.push(slab(W.x[0] - 0.05, W.x[1] + 0.05, W.y[0] - 0.05, W.y[0] + 0.02, HZ - 0.05, HZ + 0.08, "house", "sill", "brick"));
  out.push(slab(W.x[0], OPEN.x[0] - 0.05, W.y[0], W.y[1], HZ + 0.07, HZ + 0.12, "window", "pane", "glass"));
  // kitchen
  const top = K.top, back = z1 + K.depth;
  out.push(slab(K.x[0], K.x[1], top - 0.9, top, z1, z1 + K.worktop, "kitchen", "worktop", "wood"));
  out.push(slab(K.x[0], K.x[1], -0.3, 0.02, z1, back, "kitchen", "floor", "wood"));
  out.push(slab(K.x[0], K.x[1], 0, 2.7, back, back + 0.3, "kitchen", "wall", "brick"));
  out.push(slab(K.x[0] - 0.3, K.x[0], 0, 2.7, z1, back, "kitchen", "wall", "brick"), slab(K.x[1], K.x[1] + 0.3, 0, 2.7, z1, back, "kitchen", "wall", "brick"));
  out.push(slab(K.x[0], K.x[1], 2.4, 2.7, z1, back, "kitchen", "wall", "brick"));
  // still things
  for (const p of g.props) {
    const h = p.hit as null | { k: string; r?: number; h: number | number[] }; if (!h) continue;
    const f = frame(v3(p.at[0], p.at[1], p.at[2]), yawMat(p.yaw * DEG));
    if (h.k === "rod") { const r = h.r!, t = h.h as number; out.push(collider(f, { k: "turned", pts: [0, t, r, t, r * 0.8, 0], th: 0.01 }, p.m, "body", p.surf as SurfaceId)); }
    else { const b = h.h as number[]; out.push(collider(f, { k: "box", c: v3(0, b[1], 0), h: v3(b[0], b[1], b[2]) }, p.m, "body", p.surf as SurfaceId)); }
  }
  return (made = out);
}

/** How deep the washing-up water is. */
const SUDS = 0.1;
/** The kitchen window: frame, an open sash you can clatter, and a washing-up bowl under it. */
export class KitchenWindow extends ToyBody {
  private landed = false; private wet = false; private at: V3;
  constructor() {
    super("window", "window");
    const f = frame(), r = 0.03, z = HZ + 0.09, { x, y } = OPEN, rod = (a: V3, b: V3) => collider(f, { k: "rod", a, b, r }, "window", "frame", "wood");
    const sash = frame(v3(x[1], 0, HZ + 0.03), yawMat((180 - g.house.sash) * DEG)), w = x[1] - x[0];
    this.parts = [
      rod(v3(x[0], y[0], z), v3(x[0], y[1], z)), rod(v3(x[1], y[0], z), v3(x[1], y[1], z)), rod(v3(x[0], y[0], z), v3(x[1], y[0], z)), rod(v3(x[0], y[1], z), v3(x[1], y[1], z)),
      collider(sash, { k: "box", c: v3(w / 2, (y[0] + y[1]) / 2, 0), h: v3(w / 2, (y[1] - y[0]) / 2, 0.02) }, "window", "sash", "glass"),
    ];
    const b = K.bowl; this.at = v3(b.at[0], b.at[1], b.at[2]);
    const bowl = frame(this.at);
    this.parts.push(collider(bowl, { k: "turned", pts: [b.r * 0.82, 0, b.r, b.h], th: 0.006 }, "bowl", "bowl", "plastic"), collider(bowl, { k: "turned", pts: [0, 0.02, b.r * 0.84, 0.02], th: 0.006 }, "bowl", "base", "water"));
  }
  mouth() { return { p: v3((OPEN.x[0] + OPEN.x[1]) / 2, (OPEN.y[0] + OPEN.y[1]) / 2, HZ + 0.05), r: Math.min(OPEN.x[1] - OPEN.x[0], OPEN.y[1] - OPEN.y[0]) / 2, n: v3(0, 0, -1), box: [(OPEN.x[1] - OPEN.x[0]) / 2, (OPEN.y[1] - OPEN.y[0]) / 2] as [number, number], u: v3(1, 0, 0) }; }
  holds(b: Ball) { return b.p.z > HZ + g.house.wall + BALL_R * 0.4; }
  /** Washing-up water: a ball that drops in it stops there. */
  ball(dt: number, s: Sim) {
    const { p, v, w } = s.ball, b = K.bowl, y = p.y - this.at.y; if (p.z < HZ || y > SUDS + BALL_R || y < 0 || Math.hypot(p.x - this.at.x, p.z - this.at.z) > b.r) return;
    const sub = Math.min(1, (SUDS - y + BALL_R) / (2 * BALL_R)); if (!this.wet) { this.wet = true; s.tell({ e: "hit", t: s.air, toy: "bowl", part: "suds", surf: "water", speed: -v.y, at: v3(p.x, this.at.y + SUDS, p.z), n: v3(0, 1, 0), bounce: false }); }
    v.y += G * 3 * sub * dt; const k = Math.max(0, 1 - 26 * sub * dt); v.x *= k; v.y *= k; v.z *= k; w.x *= k; w.y *= k; w.z *= k;
  }
  cross(_a: V3, p: V3, s: Sim) {
    if (this.landed || p.z < HZ) return; const b = K.bowl, v = s.ball.v;
    if (Math.hypot(p.x - this.at.x, p.z - this.at.z) < b.r && p.y < this.at.y + b.h + BALL_R * 0.6 && (v.x * v.x + v.y * v.y + v.z * v.z) / 2 < G * 0.2) { this.landed = true; s.tell({ e: "land", t: s.air, toy: "bowl" }); }
  }
}

const inside = (x: number, z: number, a: readonly number[], b: readonly number[], m: number) => x > a[0] - m && x < a[1] + m && z > b[0] - m && z < b[1] + m;
export const GARDEN_RULES: SetRules = {
  toys: BIG_MAKERS,
  ground, parts, always: () => [new KitchenWindow()], posts: { tree: [g.tree.at[0], g.tree.at[1]] },
  room(p) {
    if (p.x < g.fence.left + 0.3 || p.x > g.fence.right - 0.3 || p.z < g.fence.back + 0.35 || p.z > HZ - 0.35 || p.y < 0.12) return false;
    if (inside(p.x, p.z, g.shed.x, g.shed.z, 0.3) && p.y < 2.6) return false; if (Math.hypot(p.x - g.tree.at[0], p.z - g.tree.at[1]) < 0.55) return false;
    for (const b of g.beds) if (inside(p.x, p.z, b.x, b.z, 0.12) && p.y < 1.1) return false;
    for (const q of g.props) if (Math.hypot(p.x - q.at[0], p.z - q.at[2]) < 0.6 && p.y < 1.3) return false;
    return true;
  },
  blocks: (x, y, z) => (inside(x, z, g.shed.x, g.shed.z, 0.04) && y < 2.05) || Math.hypot(x - g.tree.at[0], z - g.tree.at[1]) < 0.24,
};
