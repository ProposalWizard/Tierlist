/** Home for Tea: the one level that is a run and not a kick. What stands where is in lib/toss/dash/course.ts. */
import type { Level, Toy } from "../types";
import { BINS, CAR, CAT, ORANGES, SKIP, SPILL, START_Z } from "../dash/course";

const oranges: Toy[] = Array.from({ length: ORANGES }, (_, i) => { const a = (i * 0.618) % 1, b = (i * 0.383 + 0.2) % 1; return { kind: "orange", id: `orange${i}`, at: [SPILL.x + 0.12 * a, 0.62 + 0.05 * (i % 3), SPILL.z - 0.35 + b * 0.7], go: [1.25 + a * 1.35, -0.9 + b * 1.7], r: 0.043 + 0.006 * b }; });
export const HOME_FOR_TEA: Level = {
  id: "s13", name: "Home for Tea", set: "street", dash: true, mood: { rain: 0, night: 0.02, lamps: 0 },
  cam: { at: [0.2, 2.5, 15], look: [0.3, 0.7, 2], fov: 64 }, ball: [0.85, 0, START_Z - 0.5], reach: [5, 17], loft: [30, 46], lasts: 1e9, area: { x0: -60, x1: 60, z0: -90, z1: 60 },
  toys: [{ kind: "awning", id: "awning" }, { kind: "homewin", id: "home" }, { kind: "skip", id: "skip", at: [SKIP.x, 0, SKIP.z], yaw: 4 }, { kind: "shunt", id: "van" }, { kind: "car", id: "car", at: [CAR.x, 0, CAR.z], yaw: 2 }, { kind: "crate", id: "crate", at: [-3.05, 0.11, -0.6], yaw: 12 },
    ...BINS.map((b): Toy => ({ kind: "wheelie", id: b.id, at: [b.x, 0, b.z], yaw: b.yaw, colour: b.blue && "blue" })), ...oranges, { kind: "cat", id: "cat", at: [CAT.x, 0, CAT.z], yaw: 70 }],
  target: "home", par: 1,
  stars: [{ icon: "in", say: "Get home", need: [] }, { icon: "in", say: "Home before Deano", need: [] }, { icon: "in", say: "Through Deano's legs", need: [] }],
};
