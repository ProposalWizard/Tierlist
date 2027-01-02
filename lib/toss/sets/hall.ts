/** The rules above the clouds: rock to stand on, and a long way down. */
import { type Collider, collider, frame } from "../shapes";
import { HALL_MAKERS } from "../toys/hall";
import { v3 } from "../vec";
import { ISLES, onTop } from "./hall.plan";
import type { SetRules } from "./rules";

let made: Collider[] | null = null;
/** The rocks above you are plates; the one you stand on is the ground itself. */
const parts = () => (made ??= ISLES.slice(1).map((i) => collider(frame(v3(...i.at)), { k: "turned", pts: [0, -0.15, i.r * 0.93, -0.15, i.r * 0.5, -i.deep * 0.5], th: 0.15 }, "isle", "isle", "grass")));
const A = ISLES[0];
export const HALL_RULES: SetRules = {
  toys: HALL_MAKERS, parts,
  ground: { x0: -60, x1: 60, z0: -80, z1: 30, deep: 30, hill: (x, z, o) => { o.h = onTop(A, x, z) ? 0 : -60; o.x = o.z = 0; return o; }, at: () => "grass" },
  room: (p) => p.y > 0.2, blocks: (x, y, z) => y < 0 && onTop(A, x, z),
};
