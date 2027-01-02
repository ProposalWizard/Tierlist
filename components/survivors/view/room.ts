/** The dressing room: lockers with everybody's shirt in them, a bench, a board somebody has drawn on, and the man himself under the light. */
import * as THREE from "three";
import { SQUAD } from "@/lib/survivors/data";
import { Pieces, plain } from "./ground";
export class Room {
  readonly group = new THREE.Group();
  constructor() {
    const p = new Pieces(), B = -3.3; p.box("#122250", 0, -0.02, 0, 40, 0.02, 20); for (let i = 0; i < 26; i++) for (let j = 0; j < 12; j++) p.box((i + j) % 2 ? "#26418c" : "#2f4fa6", -12.5 + i, 0, 8 - j, 0.97, 0.012, 0.97, 0.95);
    p.box("#1d3fa8", 0, 0, B - 0.5, 40, 5.4, 0.3); p.box("#ffc31f", 0, 2.78, B - 0.33, 40, 0.16, 0.06); p.box("#142c78", 0, 0, B - 0.32, 40, 0.5, 0.08);
    // one locker each, his colours on the hook, his boots underneath
    for (let i = -2; i < SQUAD.length + 2; i++) { const f = SQUAD[((i % SQUAD.length) + SQUAD.length) % SQUAD.length], x = (i - (SQUAD.length - 1) / 2) * 1.72, W = "#2f62d8", D = "#16327f"; p.box(D, x, 0.5, B, 1.56, 2.16, 0.08); for (const e of [-0.78, 0.78]) p.box(W, x + e, 0.5, B + 0.3, 0.1, 2.2, 0.66); p.box(W, x, 2.66, B + 0.3, 1.66, 0.1, 0.66); p.box(W, x, 2.22, B + 0.25, 1.5, 0.06, 0.5); p.box("#d8dfe0", x, 2.08, B + 0.18, 0.7, 0.035, 0.035);
      p.put(f.kit.c[0], (c) => c.loft(0, 0, [[1.04, 0.33, 0.07, x, B + 0.2], [1.5, 0.34, 0.1, x, B + 0.2], [1.86, 0.4, 0.1, x, B + 0.2], [2.02, 0.2, 0.07, x, B + 0.2]], 10, 2.6)); for (const e of [-1, 1]) p.put(f.kit.c[1], (c) => c.loft(0, 0, [[1.5, 0.1, 0.07, x + e * 0.5, B + 0.2], [1.92, 0.13, 0.09, x + e * 0.34, B + 0.2]], 8, 2.2)); p.box(f.kit.c[1], x, f.kit.pat === 1 ? 1.3 : 1.56, B + 0.31, 0.64, 0.13, 0.02); if (f.kit.pat === 1) p.box(f.kit.c[1], x, 1.68, B + 0.31, 0.68, 0.13, 0.02);
      for (const e of [-0.16, 0.16]) p.put(f.kit.c[3], (c) => c.loft(0, 0, [[B + 0.1, 0.07, 0.09, x + e, 0.13], [B + 0.32, 0.085, 0.08, x + e, 0.12], [B + 0.5, 0.05, 0.05, x + e, 0.09]], 8, 2.2, "z")); if (i % 3 === 0) p.put("#f4f4ee", (c) => c.blob(0, 0, x + 0.4, 2.42, B + 0.25, 0.17, 0.17, 0.17, 12, 9)); else if (i % 3 === 1) p.box("#d81f30", x - 0.25, 2.28, B + 0.25, 0.6, 0.16, 0.4); }
    p.box("#e2952b", 0, 0.44, B + 0.95, 40, 0.1, 0.56); for (let i = -8; i <= 8; i++) p.box("#101f4d", i * 2.1, 0, B + 0.95, 0.09, 0.45, 0.46);
    // lights along the top
    p.box("#fff6d8", 0, 3.5, B - 0.28, 40, 0.14, 0.1, 2); const m = new THREE.Mesh(p.done(), plain(false)); m.frustumCulled = false; this.group.add(m); this.group.visible = false;
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); }
}
