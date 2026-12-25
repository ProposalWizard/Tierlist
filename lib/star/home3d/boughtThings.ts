/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE THINGS YOU BOUGHT, AT HOME (25 Dec 2026): the shop sells one of each thing, and says what each one does
 * (lib/star/shopUses.ts), so what it says must be true. Bought speakers stand either side of the TV, the console
 * and the gaming PC sit under it, the tablet lies on the coffee table with its tactics board lit, and the painting
 * hangs on the wall in its gold frame. Each looks like its picture in the shop (tools/shop2d/render_from_3d/made.js).
 * The big TV, the watches, the cans and the cars are the rooms' own (livingRooms.ts, roomBuild.ts).
 *
 * Nothing you do not own is built. One draw for the solid parts, one for the lights, one each for the tablet's
 * screen, the frame and the picture.
 */
import { painter, type Ctx, type Painter } from "./roomBuild";

export const PAINTING = "/star/home3d/painting.webp";

/** The unit under the TV: its middle (on the floor), the way it faces, its top, and where each thing goes along it (m from its middle). */
export interface TvUnit {
  x: number; z: number; facing: number; top: number;
  /** Each speaker's distance from the middle (they stand on the floor, on their own stands). */
  speakers: number;
  console: { at: number; upright?: boolean };
  /** The gaming PC: on the unit, or on the floor beside it. */
  pc: { at: number; floor?: boolean };
}
/** The coffee table: its middle, its top, and the way to the sofa. */
export interface CoffeeTable { x: number; z: number; top: number; toSofa: number }

export function boughtThings(c: Ctx, tv: TvUnit, table: CoffeeTable) {
  const { k, env, stuff } = c;
  if (!(stuff.speakers || stuff.console || stuff.pc || stuff.tablet)) return;
  const P = painter(k, env), G = painter(k, env);
  if (stuff.speakers) for (const s of [-1, 1]) {
    P.at(...along(tv, s * tv.speakers), tv.facing);
    speaker(P);
    const [x, z] = along(tv, s * tv.speakers);
    c.solids.push([x - 0.14, x + 0.14, z - 0.14, z + 0.14]);
  }
  if (stuff.console) {
    P.at(...along(tv, tv.console.at), tv.facing, tv.top);
    consoleBox(P, !!tv.console.upright);
    P.at(...place(table, 0.3, 0.02), table.toSofa + 0.5, table.top);
    pad(P);
  }
  if (stuff.pc) {
    const [x, z] = along(tv, tv.pc.at), y = tv.pc.floor ? 0 : tv.top;
    P.at(x, z, tv.facing, y); G.at(x, z, tv.facing, y);
    gamingPc(P, G, tv.pc.at > 0 ? -1 : 1);
    if (tv.pc.floor) c.solids.push([x - 0.22, x + 0.22, z - 0.22, z + 0.22]);
    // its light on the wall behind it
    const [wx, wz] = place({ x, z, toSofa: tv.facing }, 0, -0.2);
    k.glow(k.glowT, "#7a6bff", 0.5, 0.95, 0.85, wx, y + 0.24, wz, 0, tv.facing);
  }
  if (stuff.tablet) tablet(c, P, table);
  P.done({ roughness: 0.5, metalness: 0.1 });
  const lit = G.done({ cast: false });
  if (lit) {
    lit.material.dispose();
    lit.material = new k.THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    lit.material.userData.keep = true; // freezeStatic drops vertex colours: never join it
    lit.receiveShadow = false;
  }
}

/** A point `lx` along the unit from its middle. */
const along = (u: TvUnit, lx: number): [number, number] => place({ x: u.x, z: u.z, toSofa: u.facing }, lx, 0);
/** A point in the frame of something that faces `toSofa`: `lx` to its side, `lz` towards what it faces. */
const place = (o: { x: number; z: number; toSofa: number }, lx: number, lz: number): [number, number] =>
  [o.x + lx * Math.cos(o.toSofa) + lz * Math.sin(o.toSofa), o.z - lx * Math.sin(o.toSofa) + lz * Math.cos(o.toSofa)];

const GREY = "#3b3e46", WHITE = "#f1f0eb", CONE = "#e3c65f";

/** A walnut speaker on a slim stand: a black front, two yellow cones. */
function speaker(P: Painter) {
  P.box(0.26, 0.02, 0.26, "#17181b", 0, 0.01, 0);
  P.box(0.05, 0.4, 0.05, "#1f2125", 0, 0.22, -0.02);
  P.box(0.2, 0.016, 0.22, "#17181b", 0, 0.428, 0);
  P.box(0.23, 0.36, 0.26, "#8a5638", 0, 0.616, 0);
  P.box(0.222, 0.352, 0.014, "#1c1d20", 0, 0.616, 0.132);
  for (const [y, r] of [[0.555, 0.078], [0.72, 0.031]] as const) {
    P.ring(r, r * 0.11, "#c9ccd2", 0, y, 0.141);
    P.cyl(r * 0.94, r * 0.94, 0.006, CONE, 0, y, 0.139, Math.PI / 2, 0, 0, 20);
    P.ball(r * 0.34, "#1b1c1f", 0, y, 0.139, 10);
  }
}

/** The games console: a white slab on a dark one, an orange line between. Lying flat, or standing at the end of the unit. */
function consoleBox(P: Painter, upright: boolean) {
  if (upright) {
    P.soft(0.032, 0.3, 0.23, 0.012, GREY, 0.02, 0.15, 0);
    P.box(0.005, 0.29, 0.232, "#f59e0b", 0.002, 0.15, 0.001);
    P.soft(0.036, 0.31, 0.24, 0.012, WHITE, -0.018, 0.155, 0);
    for (let i = 0; i < 6; i++) P.box(0.002, 0.004, 0.11, GREY, -0.0365, 0.19 + i * 0.016, -0.03);
    return;
  }
  P.soft(0.33, 0.034, 0.24, 0.012, GREY, 0, 0.017, 0);
  P.box(0.32, 0.005, 0.242, "#f59e0b", 0, 0.036, 0.001);
  P.soft(0.34, 0.036, 0.25, 0.012, WHITE, 0, 0.056, 0);
  for (let i = 0; i < 7; i++) P.box(0.12, 0.002, 0.004, GREY, 0.08, 0.0745, -0.08 + i * 0.015);
}

/** Its white pad. */
function pad(P: Painter) {
  P.soft(0.15, 0.032, 0.075, 0.014, WHITE, 0, 0.02, 0);
  for (const s of [-1, 1]) {
    P.soft(0.048, 0.032, 0.09, 0.015, WHITE, s * 0.062, 0.018, 0.042, 0, s * 0.32);
    P.cyl(0.013, 0.01, 0.018, GREY, s * 0.034, 0.042, 0.008, 0, 0, 0, 10);
  }
}

/** The gaming PC: a black case, three lit fans on its front, and a glass side towards the TV with more light inside. */
function gamingPc(P: Painter, G: Painter, side: 1 | -1) {
  const w = 0.2, h = 0.36, d = 0.36;
  P.soft(w, h, d, 0.012, "#17191e", 0, h / 2, 0);
  P.box(w - 0.02, h - 0.03, 0.004, "#0b0d11", 0, h / 2, d / 2 + 0.001);
  P.box(0.004, h - 0.05, d - 0.05, "#0b0d11", side * (w / 2 + 0.001), h / 2 + 0.01, 0);
  ["#49dcff", "#7d74ff", "#c95cff"].forEach((col, i) => {
    const y = 0.3 - i * 0.112;
    G.ring(0.044, 0.0055, col, 0, y, d / 2 + 0.006);
    P.cyl(0.036, 0.036, 0.004, "#2b2f38", 0, y, d / 2 + 0.004, Math.PI / 2, 0, 0, 14);
    P.ball(0.011, "#4a505c", 0, y, d / 2 + 0.004, 8);
  });
  const sx = side * (w / 2 + 0.006);
  G.ring(0.047, 0.0055, "#49dcff", sx, 0.265, -0.09, 0, Math.PI / 2);
  G.ring(0.03, 0.005, "#49dcff", sx, 0.265, 0.045, 0, Math.PI / 2);
  G.box(0.003, 0.02, 0.2, "#ff4fa3", sx, 0.165, 0.03);
  P.box(0.004, 0.07, d - 0.05, "#2a2d34", side * (w / 2 + 0.003), 0.075, 0);
}

/** The tablet, propped up a little towards the sofa: our tactics board on it, a pen beside it. */
function tablet(c: Ctx, P: Painter, t: CoffeeTable) {
  const { k } = c;
  const { THREE } = k;
  const at = place(t, -0.12, 0), tilt = -Math.PI / 2 + 0.55, y = 0.058;
  P.at(at[0], at[1], t.toSofa, t.top);
  P.box(0.3, 0.21, 0.009, "#b9bec6", 0, y, 0, tilt);
  P.box(0.3, 0.006, 0.09, "#4a4f59", 0, 0.004, -0.045);
  P.cyl(0.005, 0.005, 0.16, "#f4f4f4", 0.19, 0.006, 0.02, Math.PI / 2, 0.25, 0, 8);
  const can = document.createElement("canvas"); can.width = 256; can.height = 176;
  const g = can.getContext("2d")!;
  g.fillStyle = "#0f1a2b"; g.fillRect(0, 0, 256, 176);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#2a9350" : "#2f9f57"; g.fillRect(6 + i * 30.5, 22, 30.6, 148); }
  g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 2;
  g.strokeRect(12, 28, 232, 136); g.beginPath(); g.moveTo(128, 28); g.lineTo(128, 164); g.stroke();
  g.beginPath(); g.arc(128, 96, 20, 0, 7); g.stroke();
  g.strokeRect(12, 62, 32, 68); g.strokeRect(212, 62, 32, 68);
  g.fillStyle = "#fff"; g.font = "bold 11px sans-serif"; g.fillText("TACTICS", 10, 15);
  const dot = (x: number, yy: number, col: string) => { g.fillStyle = "#fff"; g.beginPath(); g.arc(x, yy, 6.5, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x, yy, 5, 0, 7); g.fill(); };
  for (const [x, yy] of [[24, 96], [58, 52], [54, 82], [54, 112], [60, 142], [98, 66], [94, 98], [104, 126], [142, 80]]) dot(x, yy, "#e2333a");
  for (const [x, yy] of [[232, 96], [196, 60], [200, 96], [194, 132], [164, 62], [168, 112]]) dot(x, yy, "#2b67e0");
  g.strokeStyle = "#ffe04a"; g.lineWidth = 3; g.beginPath(); g.moveTo(150, 82); g.quadraticCurveTo(178, 92, 206, 76); g.stroke();
  g.fillStyle = "#ffe04a"; g.beginPath(); g.moveTo(214, 72); g.lineTo(201, 71); g.lineTo(208, 83); g.fill();
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.284, 0.194), new THREE.MeshBasicMaterial({ map: k.tex(can), toneMapped: false }));
  const n = 0.006; // just proud of the glass, along its own face
  const [sx, sz] = place(t, -0.12, n * Math.sin(0.55));
  scr.position.set(sx, t.top + y + n * Math.cos(0.55), sz);
  scr.rotation.set(tilt, t.toSofa, 0, "YXZ");
  k.add(scr);
  c.keep.add(scr);
}

/** The painting you bought, in its gold frame: the picture is the shop's own. `w` × `h` is the picture. */
export function boughtPainting(c: Ctx, x: number, y: number, z: number, ry: number, w: number, h: number) {
  const { k, env } = c;
  const { THREE } = k;
  const F = painter(k, env);
  F.at(x, z, ry, y);
  const b = 0.075, gold = "#c2922f", light = "#efcf6d", deep = "#8c6419";
  F.box(w + 0.02, h + 0.02, 0.02, "#3a2c14", 0, 0, 0.012);
  for (const s of [-1, 1]) {
    F.box(w + b * 2, b, 0.05, gold, 0, s * (h / 2 + b / 2), 0.03); F.box(b, h, 0.05, gold, s * (w / 2 + b / 2), 0, 0.03);
    F.box(w + b * 1.7, 0.014, 0.064, light, 0, s * (h / 2 + b * 0.8), 0.034); F.box(0.014, h + b * 1.7, 0.064, light, s * (w / 2 + b * 0.8), 0, 0.034);
    F.box(w + 0.026, 0.013, 0.06, light, 0, s * (h / 2 + 0.006), 0.033); F.box(0.013, h + 0.026, 0.06, light, s * (w / 2 + 0.006), 0, 0.033);
    F.box(w + b * 0.9, 0.01, 0.056, deep, 0, s * (h / 2 + b * 0.45), 0.032); F.box(0.01, h + b * 0.9, 0.056, deep, s * (w / 2 + b * 0.45), 0, 0.032);
    for (const t of [-1, 1]) F.ball(0.034, light, s * (w / 2 + b * 0.55), t * (h / 2 + b * 0.55), 0.052, 10);
  }
  F.done({ roughness: 0.38, metalness: 0.45 });
  const can = document.createElement("canvas"); can.width = 384; can.height = 512;
  const g = can.getContext("2d")!;
  g.fillStyle = "#b86a45"; g.fillRect(0, 0, 384, 512);
  const t = k.tex(can);
  const im = new Image();
  im.onload = () => { if (!c.alive()) return; g.drawImage(im, 0, 0, 384, 512); t.needsUpdate = true; };
  im.src = PAINTING;
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), k.mat("#ffffff", { map: t, roughness: 0.8 }));
  pic.position.set(x + Math.sin(ry) * 0.026, y, z + Math.cos(ry) * 0.026);
  pic.rotation.y = ry;
  k.add(pic);
  c.keep.add(pic);
  // a picture light over it
  k.glow(k.glowT, "#ffe0a8", 0.2, w * 1.7, h * 1.35, x + Math.sin(ry) * 0.07, y + 0.12, z + Math.cos(ry) * 0.07, 0, ry);
}
