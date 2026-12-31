/** lib/mb/mapmarks.ts — what stands beside each stop of worlds 3 to 8: one sculpted shape a level (tools/mb/art/mapbits.py), some with a part that moves. */
import * as THREE from "three";
import { outline } from "./clay";
import { MAPS } from "./map";
import { hut, steam, teapot, type Landmark, type Mats } from "./mapart";
import { sculpted } from "./sculpt";
type Move = (o: THREE.Object3D, t: number) => void;
/** The moving part of a landmark: its name, where it hangs, and how it goes. */
const MOVES: Record<string, [string, [number, number, number], Move]> = {
  m3_5: ["spin", [-0.75, 1.6, 0.35], (o, t) => (o.rotation.z = -t * 0.7)], m5_1: ["spin", [0, 2.6, 0], (o, t) => (o.rotation.z = t * 0.5)],
  m4_3: ["car", [0, 3.2, -0.2], (o, t) => { const u = Math.sin(t * 0.6) * 1.0; o.position.x = u; o.position.y = 3.12 + u * u * 0.06; o.rotation.z = Math.cos(t * 0.6) * 0.1; }],
  m6_4: ["drop", [0, 2.2, 0], (o, t) => { const v = (t * 0.55) % 1; o.position.y = v < 0.6 ? 1.35 + 0.75 * Math.min(1, v / 0.5) : v < 0.68 ? 2.1 - (v - 0.6) * 9.4 : 1.35; }],
  m6_6: ["swing", [2.1, 3.65, 0], (o, t) => (o.rotation.z = Math.sin(t * 1.6) * 0.32)],
};
const SMOKE: Record<string, [number, number, number, string][]> = { m4_6: [[0.7, 3.2, -0.5, "#ffffff"]], m6_0: [[0.7, 3.9, 0, "#fff4e8"]], m6_5: [[1.6, 4.1, 0, "#fff4e8"]], m6_7: [[-1.8, 5.9, -1, "#fff0e0"], [1.8, 6.3, -1, "#fff0e0"]], m8_3: [[0, 1.4, 1.9, "#ffb48a"]], m8_7: [[0, 7.2, 0, "#8a6a90"]] };
const solid = (m: Mats, file: string, name: string, line = 0.026) => { const o = new THREE.Mesh(sculpted(file, name), m.paint); o.castShadow = o.receiveShadow = true; outline(o, line); return o; };
export function worldMark(w: number, i: number, m: Mats): Landmark {
  const n = MAPS[w].nodes[i]; if (n.lv === undefined) return n.kind === "gift" || n.kind === "pairs" ? hut(m, n.kind === "pairs") : teapot(m);
  const f = `map${w + 1}`, k = `m${w + 1}_${n.lv % 8}`, g = new THREE.Group(), l: ((t: number) => void)[] = []; g.add(solid(m, f, k)); const v = MOVES[k]; if (v) { const o = solid(m, f, `${k}_${v[0]}`); o.position.set(...v[1]); g.add(o); l.push((t) => v[2](o, t)); }
  for (const [x, y, z, c] of SMOKE[k] ?? []) l.push(steam(g, [x, y, z], m.paint, 4, c, { s: 0.9, h: 2, dx: 0.7 })); return { g, tick: l.length ? (t) => l.forEach((q) => q(t)) : undefined };
}
