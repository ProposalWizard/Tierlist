/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE REC, WITH A FULL-SIZE PITCH ON IT. The talking scenes' Rec (cutscene/storySetsOut.ts buildRec) is the picture
 * Harry loves; the match is played on the same park, so it is made of the same parts: the same grass and mud, the same
 * rain and rings in the puddles, the same terraces, chimney and pylons, the same council sign, cars and dog.
 *
 *   the scene          here
 *   (x, z)       →     X = -(z + 16), Z = x + 15        so the goal by the road is the goal at Z 0
 *
 * What is behind a goal keeps the scene's places to the metre. The pitch is the match's own size, so the touchlines
 * and what stands along them are further out. The other end of the park is a hedge, allotments and three towers.
 *
 * The match always kicks towards Z 0. "road" and "hedge" (ground.ts PlaceLive.end) turn the whole park round.
 */
import {
  Bag, Decals, Greens, Limbs, Loop, cv, grassTile, groundMat, hardTile, litBank, maskCanvas, mixHex, mongrel, mudTile, paintMat, panorama, patch, rainField, rand, skyDome, tex, tone,
  type P3,
} from "../../cutscene/storyOutKit";
import { busShelter, pylon, streetLamp, wires, type Panes } from "../../cutscene/storyOutTown";
import { oldHatch } from "../../cutscene/storyVehicles";
import { crowdMesh, type Fan } from "./crowd3d";
import type { GroundBuild, PlaceLive, PlaceSpec, Shot, StoryArena } from "./ground";
import { plainKit } from "./ground3d";
import { terraces } from "./terrace3d";

/** Half the pitch's width, and goal line to goal line. A council pitch: a bit short, a bit narrow, both ends uphill. */
export const HALF = 25, LONG = 92;
/** Where the park stops at the road, and at the hedge (behind the other goal). */
const RAILS = -7.6, HEDGE = LONG + 7.5;
/** The painted map of the park: x, z, width, depth. */
const RECT: [number, number, number, number] = [-48, -32, 96, 166];

export async function buildRec(g: PlaceSpec, live: PlaceLive, o: GroundBuild): Promise<StoryArena> {
  // the page gets a turn between the parts, so the card shown meanwhile does not stand still. Only in the first 2 s: the match
  // waits 4 s for the whole look (engineView H_WAIT_MS) before it opens on the plain one.
  const born = performance.now();
  const pause = (): Promise<unknown> | void => { if (performance.now() - born < 2000) return new Promise((r) => setTimeout(r, 0)); };
  const { T, renderer, tier } = o, gold = g.gold, low = tier === "low", kit = plainKit(T), lit = litBank(), r = rand(41);
  const group = new T.Group(); group.name = "story-ground";
  const own: { dispose(): void }[] = [], keep = <X extends { dispose(): void }>(x: X): X => { own.push(x); return x; };
  const add = (m: any) => { group.add(m); return m; };
  /** By the road, along the pitch, by the hedge: what is behind you is not drawn. */
  const road = new Bag(T), field = new Bag(T), hedge = new Bag(T), marks = new Decals(T), green = new Greens(T, kit, gold ? 0 : 0.26);
  const panes: Panes = gold ? { low: "#3c3a44", high: "#f0b27a", room: "#ffd79a", net: "#c79a78" } : { low: "#2c3538", high: "#a9b8b8", room: "#ffb95e", net: "#b5bdb6" };

  // ── the sky ──
  const sky = keep(skyDome(T, gold
    ? { top: "#53739f", mid: "#c79a8c", low: "#ffd08c", dark: "#8d6a72", light: "#ffc188", cover: 0.62, solid: 0.9, sun: [0.89, 0.16, 0.42], glow: "#ffb765", glowK: 0.55 }
    : { top: "#7b8a90", mid: "#a3afad", low: "#bdc7c1", dark: "#66747b", light: "#b4bfbc", cover: 1.12, solid: 0.9, sun: [-0.46, 0.78, 0.42], drift: 0.012 }));
  add(sky.mesh);

  await pause();
  // ── the ground: grass, mud where everybody runs, water where the mud has sunk ──
  const mask = maskCanvas(RECT, 512, Math.round((512 * RECT[3]) / RECT[2]), {
    b(c, X, Z, M) {
      const spot = (x: number, z: number, a: number, b: number, v: number, core = 0.35, turn = 0) => patch(c, X(x), Z(z), a * M, b * M, v, core, turn);
      for (const [z, s] of [[0, 1], [LONG, -1]]) {
        spot(0, z + s * 1.2, 6.2, 5.4, 1, 0.5); spot(0, z + s * 9, 6, 7, 0.7); spot(0, z + s * 11, 1.7, 1.3, 0.8); spot(s * 6, z + s * 15, 5, 3.4, 0.5); spot(-s * 7, z + s * 19, 5, 4, 0.45);
        spot(-s * 9, z - s * 3.4, 6, 1.9, 0.6); spot(s * 9, z - s * 3.2, 5, 1.7, 0.5);
        for (const q of [-1, 1]) spot(q * (HALF - 5), z + s * 16, 4.2, 9, 0.5);
      }
      spot(0, LONG / 2, 7.5, 9.5, 0.95, 0.4);
      for (let z = 5; z < LONG; z += 4) { spot((r() - 0.5) * 11, z + r() * 2, 2.6 + r() * 2.4, 3.2 + r() * 3, 0.32 + r() * 0.35); spot((r() < 0.5 ? -1 : 1) * (12 + r() * 9), z, 2.2 + r() * 2, 3 + r() * 2.4, 0.26 + r() * 0.26); }
      // the touchline everybody stands on, and the way people cut across from the gate
      spot(-HALF - 0.4, 14, 1.9, 9, 0.85, 0.5); spot(-HALF - 0.5, 34, 1.4, 8, 0.6); spot(-HALF - 0.2, 62, 1.5, 10, 0.55); spot(HALF + 0.4, 46, 1.3, 16, 0.45); spot(-12.4, -5.2, 3, 2.4, 0.75);
      for (let i = 0; i < 9; i++) spot(-13 - i * 1.45, -2.6 + i * 1.1, 1.0, 1.5, 0.55, 0.35, -0.6);
    },
    water(c, X, Z, M) {
      const k = gold ? 0.86 : 1, pool = (x: number, z: number, a: number, b: number, turn = 0) => patch(c, X(x), Z(z), a * M * 1.35, b * M * 1.35, 0.95 * k, 0.45, turn);
      pool(2.7, 2.1, 1.1, 1.9); pool(-2.2, 1.4, 1.5, 1.2); pool(-7.6, 6.4, 0.9, 2.1, 0.3); pool(-2.4, 8.4, 1.2, 2.2); pool(-11.7, 15.6, 0.8, 1.9, 0.2); pool(6.4, 11.2, 0.7, 1.6, -0.3); pool(-3, 29, 1.3, 2.6); pool(5.5, 25.4, 0.9, 1.7); pool(-9.4, 21.2, 1.2, 1.7, 0.4); pool(-15.5, 26, 1.1, 2, 0.2);
      pool(-2.5, LONG - 2, 1.3, 1.8); pool(2.1, LONG - 1.3, 1.4, 1.1); pool(6.2, LONG - 7.4, 1.0, 2.0, 0.2); pool(-5.6, LONG - 12.6, 0.9, 1.9, -0.2); pool(1.4, LONG - 9.2, 1.0, 1.7); pool(9.4, LONG - 19, 1.2, 2.2, 0.3); pool(-10.6, LONG - 23, 1.1, 1.8); pool(2, LONG - 28, 1.4, 2.4);
      pool(1, LONG / 2, 1.8, 3); pool(-9, LONG / 2 + 7, 1.0, 1.8);
      // on the path, in the gateway, along the gutter
      for (let z = 8; z < 90; z += 13) pool(-28 + r(), z + r() * 4, 0.6, 1.3 + r() * 0.5);
      pool(-12.9, -8.4, 1.4, 0.8); pool(-14.8, -5, 0.8, 1.2, 0.5); for (let x = -46; x < 46; x += 6.5) pool(x + r() * 4, -9.95, 1.8 + r(), 0.34);
    },
    c(c, X, Z) {
      c.fillStyle = "#fff"; c.fillRect(0, 0, 600, Z(RAILS - 0.15));
      // in through the gate, round to the path along the touchline
      c.beginPath(); c.moveTo(X(-6.9), Z(RAILS - 0.3)); c.lineTo(X(-7.8), Z(-3.4)); c.quadraticCurveTo(X(-13), Z(-2.6), X(-20), Z(0.4)); c.quadraticCurveTo(X(-26.9), Z(3.6), X(-26.95), Z(12)); c.lineTo(X(-26.95), Z(140)); c.lineTo(X(-28.9), Z(140)); c.lineTo(X(-28.9), Z(4)); c.quadraticCurveTo(X(-28.2), Z(-4.5), X(-17.4), Z(RAILS - 0.3)); c.fill();
    },
  });
  /** What the puddles mirror. `turn`: the town is behind Z 0, or behind you. */
  const mirror = (turn: number) => panorama(gold ? [[0, "#ffd79a"], [0.3, "#f0b07c"], [0.62, "#b592a0"], [1, "#6f86b4"]] : [[0, "#c3cdc8"], [0.35, "#a6b2b1"], [0.7, "#87959b"], [1, "#74838c"]], (c, X, Y) => {
    const q = rand(7);
    for (let i = 0; i < 90; i++) { const x = q() * 512, y = q() * 96, n = 14 + q() * 44, l = c.createRadialGradient(x, y, 0, x, y, n), h = i % 2 ? (gold ? "150,104,104" : "84,97,104") : gold ? "255,196,138" : "206,214,210"; l.addColorStop(0, `rgba(${h},0.32)`); l.addColorStop(1, `rgba(${h},0)`); c.fillStyle = l; c.save(); c.translate(x, y); c.scale(1, 0.34); c.translate(-x, -y); c.fillRect(x - n, y - n, n * 2, n * 2); c.restore(); }
    c.fillStyle = gold ? "#6b4a45" : "#6d6f6e"; for (let d = 208; d < 336; d += 5) { const x = X(d + turn); c.fillRect(x, Y(0.17), 8, 128); c.beginPath(); c.moveTo(x, Y(0.17)); c.lineTo(x + 4, Y(0.21)); c.lineTo(x + 8, Y(0.17)); c.fill(); }
    c.fillStyle = gold ? "#4c4238" : "#59625a"; for (let d = 336; d < 568; d += 4) c.fillRect(X(d + turn), Y(0.07 + q() * 0.05), 7, 128);
  });
  const heads = !!g.oldCar;
  const ground = keep(groundMat(T, kit, {
    rect: RECT, mask, a: grassTile(3, gold ? "#6c7434" : "#586038", gold ? { sat: 0.95 } : { sat: 0.72, light: 0.88 }), b: mudTile(9, gold ? "#66492f" : "#655b4c"), c: hardTile("#54575a", { cracks: 5, stains: 30 }), scale: [0.46, 0.3, 0.27],
    env: mirror(0), rain: g.rain ? 1 : 0, wet: g.rain ? 0.85 : 0.3, ragged: 0.55, lamps: heads ? 2 : 0,
  }));
  const envs = { road: ground.u.tE.value, hedge: keep(tex(T, mirror(180), { mips: false })) };
  { const b = new Bag(T); b.quad([-150, 0, 200], [150, 0, 200], [150, 0, -46], [-150, 0, -46], "#ffffff"); const m = add(b.mesh(ground.mat, { cast: false, receive: true, name: "grass" })); keep(m.geometry); }

  await pause();
  // ── chalk ──
  const chalk = gold ? "#f2e6cf" : "#d5dbd6", ln = (x0: number, z0: number, x1: number, z1: number, k = 0.75) => marks.line("chalk", x0, z0, x1, z1, 0.11, chalk, k, 3.4);
  const arc = (x: number, z: number, R: number, a0: number, a1: number, n: number, k: number) => { for (let i = 0; i < n; i++) { const p = a0 + ((a1 - a0) * i) / n, q = a0 + ((a1 - a0) * (i + 1)) / n; marks.line("chalk", x + Math.cos(p) * R, z + Math.sin(p) * R, x + Math.cos(q) * R, z + Math.sin(q) * R, 0.11, chalk, k, 9); } };
  ln(-HALF, 0, -HALF, LONG, 0.7); ln(HALF, 0, HALF, LONG, 0.6); ln(-HALF, LONG / 2, HALF, LONG / 2, 0.4); arc(0, LONG / 2, 9.15, 0, Math.PI * 2, 18, 0.42);
  for (const [z, s] of [[0, 1], [LONG, -1]]) {
    ln(-HALF, z, -3.7, z, 0.68); ln(-3.7, z, 3.7, z, 0.5); ln(3.7, z, HALF, z, 0.68);
    ln(-20.16, z, -20.16, z + s * 16.5, 0.62); ln(20.16, z, 20.16, z + s * 16.5, 0.62); ln(-20.16, z + s * 16.5, 20.16, z + s * 16.5, 0.66);
    ln(-9.16, z, -9.16, z + s * 5.5, 0.52); ln(9.16, z, 9.16, z + s * 5.5, 0.52); ln(-9.16, z + s * 5.5, 9.16, z + s * 5.5, 0.5);
    marks.floor("blob", 0, z + s * 11, 0.34, 0.34, chalk, 0.7); arc(0, z + s * 11, 9.15, s > 0 ? 0.6435 : Math.PI + 0.6435, s > 0 ? Math.PI - 0.6435 : 2 * Math.PI - 0.6435, 8, 0.55);
  }

  // ── two goals, white once, with no nets ──
  const goal = (P: Bag, z: number, back: 1 | -1, lean: number) => {
    P.in({ at: [0, 0, z], rot: [lean, 0, 0] }, () => {
      const X = 3.66 + 0.06, H = 2.44, paint = (_x: number, y: number) => (y > 0.2 ? "#f6f4ec" : "#a08468");
      for (const s of [-1, 1]) {
        P.add(new T.CylinderGeometry(0.06, 0.06, H + 0.06, 9), (x, y) => paint(x, y + H / 2), { at: [s * X, H / 2, 0] }, { shade: [0.74, 1] });
        P.rod([s * X, H - 0.04, 0], [s * X, H - 0.14, back * 0.85], 0.026, "#b9b4a8", 6); P.rod([s * X, H - 0.14, back * 0.85], [s * X, 0, back * 1.5], 0.026, "#a59d8e", 6);
        P.cyl(0.064, 0.064, 0.1, s * X, H - 0.06, 0, "#9a6b48", 9); P.cyl(0.064, 0.064, 0.05, s * X, 1.3 + s * 0.2, 0, "#3d4a86", 9);
      }
      P.rod([-X - 0.06, H + 0.03, 0], [X + 0.06, H + 0.03, 0], 0.06, "#f8f6ee", 9);
      for (const x of [-2.2, 0.4, 2.7]) P.add(new T.CylinderGeometry(0.064, 0.064, 0.045, 9), "#c9c4b4", { at: [x, H + 0.03, 0], rot: [0, 0, Math.PI / 2] });
    });
    for (const s of [-1, 1]) { marks.floor("blob", s * 3.72, z, 0.7, 0.7, "#1c1712", 0.55); green.tuft(s * 3.95, z + back * 0.2, 0.26, r() * 3); }
  };
  goal(road, 0, -1, 0.012); goal(hedge, LONG, 1, -0.02);

  await pause();
  // ── by the touchline: cones, the bags, a net of balls, bottles, the umbrella nobody has claimed ──
  const cone = (x: number, z: number) => { field.in({ at: [x, 0, z], rot: [0, r() * 6, 0] }, () => { field.cyl(0.025, 0.105, 0.3, 0, 0.165, 0, (_x, y) => (y > -0.02 && y < 0.07 ? "#e6e2d8" : "#d9622b"), 8); field.box(0.27, 0.025, 0.27, 0, 0.013, 0, "#b84e22"); }); marks.floor("blob", x, z, 0.5, 0.5, "#1c1712", 0.5); };
  for (const z of [4.6, 11.5, 19, 27.4, 38, 52, 68]) cone(-HALF - 0.1 + (r() - 0.5) * 0.1, z);
  marks.floor("blob", -HALF - 1.2, 9.4, 1.5, 2.6, "#15110d", 0.6);
  field.in({ at: [-HALF - 1.2, 0, 9.4], rot: [0, -1.27, 0] }, () => {
    const hold = (x: number, z: number, y: number, c: string, w = 0.62) => field.in({ at: [x, 0, z], rot: [0, y, 0] }, () => { field.add(new T.CapsuleGeometry(0.15, w - 0.3, 3, 8), (_x, _y, _z, _nx, ny) => (Math.abs(ny) > 0.8 ? tone(c, -0.2) : c), { at: [0, 0.145, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.86] }); for (const s of [-1, 1]) field.box(0.03, 0.3, 0.27, s * w * 0.18, 0.15, 0, tone(c, 0.25)); });
    hold(-0.55, 0.05, 0.2, "#26324d", 0.72); hold(0.24, -0.16, -0.5, "#7a2430"); hold(0.05, 0.42, 0.9, "#1f2326", 0.55);
    for (const [x, y, z] of [[0.95, 0.11, 0.1], [1.12, 0.11, -0.08], [1.05, 0.3, 0.03]] as P3[]) field.ball(0.11, x, y, z, (_x, _y, _z, nx, ny, nz) => (Math.sin(nx * 7) * Math.sin(ny * 7 + 1) * Math.sin(nz * 7) > 0.22 ? "#30343a" : "#e4e2da"), 8);
    field.box(0.4, 0.2, 0.3, -1.2, 0.1, 0.16, "#3a6f8f", { shade: [0.7, 1] }); for (let i = 0; i < 4; i++) field.cyl(0.032, 0.035, 0.22, -1.32 + (i % 2) * 0.16, 0.23, 0.09 + Math.floor(i / 2) * 0.13, "#d8dfe0", 6);
  });
  field.in({ at: [-HALF - 0.6, 0.42, 16.6], rot: [1.95, -1.0, 0] }, () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, b = ((i + 1) / 8) * Math.PI * 2, q = (k: number, y: number): P3 => [Math.cos(k) * 0.62, y, Math.sin(k) * 0.62], c = i % 2 ? "#d8d2bd" : "#2f5d4a"; field.quad(q(b, 0), q(a, 0), [0, 0.24, 0], [0, 0.24, 0], c); field.quad(q(a, 0), q(b, 0), [0, 0.235, 0], [0, 0.235, 0], tone(c, -0.3)); } field.rod([0, 0.3, 0], [0, -0.62, 0], 0.01, "#8d9194", 5); });
  // the mower's shed, over by the path
  field.in({ at: [-35, 0, 33], rot: [0, Math.PI / 2, 0] }, () => { field.box(6, 2.5, 2.4, 0, 1.25, -1.2, "#3f5f50", { shade: [0.75, 1] }); for (let i = 0; i < 13; i++) field.box(0.16, 2.3, 0.05, -2.8 + i * 0.466, 1.25, 0.02, "#48695a"); field.box(6.05, 0.12, 0.08, 0, 2.46, 0.02, "#345245"); });

  // ── the edge of the park by the road: railings, the gate, the council's sign ──
  const pic = wireCanvas(gold ? "#54483c" : "#3f4d45"), wire = new Bag(T), CELL_R: [number, number, number, number] = [0.002, 0.004, 0.498, 0.996], CELL_S: [number, number, number, number] = [0.505, 0.27, 0.995, 0.995];
  const span = (x0: number, x1: number) => { const n = Math.round((x1 - x0) / 1.2); for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n; wire.quad([a, 0.02, RAILS], [b, 0.02, RAILS], [b, 1.08, RAILS], [a, 1.08, RAILS], "#ffffff", { cell: CELL_R }); } for (let x = x0; x <= x1; x += 3) road.box(0.05, 1.12, 0.05, x, 0.56, RAILS, "#3c4a42"); };
  span(-47, -16.6); span(-6.6, 47);
  for (const x of [-16.6, -6.6]) { road.box(0.16, 1.45, 0.16, x, 0.72, RAILS, "#c9c4b2", { shade: [0.65, 1] }); road.box(0.2, 0.08, 0.2, x, 1.47, RAILS, "#8f2f2a"); marks.floor("blob", x, RAILS, 0.8, 0.8, "#1c1712", 0.5); }
  road.rod([-16.5, 0.95, RAILS], [-17.9, 0.98, RAILS + 3.4], 0.04, "#b9b29c", 6); road.rod([-16.5, 0.4, RAILS], [-17.9, 0.98, RAILS + 3.4], 0.028, "#a9a28c", 5);
  road.in({ at: [-5.4, 0, -6.8], rot: [0, -0.42, 0] }, () => { for (const s of [-0.62, 0.62]) road.box(0.07, 2.2, 0.07, s, 1.1, -0.05, "#5d6b62"); road.box(1.44, 1.08, 0.04, 0, 1.66, -0.03, "#254a38"); });
  wire.in({ at: [-5.4, 0, -6.8], rot: [0, -0.42, 0] }, () => wire.panel(1.4, 1.05, 0, 1.66, 0, "#ffffff", { cell: CELL_S }));

  await pause();
  // ── the road: kerbs, lamps, the bus stop, whoever has parked there since Friday ──
  road.box(170, 0.13, 0.16, 0, 0.045, -9.42, "#8f8d86"); road.box(170, 0.13, 0.16, 0, 0.045, -16.08, "#8f8d86"); road.box(170, 0.1, 1.6, 0, 0.05, -8.55, "#77776f"); road.box(170, 0.1, 4.7, 0, 0.05, -18.5, "#7c7b74");
  marks.line("chalk", -60, -12.75, 60, -12.75, 0.12, "#dcdcd2", 0.6, 6);
  for (const x of [-18, 4, 26]) streetLamp(road, x, -16.6, 0, { h: 6.4, lit: 0, color: "#e9dcc0" });
  busShelter(road, null, { at: [11.5, 0.1, -17.1] }, { lit: 2 }); road.box(0.07, 3, 0.07, 8.6, 1.5, -16.5, "#4b5450"); road.box(0.52, 0.62, 0.05, 8.9, 2.9, -16.5, "#d9a12c"); road.box(0.4, 0.2, 0.06, 8.9, 2.92, -16.5, "#22303a");
  const parked = (x: number, c: string) => {
    road.in({ at: [x, 0, -15.1] }, () => {
      road.cbox(4.1, 0.62, 1.66, 0.18, 0, 0.6, 0, c, { shade: [0.6, 1.05] }); road.cbox(2.2, 0.52, 1.42, 0.2, -0.15, 1.13, 0, "#2b3438"); road.box(1.7, 0.05, 1.3, -0.15, 1.4, 0, c);
      for (const q of [-1.3, 1.3]) road.cyl(0.3, 0.3, 0.18, q, 0.3, 0.76, "#191a1b", 9, { rot: [Math.PI / 2, 0, 0] });
      for (const s of [-1, 1]) road.box(0.06, 0.13, 0.3, s * 2.03, 0.7, 0.5, s < 0 ? "#7c2620" : "#cfd2cb");
    });
    marks.floor("blob", x, -15.1, 5, 2.6, "#0e0e0e", 0.6);
  };
  parked(-8.5, "#5b7488"); parked(-2.4, "#8a3b33"); parked(20, "#a8a79e"); parked(-20.6, "#3d5a4a");
  const rows = terraces(T, renderer, kit, lit, { panes, lights: !gold, low, z: -21, paint: road }); add(rows.mesh); keep(rows);
  lit.value[1] = gold ? 0 : 1.15; lit.value[2] = gold ? 0 : 0.35;

  await pause();
  // ── far off: the town going up its hill, a mill chimney, pylons walking away ──
  const far = gold ? "#a77c6a" : "#8b9694", hill = gold ? "#7d5548" : "#67706f";
  for (const [z, y, k] of [[-53, 3, 0.05], [-77, 9, 0.35], [-107, 16, 0.6]]) for (let x = -92; x < 100; x += 33) {
    const c = mixHex(hill, far, k), L = 29; road.quad([x, y, z], [x + L, y, z], [x + L, y + 5, z], [x, y + 5, z], c); road.quad([x, y + 5, z + 0.4], [x + L, y + 5, z + 0.4], [x + L, y + 7.8, z - 4], [x, y + 7.8, z - 4], tone(c, -0.18));
    for (let i = 0; i < 5; i++) { const q = x + 3 + i * 5.8; road.quad([q - 0.4, y + 7.3, z - 3.5], [q + 0.4, y + 7.3, z - 3.5], [q + 0.4, y + 9.35, z - 3.5], [q - 0.4, y + 9.35, z - 3.5], tone(c, -0.1)); }
    road.quad([x - 4, -4, z + 1], [x + L + 4, -4, z + 1], [x + L + 4, y + 0.6, z + 1], [x - 4, y + 0.6, z + 1], mixHex(gold ? "#6f6040" : "#62705f", far, k));
  }
  road.cyl(1.3, 2.3, 34, 48, 28, -97, mixHex(gold ? "#8a5a48" : "#6d6f6e", far, 0.45), 10); road.cyl(1.6, 1.6, 0.9, 48, 43.5, -97, far, 10);
  { const pc = gold ? "#8d6c64" : "#7d8887", py = [{ x: -38, z: -63, h: 30, yaw: -0.37 }, { x: 10, z: -71, h: 33, yaw: -0.22 }, { x: 68, z: -89, h: 36, yaw: -0.07 }]; for (const p of py) pylon(road, p.x, p.z, p.h, p.yaw, pc); wires(road, py[0], py[1], pc); wires(road, py[1], py[2], pc); }

  await pause();
  // ── the other end: over the hedge the allotments, the backs of some gardens, three towers ──
  { const shed = (x: number, z: number, w: number, d: number, h: number, c: string, yaw = 0) => hedge.in({ at: [x, 0, z], rot: [0, yaw, 0] }, () => { hedge.box(w, h, d, 0, h / 2, 0, c, { shade: [0.75, 1] }); for (const s of [-1, 1]) hedge.quad(...(s < 0 ? [[-w / 2 - 0.1, h, -d / 2 - 0.1], [-w / 2 - 0.1, h, d / 2 + 0.1], [0, h + 0.62, d / 2 + 0.1], [0, h + 0.62, -d / 2 - 0.1]] : [[w / 2 + 0.1, h, d / 2 + 0.1], [w / 2 + 0.1, h, -d / 2 - 0.1], [0, h + 0.62, -d / 2 - 0.1], [0, h + 0.62, d / 2 + 0.1]]) as [P3, P3, P3, P3], tone(c, -0.3)); for (const q of [-1, 1]) hedge.prism([[-w / 2, h], [w / 2, h], [0, h + 0.6]], 0.02, tone(c, -0.06), { at: [0, 0, (q * d) / 2] }); });
    const Z = LONG;
    shed(-19, Z + 12.5, 2.4, 2, 2.1, "#6c5a45", 0.2); shed(-11.6, Z + 15, 2.8, 2.2, 2.2, "#4f6253", -0.15); shed(-4.4, Z + 12.2, 2.2, 1.9, 2.0, "#7a4a3c", 0.1); shed(3.6, Z + 14.4, 3.2, 2.2, 2.25, "#59646a", 0.05); shed(10.8, Z + 12.6, 2.3, 2, 2.1, "#80694c", -0.25); shed(18.5, Z + 15.4, 2.6, 2.1, 2.2, "#526048", 0.12); shed(26, Z + 12.8, 2.4, 2, 2.05, "#6b4b3f", 0);
    // a greenhouse, bean poles, a scarecrow of a coat on a stick
    hedge.box(3.4, 1.7, 2.1, -1.2, 0.85, Z + 18.6, "#8fa3a2", { shade: [0.8, 1.05] }); hedge.quad([-2.9, 1.7, Z + 17.5], [0.5, 1.7, Z + 17.5], [0.5, 2.45, Z + 18.6], [-2.9, 2.45, Z + 18.6], "#a8b9b6");
    for (let i = 0; i < 9; i++) { const x = 5.4 + i * 0.62, z = Z + 18 + (i % 2) * 0.9; hedge.rod([x, 0, z], [x + (i % 2 ? -0.2 : 0.2), 2.6, Z + 18.45], 0.018, "#7b6a4c", 3); }
    // the back gardens' fence, and the roofs behind it
    hedge.box(120, 1.8, 0.08, 0, 0.9, Z + 27, "#6e5b48", { shade: [0.75, 1] });
    for (let x = -58; x < 60; x += 9.4) { const c = ["#9a5a46", "#8d5544", "#a3705a"][Math.abs(Math.round(x)) % 3]; hedge.box(8, 5, 7, x, 2.5, Z + 41, c, { shade: [0.85, 1] }); hedge.quad([x + 4.3, 5, Z + 37.2], [x - 4.3, 5, Z + 37.2], [x - 4.3, 7.6, Z + 41], [x + 4.3, 7.6, Z + 41], "#5d6266"); for (const [q, y] of [[-2.1, 3.4], [1.6, 3.4], [-1.8, 1.2]]) hedge.quad([x + q + 0.7, y, Z + 37.45], [x + q - 0.7, y, Z + 37.45], [x + q - 0.7, y + 1.15, Z + 37.45], [x + q + 0.7, y + 1.15, Z + 37.45], "#3a4448"); }
    const c0 = mixHex(gold ? "#96705f" : "#7a8584", far, 0.35);
    for (const [x, z, w, h, yaw] of [[18, 77, 22, 27, 0.35], [-13, 91, 20, 33, 0.2], [-40, 69, 24, 24, -0.15]] as number[][]) hedge.in({ at: [x, 0, Z + z], rot: [0, yaw + Math.PI, 0] }, () => { hedge.box(w, h, 11, 0, h / 2, 0, c0); for (let y = 2.4; y < h - 1; y += 2.7) hedge.quad([-w / 2 + 0.6, y, 5.6], [w / 2 - 0.6, y, 5.6], [w / 2 - 0.6, y + 1.1, 5.6], [-w / 2 + 0.6, y + 1.1, 5.6], tone(c0, -0.14)); hedge.box(6, 2.6, 4, 0, h + 1.2, 0, tone(c0, -0.08)); });
  }

  await pause();
  // ── trees, hedges, tufts, leaves ──
  const leaf = gold ? "#ffffff" : "#e9efe6", tree = (x: number, z: number, h: number, y: number, kind?: "A" | "B") => { green.tree(x, z, h, y, leaf, kind); marks.floor("blob", x, z, 1.4, 1.4, "#1c1712", 0.5); };
  for (const [x, z, h, y] of [[-21.2, -6.4, 8.4, 0.4], [-7.1, -6.3, 6.6, 1.1], [7.4, -6.5, 9.6, 0.2], [17, -5.8, 8.8, 2.0], [33, -6.4, 9, 0.8], [30.4, 9, 9, 0.8], [31.6, 24, 10.5, 1.4], [30.8, 39, 8.6, 0.3], [31.4, 57, 10, 1.9], [30.6, 74, 8.4, 0.9], [-33.5, 14, 9.6, 2.2], [-34, 48, 9, 0.6], [-33.6, 70, 7.8, 1.7], [-24, LONG + 8.6, 9.4, 0.5], [-10.4, LONG + 9.3, 8.2, 1.3], [7.2, LONG + 8.8, 10, 0.9], [20, LONG + 9.4, 8.6, 0.2]] as [number, number, number, number][]) tree(x, z, h, y);
  // the very thin tree a man can fail to hide behind
  { const x = -5.4, z = -2.5; road.tube([[x, -0.05, z], [x + 0.02, 1.2, z - 0.01], [x - 0.03, 2.5, z + 0.02], [x + 0.03, 4.4, z]], 0.034, "#5a4a3a", 8, 5); tree(x, z, 5.6, 0.75, "A"); road.box(0.045, 1.25, 0.045, x + 0.16, 0.62, z + 0.05, "#7a6a4e"); road.box(0.22, 0.05, 0.03, x + 0.08, 1.05, z + 0.02, "#22201d"); }
  green.hedge(-32, HEDGE, 30, HEDGE, 2.1, 1.5); green.hedge(29.5, -5, 29.5, HEDGE - 1, 1.9, 1.3); green.hedge(-32.5, 8, -32.5, 28, 1.8, 1.2); green.hedge(-32.5, 40, -32.5, HEDGE - 1, 1.8, 1.2);
  for (let i = 0; i < 64; i++) { const e = i % 4, x = e === 0 ? -29.4 - r() * 2 : e === 1 ? -44 + r() * 90 : e === 2 ? HALF + 1 + r() * 3 : -28 + r() * 54, z = e === 0 ? 6 + r() * 60 : e === 1 ? RAILS + 0.25 + r() * 0.5 : e === 2 ? r() * 70 : LONG + 4.6 + r() * 1.8; if (e === 1 && x > -17.5 && x < -5) continue; green.tuft(x, z, 0.24 + r() * 0.3, r() * 3, leaf); }
  for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1; green.tuft(s * (4.4 + r() * 9), i < 7 ? -1.6 - r() * 4 : LONG + 1.6 + r() * 4, 0.16 + r() * 0.16, r() * 3, leaf); }
  if (!gold) for (let i = 0; i < 40; i++) { const e = i % 3; green.leaves(e === 0 ? -20 + r() * 40 : e === 1 ? -26 - r() * 3 : -20 + r() * 40, e === 0 ? -1 - r() * 5.6 : e === 1 ? 4 + r() * 40 : LONG + 1 + r() * 5, 0.5 + r() * 0.4, r() * 6, 0.014 + r() * 0.004); }

  await pause();
  // ── the people who turned up ──
  // two lots, one at each end: only the lot in the picture is drawn. (They stand 30 m off: seven sides are plenty.)
  const crowds = [recCrowd().filter((f) => f.z < LONG / 2), recCrowd().filter((f) => f.z >= LONG / 2)].map((l) => { const c = keep(crowdMesh(T, kit, l, true)); add(c.mesh); return c; });
  for (const f of recCrowd()) marks.floor("blob", f.x, f.z, 0.95, 0.8, "#14110d", 0.55);
  // ── and a dog that is nobody's ──
  const dog = keep(new Limbs(T, kit, mongrel(T), 1, ["#ffffff"], { lean: 0, bob: 0.02 })); add(dog.mesh);
  const pet = dogBrain();

  // ── the old car by the gate, its lamps on ──
  let car: ReturnType<typeof oldHatch> | null = null;
  if (g.oldCar) {
    const at: P3 = [-13, 0, -4.5], yaw = 0.26; car = keep(oldHatch(T, kit)); car.group.position.set(...at); car.group.rotation.y = yaw; add(car.group);
    car.group.traverse((m: any) => { m.castShadow = false; }); car.set("lamps", 1); car.set("driver", gold ? 0 : 1); car.set("wet", gold ? 0 : 0.85); car.set("inside", gold ? 0 : 0.42); car.set("wipers", 0);
    marks.floor("blob", at[0], at[2], 2.3, 4.3, "#0c0b0a", 0.8, yaw);
  }

  await pause();
  // ── all of it onto the graphics card: one draw a bag ──
  const mat = keep(paintMat(kit, lit));
  for (const [b, n] of [[road, "road"], [field, "field"], [hedge, "far end"]] as [Bag, string][]) { const m = add(b.mesh(mat, { cast: false, receive: false, name: n })); keep(m.geometry); }
  for (const m of green.meshes(lit, { cast: false })) add(m); keep(green);
  add(marks.mesh()); keep(marks);
  { const t = keep(tex(T, pic, { aniso: 8 })), m = keep(paintMat(kit, lit, { map: t, transparent: true, alphaTest: 0.02, side: T.DoubleSide, card: true })), w = add(wire.mesh(m, { cast: false, receive: false, name: "wire", order: 3 })); keep(w.geometry); }
  const rain = g.rain ? keep(rainField(T, low, { k: 0.17, wind: [1.1, 2.1], color: "#ccd6d6" })) : null; if (rain) add(rain.group);

  // ── as it goes ──
  let t = 0, cheer = 0, end: PlaceLive["end"] | null = null, shotT = 0;
  const turn = () => {
    end = live.end; const far = end === "hedge"; crowds[0].mesh.visible = !far; crowds[1].mesh.visible = far;
    group.rotation.y = far ? Math.PI : 0; group.position.z = far ? LONG : 0; group.updateMatrixWorld(true);
    ground.u.uRect.value.set(...(far ? [-RECT[0], LONG - RECT[1], -1 / RECT[2], -1 / RECT[3]] as const : [RECT[0], RECT[1], 1 / RECT[2], 1 / RECT[3]] as const));
    ground.u.tE.value = envs[end];
  };
  turn();
  if (typeof window !== "undefined") (window as unknown as { __storyGroundGroup?: unknown }).__storyGroundGroup = group; // the bench counts it
  return {
    group,
    cheer(v) { cheer = Math.max(cheer, v); },
    setNight() { /* the park has no lights */ },
    setColours() { /* nobody here is wearing a scarf */ },
    update(dt, ball) {
      t += dt; cheer = Math.max(0, cheer - dt * 0.24);
      if (live.end !== end) { turn(); pet.home(); }
      ground.u.uT.value = t; sky.update(t); rain?.update(t); crowds[end === "hedge" ? 1 : 0].update(t, cheer);
      const flip = end === "hedge", b = ball ? { x: flip ? -ball.x : ball.x, z: flip ? LONG - ball.y : ball.y, h: ball.z } : null;
      dog.set(0, pet.step(dt, t, flip, b), 0.86);
    },
    camera(camera, dt) {
      if (live.shot !== "wide") { shotT = 0; return; }
      shotT += dt;
      const s = live.wide ?? WIDE[end ?? "road"], tall = camera.aspect < 0.8, creep = Math.min(1, shotT / 5) * 0.9;
      const dx = s.to[0] - s.at[0], dz = s.to[2] - s.at[2], d = Math.hypot(dx, dz);
      camera.position.set(s.at[0] + (dx / d) * creep, s.at[1], s.at[2] + (dz / d) * creep);
      camera.up.set(0, 1, 0); camera.lookAt(...s.to);
      camera.fov = tall ? s.fov[0] : s.fov[1]; camera.near = 0.25; camera.far = 700; camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    },
    dispose() { for (const x of own) x.dispose(); group.removeFromParent(); },
  };
}

/** Stood on the touchline side of it, head height: the goal, the road, the roofs, the chimney over them (match metres). */
const WIDE: Record<PlaceLive["end"], Shot> = {
  road: { at: [-13.5, 1.75, 23], to: [0.6, 3.3, -12], fov: [56, 40] },
  hedge: { at: [-13.5, 1.75, 24], to: [0.6, 3.1, -12], fov: [56, 40] },
};

/** Fourteen people and none of them had anything better to do. Nobody stands in the way of a goal. */
function recCrowd(): Fan[] {
  const L = LONG, back = Math.PI, side = Math.PI / 2;
  return [
    // by the road goal
    { x: 6.3, z: -2.4, yaw: -0.25, h: 1.72, pose: "brolly", brolly: "#3c4f68", top: "cap", topColour: "#5b5648", coat: "#6b6352", legs: "#3a3c42", skin: "#e3b48f", coatTo: "knee", wide: 1.08 },
    { x: 7.35, z: -2.7, yaw: -0.4, h: 1.63, pose: "mug", top: "bun", topColour: "#8d8a86", coat: "#7b3341", legs: "#2b2e36", skin: "#e8bd9b", coatTo: "thigh", scarf: "#d9cfae" },
    { x: 8.5, z: -1.9, yaw: -0.5, h: 1.28, pose: "call", top: "beanie", topColour: "#c0452f", coat: "#d9a12c", legs: "#33476b", boots: "#3f7a52", skin: "#f0c8a6", coatTo: "hip" },
    { x: -6.6, z: -3.1, yaw: 0.35, h: 1.84, pose: "folded", top: "hood", coat: "#3b4a44", legs: "#3d4757", skin: "#d6a27c", coatTo: "thigh", wide: 1.12 },
    { x: -7.7, z: -3.6, yaw: 0.7, h: 1.7, pose: "phone", top: "hair", topColour: "#1f1a18", coat: "#26282d", legs: "#6d7178", boots: "#e4e2dc", skin: "#a8714c", coatTo: "hip" },
    { x: 12.4, z: -3.3, yaw: -0.5, h: 1.76, pose: "pockets", top: "bald", coat: "#41526e", legs: "#2e3036", skin: "#dfae8c", coatTo: "thigh", wide: 1.1 },
    // by the hedge goal
    { x: -6.4, z: L + 2.6, yaw: back - 0.2, h: 1.8, pose: "pockets", top: "beanie", topColour: "#2f3b52", coat: "#5a4632", legs: "#30343c", skin: "#e0b08c", coatTo: "thigh" },
    { x: -7.5, z: L + 2.9, yaw: back - 0.5, h: 1.66, pose: "folded", top: "hood", coat: "#8a3d36", legs: "#2c3038", skin: "#e9c09c", coatTo: "thigh" },
    { x: 7.1, z: L + 2.3, yaw: back + 0.3, h: 1.78, pose: "hips", top: "hair", topColour: "#5d5a56", coat: "#35503f", legs: "#575048", skin: "#d9a47e", coatTo: "hip", wide: 1.14, scarf: "#c9c2ad" },
    { x: 8.3, z: L + 3.4, yaw: back + 0.5, h: 1.74, pose: "brolly", brolly: "#7c2c33", top: "hair", topColour: "#2b211b", coat: "#4b4f57", legs: "#26282d", skin: "#8d5a3b", coatTo: "knee" },
    { x: 12.6, z: L + 1.9, yaw: back + 0.6, h: 1.34, pose: "call", top: "hood", coat: "#3f73a0", legs: "#41444c", boots: "#c0452f", skin: "#eec4a0", coatTo: "hip" },
    // along the touchline by the path
    { x: -26.3, z: 13.4, yaw: side + 0.2, h: 1.75, pose: "mug", top: "cap", topColour: "#33383f", coat: "#5d6b52", legs: "#3c3a3e", skin: "#ddaa85", coatTo: "thigh", wide: 1.1 },
    { x: -26.5, z: 14.5, yaw: side + 0.3, h: 1.68, pose: "behind", top: "hair", topColour: "#a5a19b", coat: "#2f3b52", legs: "#4d4a46", skin: "#e7bc98", coatTo: "knee" },
    { x: -26.4, z: 21.5, yaw: side + 0.1, h: 1.82, pose: "pockets", top: "hood", coat: "#6d7178", legs: "#2f3238", skin: "#7d5036", coatTo: "thigh" },
  ];
}

/** The dog: a trot about behind the goal, a good sniff; and when the ball goes past, he is off after it. */
function dogBrain() {
  const ends = { road: new Loop([[-3.4, -3.2], [0.6, -2.6], [4.2, -3.4], [3.4, -5.4], [-0.6, -4.8], [-4.2, -5.6]]), hedge: new Loop([[-3.2, LONG + 2.8], [0.4, LONG + 2.2], [3.6, LONG + 3], [2.8, LONG + 4.8], [-0.8, LONG + 4.2], [-3.8, LONG + 5]]) };
  let gone = 4, legs = 0, at: { x: number; z: number; yaw: number } | null = null, chase = false, v = 0;
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  return {
    home() { at = null; chase = false; gone = 4; },
    step(dt: number, t: number, flip: boolean, ball: { x: number; z: number; h: number } | null) {
      const way = flip ? ends.hedge : ends.road, out = !!ball && (flip ? ball.z > LONG + 0.4 : ball.z < -0.4), line = flip ? LONG + 1.1 : -1.1;
      const beat = (t % 8.5) / 8.5, walking = beat < 0.6;
      if (!at) at = way.at(gone);
      chase = out;
      let tx: number, tz: number, want: number;
      if (chase && ball) { tx = ball.x; tz = flip ? Math.min(HEDGE - 1.2, ball.z) : Math.max(RAILS + 0.7, ball.z); const d = Math.hypot(tx - at.x, tz - at.z); want = d > 0.7 ? 7.2 : 0; }
      else { if (walking) gone += dt * 1.25; const p = way.at(gone); tx = p.x; tz = p.z; const d = Math.hypot(tx - at.x, tz - at.z); want = d > 0.12 ? Math.min(4, 0.6 + d * 2.2) : 0; }
      v += (want - v) * Math.min(1, dt * 7);
      const dx = tx - at.x, dz = tz - at.z, d = Math.hypot(dx, dz);
      if (v > 0.05 && d > 0.05) { const go = Math.min(d, v * dt); at.yaw += wrap(Math.atan2(dx, dz) - at.yaw) * Math.min(1, dt * 8); at.x += (dx / d) * go; at.z += (dz / d) * go; legs += go; }
      if (!flip) at.z = Math.min(at.z, line); else at.z = Math.max(at.z, line);
      const sniff = !chase && !walking ? Math.sin(((beat - 0.6) / 0.4) * Math.PI) : 0;
      return { x: at.x, z: at.z, yaw: at.yaw, gone: legs, go: Math.min(1, v / 2.6), head: 0.12 + sniff * (0.95 + 0.08 * Math.sin(t * 9)) };
    },
  };
}

/** Railings on the left half (1.2 m of them), the council's sign on the right. */
function wireCanvas(iron: string): HTMLCanvasElement {
  const [c, g] = cv(512, 256);
  g.fillStyle = iron; for (let i = 0; i < 10; i++) g.fillRect(9 + i * 25.6, 26, 4.4, 230); g.fillRect(0, 30, 256, 9); g.fillRect(0, 214, 256, 8);
  g.fillStyle = "rgba(255,255,255,0.14)"; for (let i = 0; i < 10; i++) g.fillRect(9 + i * 25.6, 26, 1.3, 230);
  g.save(); g.translate(258, 0); g.scale(1.26, 1.24);
  const w = 200, h = 150; g.fillStyle = "#2c5a43"; g.fillRect(0, 0, w, h); g.strokeStyle = "#e9e6d8"; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = "#f0eddf"; g.textAlign = "center";
  g.font = "900 30px Arial, sans-serif"; g.fillText("THE REC", w / 2, 42); g.font = "700 13px Arial, sans-serif"; g.fillText("KINGSMOOR TOWN COUNCIL", w / 2, 63); g.font = "700 12px Arial, sans-serif"; ["NO GOLF", "NO MOTORBIKES", "NO FIRES", "DOGS MUST BE WITH SOMEBODY"].forEach((s, i) => g.fillText(s, w / 2, 86 + i * 16));
  g.restore();
  return c;
}
