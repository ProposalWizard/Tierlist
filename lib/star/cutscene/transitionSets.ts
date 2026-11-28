/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE TRANSITION CLIPS' SETS (lib/star/transitions/plan.ts, 28 Nov 2026), in the style kit's
 * materials like every set (locations3d.ts). Small on purpose: each is ~25 draws, so the clip
 * costs little next to the place loading under it.
 *
 *   driveway    your drive by the garden gate: gravel, the lawn, your house's side wall (its brick,
 *               plan.ts FRONT_DOORS by your tier), the gate and its pillars behind you, a hedge.
 *               Your car is a prop (props3d.ts "car"): it stands at 0, facing +z.
 *   car-bay     your bay at the training compound: tarmac, the bay's white lines, the fence and a
 *               crest board in your club's colours (initials only, no real badge), the building.
 *   front-door  your house's front (its wall, the door's opening and frame, steps, a porch, pillars
 *               on the villa and the estate) and, behind the door, the hallway in your house's own
 *               paint and floor (home3d/homes.ts roomPreset), lit warm.
 */
import type { StyleKit } from "../style3d/kit";
import type { SetOpts } from "./locations3d";
import { CAR_FIT, FRONT_DOORS, STEP_D, STEP_H, WALL_T } from "../transitions/plan";
import { roomPreset, type HomeTier } from "../home3d/homes";
import type { DriveCarId } from "../drive3d/cars";

const canvas = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const FLOOR_COLOUR: Record<string, string> = { carpet: "#8e8478", boards: "#a0764a", oak: "#9c6b3f", stone: "#cfc6b6", marble: "#e8e4dc" };

export function buildTransitionSet(T: any, kit: StyleKit, id: "driveway" | "car-bay" | "front-door", o: SetOpts): { group: any; dispose(): void } {
  const G = new T.Group();
  G.name = `tset:${id}`;
  const disp: any[] = [];
  const mat = (c: string, x: any = {}) => { const m = kit.mat(c, x); disp.push(m); return m; };
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: any) => {
    const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; G.add(b); disp.push(b.geometry); return b;
  };
  const plane = (w: number, h: number, x: number, y: number, z: number, m: any) => {
    const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; G.add(p); disp.push(p.geometry); return p;
  };
  const tex = (c: HTMLCanvasElement, rep?: [number, number]) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } disp.push(t); return t; };
  const noise = (base: string, spread: number, n = 2600, size = 128) => {
    const c = canvas(size, size); const g = c.getContext("2d")!; g.fillStyle = base; g.fillRect(0, 0, size, size);
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) { const v = (r() - 0.5) * spread; g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`; g.fillRect(r() * size, r() * size, 1 + r() * 2, 1 + r() * 2); }
    return c;
  };
  const brick = (base: string) => {
    const c = canvas(256, 256); const g = c.getContext("2d")!; g.fillStyle = "#d8d0c4"; g.fillRect(0, 0, 256, 256);
    let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const bc = new T.Color(base);
    for (let row = 0; row < 16; row++) for (let col = -1; col < 5; col++) {
      const x = col * 64 + (row % 2) * 32, y = row * 16;
      const k = 0.85 + r() * 0.25;
      g.fillStyle = `rgb(${Math.round(bc.r * 255 * k)},${Math.round(bc.g * 255 * k)},${Math.round(bc.b * 255 * k)})`;
      g.fillRect(x + 1.5, y + 1.5, 61, 13);
    }
    return c;
  };
  // ── the outdoors every set shares: grass all round, the painted golden-hour plate far off ──
  const tl = new T.TextureLoader();
  const grassT = tl.load("/star/cutscene/grass.webp"); grassT.colorSpace = T.SRGBColorSpace; grassT.wrapS = grassT.wrapT = T.RepeatWrapping; grassT.repeat.set(40, 40); disp.push(grassT);
  plane(160, 160, 0, 0, 0, mat("#93b870", { map: grassT, rough: 0.95 }));
  const plateT = tl.load("/star/cutscene/plate-golden.webp"); plateT.colorSpace = T.SRGBColorSpace; plateT.wrapS = T.RepeatWrapping; disp.push(plateT);
  const plateG = new T.CylinderGeometry(60, 60, 22, 48, 1, true); disp.push(plateG);
  const ac = canvas(4, 64); { const g = ac.getContext("2d")!; const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, "#000"); gr.addColorStop(0.45, "#fff"); gr.addColorStop(1, "#fff"); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); }
  const plateM = new T.MeshBasicMaterial({ map: plateT, alphaMap: tex(ac), transparent: true, depthWrite: false, side: T.BackSide, fog: false, toneMapped: false, color: "#e8d8c8" }); disp.push(plateM);
  const plateMesh = new T.Mesh(plateG, plateM); plateMesh.position.set(0, 8, 0); plateMesh.rotation.y = 1.1; plateMesh.renderOrder = -5; plateMesh.userData.cameraPass = true; G.add(plateMesh);
  // a soft fill from the driver's side and the front (no shadow; the sun stays the key): the car's paint and
  // your face read on the side the cameras film
  const fill = new T.DirectionalLight("#ffe9d2", 0.9); fill.position.set(-6, 4, 3); G.add(fill, fill.target);
  const opt = o.options ?? {};
  const tier = (opt.tier as HomeTier) ?? "starter";
  const fd = FRONT_DOORS[tier] ?? FRONT_DOORS.starter;

  if (id === "driveway") {
    const f = CAR_FIT[(opt.car as DriveCarId) ?? "hatch"] ?? CAR_FIT.hatch;
    // the gravel drive under the car, running back to the gate
    plane(4.2, 16, -0.4, 0.006, -2.5, mat("#b9ad97", { map: tex(noise("#b9ad97", 0.28), [6, 22]), rough: 1 }));
    // your house's side wall along the drive's far side (+x), in its own brick, with two windows
    const wallM = mat(fd.wall, { map: tex(brick(fd.wall), [4, 2]), rough: 0.9 });
    box(0.3, 4.2, 14, 3.2, 2.1, 0.5, wallM);
    const glass = mat("#7f97a8", { rough: 0.15, metal: 0.2 }), frame = mat(fd.frame, { rough: 0.5 });
    for (const z of [-2.2, 2.6]) { box(0.04, 1.2, 1.1, 3.04, 1.65, z, frame); box(0.03, 1.08, 0.98, 3.02, 1.65, z, glass); }
    // the garden's gate behind you (its pillars, a wooden gate standing open) and the hedge on the near side
    const pier = mat("#a5574a", { map: tex(brick("#a5574a"), [1, 2]), rough: 0.9 });
    const gz = f.door.z1 - 4.6, gx = -f.width / 2 - 1.2;
    box(0.42, 1.6, 0.42, gx - 1.05, 0.8, gz, pier); box(0.42, 1.6, 0.42, gx + 1.05, 0.8, gz, pier);
    const gate = box(0.9, 1.15, 0.05, gx - 0.4, 0.68, gz - 0.42, mat("#6b4a2f", { rough: 0.8 })); gate.rotation.y = 1.25;
    box(0.8, 1.3, 14, -6.4, 0.65, 0.5, mat("#2f5d34", { rough: 1 }));
    // a low kerb along the gravel
    box(0.12, 0.08, 16, -2.55, 0.04, -2.5, mat("#9a958c"));
  } else if (id === "car-bay") {
    const f = CAR_FIT[(opt.car as DriveCarId) ?? "hatch"] ?? CAR_FIT.hatch;
    plane(30, 30, 0, 0.005, 0, mat("#6a6e74", { map: tex(noise("#6a6e74", 0.07, 1400), [10, 10]), rough: 0.95 }));
    // your bay's lines, and the next bays'
    const line = mat("#e9e7e1", { rough: 0.8 });
    for (const x of [-f.width / 2 - 0.85, f.width / 2 + 0.85, f.width * 1.5 + 2.55, -f.width * 1.5 - 2.55]) plane(0.1, 5.2, x, 0.01, 0.2, line);
    // the fence at the bay's nose, and the crest board on it (initials in the club's colours: no real badge)
    const fz = f.length / 2 + 0.9;
    const post = mat("#2a4a33", { metal: 0.3, rough: 0.6 });
    for (let x = -9; x <= 9; x += 2.5) box(0.06, 1.9, 0.06, x, 0.95, fz, post);
    const meshC = canvas(64, 64); { const g = meshC.getContext("2d")!; g.strokeStyle = "rgba(38,70,48,0.9)"; g.lineWidth = 2; for (let i = -64; i < 128; i += 10) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.stroke(); g.beginPath(); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); } }
    const fence = new T.Mesh(new T.PlaneGeometry(18, 1.85), mat("#ffffff", { map: tex(meshC, [36, 4]), transparent: true, alphaTest: 0.3 })); fence.position.set(0, 0.93, fz); G.add(fence); disp.push(fence.geometry); fence.userData.cameraPass = true;
    const crest = canvas(256, 160); { const g = crest.getContext("2d")!; g.fillStyle = o.shirt; g.fillRect(0, 0, 256, 160); g.fillStyle = o.trim; g.fillRect(0, 128, 256, 32); g.font = "900 64px system-ui, sans-serif"; g.textAlign = "center"; const ini = o.club.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join("").slice(0, 3) || "FC"; g.fillText(ini, 128, 96); g.font = "700 18px system-ui, sans-serif"; g.fillStyle = o.shirt; g.fillText("TRAINING GROUND", 128, 151); }
    box(2.6, 1.6, 0.08, -f.width / 2 - 3.4, 2.4, fz + 0.1, mat("#ffffff", { map: tex(crest), rough: 0.6 }));
    for (const s of [-1, 1]) box(0.1, 3.2, 0.1, -f.width / 2 - 3.4 + s * 1.2, 1.6, fz + 0.14, post);
    // the building beyond: grey cladding, a band of windows, the gym door
    box(26, 6, 6, 2, 3, fz + 9, mat("#9aa1a8", { rough: 0.8 }));
    box(26, 1.2, 0.05, 2, 3.4, fz + 5.97, mat("#5f7486", { rough: 0.2, metal: 0.3 }));
    box(2, 2.5, 0.06, -3, 1.25, fz + 5.96, mat("#2b3036", { rough: 0.5 }));
  } else {
    // ── your front door ──
    const up = fd.steps * STEP_H;
    const W = fd.width, H = fd.height, x0 = fd.hingeX, x1 = fd.hingeX + W;
    // brick at one size on every piece of the wall (a brick is ~0.22 m across, 4 courses to 0.3 m)
    const brickC = brick(fd.wall);
    const brickAt = (w: number, h: number) => mat(fd.wall, { map: tex(brickC, [Math.max(0.3, w / 0.9), Math.max(0.2, h / 1.2)]), rough: 0.9 });
    // the wall at z 0 … WALL_T, its door opening x0 … x1, y up … up + H
    const wide = 9, tall = 5.5;
    box((wide / 2) + x0, tall, WALL_T, (-wide / 2 + x0) / 2, tall / 2, WALL_T / 2, brickAt(wide / 2 + x0, tall));
    box(wide / 2 - x1, tall, WALL_T, (x1 + wide / 2) / 2, tall / 2, WALL_T / 2, brickAt(wide / 2 - x1, tall));
    box(W, tall - up - H, WALL_T, (x0 + x1) / 2, up + H + (tall - up - H) / 2, WALL_T / 2, brickAt(W, tall - up - H));
    if (up > 0) box(W, up, WALL_T, (x0 + x1) / 2, up / 2, WALL_T / 2, brickAt(W, up));
    // the frame round the opening (on the outside face), and the windows either side
    const frame = mat(fd.frame, { rough: 0.5 });
    box(0.07, H + 0.05, 0.05, x0 - 0.035, up + H / 2, -0.02, frame); box(0.07, H + 0.05, 0.05, x1 + 0.035, up + H / 2, -0.02, frame);
    box(W + 0.14, 0.08, 0.05, (x0 + x1) / 2, up + H + 0.04, -0.02, frame);
    const glass = mat("#6f8796", { rough: 0.15, metal: 0.2 });
    for (const s of [-1, 1]) { const wx = (x0 + x1) / 2 + s * 2.2; box(1.2, 1.35, 0.04, wx, up + 1.35, -0.02, frame); box(1.08, 1.22, 0.03, wx, up + 1.35, -0.035, glass); }
    // steps up to it, and the path
    for (let i = 0; i < fd.steps; i++) box(W + 1.4, STEP_H * (i + 1), STEP_D, (x0 + x1) / 2, (STEP_H * (i + 1)) / 2, -0.95 - (fd.steps - 1 - i) * STEP_D - STEP_D / 2 + 0.0, mat("#d3cbbd", { rough: 0.9 }));
    if (up > 0) box(W + 1.4, up, 0.95, (x0 + x1) / 2, up / 2, -0.475, mat("#d3cbbd", { rough: 0.9 }));
    plane(1.6, 7, (x0 + x1) / 2 + 0.15, 0.006, -0.95 - fd.steps * STEP_D - 3.5, mat(fd.path, { map: tex(noise(fd.path, 0.2), [2, 8]), rough: 0.95 }));
    if (fd.porch) box(W + 1.2, 0.12, 1.1, (x0 + x1) / 2, up + H + 0.45, -0.5, mat(fd.frame, { rough: 0.6 }));
    if (fd.pillars) for (const s of [-1, 1]) { const c = new T.Mesh(new T.CylinderGeometry(0.13, 0.15, up + H + 0.4, 18), mat(fd.frame, { rough: 0.6 })); c.position.set((x0 + x1) / 2 + s * (W / 2 + 0.45), (up + H + 0.4) / 2, -0.95); c.castShadow = true; G.add(c); disp.push(c.geometry); }
    // a lamp by the door (a glowing box, no real light)
    box(0.14, 0.24, 0.12, x1 + 0.4, up + H - 0.2, -0.08, mat("#ffe2a8", { emissive: "#ffcf7a", emissiveIntensity: 1.2 }));
    // ── the hallway behind it, in your house's own paint and floor ──
    const room = roomPreset(tier);
    const hw = 3.2, hd = 4.6, hh = Math.min(room.h, 3.2);
    plane(hw, hd, 0, up + 0.004, WALL_T + hd / 2, mat(FLOOR_COLOUR[room.floor] ?? "#9c6b3f", { rough: room.floor === "marble" ? 0.25 : 0.7 }));
    const inner = mat(room.wall, { rough: 0.9 }), trim = mat(room.trim, { rough: 0.6 });
    box(0.08, hh, hd, -hw / 2, up + hh / 2, WALL_T + hd / 2, inner); box(0.08, hh, hd, hw / 2, up + hh / 2, WALL_T + hd / 2, inner);
    box(hw, hh, 0.08, 0, up + hh / 2, WALL_T + hd, inner);
    box(hw, 0.05, hd, 0, up + hh, WALL_T + hd / 2, mat("#f3efe8", { rough: 0.9 }));
    box(0.02, 0.12, hd, -hw / 2 + 0.05, up + 0.06, WALL_T + hd / 2, trim); box(0.02, 0.12, hd, hw / 2 - 0.05, up + 0.06, WALL_T + hd / 2, trim);
    // a runner, a console table with a bowl for the keys, a doorway on, and the warm lamp
    plane(0.9, 3.4, 0, up + 0.008, WALL_T + 2.2, mat("#7a2f2a", { rough: 1 }));
    box(1.0, 0.05, 0.36, hw / 2 - 0.22, up + 0.82, WALL_T + 2.4, mat("#5a3a24", { rough: 0.6 }));
    for (const dz of [-0.4, 0.4]) box(0.05, 0.8, 0.05, hw / 2 - 0.22, up + 0.4, WALL_T + 2.4 + dz, mat("#3b2616"));
    box(0.9, 2.1, 0.03, 0, up + 1.05, WALL_T + hd - 0.05, mat("#3a3530", { rough: 0.8 }));
    if (room.chandelier) box(0.5, 0.3, 0.5, 0, up + hh - 0.3, WALL_T + 2, mat("#fff3d6", { emissive: "#ffe0a0", emissiveIntensity: 1.1 }));
    const lamp = new T.PointLight("#ffdcae", 2.4 * o.lamps.intensity + 1.2, 7, 1.4); lamp.position.set(0, up + hh - 0.4, WALL_T + 1.8); G.add(lamp);
    box(0.8, 1.3, 9, -4.9, 0.65, -4, mat("#2f5d34", { rough: 1 })); box(0.8, 1.3, 9, 5.2, 0.65, -4, mat("#2f5d34", { rough: 1 }));
  }
  return { group: G, dispose() { for (const d of disp) d.dispose?.(); } };
}
