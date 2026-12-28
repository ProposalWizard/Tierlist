/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * CITY'S TRAINING GROUND, IN THE MATCH. Good grass, wet; a wire fence with trees and the canteen block behind it; free-kick
 * men, spare goals, cones and a bag of balls. `hedge`: the hedge behind the goal that Len is cutting ("Not in my hedge").
 */
import { chainCanvas, chainFence } from "../../cutscene/storyOutCage";
import { Bag, Decals, Greens, cv, grassTile, groundMat, hardTile, litBank, maskCanvas, mudTile, paintMat, panorama, patch, rand, skyDome, tex, tone } from "../../cutscene/storyOutKit";
import { parkedCar } from "../../cutscene/storyVehicles";
import { crowdMesh, type Fan } from "./crowd3d";
import type { GroundBuild, PlaceLive, PlaceSpec, StoryArena } from "./ground";
import { plainKit } from "./ground3d";

const HALF = 32, FENCE = -9, RECT: [number, number, number, number] = [-48, -32, 96, 96];

/** Who is watching at the training ground, in their own clothes. */
export function trainingFans(hedge: boolean): Fan[] {
  return hedge
  ? [{ x: 5.0, z: -2.7, yaw: -0.35, h: 1.72, pose: "hips", top: "cap", topColour: "#4e5a3c", coat: "#5e6b45", legs: "#4b4a44", skin: "#dba888", coatTo: "hip", wide: 1.08 }]
  : [
    { x: -8.6, z: -3.0, yaw: 0.45, h: 1.8, pose: "folded", top: "bald", coat: "#4d5a52", legs: "#22262c", skin: "#d9a47e", coatTo: "thigh", wide: 1.16 },
    { x: 7.0, z: -4.0, yaw: -0.3, h: 1.7, pose: "mug", top: "cap", topColour: "#4e5a3c", coat: "#5e6b45", legs: "#4b4a44", skin: "#dba888", coatTo: "hip", wide: 1.05 },
    { x: 24.6, z: 7, yaw: -1.4, h: 1.76, pose: "pockets", top: "hair", topColour: "#6b4a2e", coat: "#6a7a8c", legs: "#20242b", skin: "#e8b999", coatTo: "hip" },
    { x: 25.5, z: 8.2, yaw: -1.5, h: 1.82, pose: "hips", top: "hair", topColour: "#1d1a18", coat: "#7a5a72", legs: "#20242b", skin: "#7a5038", coatTo: "hip" },
  ];
}

export async function buildTraining(g: PlaceSpec, live: PlaceLive, o: GroundBuild): Promise<StoryArena> {
  const { T, tier } = o, low = tier === "low", kit = plainKit(T), lit = litBank(), r = rand(23), warm = !g.grey;
  const group = new T.Group(); group.name = "story-ground";
  const own: { dispose(): void }[] = [], keep = <X extends { dispose(): void }>(x: X): X => { own.push(x); return x; }, add = (m: any) => { group.add(m); return m; };
  const b = new Bag(T), wire = new Bag(T), marks = new Decals(T), green = new Greens(T, kit, 0.2);

  const sky = keep(skyDome(T, warm
    ? { top: "#5d93c8", mid: "#a5c8dd", low: "#e2ecea", dark: "#aebfca", light: "#ffffff", cover: 0.7, solid: 0.95, sun: [-0.46, 0.6, 0.42] }
    : { top: "#8496a3", mid: "#a3b0b7", low: "#c3cccc", dark: "#8395a1", light: "#c6d0d1", cover: 1.02, solid: 0.95, sun: [-0.46, 0.7, 0.42], drift: 0.008 }));
  add(sky.mesh);

  // ── the pitch: cut this morning, worn where the keepers work, a little water in the goalmouth ──
  const mask = maskCanvas(RECT, 512, 512, {
    b(c, X, Z, M) { patch(c, X(0), Z(0.8), 3.4 * M, 1.7 * M, 0.75, 0.3); patch(c, X(0), Z(11), 0.8 * M, 0.6 * M, 0.6); for (let i = 0; i < 26; i++) patch(c, X((r() - 0.5) * 40), Z(2 + r() * 44), (0.7 + r() * 1.6) * M, (0.6 + r() * 1.3) * M, 0.12 + r() * 0.24); for (let x = -30; x < 30; x += 2.2) patch(c, X(x), Z(FENCE + 1.1), 1.7 * M, 0.6 * M, 0.5); },
    water(c, X, Z, M) { if (warm) return; for (const [x, z, a, d] of [[1.4, 0.9, 0.9, 0.42], [-1.9, 1.5, 0.7, 0.36], [6.8, 5.4, 0.8, 0.5], [-9, 9, 0.9, 0.5]]) patch(c, X(x), Z(z), a * M * 1.4, d * M * 1.4, 0.92, 0.45); },
    c(c, _X, Z) { c.fillStyle = "#fff"; c.fillRect(0, Z(-17), 600, Z(-11.6) - Z(-17)); },
  });
  const ground = keep(groundMat(T, kit, {
    rect: RECT, mask, a: grassTile(5, warm ? "#5a7a35" : "#52703a", { sat: 0.72, light: 0.95 }), b: mudTile(9, "#5b4a35"), c: hardTile("#5a5d60", { cracks: 2, stains: 14 }), scale: [0.52, 0.3, 0.27],
    env: panorama([[0, "#cdd6d4"], [0.35, "#aab7bb"], [1, "#7f909b"]]), rain: 0, wet: warm ? 0.1 : 0.6, ragged: 0.4,
  }));
  { const q = new Bag(T); q.quad([-150, 0, 140], [150, 0, 140], [150, 0, -120], [-150, 0, -120], "#ffffff"); const m = add(q.mesh(ground.mat, { cast: false, receive: true, name: "grass" })); keep(m.geometry); }
  const ln = (x0: number, z0: number, x1: number, z1: number) => marks.line("paint", x0, z0, x1, z1, 0.11, "#eef1ec", 0.92, 3.4);
  ln(-HALF, 0, HALF, 0); for (const s of [-1, 1]) { ln(s * HALF, 0, s * HALF, 60); ln(s * 20.16, 0, s * 20.16, 16.5); ln(s * 9.16, 0, s * 9.16, 5.5); } ln(-20.16, 16.5, 20.16, 16.5); ln(-9.16, 5.5, 9.16, 5.5); marks.floor("blob", 0, 11, 0.3, 0.3, "#eef1ec", 0.95);
  for (let i = 0; i < 9; i++) { const a = 0.6435 + ((Math.PI - 1.287) * i) / 9, c = 0.6435 + ((Math.PI - 1.287) * (i + 1)) / 9; ln(Math.cos(a) * 9.15, 11 + Math.sin(a) * 9.15, Math.cos(c) * 9.15, 11 + Math.sin(c) * 9.15); }

  // ── the goal, and its net: a proper one ──
  const goal = (x: number, z: number, yaw: number, k: number) => {
    b.in({ at: [x, 0, z], rot: [0, yaw, 0] }, () => { const w = 3.72 * k, h = 2.47 * k, d = 1.7 * k; for (const s of [-1, 1]) { b.cyl(0.055, 0.055, h, s * w, h / 2, 0, "#f7f8f5", 9); b.rod([s * w, h, 0], [s * w, 0, -d], 0.026, "#c6ccd0", 6); } b.rod([-w, h, 0], [w, h, 0], 0.055, "#fbfbf8", 9); b.rod([-w, 0.03, -d], [w, 0.03, -d], 0.03, "#c6ccd0", 6); });
    net.in({ at: [x, 0, z], rot: [0, yaw, 0] }, () => { const w = 3.7 * k, h = 2.46 * k, d = 1.7 * k; net.quad([-w, 0, -d], [w, 0, -d], [w, h, -0.06], [-w, h, -0.06], "#ffffff", { metre: 2 }); for (const s of [-1, 1]) net.quad([s * w, 0, -d], [s * w, 0, 0], [s * w, h, 0], [s * w, h, -0.02], "#ffffff", { metre: 2 }); });
    marks.floor("blob", x, z - 0.5, 7.4 * k, 1.8 * k, "#151a10", 0.28, yaw);
  };
  const net = new Bag(T); goal(0, 0, 0, 1); goal(-15.5, -5.4, 0.22, 0.86);
  if (!g.hedge) goal(14.8, -5.6, -0.3, 0.86);

  // ── the fence; what a coach leaves behind him ──
  chainFence(wire, b, [-46, FENCE], [46, FENCE], { h: 2.6, step: 3.8, steel: "#5d6b62" });
  const cone = (x: number, z: number, c = "#e8b52f") => { b.cyl(0.03, 0.1, 0.05, x, 0.028, z, c, 9); };
  for (let i = 0; i < 6; i++) cone(-10.6 - i * 1.2, 4.4 + i * 0.5); for (let i = 0; i < 5; i++) cone(12 + (i % 2) * 1.6, 3 + i * 1.7, "#e4572e");
  for (let i = 0; i < 3; i++) { const x = 9.6 + i * 0.62, z = -3.4; b.in({ at: [x, 0, z], rot: [0.04, 0.12, 0] }, () => { b.cbox(0.44, 0.86, 0.05, 0.02, 0, 1.12, 0, "#2f6fb0"); b.ball(0.13, 0, 1.68, 0, "#2f6fb0", 9, [1, 1.15, 0.35]); for (const s of [-0.13, 0.13]) b.box(0.05, 0.72, 0.03, s, 0.36, 0, "#2a2d31"); b.box(0.52, 0.03, 0.3, 0, 0.015, 0, "#2a2d31"); }); marks.floor("blob", x, z, 0.8, 0.5, "#12160e", 0.5); }
  for (let i = 0; i < 9; i++) { const y = i > 6 ? 0.28 : 0.11; b.ball(0.11, -7.2 + (i % 4) * 0.21 + (i > 6 ? 0.1 : 0), y, -2.6 + Math.floor(i / 4) * 0.2, (_x, _y, _z, nx, ny, nz) => (Math.sin(nx * 7) * Math.sin(ny * 7 + 1) * Math.sin(nz * 7) > 0.22 ? "#30343a" : "#eceae2"), 8); } marks.floor("blob", -6.9, -2.4, 1.4, 1, "#12160e", 0.6);

  // ── behind the wire: the path, the block with the canteen in it, cars, trees ──
  const wall = "#b8b3a6", x0 = -21, w = 32, z = -23; b.box(w, 3.5, 7, x0 + w / 2, 1.75, z, wall, { shade: [0.84, 1] }); b.box(w + 0.6, 0.28, 7.6, x0 + w / 2, 3.62, z, "#50565b"); b.box(w, 0.7, 0.06, x0 + w / 2, 3.05, z + 3.53, "#d98f1c");
  for (let i = 0; i < 9; i++) { const x = x0 + 1.9 + i * 3.5, on = !warm && i > 1 && i < 6; b.panel(2.5, 1.5, x, 1.55, z + 3.54, on ? "#ffdf9f" : "#5a6d7a", { lit: on ? 1 : 0, shade: [0.75, 1] }); for (const s of [-1.25, 0, 1.25]) b.box(0.07, 1.56, 0.06, x + s, 1.55, z + 3.56, "#eceee9"); }
  b.box(10, 5.2, 9, 20, 2.6, -27, "#8f9a9c", { shade: [0.84, 1] }); for (let i = 0; i < 12; i++) b.box(0.05, 5, 0.05, 15.4 + i * 0.84, 2.6, -22.46, "#79858a"); b.box(10.4, 0.3, 9.4, 20, 5.3, -27, "#50565b");
  for (const [x, k, c] of [[-26.4, "hatch", "#39465a"], [-23.2, "saloon", "#8a8d8c"], [27.4, "saloon", "#6a2f2f"]] as [number, "hatch" | "saloon", string][]) { parkedCar(T, b, { at: [x, 0, -14.6], rot: [0, 0.03, 0] }, k, c); marks.floor("blob", x, -14.6, 2.6, 5.2, "#0b0c0d", 0.8); }
  for (const [x, h] of [[-34, 13], [34, 13]] as [number, number][]) { b.cyl(0.12, 0.2, h, x, h / 2, -12, "#7d868a", 8); for (let i = 0; i < 4; i++) b.box(0.6, 0.42, 0.2, x - 1 + i * 0.68, h + (i % 2) * 0.1, -11.9, "#aeb6b8"); }
  for (let i = 0; i < 15; i++) { const x = -47 + i * 6.8 + r() * 2.6, far = i % 3 === 0; green.tree(x, far ? -33 - r() * 5 : -12.6 - r() * 0.8 - (x > -23 && x < 27 ? 19 : 0), 7.5 + r() * 4.5, r() * 3, warm ? "#c9d69c" : "#b9bfa4", i % 2 ? "A" : "B"); }
  for (let i = 0; i < 26; i++) green.tuft(-44 + i * 3.4 + r(), FENCE + 0.15, 0.16 + r() * 0.2, r() * 3, "#a9b58a");
  if (g.hedge) {
    green.hedge(-15, -4.3, 15, -4.3, 2.2, 1.1, warm ? "#a8c17e" : "#8fa07c");
    // steps, and what he has cut so far
    b.in({ at: [6.1, 0, -3.1], rot: [0, 0.4, 0] }, () => { for (const s of [-0.22, 0.22]) { b.rod([s, 0, 0.35], [s * 0.8, 1.5, 0], 0.022, "#c3a26a", 6); b.rod([s, 0, -0.4], [s * 0.8, 1.5, 0], 0.02, "#a98a58", 6); } for (let i = 1; i < 6; i++) b.box(0.4, 0.03, 0.1, 0, i * 0.26, 0.35 - i * 0.06, "#c3a26a"); });
    for (let i = 0; i < 10; i++) green.leaves(3.6 + r() * 4, -3.4 + r() * 0.7, 0.3 + r() * 0.3, r() * 6);
  } else green.hedge(-46, FENCE - 0.9, 46, FENCE - 0.9, 1.1, 0.7, "#8fa07c");

  // ── who is watching ──
  const fans = trainingFans(!!g.hedge);
  const crowd = keep(crowdMesh(T, kit, fans, low)); add(crowd.mesh); for (const f of fans) marks.floor("blob", f.x, f.z, 0.95, 0.8, "#11150d", 0.55);

  const mat = keep(paintMat(kit, lit)); { const m = add(b.mesh(mat, { cast: false, receive: false, name: "field" })); keep(m.geometry); }
  for (const m of green.meshes(lit, { cast: false })) add(m); keep(green); add(marks.mesh()); keep(marks);
  const seeThrough = (bag: Bag, c: HTMLCanvasElement, name: string, order: number) => { const t = keep(tex(T, c, { repeat: true, aniso: 8 })), m = keep(paintMat(kit, lit, { map: t, transparent: true, side: T.DoubleSide, card: true })); m.depthWrite = false; const q = add(bag.mesh(m, { cast: false, receive: false, name, order })); keep(q.geometry); };
  seeThrough(wire, chainCanvas("#5f7466"), "wire", 1); seeThrough(net, netCanvas(), "net", 2);
  lit.value[1] = 1.1;
  if (typeof window !== "undefined") (window as unknown as { __storyGroundGroup?: unknown }).__storyGroundGroup = group;

  let t = 0, cheer = 0;
  return {
    group,
    cheer(v) { cheer = Math.max(cheer, v); }, setNight() { /* */ }, setColours() { /* */ },
    update(dt) { t += dt; cheer = Math.max(0, cheer - dt * 0.24); ground.u.uT.value = t; sky.update(t); crowd.update(t, cheer); },
    camera(camera) {
      if (live.shot !== "wide" || !live.wide) return;
      const v = live.wide; camera.position.set(...v.at); camera.up.set(0, 1, 0); camera.lookAt(...v.to);
      camera.fov = camera.aspect < 0.8 ? v.fov[0] : v.fov[1]; camera.near = 0.25; camera.far = 700; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    },
    dispose() { for (const x of own) x.dispose(); group.removeFromParent(); },
  };
}
/** White cord, four squares to the tile. */
function netCanvas(): HTMLCanvasElement {
  const [c, g] = cv(128, 128); g.strokeStyle = "rgba(246,248,246,0.85)"; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 128); g.moveTo(0, i * 32); g.lineTo(128, i * 32); g.stroke(); }
  return c;
}
