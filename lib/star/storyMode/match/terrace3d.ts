/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE TERRACES OVER THE ROAD, CHEAP. The story's scenes build every brick, sill and door knob of these houses
 * (cutscene/storyOutTown.ts, about 780 triangles each): right at ten metres, far too much behind a goal with 22 men in
 * front of it. So the very same houses are built once, photographed straight on into one picture, thrown away, and the
 * picture is laid on their plain shapes: a wall, a roof slope, a chimney. Same houses, one draw, about 12 triangles each.
 */
import type { StyleKit } from "../../style3d/kit";
import { Bag, litBank, paintMat, tone, type LitBank, type P3 } from "../../cutscene/storyOutKit";
import { Town, type Panes } from "../../cutscene/storyOutTown";

/** A house: its width, how high its wall goes, how high and how far back its ridge is, how tall the picture is. */
const W = 4.5, WALL = 5.12, RIDGE = 7.76, BACK = 4, TOP = 9.6, N = 13, LONG = W * N;
/** Which windows have a light on: house, and x, y, width, height on its front (storyOutTown.ts house()). */
type Win = "down" | "up" | "up2" | "door";
const WIN: Record<Win, [number, number, number, number]> = { down: [1.75, 0.78, 1.75, 1.42], door: [0.42, 0.16, 0.95, 2.34], up: [1.95, 3.12, 1.35, 1.25], up2: [0.5, 3.12, 0.78, 1.25] };
const LIT: Record<number, Win[]> = { 4: ["down"], 6: ["up"], 7: ["down", "door"], 10: ["down"], 11: ["up2"] };

/** The row, photographed. */
export function terracePicture(T: any, renderer: any, kit: StyleKit, panes: Panes, lights: boolean, low: boolean): any {
  const town = new Town(T, kit, panes), dark = litBank();
  town.row(0, N, { seed: 6, plain: true, lit: (i) => (lights && LIT[i] ? { group: 0, which: LIT[i] } : undefined) });
  const scene = new T.Scene(), cam = new T.OrthographicCamera(0, LONG, TOP, 0, 0.1, 60);
  cam.position.set(0, 0, 20); // the frame starts at the row's own corner
  // plain colours, a breath of light from above so the sills and the reveals still read
  scene.add(new T.AmbientLight("#ffffff", Math.PI * 0.86));
  const top = new T.DirectionalLight("#ffffff", Math.PI * 0.3); top.position.set(-0.35, 0.8, 0.6); scene.add(top);
  for (const m of town.meshes(dark, { cast: false })) { m.receiveShadow = false; scene.add(m); }
  const rt = new T.WebGLRenderTarget(low ? 1536 : 3072, low ? 256 : 512, { colorSpace: T.SRGBColorSpace, type: T.UnsignedByteType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 4, depthBuffer: true });
  rt.texture.anisotropy = 4;
  const was = { rt: renderer.getRenderTarget(), auto: renderer.autoClear, c: renderer.getClearColor(new T.Color()).clone(), a: renderer.getClearAlpha(), sh: renderer.shadowMap.enabled };
  renderer.shadowMap.enabled = false; renderer.autoClear = true; renderer.setClearColor("#8d8a84", 0);
  renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
  renderer.setRenderTarget(was.rt); renderer.autoClear = was.auto; renderer.setClearColor(was.c, was.a); renderer.shadowMap.enabled = was.sh;
  town.dispose();
  return rt;
}

/** One row of the photographed houses, its fronts on z 0 of its frame, from x along +x, starting at house `from` of the picture. */
function lay(b: Bag, x: number, n: number, from: number, lights: boolean) {
  const cell = (a: number, y0: number, c: number, y1: number): [number, number, number, number] => [(from * W + a) / LONG, y0 / TOP, (from * W + c) / LONG, y1 / TOP];
  const len = n * W;
  b.quad([x, 0, 0], [x + len, 0, 0], [x + len, WALL, 0], [x, WALL, 0], "#ffffff", { cell: cell(0, 0, len, WALL), shade: [0.86, 1] });
  b.quad([x, WALL, 0.2], [x + len, WALL, 0.2], [x + len, RIDGE, -BACK], [x, RIDGE, -BACK], "#ffffff", { cell: cell(0, WALL, len, RIDGE) });
  for (let i = 0; i < n; i++) {
    const h = from + i, flip = h % 2 === 1;
    if (!flip && h > 0) { // a stack on the party wall: its front with the pots, and its two sides
      const c = x + i * W, z = -BACK + 0.98, y0 = 7.0;
      b.quad([c - 0.42, y0, z], [c + 0.42, y0, z], [c + 0.42, 9.5, z], [c - 0.42, 9.5, z], "#ffffff", { cell: cell(i * W - 0.42, y0, i * W + 0.42, 9.5) });
      const side: [number, number, number, number] = cell(i * W + 0.02, 7.7, i * W + 0.28, 8.9);
      for (const s of [-1, 1]) { const X = c + s * 0.31, a: P3 = [X, y0, s < 0 ? z - 1.15 : z], d: P3 = [X, y0, s < 0 ? z : z - 1.15]; b.quad(a, d, [d[0], 8.98, d[2]], [a[0], 8.98, a[2]], s < 0 ? "#d8d4d0" : "#b9b4b0", { cell: side }); }
    }
    if (lights && LIT[h]) for (const k of LIT[h]) {
      const [a, y, w, hh] = WIN[k], ax = flip ? W - a - w : a;
      b.quad([x + i * W + ax, y, 0.02], [x + i * W + ax + w, y, 0.02], [x + i * W + ax + w, y + hh, 0.02], [x + i * W + ax, y + hh, 0.02], "#ffffff", { cell: cell(i * W + ax, y, i * W + ax + w, y + hh), lit: 1 });
    }
  }
}

/** Both rows and the side street between them, as one mesh. `paint` gets the end walls and the low front walls. */
export function terraces(T: any, renderer: any, kit: StyleKit, lit: LitBank, o: { panes: Panes; lights: boolean; low: boolean; z: number; /** Two more rows over the other end, facing back at the pitch from here. */ back?: number; paint: Bag }) {
  const rt = terracePicture(T, renderer, kit, o.panes, o.lights, o.low), b = new Bag(T), P = o.paint, y = 0.1;
  b.in({ at: [-37, y, o.z] }, () => lay(b, 0, 13, 0, o.lights));
  b.in({ at: [29.5, y, o.z] }, () => lay(b, 0, 10, 3, o.lights));
  const gable = (x: number, s: 1 | -1, c: string, at: P3 = [x, y, o.z], turn = 0) => P.in({ at, rot: [0, turn, 0] }, () => {
    const D = -2 * BACK, q = (a: P3, d: P3, e: P3, f: P3) => (s > 0 ? P.quad(a, d, e, f, c, { shade: [0.8, 1] }) : P.quad(d, a, f, e, c, { shade: [0.8, 1] }));
    q([0, 0, 0], [0, 0, D], [0, WALL, D], [0, WALL, 0]); q([0, WALL, 0], [0, WALL, D], [0, RIDGE, -BACK], [0, RIDGE, -BACK]);
  });
  if (o.back !== undefined) {
    // one unbroken street over the hedge, and another behind it, up the hill
    b.in({ at: [40, -0.3, o.back], rot: [0, Math.PI, 0] }, () => lay(b, 0, 10, 3, o.lights));
    b.in({ at: [-5, -0.3, o.back], rot: [0, Math.PI, 0] }, () => lay(b, 0, 9, 1, o.lights));
    b.in({ at: [44, 3.6, o.back + 27], rot: [0, Math.PI, 0] }, () => lay(b, 0, 12, 0, o.lights));
    b.in({ at: [-10, 3.6, o.back + 27], rot: [0, Math.PI, 0] }, () => lay(b, 0, 11, 2, o.lights));
    P.quad([62, -0.5, o.back + 24.5], [-62, -0.5, o.back + 24.5], [-62, 3.7, o.back + 26.9], [62, 3.7, o.back + 26.9], "#626c58");
    gable(0, -1, "#8d5240", [40, -0.3, o.back], Math.PI); gable(0, 1, "#96573f", [-45.5, -0.3, o.back], Math.PI);
  }
  gable(21.5, 1, "#96573f"); gable(29.5, -1, "#8d5240"); gable(-37, -1, "#8d5240");
  for (const [x0, x1] of [[-37, 21.5], [29.5, 74.5]]) { P.box(x1 - x0, 0.72, 0.23, (x0 + x1) / 2, 0.36 + y, o.z + 1.5, (_x, yy) => tone("#8f5442", yy < 0 ? -0.3 : 0)); P.box(x1 - x0 + 0.06, 0.09, 0.31, (x0 + x1) / 2, 0.765 + y, o.z + 1.5, "#b5aca0"); }
  const mat = paintMat(kit, lit, { map: rt.texture, alphaTest: 0.5 }), mesh = b.mesh(mat, { cast: false, receive: false, name: "terraces" });
  return { mesh, dispose() { mesh.geometry.dispose(); mat.dispose(); rt.dispose(); } };
}
