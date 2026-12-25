/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * KINGSMOOR CITY'S TRAINING GROUND, and THE FAR CAR PARK of its ground (story mode, 25 Dec 2026). Their data is in
 * presets/storyLocationsOut.ts TRAINING and PARK.
 *
 * Training ground (overcast, day, golden-hour). Options and switches: players (6; 0 when everyone has gone in, and in the
 * evening), van (2: in the chairman's space; 1 over the road with Dad in it; 0 not here), car (1; Len's, behind the goal),
 * alarm (0; it flashes), stuck (0; a ball in the top corner), goal (0; 1 it has moved back a yard), cones (1), lit (1; the
 * changing rooms' windows).
 *
 * Car park (street-night). Options and switches: van (1; its driver's seat is free for Dad), inside (1; its cab light and
 * the radio), window (1; wound down), car (1; the very clean one and the man in it), lamps (0.5; its lamps), flood (1; the
 * lights over the stand), food (1; the burger van), fans (1; the last ones going home). Call: horn.
 *
 * goalFrame, cone, wallMan, standBack and floodTower are plain functions: anybody's pitch can have them.
 */
import { SKIES, Signs, mirrorCloud, mirrorRoofs, mirrorTrees, out, passers, smear, type Sheet, type Stage } from "./storyOutStage";
import { Town, flats, gasholder, streetLamp, wheelieBin, type Panes } from "./storyOutTown";
import { clubBadge, dadsVan, oldHatch, parkedCar, silverSaloon } from "./storyVehicles";
import { Bag, Decals, Greens, Limbs, Loop, bodyRings, cv, footballer, grassTile, groundMat, hardTile, maskCanvas, mixHex, mudTile, panorama, patch, rand, tex, tone, type P3, type Paint, type Put } from "./storyOutKit";
import { chainCanvas, chainFence } from "./storyOutCage";
import { PARK, TRAINING } from "./presets/storyLocationsOut";

const D2R = Math.PI / 180, AMBER = "#e8a020", INK = "#17181b";

// ═════════════════════════════════ things on a pitch ═════════════════════════════════

/** One tile of goal net: 0.96 m across and up, eight squares. */
export const NET_TILE = 0.96;
export function netCanvas(color = "#f0efe8"): HTMLCanvasElement {
  const [c, g] = cv(256, 256); for (const [w, col, d] of [[3.6, "rgba(40,46,44,0.4)", 1.2], [2.5, color, 0]] as [number, string, number][]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 8; i++) { g.moveTo(i * 32 + d, 0); g.lineTo(i * 32 + d, 256); g.moveTo(0, i * 32 + d); g.lineTo(256, i * 32 + d); } g.stroke(); }
  g.fillStyle = color; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) g.fillRect(i * 32 - 2.4, j * 32 - 2.4, 4.8, 4.8); return c;
}
/** A full-size goal (7.32 x 2.44) that can be wheeled about: its line on x 0, open towards +x, its net behind. */
export function goalFrame(T: any, b: Bag, net: Bag, o: { deep?: number; sag?: number } = {}) {
  const W = 7.32 / 2, H = 2.44, D = o.deep ?? 1.75, white: Paint = (_x, y) => (y > 0.16 ? "#f1efe7" : "#8f8672"), q = NET_TILE, t = (m: number) => m / q, sag = o.sag ?? 0.16;
  for (const s of [-1, 1]) { const z = s * (W + 0.06); b.add(new T.CylinderGeometry(0.06, 0.06, H + 0.06, 10), (x, y, zz, nx, ny, nz) => (white as any)(x, y + H / 2, zz, nx, ny, nz), { at: [0, H / 2, z] }, { shade: [0.75, 1] }); b.rod([0, H, z], [-0.8, H, z], 0.026, "#d5d2c6", 6); b.rod([-0.8, H, z], [-D, 0.06, z], 0.026, "#b9b5a8", 6); b.rod([0, 0.06, z], [-D, 0.06, z], 0.03, "#a19c8c", 6); b.cyl(0.13, 0.13, 0.05, -D * 0.6, 0.13, z + s * 0.08, "#26282b", 12, { rot: [Math.PI / 2, 0, 0] }); }
  b.rod([0, H + 0.03, -W - 0.12], [0, H + 0.03, W + 0.12], 0.06, "#f6f4ec", 10); b.rod([-D, 0.06, -W], [-D, 0.06, W], 0.03, "#a19c8c", 6); b.rod([-0.8, H, -W], [-0.8, H, W], 0.02, "#c9c6ba", 5);
  // the net: its roof, its back with a belly in it, its two sides
  const n = 6; for (let i = 0; i < n; i++) { const z0 = -W + (i / n) * 2 * W, z1 = -W + ((i + 1) / n) * 2 * W, dip = (z: number) => sag * (1 - (z / W) ** 2); net.quad([0, H - 0.02, z0], [0, H - 0.02, z1], [-0.8, H - 0.04 - dip(z1) * 0.5, z1], [-0.8, H - 0.04 - dip(z0) * 0.5, z0], "#ffffff", { cell: [t(z0), 0, t(z1), t(0.8)] }); net.quad([-0.8, H - 0.04 - dip(z0) * 0.5, z0], [-0.8, H - 0.04 - dip(z1) * 0.5, z1], [-D - dip(z1), 0.06, z1], [-D - dip(z0), 0.06, z0], "#ffffff", { cell: [t(z0), t(0.8), t(z1), t(3.35)] }); }
  for (const s of [-1, 1]) net.quad([0, 0.06, s * W], [-D, 0.06, s * W], [-0.8, H - 0.02, s * W], [0, H - 0.02, s * W], "#ffffff", { cell: [0, 0, t(D), t(H)] });
}
/** A training cone (tall), or with h under 0.1 a flat marker; `tip` radians knocks it over. */
export function cone(b: Bag, x: number, z: number, color = "#d9622b", o: { h?: number; tip?: number; yaw?: number } = {}) {
  const h = o.h ?? 0.3, tip = o.tip ?? 0; if (h < 0.1) { b.cyl(0.045, 0.1, h, x, h / 2, z, color, 10, { shade: [0.7, 1.05] }); return; }
  b.in({ at: [x, tip ? 0.09 : 0, z], rot: [0, o.yaw ?? 0, tip] }, () => { b.cyl(0.025, h * 0.35, h, 0, h / 2 + 0.015, 0, (_x, y) => (y > h * 0.4 && y < h * 0.68 ? "#e6e2d8" : color), 10); b.box(h * 0.9, 0.025, h * 0.9, 0, 0.013, 0, tone(color, -0.2)); });
}
/** A plastic man for a free-kick wall, 1.8 m, on a spike. */
export function wallMan(T: any, b: Bag, put: Put, color: string) {
  b.in(put, () => { b.rod([0, 0, 0], [0, 0.32, 0], 0.02, "#2b2e31", 6); const s: [number, number, number][] = [[0.3, 0.13, 0.055], [0.5, 0.15, 0.06], [0.95, 0.17, 0.07], [1.25, 0.225, 0.08], [1.42, 0.22, 0.075], [1.5, 0.09, 0.06], [1.56, 0.085, 0.06], [1.66, 0.105, 0.07], [1.76, 0.085, 0.06], [1.81, 0.03, 0.03]]; b.add(bodyRings(T, s, 10), (_x, y) => (y > 1.52 ? tone(color, 0.14) : y < 0.94 ? tone(color, -0.32) : color), {}, { shade: [0.75, 1.05] }); b.box(0.2, 0.26, 0.01, 0, 1.16, 0.078, tone(color, 0.55)); });
}
/** Balls on the ground (or in a sack): the old black and white sort. */
const ballPaint: Paint = (_x, _y, _z, nx, ny, nz) => (Math.sin(nx * 7) * Math.sin(ny * 7 + 1) * Math.sin(nz * 7) > 0.22 ? "#30343a" : "#e4e2da");

/**
 * The back of a stand, seen from outside the ground: w wide about x, the wall on z 0 facing +z, a roof that climbs away
 * over the pitch. `slot`: the light group of the gap under its roof (the pitch's lights come through it).
 */
export function standBack(b: Bag, put: Put, w: number, h: number, o: { wall?: string; sheet?: string; roof?: string; slot?: number; ribs?: number; low?: number } = {}) {
  const low = o.low ?? 3.2, sheet = o.sheet ?? "#3a4046", wall = o.wall ?? "#5d4a42", deep = 14;
  b.in(put, () => {
    b.box(w, low, 0.4, 0, low / 2, -0.2, wall, { shade: [0.7, 1] }); b.box(w, h - low, 0.22, 0, (h + low) / 2, -0.16, sheet, { shade: [0.78, 1] }); const n = Math.round(w / (o.ribs ?? 1.6)); for (let i = 0; i <= n; i++) b.box(0.09, h - low, 0.1, -w / 2 + (i / n) * w, (h + low) / 2, 0, tone(sheet, i % 5 === 0 ? 0.12 : -0.14));
    b.box(w, 0.2, 0.34, 0, low + 0.05, 0.02, tone(sheet, 0.18)); if (o.slot) b.quad([-w / 2, h, -0.3], [w / 2, h, -0.3], [w / 2, h + 0.62, -0.3], [-w / 2, h + 0.62, -0.3], "#e9f2ff", { lit: o.slot }); for (let i = 0; i <= Math.round(w / 6); i++) b.box(0.22, 0.75, 0.3, -w / 2 + i * 6, h + 0.32, -0.1, tone(sheet, -0.2));
    const r = o.roof ?? "#2b3036"; b.quad([-w / 2 - 0.6, h + 0.62, 0.9], [w / 2 + 0.6, h + 0.62, 0.9], [w / 2 + 0.6, h + 3.4, -deep], [-w / 2 - 0.6, h + 3.4, -deep], r); b.box(w + 1.2, 0.34, 0.16, 0, h + 0.72, 0.95, tone(r, 0.22)); for (const s of [-1, 1]) b.quad([s * w / 2, 0, -0.2], [s * w / 2, 0, -deep * 0.8], [s * w / 2, h + 2.6, -deep * 0.8], [s * w / 2, h, -0.2], tone(sheet, -0.12));
    for (const s of [-1, 1]) b.quad([s * w / 2, 0, -deep * 0.8], [s * w / 2, 0, -0.2], [s * w / 2, h, -0.2], [s * w / 2, h + 2.6, -deep * 0.8], tone(sheet, -0.12));
  });
}
/** A floodlight: a lattice mast and a bank of lamps that look the way `yaw` points. Gives the middle of the bank. */
export function floodTower(b: Bag, x: number, z: number, h: number, yaw: number, color: string, o: { lit?: number; rows?: number; cols?: number } = {}): P3 {
  const rows = o.rows ?? 4, cols = o.cols ?? 6, bw = cols * 0.62, bh = rows * 0.56;
  b.in({ at: [x, 0, z], rot: [0, yaw, 0] }, () => {
    const a = (y: number) => 0.95 - 0.55 * (y / h), n = 7; for (let i = 0; i < n; i++) { const y0 = (i / n) * h, y1 = ((i + 1) / n) * h, p = a(y0), q = a(y1); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.rod([sx * p, y0, sz * p], [sx * q, y1, sz * q], 0.075, color, 4); for (const s of [1, -1]) { b.rod([-p, y0, s * p], [q, y1, s * q], 0.045, color, 3); b.rod([p, y0, s * p], [-q, y1, s * q], 0.045, color, 3); } }
    b.box(bw + 0.3, bh + 0.3, 0.22, 0, h + bh / 2, 0.1, tone(color, -0.2)); b.box(bw + 0.8, 0.1, 0.9, 0, h - 0.08, -0.15, tone(color, -0.1));
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) b.box(0.44, 0.4, 0.14, (i - (cols - 1) / 2) * 0.62, h + 0.32 + j * 0.56, 0.26, "#eef4ff", { lit: o.lit ?? 0 });
  });
  return [x, h + bh / 2, z];
}

/** Soft shadows under people who move: one draw for all of them. */
function shades(S: Stage, n: number, color = "#1a1611", opacity = 0.5) {
  const { T } = S, [c, g] = cv(64, 64), l = g.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, "rgba(255,255,255,1)"); l.addColorStop(0.45, "rgba(255,255,255,0.72)"); l.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = l; g.fillRect(0, 0, 64, 64);
  const m = S.add(new T.InstancedMesh(S.keep(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), S.keep(new T.MeshBasicMaterial({ map: S.keep(tex(T, c)), transparent: true, depthWrite: false, color, opacity })), n)); m.renderOrder = 2; m.frustumCulled = false; m.userData.cameraPass = true; S.keep({ dispose: () => m.dispose() });
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), hide = new T.Matrix4().makeScale(0, 0, 0);
  return { set: (i: number, x: number, z: number, w: number, on = true) => { m.setMatrixAt(i, on ? M4.compose(new T.Vector3(x, 0.021, z), Q, new T.Vector3(w, 1, w)) : hide); m.instanceMatrix.needsUpdate = true; } };
}

// ═════════════════════════════════ THE TRAINING GROUND ═════════════════════════════════

export function buildTraining(S: Stage) {
  const { T, kit } = S, D = TRAINING, gold = S.mood === "golden-hour", cold = S.mood === "clear-cold", day = S.mood === "day" || cold, dull = !gold && S.mood !== "day", r = rand(29), CABIN = 1, ALARM = 2, HOUSE = 3, pick = <X,>(o: X, d: X, g: X) => (gold ? g : day ? d : o);
  const panes: Panes = pick<Panes>({ low: "#3f4c57", high: "#a9b7bd", room: "#ffd79a", net: "#c9cdc8" }, { low: "#4a6276", high: "#bfd6e4", room: "#ffd79a", net: "#dfe3df" }, { low: "#5a4a50", high: "#ffc98c", room: "#ffd79a", net: "#e3cdb0" });
  const town = new Town(T, kit, panes), P = town.paint, marks = new Decals(T), signs = new Signs(T, 512), green = new Greens(T, kit, 0.45), mesh = new Bag(T), far = new Bag(T), leaf = pick("#e4eae0", "#ffffff", "#ffffff");
  S.sky(pick(SKIES.overcast, cold ? SKIES["clear-cold"] : SKIES.day, SKIES["golden-hour"]));

  // ── the ground: grass, the mud people have made of it, the cinder path, the yard, the road ──
  const rect: [number, number, number, number] = [-30, -27, 54, 54], gA = D.goal, gB = D.other;
  const mask = maskCanvas(rect, 512, 512, {
    b(g, X, Z, M) {
      const spot = (x: number, z: number, a: number, b: number, v: number, core = 0.35, turn = 0) => patch(g, X(x), Z(z), a * M, b * M, v, core, turn);
      spot(gA.x + 1.6, gA.z, 3.6, 5.4, 1, 0.45); spot(gB.x - 1.6, gB.z, 3.6, 5.4, 1, 0.45); spot(gA.x + 6, gA.z + 0.4, 4.6, 3.2, 0.75); spot(1, gA.z - 1, 4.8, 4.2, 0.8); spot(-4.6, -0.2, 2.2, 1.4, 0.8, 0.4); spot(-3.2, 1.0, 7, 0.8, 0.75); spot(3.6, 1.35, 2.6, 0.85, 0.9, 0.5); spot(0.7, 1.7, 1.6, 0.7, 0.85); spot(7.6, 1.5, 3.4, 0.7, 0.6); spot(-9, -12, 7, 5, 0.4); spot(4, -13, 7, 4, 0.45); for (let i = 0; i < 22; i++) spot(-10 + r() * 23, -20 + r() * 20, 1 + r() * 2.4, 0.8 + r() * 1.6, 0.25 + r() * 0.4);
    },
    water(g, X, Z, M) {
      const k = pick(0.95, 0.72, 0.84), pool = (x: number, z: number, a: number, b: number, v = k, turn = 0) => patch(g, X(x), Z(z), a * M * 1.4, b * M * 1.4, v, 0.45, turn);
      pool(4.35, 3.0, 1.1, 0.4, k, 0.06); pool(2.6, 2.75, 0.55, 0.24, k * 0.97); pool(1.1, 3.1, 0.95, 0.3); pool(-1.6, 2.7, 1.5, 0.34, k, -0.05); pool(-5.2, 2.95, 1.7, 0.32); pool(5.9, 2.5, 0.4, 0.2, k * 0.95); pool(-8.8, 2.7, 1.2, 0.4);
      pool(gA.x + 1.5, gA.z + 0.5, 1.4, 1.7); pool(-6.2, -1.4, 1.5, 0.6, k, 0.2); pool(-2.2, 0.35, 1.2, 0.34, k, 0.1); pool(-8.6, -6.6, 1.8, 0.8); pool(gB.x - 1.4, gB.z, 1.4, 1.9); pool(8, -5, 1.9, 0.9);
      // the yard and the drive, the gate where the wheels go, the gutters
      pool(-15.8, -0.6, 1.3, 1.8); pool(-17, 5.6, 1.8, 0.8); pool(-14.4, -6.4, 0.9, 1.5); pool(-9.8, 6.4, 2.4, 0.6); pool(-3.0, 8.0, 0.9, 1.3); pool(1.4, 6.2, 2.0, 0.6); pool(-3.6, 12.6, 1.5, 0.55, k, 0.1); pool(-2.4, 14.1, 1.1, 0.4); for (let x = -26; x < 22; x += 5) { pool(x + r() * 3, D.kerb + 0.35, 1.7 + r(), 0.2); pool(x + r() * 3, D.far - 0.35, 1.7 + r(), 0.2); }
    },
    c(g, X, Z) { g.fillStyle = "#fff"; const f = (x0: number, z0: number, x1: number, z1: number) => g.fillRect(X(x0), Z(z0), X(x1) - X(x0), Z(z1) - Z(z0)); f(-60, 2.28, 60, 60); f(-23.6, -11.5, -13.5, 3); },
  });
  const env = panorama(pick<[number, string][]>([[0, "#cbd4d3"], [0.3, "#aab6bb"], [0.6, "#93a3ae"], [1, "#7d909d"]], [[0, "#dfecf0"], [0.35, "#a4c8e2"], [1, "#4b83bd"]], [[0, "#ffd597"], [0.28, "#e6a98a"], [0.55, "#b5909c"], [1, "#5b78a6"]]), (g, X, Y) => {
    const q: Sheet = { g, X, Y }, brick = pick("#7d5a50", "#8d5c4a", "#87503f"); mirrorCloud(q, r, pick("116,130,140", "214,226,236", "150,104,104"), pick("206,214,214", "255,255,255", "255,196,138")); mirrorRoofs(q, 168, 206, brick, 0.62); mirrorRoofs(q, 30, 118, brick, 0.6); mirrorTrees(q, r, 214, 380, pick("#5b6358", "#5f6c4c", "#54483c")); smear(q, 0.7, ({ g: h }) => { h.fillStyle = pick("#8f9a98", "#a9b0a8", "#a89074"); h.fillRect(X(178), Y(0.15), 26, 40); });
  });
  const ground = groundMat(T, kit, { rect, mask, a: grassTile(3, pick("#53643c", "#5f7a3c", "#5a7439"), pick({ sat: 0.78, light: 0.9, hue: 0 }, { sat: 0.95, light: 1, hue: 6 }, { sat: 0.95, hue: 22, light: 0.94 })), b: mudTile(9, pick("#56463a", "#6a5039", "#66492f")), c: hardTile(pick("#5a5a59", "#77736c", "#6e645c"), { cracks: 3, stains: 34, grit: 1.3, seed: 6 }), scale: [0.46, 0.3, 0.27], env, mirror: S.mirror, silt: { color: pick("#4f473c", "#5e4d3b", "#5b4530"), k: 0.7 }, rain: 0, wet: pick(0.55, 0.22, 0.3), ragged: 0.4, lamps: 2, pale: cold ? "#c3cfd4" : undefined });
  S.ground(ground, -150, -110, 90, 90); S.onTime((t) => { ground.u.uT.value = t; });

  // ── the pitch ──
  const chalk = pick("#dfe3dc", "#f2f1ea", "#f2e6cf"), ln = (x0: number, z0: number, x1: number, z1: number, k = 0.72) => marks.line("chalk", x0, z0, x1, z1, 0.11, chalk, k), T0 = 1.75;
  ln(gA.x, T0, gB.x, T0, 0.8); ln(gA.x, T0, gA.x, -22); ln(gB.x, T0, gB.x, -22); ln(gA.x, -22, gB.x, -22, 0.6); ln(1, T0, 1, -22, 0.6); for (const [g, s] of [[gA, 1], [gB, -1]] as [typeof gA, number][]) { ln(g.x + s * 5.5, g.z + 9.2 - 5.4, g.x + s * 5.5, g.z - 9.2 + 0.2, 0.6); ln(g.x, g.z - 9, g.x + s * 5.5, g.z - 9, 0.6); }
  const fA = new Bag(T), nA = new Bag(T), fB = P, nB = new Bag(T); goalFrame(T, fA, nA); fB.in({ at: [gB.x, 0, gB.z], rot: [0, Math.PI, 0] }, () => nB.in({ at: [gB.x, 0, gB.z], rot: [0, Math.PI, 0] }, () => goalFrame(T, fB, nB, { sag: 0.3 })));
  // a ball in the top corner, where nobody can get at it
  const netC = netCanvas(pick("#dfe2dc", "#f4f3ec", "#f4e6cc")), gm = [S.bag(fA, { name: "the goal" }), S.wire(nA, netC, { order: 1 })]; S.wire(nB, netC, { order: 1 }); const stuck = new Bag(T); stuck.ball(0.11, -0.13, 2.27, 3.5, ballPaint, 12); const sm = S.bag(stuck, { name: "the ball in the corner" }); gm.push(sm);
  S.switch("goal", 0, (k) => gm.forEach((m) => m.position.set(gA.x - 0.9 * k, 0, gA.z))); S.switch("stuck", 0, (k) => { sm.visible = k > 0.5; }); for (const s of [-1, 1]) { marks.floor("blob", gA.x - 0.7, gA.z + s * 3.7, 2.2, 0.7, "#1c1712", 0.5); marks.floor("blob", gB.x + 0.7, gB.z + s * 3.7, 2.2, 0.7, "#1c1712", 0.5); }
  // cones for a slalom, flat markers for a square, three plastic men, a ladder, balls and their sack
  const kit1 = new Bag(T), dots: [number, number][] = []; const put = (x: number, z: number, c: string, h: number, o = {}) => { cone(kit1, x, z, c, { h, yaw: r() * 6, ...o }); dots.push([x, z]); };
  for (let i = 0; i < 7; i++) put(-1.5 - i * 1.25, 0.75 + (i % 2) * 0.55 - i * 0.1, "#d9622b", 0.3, i === 4 ? { tip: 1.45 } : {}); for (const [x, z] of [[-0.8, -1.0], [-0.6, -3.9], [-3.9, -3.7], [2.6, 0.55], [4.9, 0.2], [2.3, -1.9], [5.2, -2.1]] as [number, number][]) put(x, z, "#e3c22e", 0.055);
  const cm = S.bag(kit1, { name: "cones" }); const cd = new Decals(T); dots.forEach(([x, z]) => cd.floor("blob", x, z, 0.46, 0.46, "#1c1712", 0.5)); const cdm = cd.mesh(); S.add(cdm); S.keep(cd); S.switch("cones", 1, (k) => { cm.visible = cdm.visible = k > 0.5; });
  for (let i = 0; i < 3; i++) { const x = -6.6 - i * 0.12, z = -3.7 - i * 0.72; wallMan(T, P, { at: [x, 0, z], rot: [0.02 * (i - 1), 1.3 + i * 0.05, i === 1 ? 0.05 : -0.02] }, i === 1 ? "#c98a1c" : "#2f5b8c"); marks.floor("blob", x, z, 0.6, 0.5, "#1c1712", 0.55); }
  for (let i = 0; i < 9; i++) marks.line("paint", -3.6 - i * 0.42, -2.0, -3.6 - i * 0.42, -2.46, 0.05, "#e3c22e", 0.85); for (const z of [-2.0, -2.46]) marks.line("paint", -3.5, z, -7.1, z, 0.04, "#22252a", 0.8);
  // a net of balls, tied at the top
  P.in({ at: [-0.35, 0, -0.55], rot: [0, 0.4, 0] }, () => { const B: [number, number, number][] = []; for (let i = 0; i < 6; i++) B.push([Math.cos(i * 1.047) * 0.235, 0.11, Math.sin(i * 1.047) * 0.235]); B.push([0, 0.12, 0]); for (let i = 0; i < 4; i++) B.push([Math.cos(i * 1.571 + 0.4) * 0.15, 0.29, Math.sin(i * 1.571 + 0.4) * 0.15]); B.push([0.02, 0.45, 0]); for (const [x, y, z] of B) P.ball(0.11, x, y, z, ballPaint, 9); for (let i = 0; i < 9; i++) { const a = i * 0.698, c = Math.cos(a), q = Math.sin(a); P.rod([c * 0.35, 0.06, q * 0.35], [c * 0.28, 0.33, q * 0.28], 0.008, "#2b4f86", 3); P.rod([c * 0.28, 0.33, q * 0.28], [0, 0.66, 0], 0.008, "#2b4f86", 3); } P.rod([0, 0.62, 0], [0.12, 0.8, 0.05], 0.022, "#2b4f86", 5); }); marks.floor("blob", -0.35, -0.55, 1.2, 1.1, "#14110d", 0.6);
  for (const [x, z] of [[0.35, -0.15], [-1.15, -0.95], [-0.05, -1.35], [4.75, 1.15], [-9.4, -0.6], [-10.3, -3.4], [8.1, -1.6], [-2.6, -6.4]] as [number, number][]) { P.ball(0.11, x, 0.11, z, ballPaint, x < -2 || x > 8 ? 8 : 11); marks.floor("blob", x, z, 0.36, 0.34, "#14110d", 0.6); }

  // ── the rail, and what is hung on it ──
  const rl = D.rail, steel = pick("#cfcfc6", "#e4e2d8", "#e6d3b4"), run = (a: number, b: number) => { const n = Math.max(1, Math.round((b - a) / 2.2)); for (const y of [rl.h, 0.55]) P.rod([a, y, rl.z], [b, y, rl.z], y > 1 ? 0.034 : 0.026, steel, 8, { shade: [0.72, 1.05] }); for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; P.rod([x, 0, rl.z], [x, rl.h, rl.z], 0.032, tone(steel, -0.06), 7); P.cyl(0.043, 0.043, 0.08, x, rl.h - 0.02, rl.z, "#8d5a3a", 8); P.cyl(0.04, 0.045, 0.1, x, 0.05, rl.z, "#6e4a34", 7); marks.floor("blob", x, rl.z, 0.42, 0.42, "#15120f", 0.5); } };
  run(rl.x0, rl.gap[0]); run(rl.gap[1], rl.x1);
  const bib = (x: number, w: number, c: string, long: number, tilt = 0) => P.in({ at: [x, rl.h + 0.03, rl.z], rot: [0, 0, tilt] }, () => { P.cbox(w, 0.05, 0.1, 0.02, 0, 0.012, 0, c); P.quad([-w / 2, -long, -0.055], [-w * 0.52, 0.02, -0.05], [w * 0.5, 0.02, -0.05], [w * 0.46, -long * 0.94, -0.06], c, { shade: [0.72, 1] }); P.quad([w * 0.46, -long * 0.7, 0.06], [w * 0.5, 0.02, 0.05], [-w * 0.52, 0.02, 0.05], [-w / 2, -long * 0.76, 0.055], tone(c, -0.12), { shade: [0.72, 1] }); });
  bib(5.15, 0.44, AMBER, 0.56, 0.02); bib(4.62, 0.4, AMBER, 0.5, -0.03); bib(4.05, 0.56, "#23262c", 0.66, 0.02); bib(-4.4, 0.44, AMBER, 0.55);
  P.in({ at: [5.75, 0, 3.32], rot: [0, 0.2, 0] }, () => { P.box(0.4, 0.2, 0.3, 0, 0.1, 0, "#3a6f8f", { shade: [0.7, 1] }); for (let i = 0; i < 6; i++) { const x = -0.13 + (i % 3) * 0.13, z = -0.07 + Math.floor(i / 3) * 0.14; P.cyl(0.033, 0.036, 0.22, x, 0.24, z, "#dfe5e4", 8); P.cyl(0.014, 0.02, 0.04, x, 0.37, z, "#c8402f", 6); } }); marks.floor("blob", 5.75, 3.32, 0.8, 0.6, "#14110d", 0.6);

  // ── the changing rooms, the yard, the chairman's space ──
  const C = D.cabin, L = C.z1 - C.z0, cw = pick("#a9b0ae", "#bcc1bb", "#c4b39a");
  const cabS = signs.cell(230, 40, (g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h); g.fillStyle = AMBER; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 24px Arial, sans-serif"; g.fillText("CHANGING ROOMS", w / 2, h / 2 + 1, w - 14); }), badge = signs.cell(76, 76, (g, w, h) => { g.fillStyle = "#e9e6da"; g.fillRect(0, 0, w, h); clubBadge(g, w / 2, h / 2, 32, AMBER, INK); }), boots = signs.cell(76, 40, (g, w, h) => { g.fillStyle = "#e9e6da"; g.fillRect(0, 0, w, h); g.fillStyle = "#a02a20"; g.textAlign = "center"; g.font = "900 17px Arial, sans-serif"; g.fillText("BOOTS", w / 2, 18); g.fillText("OFF", w / 2, 35); });
  P.in({ at: [C.x, 0, C.z1], rot: [0, Math.PI / 2, 0] }, () => {
    P.box(L, 2.5, 2.9, L / 2, 1.6, -1.45, cw, { shade: [0.78, 1.02] }); P.box(L + 0.2, 0.12, 3.1, L / 2, 2.9, -1.45, "#6d7371"); P.box(L + 0.01, 0.3, 2.92, L / 2, 0.62, -1.45, "#c58a22"); for (let i = 0; i <= 6; i++) P.box(0.05, 2.5, 0.03, (i / 6) * L, 1.6, 0.01, tone(cw, -0.1)); for (let i = 0; i < 6; i++) P.box(0.3, 0.36, 0.3, 0.5 + i * (L - 1) / 5, 0.18, -0.3, "#6f6a62");
    const win = (x: number, w: number) => { P.box(w + 0.14, 1.04, 0.05, x + w / 2, 1.88, 0.02, "#e6e4db"); P.quad([x, 1.41, 0.052], [x + w, 1.41, 0.052], [x + w, 2.35, 0.052], [x, 2.35, 0.052], (_x, y) => mixHex("#d99a4c", "#ffe6b4", Math.max(0, Math.min(1, (y - 1.41) / 0.9))), { lit: CABIN }); P.box(0.05, 0.94, 0.03, x + w / 2, 1.88, 0.06, "#e6e4db"); P.box(w * 0.3, 0.4, 0.01, x + w * 0.22, 1.62, 0.056, "#6b5236", { lit: CABIN }); };
    win(0.7, 1.5); win(2.8, 1.5); win(7.0, 1.3); P.box(0.98, 2.1, 0.06, 5.55, 1.42, 0.02, "#e6e4db"); P.box(0.84, 1.98, 0.04, 5.55, 1.4, 0.04, "#33424c"); P.box(0.3, 0.5, 0.02, 5.55, 1.95, 0.065, "#ffe2a8", { lit: CABIN }); for (let i = 0; i < 2; i++) P.box(1.2, 0.18, 0.34, 5.55, 0.27 - i * 0.18 + 0.0, 0.2 + i * 0.32, "#7d7a72"); P.rod([4.95, 0.3, 0.6], [4.95, 1.25, 0.2], 0.025, "#8d9298", 6);
    for (let i = 0; i < 7; i++) for (const s of [0, 1]) P.box(0.085, 0.1, 0.25, 6.45 + i * 0.3 + s * 0.11, 0.05, 0.28 + (i % 3) * 0.04, i % 3 ? "#1d1e21" : "#d8d5cb", { rot: [0, (i % 4) * 0.12 - 0.15, 0] }); P.cbox(1.7, 0.06, 0.36, 0.02, 3.4, 0.45, 0.5, "#7a5b3c"); for (const x of [2.7, 4.1]) P.box(0.08, 0.42, 0.3, x, 0.21, 0.5, "#4b4e51"); P.cyl(0.35, 0.35, 0.5, 1.2, 3.2, -1.6, "#4d5557", 12); P.box(0.5, 0.7, 0.5, 6.9, 3.2, -1.2, "#8f9492");
  });
  signs.bag.in({ at: [C.x, 0, C.z1], rot: [0, Math.PI / 2, 0] }, () => { signs.bag.panel(2.5, 0.42, 3.0, 2.62, 0.03, "#ffffff", { cell: cabS }); signs.bag.panel(0.6, 0.6, 4.75, 2.05, 0.06, "#ffffff", { cell: badge }); signs.bag.panel(0.42, 0.22, 5.55, 1.42, 0.066, "#ffffff", { cell: boots }); }); marks.floor("blob", C.x + 0.2, (C.z0 + C.z1) / 2, 1.6, L + 1, "#14130f", 0.6);
  { const [x, , z] = D.vanSpace, sg = signs.cell(230, 84, (g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h); g.strokeStyle = AMBER; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = AMBER; g.textAlign = "center"; g.font = "900 34px Arial, sans-serif"; g.fillText("CHAIRMAN", w / 2, 45, w - 26); g.fillStyle = "#e9e6da"; g.font = "700 15px Arial, sans-serif"; g.fillText("RESERVED AT ALL TIMES", w / 2, 68, w - 26); });
    for (const q of [-1.6, 1.6]) marks.line("paint", x - 2.7, z + q, x + 3.1, z + q, 0.12, "#e9e4d2", 0.8); marks.line("paint", x - 2.7, z - 4.8, x + 3.1, z - 4.8, 0.12, "#e9e4d2", 0.7); const sp: P3 = [x + 2.75, 0, z + 1.75]; P.box(0.07, 1.6, 0.07, sp[0], 0.8, sp[2], "#8f9498"); P.in({ at: sp, rot: [0, Math.PI / 2, 0] }, () => P.box(1.24, 0.48, 0.04, 0, 1.42, 0.03, INK)); signs.bag.in({ at: sp, rot: [0, Math.PI / 2, 0] }, () => signs.bag.panel(1.2, 0.44, 0, 1.42, 0.054, "#ffffff", { cell: sg })); }
  parkedCar(T, P, { at: [-18.4, 0, 6.6], rot: [0, 1.6, 0] }, "saloon", pick("#4c5d70", "#4c6484", "#6a5a5e")); marks.under(-18.4, 6.6, 5.4, 2.6, "#121211", 0.75); parkedCar(T, P, { at: [-17.9, 0, -10.6], rot: [0, 1.52, 0] }, "van", "#d9d6cb"); marks.under(-17.9, -10.6, 5.6, 2.8, "#121211", 0.75);
  wheelieBin(P, { at: [-20.6, 0, 0.1], rot: [0, 1.6, 0] }, "#33443c"); for (let i = 0; i < 5; i++) marks.line("tyre", -14.5 - i * 0.7, 8.6 - i * 0.6, -15.2 - i * 0.5, -7 + i, 0.18, "#2a2824", 0.3);

  // ── Len's car behind the goal ──
  const cAt = D.car, cY = D.carYaw, old = S.vehicle(oldHatch(T, kit, { driver: false }), cAt, cY), halo = S.glows(14), hz = [...old.heads, ...old.tails].map((h) => halo.add(out([h[0] * 1.12, h[1], h[2]], cAt, cY), 0.75, "#ff9a2e", 0)); old.set("dirt", 1); old.set("wet", dull ? 0.4 : 0);
  const cs = new Decals(T); cs.under(cAt[0], cAt[2], 2.3, 4.3, "#0f0e0c", 0.8, cY); const csm = cs.mesh(); S.add(csm); S.keep(cs); S.switch("car", 1, (k) => { old.group.visible = csm.visible = k > 0.5; }); S.switch("alarm", 0);
  S.onTime((t) => { const a = S.value("alarm") * S.value("car"), k = a > 0 && t % 0.72 < 0.38 ? a : 0; hz.forEach((h) => (h.k = k * 0.85)); old.set("lamps", k * 0.7); old.set("tail", k); halo.flush(); }); void ALARM;

  // ── Dad's van: over the road with him in it, or where it should not be ──
  const van = S.vehicle(dadsVan(T, kit, { dirty: 1, driver: true }), D.vanSpace, D.vanSpaceYaw), vs = new Decals(T); vs.under(0, 0, 2.7, 5.6, "#0f0e0c", 0.85); const vsm = vs.mesh(); S.add(vsm); S.keep(vs);
  S.switch("van", dull ? 2 : 0, (k) => { const q = Math.round(k), at = q === 1 ? D.vanRoad : D.vanSpace, y = q === 1 ? -Math.PI / 2 : D.vanSpaceYaw; van.group.visible = vsm.visible = q > 0; van.group.position.set(...at); van.group.rotation.y = y; vsm.position.set(...at); vsm.rotation.y = y; van.set("driver", q === 1 ? 1 : 0); van.set("inside", q === 1 ? 0.3 : 0); });

  // ── the fence on the road side, the gate and its sign ──
  const F = D.fence, [g0, g1, g2] = D.gate, wood = pick("#6f7a72", "#7f8a7c", "#8a7c66"); chainFence(mesh, P, [-30, F], [g0 - 0.35, F], { h: 2.1 }); chainFence(mesh, P, [g2 + 0.35, F], [22, F], { h: 2.1 });
  const post = "#22252a"; for (const x of [g0, g2]) { P.box(0.16, 4.05, 0.16, x, 2.02, F, post, { shade: [0.7, 1.05] }); P.box(0.3, 0.06, 0.3, x, 4.07, F, "#c58a22"); P.box(0.36, 0.12, 0.36, x, 0.05, F, "#8b877e"); marks.floor("blob", x, F, 0.8, 0.8, "#121211", 0.6); }
  const mid = (g0 + g2) / 2, sw = g2 - g0 - 0.24; P.box(sw + 0.02, 0.78, 0.06, mid, D.sign + 0.38, F, post); for (const y of [D.sign - 0.03, D.sign + 0.79]) P.rod([g0, y, F], [g2, y, F], 0.035, "#c58a22", 7);
  const word = signs.cell(500, 90, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#22252b"); l.addColorStop(1, "#15171b"); g.fillStyle = l; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(150,140,120,${0.04 + r() * 0.07})`; g.fillRect(r() * w, 0, 1 + r() * 3, h * (0.3 + r() * 0.7)); }
    const S0 = "KINGSMOOR CITY", W: Record<string, number> = { I: 0.5, M: 1.22, O: 1.06, S: 0.92, " ": 0.55, T: 0.92, Y: 0.94 }, sum = Array.from(S0).reduce((a, ch) => a + (W[ch] ?? 1), 0), u = (w - 34) / sum; let x = 17; g.font = "900 54px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    Array.from(S0).forEach((ch, i) => { const cw0 = (W[ch] ?? 1) * u, cx = x + cw0 / 2, cy = h / 2 + 2 + (i === 8 ? 2 : 0); x += cw0; if (ch === " ") return; if (i === 0) { g.fillStyle = "rgba(196,186,160,0.17)"; g.fillText(ch, cx, cy, cw0 * 0.98); g.fillStyle = "#6d4a30"; for (const [a, b] of [[-9, -14], [-9, 14], [10, 15]]) { g.beginPath(); g.arc(cx + a, cy + b, 2.4, 0, 7); g.fill(); g.fillRect(cx + a - 0.8, cy + b, 1.6, 11); } return; } g.fillStyle = "rgba(0,0,0,0.65)"; g.fillText(ch, cx + 2.4, cy + 2.8, cw0 * 0.98); g.fillStyle = "#f0a92a"; g.fillText(ch, cx, cy, cw0 * 0.98); g.fillStyle = "rgba(255,236,190,0.25)"; g.fillText(ch, cx - 0.8, cy - 1.2, cw0 * 0.98); });
  }), tg = signs.cell(300, 38, (g, w, h) => { g.fillStyle = "#e6e2d4"; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 22px Arial, sans-serif"; g.fillText("TRAINING GROUND", w / 2, h / 2 + 1, w - 20); }), dog = signs.cell(150, 74, (g, w, h) => { g.fillStyle = "#e6e2d4"; g.fillRect(0, 0, w, h); g.strokeStyle = "#a02a20"; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = "#a02a20"; g.textAlign = "center"; g.font = "900 20px Arial, sans-serif"; g.fillText("BEWARE OF THE", w / 2, 32, w - 18); g.fillText("GROUNDSMAN", w / 2, 56, w - 18); });
  signs.bag.panel(sw, 0.74, mid, D.sign + 0.38, F + 0.034, "#ffffff", { cell: word }); P.box(2.5, 0.32, 0.03, mid, D.sign - 0.24, F, "#8f9498"); signs.bag.panel(2.44, 0.28, mid, D.sign - 0.24, F + 0.018, "#ffffff", { cell: tg }); for (const s of [-1, 1]) P.rod([mid + s, D.sign - 0.08, F], [mid + s, D.sign, F], 0.012, "#50555a", 4);
  // what fell off it, stood against the post
  P.in({ at: [g2 + 0.5, 0.33, F + 0.24], rot: [-0.26, 0.12, 0.05] }, () => { P.box(0.13, 0.62, 0.05, -0.17, 0, 0, "#f0a92a"); P.box(0.13, 0.42, 0.05, 0.05, 0.15, 0, "#f0a92a", { rot: [0, 0, -0.78] }); P.box(0.13, 0.44, 0.05, 0.06, -0.16, 0, "#f0a92a", { rot: [0, 0, 0.72] }); });
  const half = (a: P3, b2: P3) => { const u = [b2[0] - a[0], b2[2] - a[2]], n = 7, at = (k: number, y: number): P3 => [a[0] + u[0] * k, y, a[2] + u[1] * k]; for (const y of [0.16, 0.7, 1.22]) P.rod(at(0, y), at(1, y), y > 1 ? 0.032 : 0.024, wood, 7); for (const k of [0.0, 1]) P.rod(at(k, 0.1), at(k, 1.24), 0.03, wood, 7); for (let i = 1; i < n; i++) P.rod(at(i / n, 0.16), at(i / n, 1.22), 0.013, tone(wood, -0.08), 5); P.rod(at(0, 0.16), at(1, 1.22), 0.018, wood, 5); };
  half([g0 + 0.1, 0, F], [g1, 0, F]); half([g2 - 0.05, 0, F], [g2 - 0.05, 0, F - 2.05]); P.box(0.72, 0.38, 0.02, g0 + 0.72, 0.86, F + 0.03, "#e6e2d4"); signs.bag.panel(0.7, 0.35, g0 + 0.72, 0.86, F + 0.043, "#ffffff", { cell: dog }); P.box(0.1, 0.14, 0.05, g1 - 0.02, 0.9, F + 0.04, "#8a6a34");
  // the pavement, the road, the houses over it
  for (const z of [D.kerb, D.far]) P.box(110, 0.13, 0.15, -8, 0.045, z, pick("#9b9a93", "#aaa79e", "#b09a82")); for (let x = -40; x < 30; x += 5) marks.line("chalk", x, (D.kerb + D.far) / 2, x + 2.3, (D.kerb + D.far) / 2, 0.11, chalk, 0.6);
  const wash: [string, number] = [pick("#7b7f80", "#9a8c80", "#8f8170"), 0.24]; town.in({ at: [15, 0, 20.4], rot: [0, Math.PI, 0] }, () => { town.row(0, 9, { seed: 31, plain: true, wash, lit: (i) => (dull && (i === 2 || i === 6) ? { group: HOUSE, which: ["down"] } : undefined) }); town.lowWall(0, 40.5, 1.3, 0.62); }); town.in({ at: [-46, 0, 20], rot: [0, Math.PI / 2, 0] }, () => town.row(0, 9, { seed: 12, plain: true, far: true, wash, lit: (i) => (dull && (i === 3 || i === 5) ? { group: HOUSE, which: ["up"] } : undefined) }));
  // the town goes on past the hedge end too
  town.in({ at: [56, 0, 21.5], rot: [0, Math.PI, 0] }, () => town.row(0, 7, { seed: 44, plain: true, far: true, wash: [wash[0], 0.34] })); green.hedge(17.6, 8.6, 58, 9.4, 1.5, 1.1, leaf);
  parkedCar(T, P, { at: [5.6, 0, 16.4], rot: [0, -Math.PI / 2, 0] }, "hatch", "#7a3a34"); marks.under(5.6, 16.4, 5.4, 2.6, "#121211", 0.8); streetLamp(P, -12.6, 18, Math.PI, { h: 6, lit: 0, color: "#d9d6c8" }); streetLamp(P, 9, 10.6, 0, { h: 6, lit: 0, color: "#d9d6c8" }); wheelieBin(P, { at: [0.8, 0, 18.4], rot: [0, 3.2, 0] }, "#3b4a5c");

  // ── round the edge: the hedge behind the other goal, trees, somebody's allotment ──
  const H = D.hedge; green.hedge(H, 5.7, H, -1.9, 2.3, 1.4, leaf); green.hedge(H, -2.95, H, -11, 2.25, 1.4, leaf); green.hedge(H + 0.35, -1.4, H + 0.35, -3.4, 1.15, 0.8, tone("#8d9484", -0.1)); P.ball(0.11, H - 0.62, 1.86, 0.7, ballPaint, 8); P.ball(0.11, H - 0.5, 0.86, -4.3, "#c9a53a", 8); P.ball(0.11, H - 0.75, 0.11, 2.4, ballPaint, 8);
  green.hedge(-27, -24.6, 18, -25.2, 1.9, 1.3, leaf); green.hedge(-26.8, 9, -26.8, -24, 1.7, 1.2, leaf); for (const [x, z, h, y] of [[-24.5, -12.6, 9.2, 0.4], [-19.2, -17, 7.6, 1.2], [-26.4, 12.4, 8.4, 0.9], [-11, -26.4, 9.6, 0.2], [-1.6, -27, 8.2, 1.4], [8.5, -26.6, 10.2, 0.7], [16.5, -22, 8.6, 1.9], [21.5, -7.5, 9.4, 0.5], [22.4, 3.4, 8.2, 1.1], [19.8, 8, 7.2, 0.3]] as [number, number, number, number][]) { green.tree(x, z, h, y, leaf); marks.floor("blob", x, z, 1.4, 1.4, "#1c1712", 0.5); }
  for (const [x, z, c] of [[-5.4, -30, "#6d7a6a"], [3.4, -31, "#7a5b48"], [12.6, -30.4, "#5c6f7a"]] as [number, number, string][]) P.in({ at: [x, 0, z], rot: [0, r() * 0.5 - 0.2, 0] }, () => { P.box(2.4, 1.9, 1.9, 0, 0.95, 0, c, { shade: [0.7, 1] }); P.quad([-1.35, 1.85, 1.15], [1.35, 1.85, 1.15], [1.35, 2.45, 0], [-1.35, 2.45, 0], tone(c, -0.3)); P.quad([1.35, 1.85, -1.15], [-1.35, 1.85, -1.15], [-1.35, 2.45, 0], [1.35, 2.45, 0], tone(c, -0.35)); P.box(0.7, 1.6, 0.04, 0.4, 0.82, 0.97, tone(c, -0.2)); });
  for (let i = 0; i < 40; i++) { const e = i % 4, x = e === 0 ? rl.x0 + r() * 24 : e === 1 ? -28 + r() * 48 : e === 2 ? H - 0.9 - r() * 0.5 : -14 + r() * 28, z = e === 0 ? 3.72 + r() * 0.16 : e === 1 ? F - 0.2 - r() * 0.3 : e === 2 ? 5 - r() * 15 : -23 - r(); if (e === 1 && x > g0 - 0.5 && x < g2 + 0.5) continue; if (e === 0 && x > -1.2 && x < 0.7) continue; green.tuft(x, z, 0.2 + r() * 0.26, r() * 3, leaf); }
  for (const [x, z, q, a] of [[4.9, 2.72, 0.42, 0.4], [3.5, 3.2, 0.4, 2.1], [2.2, 3.12, 0.34, 4.0], [5.6, 3.05, 0.36, 5.1], [0.3, 2.7, 0.44, 1.3], [-2.6, 3.0, 0.5, 3.4], [-3.2, 10.4, 0.5, 0.7], [-5.6, 10.2, 0.5, 2.7], [-1.2, 11.5, 0.45, 4.4]] as [number, number, number, number][]) green.leaves(x, z, q, a, 0.018);

  // ── far off: where they play on Saturdays, a gasholder, a chimney, pylons ──
  const hz0 = pick("#a9b5b9", "#b9cbd6", "#c79a80"), sheet = mixHex(pick("#5a656c", "#5f7384", "#6d4a48"), hz0, 0.55); standBack(far, { at: [-150, 0, -22], rot: [0, Math.PI / 2, 0] }, 84, 13, { sheet, wall: tone(sheet, -0.08), roof: tone(sheet, -0.12), ribs: 7 }); for (const [x, z, h] of [[-150, 24, 34], [-150, -68, 34], [-205, 18, 32], [-205, -62, 32]]) floodTower(far, x, z, h, x < -180 ? Math.PI / 2 : -Math.PI / 2, mixHex(sheet, hz0, x < -180 ? 0.4 : 0.1), { rows: 3, cols: 7 });
  gasholder(far, -176, 66, 19, 34, mixHex(sheet, hz0, 0.35)); flats(far, -104, -76, 18, 27, mixHex(sheet, hz0, 0.3), { lit: 0, share: 0, seed: 5, pane: mixHex(sheet, hz0, 0.05), yaw: 1.1 }); flats(far, -20, -120, 22, 24, mixHex(sheet, hz0, 0.35), { lit: 0, share: 0, seed: 9, pane: mixHex(sheet, hz0, 0.1), yaw: 0.2 }); far.cyl(1.2, 2.1, 36, 26, 16, -116, mixHex(pick("#74625c", "#8a6656", "#8a5a48"), hz0, 0.45), 10); S.bag(far, { cast: false, name: "far" });
  for (const x of [-74, -92]) for (let z = 36; z > -70; z -= 26) { const c = mixHex(pick("#6d6a69", "#8a6a5c", "#7d5548"), hz0, x < -80 ? 0.62 : 0.4), y = x < -80 ? 4 : 1; P.quad([x, y, z], [x, y, z - 23], [x, y + 5, z - 23], [x, y + 5, z], c); P.quad([x + 0.3, y + 5, z], [x + 0.3, y + 5, z - 23], [x - 4, y + 7.6, z - 23], [x - 4, y + 7.6, z], tone(c, -0.16)); for (let i = 0; i < 4; i++) P.box(1, 1.8, 0.8, x - 4, y + 8, z - 3 - i * 5.6, tone(c, -0.1)); }

  // ── who is training ──
  const N = 6, squad = new Limbs(T, kit, footballer(T, { shorts: "#1d1f24", sock: "#1d1f24" }), N, [AMBER, AMBER, AMBER, AMBER, AMBER, "#4f8a5c"]), sh = shades(S, N + 1); S.add(squad.mesh); S.keep(squad); squad.mesh.name = "men";
  const lap = new Loop([[-8.6, -7.2], [-1, -7.8], [8.6, -8.6], [11, -13.6], [3, -18], [-7.6, -17.2], [-11.4, -12.4]]), ball = S.add(new T.Mesh(S.keep(new T.SphereGeometry(0.11, 12, 9)), S.keep(kit.mat("#f1efe6", { rough: 0.6 })))); ball.userData.cameraPass = true; S.switch("players", dull || day ? N : 0);
  // (nobody runs near the lens: the two who pass are left out together, and so are the three who run)
  const here = [true, true, true, true, true, true];
  S.room((move) => {
    const free = (l: [number, number][]) => !!move(l, [0, 0], true), two = free([[-7.5, -4.9], [0.8, -5.9]]), three = free(Array.from({ length: 48 }, (_, k): [number, number] => { const w = lap.at((k / 48) * lap.len); return [w.x, w.z]; }));
    here[0] = here[1] = two; here[2] = here[3] = here[4] = three; here[5] = free([[gA.x + 0.55, gA.z - 1.5], [gA.x + 0.55, gA.z + 1.5]]);
  });
  S.onTime((t) => {
    const n = Math.round(S.value("players")), put2 = (i: number, x: number, z: number, yaw: number, gone: number, go: number) => { const on = i < n && here[i]; squad.set(i, { x, z, yaw, gone, go, y: on ? 0 : -30 }, 1.6 + go); sh.set(i, x, z, 0.85, on); };
    // two of them give it to each other, three run round the far half, one is in goal
    const A: [number, number] = [-7.5, -4.9], B: [number, number] = [0.8, -5.9], b = 1.9, k = Math.floor(t / b), f = t / b - k, [p, q] = k % 2 ? [B, A] : [A, B], e = Math.min(1, 1 - Math.pow(1 - f / 0.8, 2) + (f > 0.8 ? 1 : 0)), at = f > 0.8 ? 1 : e, y0 = Math.atan2(B[0] - A[0], B[1] - A[1]), step = (o: number) => Math.sin(t * 2.3 + o) * 0.14;
    put2(0, A[0] + step(0), A[1] + step(2) * 0.5, y0, t * 0.9, 0.32); put2(1, B[0] + step(1), B[1] + step(3) * 0.5, y0 + Math.PI, t * 0.9 + 1, 0.32); for (let i = 0; i < 3; i++) { const g = t * 2.7 - i * 1.7 + 30, w = lap.at(g); put2(2 + i, w.x, w.z, w.yaw, g, 0.72); } put2(5, gA.x + 0.55, gA.z + Math.sin(t * 0.8) * 1.5, Math.PI / 2, t * 0.8, 0.3);
    ball.visible = n > 1 && here[0]; ball.position.set(p[0] + (q[0] - p[0]) * at, 0.11 + Math.sin(Math.PI * at) * (k % 3 === 0 ? 1.1 : 0.12), p[1] + (q[1] - p[1]) * at + 0.25); sh.set(N, ball.position.x, ball.position.z, 0.34, n > 1 && here[0]);
  });
  // a man with a line-marker who has been told not to be here, and somebody with a bag on the pavement
  passers(S, { hat: "#3c4a52" }, [{ from: [-24.4, -9.5], to: [-24.4, 0], v: 0.8, wait: 9, off: 4, coat: "#5a6470" }, { from: [-26, 10.4], to: [18, 10.4], v: 1.25, wait: 8, off: 30, coat: "#5d4a5a" }]);

  // ── light: the windows, and a little of the sky for faces that look at the road ──
  S.switch("lit", dull ? 1 : 0.5, (k) => { S.lit.value[CABIN] = pick(0.95, 0.35, 0.6) * k; }); S.lit.value[HOUSE] = dull ? 0.9 : 0; const gate = S.keepLight(new T.PointLight(pick("#e9eef0", "#fff4e0", "#ffd9ac"), pick(26, 10, 16), 13, 2)); gate.position.set(-1.6, 3.3, 14.8);
  S.town(town); S.greens(green); S.decals(marks); S.add(signs.mesh(S)); S.wire(mesh, chainCanvas(pick("#87908f", "#9aa19c", "#a8947a")), { order: 1 });
}

// ═════════════════════════════════ THE FAR CAR PARK ═════════════════════════════════

export function buildPark(S: Stage) {
  const { T, kit } = S, D = PARK, r = rand(83), SLOT = 1, FLOOD = 2, FOOD = 3, FAR = 4, LAMP = 5, RADIO = 6, W = D.stand;
  const panes: Panes = { low: "#0c1220", high: "#22304e", room: "#ffcf87", net: "#36425c" }, town = new Town(T, kit, panes), P = town.paint, marks = new Decals(T), signs = new Signs(T, 512), far = new Bag(T), wire = new Bag(T);
  S.sky({ ...SKIES["street-night"], mid: "#16203a", low: "#33405c", cover: 0.95, town: "#5b6d8f", townK: 0.8, stars: 0.12 });

  // ── wet tarmac with bays painted on it ──
  const rect: [number, number, number, number] = [-26, -43, 52, 58];
  const mask = maskCanvas(rect, 512, 571, {
    b(g, X, Z, M) { patch(g, X(-4), Z(-9), 5 * M, 3 * M, 0.8, 0.5); patch(g, X(5), Z(2), 3 * M, 2 * M, 0.7, 0.5); patch(g, X(2), Z(-22), 8 * M, 4 * M, 0.8, 0.5); },
    water(g, X, Z, M) { const k = 0.97, pool = (x: number, z: number, a: number, b: number, t = 0) => patch(g, X(x), Z(z), a * M * 1.4, b * M * 1.4, k, 0.45, t); pool(1.95, 0.75, 1.0, 0.5, -0.3); pool(2.75, 1.9, 0.5, 0.28); pool(0.85, 1.75, 0.55, 0.32); pool(0.35, -1.55, 1.15, 0.55, 0.2); pool(2.6, -2.5, 1.2, 0.7, -0.2); pool(3.5, -0.3, 0.7, 0.45); pool(-0.3, -3.0, 0.9, 0.35, 0.1); pool(3.7, -5.6, 1.1, 1.3); pool(-0.4, -8.4, 2.4, 1.1, 0.15); pool(-3.6, 3.6, 1.2, 0.6); pool(-4.6, -8.6, 2.0, 1.1); pool(1.2, -13, 3.4, 1.5, 0.1); pool(-3.6, -17.6, 3.6, 1.3, 0.1); pool(7.6, -5.6, 1.8, 1.0); pool(9, -19, 3, 1.4); pool(-9.5, -20, 4, 1.6); pool(-4, -28, 5, 1.8); pool(-5.6, -1.0, 0.9, 1.3); pool(5.6, 3.6, 1.1, 0.5); },
    c(g, X, Z) { g.fillStyle = "#fff"; g.fillRect(X(-60), 0, 2000, Z(-39.4)); },
  });
  const env = panorama([[0, "#55657f"], [0.16, "#2a3752"], [0.5, "#131b30"], [1, "#080c18"]], (g, X, Y) => { const q: Sheet = { g, X, Y }; mirrorRoofs(q, 20, 160, "#1b1a22", 0.8, "rgba(255,190,110,0.7)"); smear(q, 1, ({ g: h }) => { h.fillStyle = "#1b2029"; h.fillRect(X(232), Y(0.2), 90, 40); h.fillStyle = "#e9f2ff"; for (const d of [250, 286]) h.fillRect(X(d) - 3, Y(0.44), 7, 6); h.fillRect(X(234), Y(0.205), 82, 2); }); });
  const ground = groundMat(T, kit, { rect, mask, a: hardTile("#2f3238", { cracks: 5, stains: 40, seed: 21 }), b: hardTile("#25282d", { cracks: 2, stains: 20, seed: 5 }), c: hardTile("#5f6066", { joints: 4, cracks: 2, stains: 30, grit: 0.7, seed: 8 }), scale: [0.27, 0.4, 0.38], env, mirror: S.mirror, silt: { color: "#282a30", k: 0.5 }, rain: 0, wet: 1, hard: 1, ragged: 0.05, lamps: 5 });
  S.ground(ground, -120, -90, 100, 60); S.onTime((t) => { ground.u.uT.value = t; });
  const bay = "#cfd2cf"; for (let i = 0; i < 8; i++) { const x = -9.4 + i * 2.6; if (i !== 3 && i !== 2) marks.line("paint", x, -9.6, x, -4.7, 0.1, bay, 0.5); marks.line("paint", x + 0.6, -22, x + 0.6, -17.2, 0.1, bay, 0.45); } marks.line("paint", -9.4, -9.6, 8.8, -9.6, 0.1, bay, 0.5); for (let i = 0; i < 4; i++) marks.line("paint", 4.6 + i * 2.6, 3.8, 4.6 + i * 2.6, 8.6, 0.1, bay, 0.5); marks.floor("blob", 3.0, 4.6, 0.7, 0.7, "#121417", 0.85);

  // ── Dad's van, nose to the bins; the car behind it that has him blocked in ──
  const vY = D.vanYaw * D2R, van = S.vehicle(dadsVan(T, kit, { dirty: 1, winds: true }), D.van, vY), v = (p: P3) => out(p, D.van, vY), vs = new Decals(T), box = new Bag(T); vs.under(0, 0, 2.7, 5.6, "#050608", 0.9); const vsm = vs.mesh(); vsm.position.set(...D.van); vsm.rotation.y = vY; S.add(vsm); S.keep(vs);
  box.in({ at: D.van, rot: [0, vY, 0] }, () => { box.box(0.3, 0.1, 0.03, 0.02, 1.32, 1.42, "#15171a", { rot: [-0.25, 0, 0] }); box.box(0.17, 0.045, 0.01, 0.0, 1.33, 1.402, "#ffb04a", { lit: RADIO, rot: [-0.25, 0, 0] }); box.cyl(0.013, 0.013, 0.02, 0.13, 1.33, 1.4, "#ffe2a8", 7, { lit: RADIO, rot: [Math.PI / 2, 0, 0] }); }); const bm = S.bag(box, { cast: false, name: "the radio" });
  const cab = S.keepLight(new T.PointLight("#ffbf78", 0, 3.4, 2)); cab.position.set(...v([-0.02, 1.86, 1.28])); const halo = S.glows(26), cg = halo.add(v([-0.2, 1.62, 0.9]), 1.3, "#ff9d45", 0);
  const cabin = () => { const k = S.value("inside") * (S.value("van") > 0.5 ? 1 : 0); van.set("inside", 0.5 * k); S.lit.value[RADIO] = 1.9 * k; cab.intensity = 1.1 * k; cg.k = 0.34 * k; ground.lamp(4, v([-0.95, 1.55, 0.8]), 0.3, "#ff9d45", 0.55 * k); halo.flush(); };
  S.switch("van", 1, (k) => { van.group.visible = vsm.visible = bm.visible = k > 0.5; cabin(); }); S.switch("inside", 1, cabin); S.switch("window", 1, (k) => van.set("window", k));
  { const at = v([0.15, 0, -4.75]); parkedCar(T, P, { at, rot: [0, vY + 0.05, 0] }, "hatch", "#39465a"); marks.under(at[0], at[2], 2.6, 5, "#050608", 0.9, vY); }
  // the bins: two big ones on wheels, sacks, last season's programmes
  for (const [x, z, a] of D.bins) P.in({ at: [x, 0, z], rot: [0, a, 0] }, () => { const c = "#2f4a3f"; P.box(1.25, 0.95, 0.95, 0, 0.7, 0, c, { shade: [0.68, 1] }); for (let i = 0; i < 5; i++) P.box(0.05, 0.8, 0.02, -0.5 + i * 0.25, 0.7, 0.485, tone(c, 0.08)); P.cbox(1.32, 0.13, 1.02, 0.05, 0, 1.22, 0, "#253a33", { rot: [0.06, 0, 0] }); for (const [q, w] of [[-0.5, 0.38], [0.5, 0.38], [-0.5, -0.38], [0.5, -0.38]]) P.cyl(0.09, 0.09, 0.06, q, 0.1, w, "#0f1113", 9, { rot: [0, 0, Math.PI / 2] }); P.box(0.5, 0.16, 0.012, 0, 0.92, 0.482, "#c9c6b8"); });
  for (const [x, z, q] of [[1.12, -3.95, 0.32], [0.86, -3.45, 0.27], [-0.42, -3.86, 0.29]]) { P.add(new T.SphereGeometry(q, 10, 7), (_x, _y, _z, nx, ny, nz) => (ny > 0.35 && Math.sin(nx * 8 + nz * 5) > 0.1 ? "#3a3e46" : "#1a1c20"), { at: [x, q * 0.72, z], scale: [1, 0.82, 0.92] }); P.cyl(0.02, 0.06, 0.12, x + 0.03, q * 1.52, z, "#24272c", 6); } marks.floor("blob", -0.4, -4.4, 4.0, 2, "#050608", 0.85);
  const prog = signs.cell(64, 90, (g, w, h) => { g.fillStyle = AMBER; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.fillRect(0, 0, w, 24); g.fillStyle = AMBER; g.font = "900 13px Arial, sans-serif"; g.textAlign = "center"; g.fillText("CITY", w / 2, 17); clubBadge(g, w / 2, 56, 20, "#e9e6da", INK); }); for (const [x, z, a] of [[1.75, 1.55, 0.5], [2.45, -1.15, 2.1], [0.55, -0.75, 4.0], [2.95, -3.0, 1.0]] as [number, number, number][]) { const c = Math.cos(a), s = Math.sin(a), p = (u: number, w: number): P3 => [x + u * c + w * s, 0.024, z - u * s + w * c]; signs.bag.quad(p(-0.085, 0.12), p(0.085, 0.12), p(0.085, -0.12), p(-0.085, -0.12), "#ffffff", { cell: prog }); }
  cone(P, 3.35, -3.6, "#d9622b", { h: 0.5, yaw: 0.4 }); cone(P, 4.4, -1.4, "#d9622b", { h: 0.5, yaw: 1, tip: 1.42 }); marks.floor("blob", 3.35, -3.6, 0.7, 0.7, "#050608", 0.8);

  // ── a very clean car, and a man who looks straight ahead ──
  const cY = D.carYaw * D2R, clean = S.vehicle(silverSaloon(T, kit, { driver: true }), D.car, cY), cs = new Decals(T); cs.under(0, 0, 2.5, 5.2, "#050608", 0.9); const csm = cs.mesh(); csm.position.set(...D.car); csm.rotation.y = cY; S.add(csm); S.keep(cs); const hd = clean.heads.map((h) => halo.add(out(h, D.car, cY), 0.7, "#fff0d0", 0));
  const lamps = () => { const on = S.value("car") > 0.5 ? 1 : 0, k = on * Math.max(S.value("lamps"), S.value("horn")); clean.set("lamps", k); clean.set("inside", 0.3 * on); hd.forEach((h, i) => { h.k = k * 0.8; ground.lamp(2 + i, out(clean.heads[i], D.car, cY), 0.09, "#ffeecb", 0.9 * k); }); halo.flush(); };
  S.switch("car", 1, (k) => { clean.group.visible = csm.visible = k > 0.5; lamps(); }); S.switch("lamps", 0.5, lamps); S.switch("horn", 0, lamps); S.calls.horn = () => { const c = S.sw("horn"); c(1, 0); S.after(0.32, () => c(0, 0.15)); };

  // ── the back of the stand, its lights still on ──
  const w = W.x1 - W.x0, mid = (W.x0 + W.x1) / 2; standBack(P, { at: [mid, 0, W.z] }, w, W.h, { slot: SLOT, wall: "#4d3f3b", sheet: "#2c333d", roof: "#1b2027", ribs: 1.3, low: 3.4 });
  const nm = signs.cell(500, 62, (g, a, b) => { g.fillStyle = "#14161a"; g.fillRect(0, 0, a, b); g.fillStyle = AMBER; g.font = "900 50px 'Arial Black', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("KINGSMOOR CITY", a / 2, b / 2 + 3, a - 20); }), ex = signs.cell(120, 34, (g, a, b) => { g.fillStyle = "#0f5a3a"; g.fillRect(0, 0, a, b); g.fillStyle = "#eafff2"; g.font = "900 24px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("WAY OUT", a / 2, b / 2 + 1, a - 12); }), menu = signs.cell(190, 96, (g, a, b) => { const l = g.createLinearGradient(0, 0, 0, b); l.addColorStop(0, "#fff3cf"); l.addColorStop(1, "#ffb457"); g.fillStyle = l; g.fillRect(0, 0, a, b); g.fillStyle = "#5a3018"; for (let i = 0; i < 3; i++) { g.fillRect(12 + i * 60, 8, 46, 26); } g.fillStyle = "#fff3cf"; for (let i = 0; i < 9; i++) g.fillRect(16 + (i % 3) * 60, 13 + Math.floor(i / 3) * 7, 30, 3); g.fillStyle = "#3b2a22"; for (const x of [62, 128]) { g.beginPath(); g.arc(x, 48, 9, 0, 7); g.fill(); g.fillRect(x - 13, 57, 26, 40); } g.fillStyle = "#e9e2cf"; g.fillRect(0, 84, a, 12); }), pies = signs.cell(230, 40, (g, a, b) => { g.fillStyle = "#a8281c"; g.fillRect(0, 0, a, b); g.fillStyle = "#fff0c8"; g.font = "900 26px Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("HOT PIES. MOSTLY.", a / 2, b / 2 + 1, a - 14); });
  P.box(15.4, 2.0, 0.16, -10.5, 6.9, W.z + 0.12, "#14161a"); signs.bag.panel(15, 1.86, -10.5, 6.9, W.z + 0.21, "#ffffff", { cell: nm, lit: FAR }); for (const x of [-25, -14.5, -4.2]) { P.box(2.3, 2.7, 0.2, x, 1.35, W.z + 0.06, "#1d2229"); P.quad([x - 0.9, 0, W.z + 0.18], [x + 0.9, 0, W.z + 0.18], [x + 0.9, 2.35, W.z + 0.18], [x - 0.9, 2.35, W.z + 0.18], (_x, y) => mixHex("#8fa3c0", "#dce9ff", y / 2.4), { lit: SLOT }); signs.bag.panel(1.7, 0.48, x, 3.0, W.z + 0.2, "#ffffff", { cell: ex, lit: FAR }); }
  const lampsUp = ([[-35.5, 21], [-3.4, 21], [12, 21]] as [number, number][]).map(([x, h]) => floodTower(P, x, W.z - 6, h, Math.PI, "#39424e", { rows: 4, cols: 6, lit: 0 })), fl = lampsUp.map((p) => halo.add([p[0], p[1], p[2] + 1], 9, "#dfeaff", 0)), core = lampsUp.map((p) => halo.add([p[0], p[1], p[2] + 1.2], 3.2, "#f4f8ff", 0)), haze = halo.add([-20, 10, W.z - 5], 36, "#9db6dc", 0), haze2 = halo.add([-6, 8, W.z - 5], 24, "#9db6dc", 0);
  const beam = S.beams(lampsUp.slice(0, 2).map((p) => ({ at: p, dir: [0.05, -0.62, -0.6] as P3, len: 16, r0: 1.5, r1: 5, color: "#cfe0ff", k: 0 }))), rim = S.keepLight(new T.PointLight("#cfe0ff", 0, 60, 2)); rim.position.set(3.5, 9, -15);
  S.switch("flood", 1, (k) => { S.lit.value[SLOT] = 1.25 * k; fl.forEach((g) => (g.k = 0.34 * k)); core.forEach((g) => (g.k = 0.75 * k)); haze.k = 0.2 * k; haze2.k = 0.16 * k; beam.k[0] = beam.k[1] = 0.05 * k; rim.intensity = 260 * k; ground.lamp(0, lampsUp[0], 1.6, "#dfeaff", 0.9 * k); ground.lamp(1, lampsUp[1], 1.6, "#dfeaff", 1.05 * k); halo.flush(); }); S.lit.value[FAR] = 0.95; void FLOOD;

  // ── the burger van, the last cars, the fence, what is beyond ──
  { const at: P3 = [-3.5, 0, -21.5], y = 0.27, f = new Bag(T); f.in({ at, rot: [0, y, 0] }, () => { f.box(4.2, 2.1, 2, 0, 1.45, 0, "#d9d5c8", { shade: [0.7, 1] }); f.box(4.22, 0.4, 2.02, 0, 0.62, 0, "#a8281c"); f.quad([-1.6, 2.35, 1.02], [1.6, 2.35, 1.02], [1.6, 2.75, 2.0], [-1.6, 2.75, 2.0], "#a8281c"); f.box(3.3, 0.06, 0.4, 0, 1.22, 1.15, "#c9ccd0"); for (const q of [-1.4, 1.4]) f.cyl(0.32, 0.32, 0.2, q, 0.32, 0.92, "#131416", 12, { rot: [Math.PI / 2, 0, 0] }); }); const fm = S.bag(f, { name: "the burger van" }), sb = new Signs(T, 8); void sb; const hatch = new Bag(T); signs.bag.in({ at, rot: [0, y, 0] }, () => { signs.bag.panel(3.1, 1.05, 0, 1.78, 1.012, "#ffffff", { cell: menu, lit: FOOD }); signs.bag.panel(3.4, 0.56, 0, 2.78, 0.9, "#ffffff", { cell: pies, lit: FOOD }); }); void hatch;
    const g1 = halo.add([at[0] + 0.4, 1.8, at[2] + 1.6], 3.4, "#ffb45e", 0); S.switch("food", 1, (k) => { fm.visible = true; S.lit.value[FOOD] = 1.35 * k; g1.k = 0.62 * k; halo.flush(); }); marks.under(at[0], at[2], 5.4, 3, "#050608", 0.85); }
  for (const [x, z, a, c, k] of [[-12.6, -19.4, 0.05, "#5a2f2f", "saloon"], [7.4, -14.6, 3.1, "#3d5a4a", "hatch"], [12.6, -19.6, 0, "#7a7466", "saloon"]] as [number, number, number, string, "saloon" | "hatch"][]) { parkedCar(T, P, { at: [x, 0, z], rot: [0, a, 0] }, k, c); marks.under(x, z, 2.6, 5.2, "#050608", 0.85); }
  chainFence(wire, P, [15.5, 9], [15.5, -39], { h: 2.2 }); chainFence(wire, P, [-15.5, 9], [-15.5, -39], { h: 2.2 }); town.in({ at: [21, 0, -62], rot: [0, 0, 0] }, () => town.row(-20, 5, { seed: 3, plain: true, far: true, lit: (i) => (i % 2 ? { group: FAR, which: ["up"] } : undefined) })); town.in({ at: [22, 0, 26], rot: [0, Math.PI, 0] }, () => town.row(0, 9, { seed: 44, plain: true, far: true, wash: ["#4d4350", 0.3], lit: (i) => ([1, 4, 6].includes(i) ? { group: FAR, which: [i === 4 ? "up" : "down"] } : undefined) }));
  flats(far, 7, -104, 18, 36, "#26304a", { lit: FAR, share: 0.2, seed: 4, pane: "#141c2c", yaw: -0.4 }); gasholder(far, 40, -116, 17, 30, "#151d30"); S.bag(far, { cast: false, name: "far" });
  const lp = D.lamp, head = streetLamp(P, lp[0], lp[1], Math.PI, { h: 5.2, arm: 0.9, lit: LAMP, color: "#fff0d6" }), hg = halo.add([head[0], head[1], head[2]], 1.6, "#ffe6bd", 0.55), key = S.keepLight(new T.PointLight("#ffe9cd", 70, 26, 2)); key.position.set(head[0], head[1] - 0.25, head[2] - 0.2); S.lit.value[LAMP] = 1.5; void hg;
  S.switch("fans", 1); const f1 = passers(S, { hat: "#c98a1c", bag: "#e4e0d2" }, [{ from: [-14.5, -40], to: [9.5, -12.4], v: 1.25, wait: 4, off: 17, coat: "#3b4356" }, { from: [-15.3, -40.6], to: [8.8, -13.2], v: 1.25, wait: 4, off: 17.4, coat: "#5a4038" }, { from: [-2.6, -19.2], to: [-2.6, -19.2], still: Math.PI + 0.25, coat: "#3f5a55" }, { from: [-1.9, -18.7], to: [-1.9, -18.7], still: Math.PI + 0.5, coat: "#5b4a68" }]); S.onTime(() => { f1.mesh.visible = S.value("fans") > 0.5; });

  halo.flush(); S.town(town); S.decals(marks); S.add(signs.mesh(S)); S.wire(wire, chainCanvas("#5b6570"), { order: 1 }); void r;
}
