/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE CAGE (story mode, 25 Dec 2026): a small hard court at the bottom of an estate, wire all round it, a goal and
 * eight numbers painted on the boards at its far end. One light works, the other is dead. Always night.
 *
 * Its data (marks, wide shot, solids) is in presets/storyLocationsOut.ts CAGE. Options and switches: light (1; goes off
 * with an orange ember), buzz (0..1, how badly it flickers), frost (December: 1), chips (a paper of them on the wall by
 * the gate), pigeon (1). Calls: rattle { at: [x, y, z], k } the ball hits wire or board · buzz · pigeon (off it goes) ·
 * breath { at: [x, y, z], yaw } one breath you can see.
 *
 * chainCanvas, chainFence and goalBoards are plain functions: the match's own cage is made of them too.
 */
import { SKIES, Signs, mirrorRoofs, passers, railCanvas, smear, type Sheet, type Stage } from "./storyOutStage";
import { Town, flats, streetLamp, wheelieBin, type Panes } from "./storyOutTown";
import { Bag, Decals, Greens, cv, grassTile, groundMat, hardTile, maskCanvas, mixHex, mudTile, paintMat, panorama, patch, rand, tex, tone, type P3 } from "./storyOutKit";
import { CAGE } from "./presets/storyLocationsOut";

/** One tile of chain-link: this many metres across and up. */
export const CHAIN_TILE = 0.56;
/** Chain-link, eight diamonds a tile: the wire has a light side and a dark side, and a knuckle where two cross. */
export function chainCanvas(color = "#8d969b"): HTMLCanvasElement {
  const [c, g] = cv(256, 256), q = 32;
  const net = (w: number, col: string, dx: number, dy: number) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let k = -9; k <= 17; k++) { g.moveTo(k * q + dx - 8, -8 + dy); g.lineTo(k * q + 272 + dx - 8, 272 - 8 + dy); g.moveTo(k * q + dx + 8, -8 + dy); g.lineTo(k * q - 272 + dx + 8, 272 - 8 + dy); } g.stroke(); };
  net(4.6, "rgba(10,13,18,0.92)", 0.9, 0.9); net(3.1, color, 0, 0); net(1.1, tone(color, 0.5), -0.7, -0.7);
  g.fillStyle = tone(color, 0.32); for (let i = 0; i <= 16; i++) for (let j = 0; j <= 16; j++) if ((i + j) % 2 === 0) g.fillRect(i * 16 - 1.6, j * 16 - 2.6, 3.2, 5.2);
  return c;
}
/** The wire's own shake when something hits it: a dent that runs out along the fence and rings. For paintMat's `move`. */
export function shakeMove(T: any) {
  const uniforms = { uHit: { value: new T.Vector4(0, 1, 0, -99) }, uHitK: { value: 0 }, uShT: { value: 0 } };
  return {
    uniforms,
    move: {
      key: "shake", uniforms, head: "uniform vec4 uHit; uniform float uHitK, uShT;",
      body: "  { float q = uShT - uHit.w, d = distance(position, uHit.xyz); if (q > 0.0 && q < 3.0) transformed += normal * uHitK * exp(-q * 2.6) * exp(-d * 0.42) * (sin(q * 46.0 - d * 5.0) * 0.045 + sin(q * 27.0) * 0.03 - exp(-q * 14.0) * 0.12); }",
    },
    hit(at: P3, k: number, t: number) { uniforms.uHit.value.set(at[0], at[1], at[2], t); uniforms.uHitK.value = k; },
  };
}
/**
 * A run of fence from a to c (x, z; straight along x or z), its wire facing `side` of that way: posts, a top rail, wire
 * in small pieces so that it can shake. `from`: wire only above this height (boards below it).
 */
export function chainFence(wire: Bag, posts: Bag, a: [number, number], c: [number, number], o: { h?: number; step?: number; from?: number; steel?: string; lean?: boolean } = {}) {
  const h = o.h ?? 4, st = o.steel ?? "#7f888c", L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / (o.step ?? 2.9))), at = (k: number): [number, number] => [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k], y0 = o.from ?? 0.03, ny = h - y0 > 2.2 ? 3 : 1;
  for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); posts.cyl(0.036, 0.038, h + 0.08, x, h / 2, z, st, 7, { shade: [0.7, 1] }); posts.ball(0.045, x, h + 0.05, z, tone(st, 0.12), 6); }
  for (let i = 0; i < n * 2; i++) for (let j = 0; j < ny; j++) { const [x0, z0] = at(i / (n * 2)), [x1, z1] = at((i + 1) / (n * 2)), b0 = y0 + ((h - y0) * j) / ny, b1 = y0 + ((h - y0) * (j + 1)) / ny; wire.quad([x0, b0, z0], [x1, b0, z1], [x1, b1, z1], [x0, b1, z0], "#ffffff", { metre: 1 / CHAIN_TILE }); }
  const rail = (y: number, r: number) => posts.rod([a[0], y, a[1]], [c[0], y, c[1]], r, st, 6);
  rail(h, 0.026); if (y0 < 0.5) rail(0.06, 0.012); if (h > 3) rail(Math.max(y0, h / 2), 0.012);
}

/** The painted boards at the end of the cage, in metres: this wide and high, the goal's inside in the middle at the bottom. */
export const BOARDS = { w: 9.76, h: 2.72, goal: [7.32, 2.44] as [number, number] };
/** Where number n (1 2 3 4 along the top, 5 6 7 8 along the bottom) is on the boards: metres from the goal's middle, and up. */
export const numberAt = (n: number): [number, number] => [(((n - 1) % 4) - 1.5) * (BOARDS.goal[0] / 4), n <= 4 ? 1.82 : 0.68];
/** Eight sheets of old green ply, a goal in white gloss, eight numbers, and every ball that ever hit them. Two halves, one over the other. */
export function goalBoards(): HTMLCanvasElement {
  const W = 1024, H = 256, [c, g] = cv(W, H), r = rand(61), X = (m: number) => (m / BOARDS.w + 0.5) * W, Y = (m: number) => H - (m / BOARDS.h) * H, M = W / BOARDS.w;
  for (let i = 0; i < 8; i++) {
    const x = (i * W) / 8, base = ["#3a5c4c", "#345446", "#3f6251", "#2f4c40", "#3b5a4e", "#365a48", "#43604f", "#324f44"][i]; g.fillStyle = base; g.fillRect(x, 0, W / 8, H);
    for (let k = 0; k < 16; k++) { g.fillStyle = `rgba(${r() < 0.5 ? "14,24,20" : "150,176,158"},${0.04 + r() * 0.07})`; g.fillRect(x + r() * 128, 0, 1 + r() * 9, H); }
  }
  // what the rain has brought down, damp and moss along the bottom, a panel somebody has kicked in and nailed back
  for (let i = 0; i < 46; i++) { const x = r() * W, w = 3 + r() * 16, h = 40 + r() * 190, l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, `rgba(16,24,22,${0.16 + r() * 0.22})`); l.addColorStop(1, "rgba(16,24,22,0)"); g.fillStyle = l; g.fillRect(x, 0, w, h); }
  { const l = g.createLinearGradient(0, H * 0.72, 0, H); l.addColorStop(0, "rgba(20,26,22,0)"); l.addColorStop(1, "rgba(20,26,22,0.72)"); g.fillStyle = l; g.fillRect(0, H * 0.72, W, H * 0.28); }
  g.fillStyle = "#6f7a6a"; g.fillRect(X(3.75), Y(1.1), 0.62 * M, 0.5 * M); g.fillStyle = "rgba(0,0,0,0.5)"; for (const [a, b] of [[3.79, 1.06], [4.32, 1.06], [3.79, 0.65], [4.32, 0.65]]) g.fillRect(X(a), Y(b), 3, 3);
  // white gloss, by hand: two coats that do not quite meet, and its runs
  const coat = (x0: number, y0: number, x1: number, y1: number, w: number, k: number) => { g.strokeStyle = `rgba(238,241,232,${k})`; g.lineCap = "round"; g.lineWidth = w; g.beginPath(); const n = 14; for (let i = 0; i <= n; i++) { const q = i / n, wx = (r() - 0.5) * 1.8, wy = (r() - 0.5) * 1.8; if (i) g.lineTo(x0 + (x1 - x0) * q + wx, y0 + (y1 - y0) * q + wy); else g.moveTo(x0, y0); } g.stroke(); };
  const [gw, gh] = [BOARDS.goal[0] / 2 + 0.06, BOARDS.goal[1] + 0.06], run = (x: number, y: number, l: number, w = 2) => { g.fillStyle = "rgba(236,239,230,0.8)"; g.fillRect(x, y, w, l); g.beginPath(); g.arc(x + w / 2, y + l, w * 0.8, 0, 7); g.fill(); };
  for (const [k, o] of [[0.62, 1.6], [0.9, 0]] as [number, number][]) { coat(X(-gw) + o, H, X(-gw) + o, Y(gh), 13, k); coat(X(gw) + o, H, X(gw) + o, Y(gh), 13, k); coat(X(-gw), Y(gh) + o, X(gw), Y(gh) + o, 13, k); }
  for (let i = 0; i < 24; i++) run(X(-gw + r() * gw * 2), Y(gh) + 4, 5 + r() * 26, 1.4 + r() * 1.4);
  g.textAlign = "center"; g.textBaseline = "middle";
  for (let n = 1; n <= 8; n++) {
    const [mx, my] = numberAt(n), x = X(mx), y = Y(my); g.save(); g.translate(x, y); g.rotate((r() - 0.5) * 0.12); g.lineJoin = "round"; g.font = "900 78px 'Arial Black', Arial, sans-serif";
    g.strokeStyle = "rgba(20,28,24,0.5)"; g.lineWidth = 3; g.strokeText(String(n), 2, 5); g.fillStyle = "rgba(240,243,234,0.95)"; g.fillText(String(n), 0, 3); g.restore();
    for (let k = 0; k < 3; k++) run(x - 18 + r() * 36, y + 22 + r() * 8, 6 + r() * 24, 1.3 + r());
  }
  // worn through
  g.globalAlpha = 0.5; for (let i = 0; i < 260; i++) { g.fillStyle = ["#35564a", "#2c473c", "#3d6050"][i % 3]; g.beginPath(); g.ellipse(r() * W, r() * H, 0.8 + r() * 3.6, 0.6 + r() * 2, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
  // ball marks: mud rings with the ball's own seams in them, most of them nowhere near a number
  for (let i = 0; i < 74; i++) {
    const near = i % 3 !== 0, x = near ? X(-4.3 + r() * 4.6) : r() * W, y = near ? Y(0.2 + Math.pow(r(), 1.5) * 2.2) : r() * H, q = 0.11 * M * (0.86 + r() * 0.3), k = 0.12 + r() * 0.26, col = r() < 0.6 ? "196,186,160" : "22,24,20";
    g.fillStyle = `rgba(${col},${k * 0.55})`; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.strokeStyle = `rgba(${col},${k})`; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, q * 0.92, r() * 6, r() * 6 + 3.6); g.stroke(); g.lineWidth = 1; g.beginPath(); for (let j = 0; j < 5; j++) { const a = (j / 5) * 6.283 + i; g.moveTo(x + Math.cos(a) * q * 0.36, y + Math.sin(a) * q * 0.36); g.lineTo(x + Math.cos(a) * q * 0.88, y + Math.sin(a) * q * 0.88); } g.stroke();
  }
  g.save(); g.translate(X(-4.42), Y(1.62)); g.rotate(-0.12); g.strokeStyle = "rgba(214,120,60,0.85)"; g.lineWidth = 3.4; g.lineJoin = "round"; g.font = "italic 900 34px Arial, sans-serif"; g.strokeText("MOZ", 0, 0); g.restore();
  g.fillStyle = "rgba(8,12,11,0.75)"; for (let i = 1; i < 8; i++) g.fillRect((i * W) / 8 - 1, 0, 2, H); g.fillStyle = "rgba(170,178,172,0.6)"; for (let i = 0; i < 8; i++) for (const y of [8, H / 2, H - 9]) for (const q of [6, 120]) g.fillRect((i * W) / 8 + q, y, 2, 2);
  const [b, h] = cv(512, 512); h.drawImage(c, 0, 0, 512, 256, 0, 0, 512, 256); h.drawImage(c, 512, 0, 512, 256, 0, 256, 512, 256);
  return b;
}
/** The boards as a mesh's shape, standing on the floor with their middle at x on z, facing +z: small pieces, so that they can shake. */
export function boardQuads(b: Bag, x: number, z: number) {
  const { w, h } = BOARDS, nx = 16, ny = 3, e = 0.75 / 512;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const half = i < nx / 2 ? 0 : 1, k = (i % (nx / 2)) / (nx / 2), k1 = k + 2 / nx, v0 = (half ? 0 : 0.5) + (j / ny) * 0.5, x0 = x - w / 2 + (i * w) / nx, y0 = (j * h) / ny;
    b.quad([x0, y0, z], [x0 + w / nx, y0, z], [x0 + w / nx, y0 + h / ny, z], [x0, y0 + h / ny, z], "#ffffff", { cell: [Math.max(k, e), v0 + (j === 0 ? e : 0), Math.min(k1, 1 - e), v0 + 0.5 / ny - (j === ny - 1 ? e : 0)] });
  }
}

/** A gasholder a long way off: a ring of iron columns, and the drum half way up inside it. */
function gasholder(b: Bag, x: number, z: number, r: number, h: number, color: string, up = 0.42) {
  const T = b.T, n = 16, at = (i: number, y: number, q = r): P3 => [x + Math.cos((i / n) * 6.2832) * q, y, z + Math.sin((i / n) * 6.2832) * q];
  for (let i = 0; i < n; i++) { b.rod(at(i, 0), at(i, h), 0.3, color, 4); for (const k of [0.36, 0.7, 1]) b.rod(at(i, h * k), at(i + 1, h * k), k === 1 ? 0.3 : 0.2, color, 3); b.rod(at(i, h * 0.7), at(i + 1, h), 0.08, color, 3); b.rod(at(i + 1, h * 0.7), at(i, h), 0.08, color, 3); }
  b.add(new T.CylinderGeometry(r * 0.93, r * 0.93, h * up, 20, 1, true), tone(color, 0.03), { at: [x, (h * up) / 2, z] }); b.add(new T.SphereGeometry(r * 1.6, 20, 4, 0, 6.2832, 0, 0.62), tone(color, 0.05), { at: [x, h * up - r * 1.6 * Math.cos(0.62), z] });
}

/** A low block of flats with a walkway along the front of each floor: doors, windows, a lamp by some of the doors, stairs at the end. */
function deckBlock(b: Bag, rails: Bag, o: { x0: number; x1: number; z: number; wall: string; lamp: number; room: number; tv: number; stair: number; lamps: (at: P3) => void }) {
  const r = rand(29), n = Math.round((o.x1 - o.x0) / 4.3), w = (o.x1 - o.x0) / n, F = 2.85, z = o.z, dark = "#1c2433", doors = ["#7a2f2a", "#2f4a63", "#3a5a46", "#6a5a3a", "#54395a", "#8a8472"];
  b.box(o.x1 - o.x0, F * 3 + 0.5, 0.3, (o.x0 + o.x1) / 2, (F * 3 + 0.5) / 2, z - 0.15, o.wall, { shade: [0.78, 1] });
  for (let f = 1; f <= 3; f++) { b.box(o.x1 - o.x0 + 0.2, 0.24, f === 3 ? 1.75 : 1.5, (o.x0 + o.x1) / 2, F * f, z + 0.72, tone(o.wall, f === 3 ? -0.2 : 0.1)); if (f < 3) rails.quad([o.x0, F * f + 0.1, z + 1.42], [o.x1, F * f + 0.1, z + 1.42], [o.x1, F * f + 1.18, z + 1.42], [o.x0, F * f + 1.18, z + 1.42], "#ffffff", { uv: undefined, metre: 1 }); }
  for (let i = 0; i < n; i++) {
    const x = o.x0 + i * w;
    // garages and the bin store under it all
    b.box(2.6, 2.05, 0.06, x + 1.75, 1.04, z + 0.04, ["#3b4552", "#46423e", "#39474a"][i % 3], { shade: [0.7, 1] }); for (let k = 0; k < 5; k++) b.box(2.6, 0.025, 0.02, x + 1.75, 0.3 + k * 0.4, z + 0.08, "#2a313b"); b.box(0.24, 2.7, 0.3, x, 1.35, z + 1.3, tone(o.wall, -0.1));
    for (let f = 1; f <= 2; f++) {
      const y = F * f + 0.12, flip = (i + f) % 2 === 1, X = (a: number, l: number) => (flip ? x + w - a - l : x + a), c = doors[Math.floor(r() * doors.length)], q = r(), on = q < 0.46, tv = i === 1 && f === 2;
      b.box(0.95, 2.1, 0.06, X(0.35, 0.95) + 0.475, y + 1.05, z + 0.03, c, { shade: [0.8, 1.05] }); b.panel(0.36, 0.5, X(0.35, 0.95) + 0.475, y + 1.6, z + 0.065, on ? "#ffd89a" : dark, { lit: on ? o.room : 0 });
      b.panel(1.75, 1.15, X(1.75, 1.75) + 0.875, y + 1.42, z + 0.02, tv ? "#7ea6ff" : on ? mixHex("#ffcf87", ["#ffb36a", "#ffe6b8", "#f2a65a"][Math.floor(r() * 3)], 0.6) : dark, { lit: tv ? o.tv : on ? o.room : 0, shade: [0.72, 1] }); for (const k of [0, 0.5, 1]) b.box(0.06, 1.2, 0.05, X(1.75, 1.75) + 1.75 * k, y + 1.42, z + 0.045, "#c9ccc8"); b.box(1.85, 0.07, 0.12, X(1.75, 1.75) + 0.875, y + 0.82, z + 0.07, "#a7a9a2");
      if (on && !tv) for (const s of [0.13, 0.87]) b.panel(0.4, 1.12, X(1.75, 1.75) + 1.75 * s, y + 1.42, z + 0.028, ["#b9704a", "#8d8f7a", "#a8896a"][i % 3], { lit: o.room });
      const lamp = q > 0.3 && q < 0.86, lx = X(1.44, 0.22) + 0.11; b.cbox(0.26, 0.15, 0.1, 0.03, lx, y + 2.06, z + 0.07, lamp ? "#ffe2b0" : "#59616b", { lit: lamp ? o.lamp : 0 }); if (lamp) o.lamps([lx, y + 2.04, z + 0.2]);
      if (r() < 0.4) wheelieBin(b, { at: [X(3.6, 0.4) + 0.2, y, z + 0.45], scale: 0.8 }, "#2f3d38"); else if (r() < 0.5) for (let k = 0; k < 4; k++) b.box(0.42, 0.55, 0.02, X(3.0, 1) + 0.2 + k * 0.3, y + 1.9 - (k % 2) * 0.05, z + 1.2, ["#c9c4b6", "#7e8fa8", "#b5564a", "#d8d2c0"][k]);
    }
  }
  // the stairs: a tower with a strip of cold light down it
  const X = o.x1 + 1.55, H = F * 3 + 2.3; b.box(3.1, H, 3.6, X, H / 2, z - 0.1, tone(o.wall, -0.08), { shade: [0.8, 1] }); b.panel(1.15, H - 2.9, X, 2.5 + (H - 2.9) / 2, z + 1.715, "#a9b48e", { lit: o.stair, shade: [0.7, 1] }); for (let i = 0; i <= 7; i++) b.box(1.25, 0.07, 0.06, X, 2.5 + ((H - 2.9) * i) / 7, z + 1.73, "#4a525c"); for (const s of [-0.6, 0, 0.6]) b.box(0.06, H - 2.9, 0.06, X + s, 2.5 + (H - 2.9) / 2, z + 1.73, "#4a525c");
  for (let i = 0; i < 6; i++) b.add(new b.T.BoxGeometry(1.1, 0.12, 0.03), "#59636c", { at: [X, 3.2 + i * 1.24, z + 1.7], rot: [0, 0, i % 2 ? 0.7 : -0.7] }); b.box(1.2, 2.15, 0.08, X, 1.08, z + 1.72, "#33485e"); b.box(1.5, 0.12, 0.5, X, 2.3, z + 1.9, tone(o.wall, 0.08));
}

export function buildCage(S: Stage) {
  const { T, kit } = S, C = CAGE, r = rand(97), frost = S.opt("frost", 0), GX = C.goal, ROOM = 1, LAMP = 2, STAIR = 3, TV = 4, DECK = 5, FAR = 6, HOUSE = 7;
  const panes: Panes = { low: "#0c1220", high: "#22304e", room: "#ffcf87", net: "#36425c" };
  const town = new Town(T, kit, panes), P = town.paint, marks = new Decals(T), signs = new Signs(T), green = new Greens(T, kit, 0.3), wire = new Bag(T), rails = new Bag(T), steel = "#7f898e";
  S.sky({ ...SKIES["street-night"], mid: "#182341", low: "#38395a", ...(frost ? { cover: 0.5, stars: 0.9, townK: 0.85 } : { cover: 0.84, townK: 1.05 }) });

  // ── the ground: a worn hard court, a path to its gate, thin grass, a puddle in every dip ──
  const rect: [number, number, number, number] = [-24, -26, 46, 46];
  const mask = maskCanvas(rect, 512, 512, {
    b(g, X, Z, M) { for (let i = 0; i < 26; i++) { const k = i / 26; patch(g, X(C.x0 - 0.4), Z(C.z0 + (C.z1 - C.z0) * k), 0.7 * M, 0.8 * M, 0.7); patch(g, X(C.x1 + 0.5), Z(C.z0 + (C.z1 - C.z0) * k), 0.8 * M, 0.8 * M, 0.7); } patch(g, X(-1.6), Z(9.4), 1.6 * M, 0.8 * M, 0.95, 0.5); patch(g, X(3.4), Z(9.6), 1.9 * M, 1.1 * M, 0.9, 0.5); patch(g, X(-5), Z(-12), 6 * M, 2 * M, 0.8); patch(g, X(5), Z(-13), 5 * M, 2 * M, 0.7); },
    water(g, X, Z, M) {
      const pool = (x: number, z: number, a: number, b: number, v = 0.95, t = 0) => patch(g, X(x), Z(z), a * M * 1.4, b * M * 1.4, v, 0.45, t), k = frost ? 0.88 : 1;
      // the one the light lies in, just inside the gate; the ones the goal stands on its head in; the low corner where it all runs to
      pool(1.0, 5.9, 1.2, 0.62, k, 0.12); pool(-1.3, 2.7, 1.5, 0.6, k, -0.1); pool(-3.2, 0.9, 1.7, 0.7, k, 0.2); pool(0.4, -0.4, 1.4, 0.5, k * 0.96); pool(-2.4, -3.0, 2.2, 0.7, k); pool(2.6, -3.4, 1.5, 0.5, k * 0.95); pool(-5.9, 6.0, 1.3, 1.1, k); pool(-6.2, 3.4, 0.9, 1.3, k); pool(4.6, 2.2, 0.8, 0.5, k * 0.9); pool(0.1, 9.0, 0.9, 0.4, k); pool(-3.4, 8.8, 1.2, 0.4, k); pool(-0.7, -6.6, 2.0, 0.6, k * 0.95);
      for (let i = 0; i < 9; i++) pool(-6.6 + r() * 12, -7.6 + r() * 14, 0.24 + r() * 0.3, 0.16 + r() * 0.2, k * 0.9, r() * 3);
    },
    c(g, X, Z) { g.fillStyle = "#fff"; g.fillRect(X(C.x0 - 0.06), Z(C.z0 - 0.2), X(C.x1 + 0.06) - X(C.x0 - 0.06), Z(C.z1 + 0.1) - Z(C.z0 - 0.2)); g.beginPath(); g.moveTo(X(C.gate[0] - 0.35), Z(C.z1)); g.lineTo(X(C.gate[1] + 0.45), Z(C.z1)); g.lineTo(X(3.4), Z(12)); g.lineTo(X(6), Z(20)); g.lineTo(X(-3), Z(20)); g.lineTo(X(-1.4), Z(12)); g.fill(); g.fillRect(0, Z(12.6), 600, Z(15) - Z(12.6)); g.fillRect(0, 0, 600, Z(-15.4)); },
  });
  const env = panorama([[0, "#4a3a48"], [0.2, "#232a45"], [0.5, "#121a30"], [1, "#070b16"]], (g, X, Y) => { const q: Sheet = { g, X, Y }; mirrorRoofs(q, 205, 335, "#1b1a22", 0.85, "rgba(255,190,110,0.8)"); smear(q, 1, ({ g: h }) => { h.fillStyle = "#e6efff"; h.fillRect(X(288), Y(0.5), 14, 12); h.fillStyle = "#3a5648"; h.fillRect(X(245), Y(0.16), X(285) - X(245), 30); }); });
  const ground = groundMat(T, kit, { rect, mask, a: grassTile(3, "#33402f", { sat: 0.6, light: 0.7 }), b: mudTile(9, "#3b342c"), c: hardTile("#4a5057", { cracks: 6, stains: 40, grit: 0.9, seed: 21 }), scale: [0.46, 0.3, 0.27], env, mirror: S.mirror, silt: { color: "#2c2a28", k: 0.5 }, rain: 0, wet: frost ? 0.42 : 0.95, frost: frost * 0.75, ragged: 0.22, lamps: 2 });
  S.ground(ground, -130, -150, 130, 70); S.onTime((t) => { ground.u.uT.value = t; });
  // what is left of its lines: a D, a spot, a half-way line, and basketball's key in yellow from before
  const old = "#c9cdc6", ln = (x0: number, z0: number, x1: number, z1: number, c = old, k = 0.4, w = 0.08) => marks.line("paint", x0, z0, x1, z1, w, c, k, 1.5), arc = (x: number, z: number, q: number, a0: number, a1: number, n: number, c = old, k = 0.4) => { for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / n, b = a0 + ((a1 - a0) * (i + 1)) / n; ln(x + Math.cos(a) * q, z + Math.sin(a) * q, x + Math.cos(b) * q, z + Math.sin(b) * q, c, k); } };
  ln(C.x0 + 0.2, C.z0 + 0.12, C.x1 - 0.2, C.z0 + 0.12); arc(GX, C.z0, 5.4, 0.12, 3.02, 14); marks.floor("blob", GX, C.z0 + 6.6, 0.26, 0.26, old, 0.75); ln(C.x0 + 0.1, -0.5, C.x1 - 0.1, -0.5, old, 0.32); arc(GX, -0.5, 1.7, 0, 6.2832, 16, old, 0.32); arc(GX, C.z1 - 0.1, 3.6, 3.26, 6.16, 11, "#c79a3c", 0.26);
  // leaves and rubbish against the wire, scuffs where the same foot has stood every night for a month
  for (let i = 0; i < 26; i++) { const a = r(), side = i % 3; green.leaves(side === 0 ? C.x0 + 0.3 + r() * 0.6 : side === 1 ? C.x0 + a * 12 : C.x1 - 0.3 - r() * 0.5, side === 1 ? (i % 2 ? C.z1 - 0.25 - r() * 0.4 : C.z0 + 0.3 + r() * 0.4) : C.z0 + 1 + a * 14, 0.4 + r() * 0.35, r() * 6, 0.015 + r() * 0.004); }
  for (let i = 0; i < 9; i++) marks.floor("tyre", 1.5 + (r() - 0.5) * 1.1, 1.3 + (r() - 0.5) * 1.0, 0.34, 0.12, "#17191c", 0.5, r() * 3); for (let i = 0; i < 14; i++) marks.floor("spots", C.x0 + 1 + r() * 11, C.z0 + 1 + r() * 14, 0.5 + r() * 0.6, 0.5, "#1c2024", 0.4, r() * 3); marks.floor("blob", GX, C.z0 + 0.1, BOARDS.w + 1, 1.1, "#0a0c0f", 0.75);

  // ── the wire, the boards ──
  const shake = shakeMove(T), H = C.h, { x0, x1, z0, z1, gate } = C, bx0 = GX - BOARDS.w / 2, bx1 = GX + BOARDS.w / 2;
  chainFence(wire, P, [x0, z1], [x0, z0], { h: H }); chainFence(wire, P, [x1, z0], [x1, z1], { h: H });
  chainFence(wire, P, [x0, z0], [bx0, z0], { h: H }); chainFence(wire, P, [bx0, z0], [bx1, z0], { h: H, from: BOARDS.h + 0.02, step: 2.44 }); chainFence(wire, P, [bx1, z0], [x1, z0], { h: H });
  chainFence(wire, P, [gate[0], z1], [x0, z1], { h: H }); chainFence(wire, P, [x1, z1], [gate[1], z1], { h: H }); chainFence(wire, P, [gate[1], z1], [gate[0], z1], { h: H, from: C.over, step: 9 });
  for (const x of gate) P.cyl(0.05, 0.05, H, x, H / 2, z1, tone(steel, -0.12), 9); P.rod([gate[0], C.over, z1], [gate[1], C.over, z1], 0.034, tone(steel, -0.1), 7);
  // the gate: always open, off its bottom hinge, leaning in
  { const A = 1.76, L = gate[1] - gate[0] - 0.12, st = tone(steel, 0.04), leaf = { at: [gate[0] + 0.02, 0, z1] as P3, rot: [0, A, 0] as P3 }; P.in(leaf, () => { for (const x of [0, L]) P.rod([x, 0.08, 0], [x, 2.56, 0], 0.026, st, 6); for (const y of [0.1, 1.32, 2.54]) P.rod([0, y, 0], [L, y, 0], 0.022, st, 6); P.box(0.1, 0.13, 0.06, L - 0.05, 1.05, 0.03, "#b08a3a"); }); wire.in(leaf, () => { for (let i = 0; i < 2; i++) wire.panel(L / 2, 2.44, L * (i + 0.5) * 0.5, 1.32, 0, "#ffffff", { uv: (x, y) => [(x + L * i * 0.5) / CHAIN_TILE, y / CHAIN_TILE] }); }); }
  const board = new Bag(T); boardQuads(board, GX, z0 + 0.06); P.box(BOARDS.w + 0.1, 0.1, 0.12, GX, BOARDS.h + 0.03, z0 + 0.02, "#5a6259"); P.box(BOARDS.w, BOARDS.h, 0.05, GX, BOARDS.h / 2, z0 - 0.02, "#2a3a33"); for (let i = 0; i <= 8; i++) P.box(0.09, BOARDS.h, 0.1, bx0 + (i * BOARDS.w) / 8, BOARDS.h / 2, z0 - 0.09, "#4d463c");

  // ── the lights: one that works, one that does not ──
  const pole = (x: number, z: number, h: number, dead: boolean): P3 => {
    const c = "#59625f", s = x > 0 ? -1 : 1; P.cyl(0.075, 0.12, h, x, h / 2, z, c, 8); P.box(0.34, 0.5, 0.22, x, 0.95, z + 0.12, tone(c, -0.15)); P.rod([x, h - 0.1, z], [x + s * 0.75, h + 0.12, z + 0.7], 0.035, c, 6);
    const at: P3 = [x + s * 0.85, h + 0.1, z + 0.85]; P.in({ at, rot: [dead ? 1.25 : 0.62, s * 0.72, dead ? 0.35 : 0] }, () => { P.cbox(0.62, 0.42, 0.2, 0.04, 0, 0, 0, "#3a4142"); P.panel(0.52, 0.33, 0, 0, 0.106, dead ? "#1a2026" : "#f4f9ff", { lit: dead ? 0 : LAMP }); if (dead) { P.box(0.02, 0.3, 0.01, 0.06, 0, 0.112, "#5b6670", { rot: [0, 0, 0.5] }); P.box(0.02, 0.2, 0.01, -0.1, 0.02, 0.112, "#5b6670", { rot: [0, 0, -0.7] }); } }); return at;
  };
  const L = pole(C.lamp[0] + 0.85, C.lamp[2] - 0.85, C.lamp[1] - 0.1, false); pole(-6.4, z0 - 0.5, 6.1, true);
  const lamp = S.keepLight(new T.PointLight("#dbe7ff", 0, 52, 2)), key = S.keepLight(new T.PointLight("#e4edff", 0, 11, 2)), dim = S.keepLight(new T.PointLight("#8fa8dc", 2.6, 13, 1.7)); lamp.position.set(L[0] - 0.4, L[1] - 0.25, L[2] + 0.4); key.position.set(1.0, 3.9, 4.1); dim.position.set(-0.4, 2.7, 9.0);
  const halo = S.glows(44), core = halo.add([L[0], L[1], L[2] + 0.1], 0.62, "#ffffff", 1), big = halo.add([L[0], L[1] - 0.05, L[2] + 0.12], 2.5, "#9fbdf5", 0.5), beam = S.beams([{ at: L, dir: [-2.6, -6.4, 6.6], len: 9.4, r0: 0.16, r1: 3.5, color: "#a9c4f2", k: 0.17 }]);
  const moth = Array.from({ length: 9 }, (_, i) => ({ s: halo.add([0, -9, 0], 0.045 + (i % 3) * 0.012, "#f2f6ff", 0), q: r() * 9, v: 1.7 + r() * 2.2, d: 0.22 + r() * 0.62 }));

  // ── behind it: the estate climbing away, the gasholder ──
  P.box(48, 0.5, 0.3, -2, 0.25, -15.5, "#5a5852"); for (const q of [-0.7, 1.5]) P.box(0.07, 2, 0.07, q, 1, -15.36, "#59625f"); deckBlock(P, rails, { x0: -25.5, x1: -4.2, z: -18.6, wall: "#6b6660", lamp: DECK, room: ROOM, tv: TV, stair: STAIR, lamps: (at) => halo.add(at, 0.5, "#ffb765", 0.42) });
  for (const [x, z, c] of [[-13.6, -15.9, "#33443c"], [-12.9, -15.95, "#3c4a41"], [-6.9, -15.9, "#4a3f3a"], [1.9, -16.2, "#33443c"], [2.6, -16.1, "#3b4a5c"]] as [number, number, string][]) wheelieBin(P, { at: [x, 0, z], rot: [0, (r() - 0.5) * 0.5, 0] }, c, { open: x === -6.9 });
  flats(P, -21, -58, 18, 32, "#3a4152", { lit: FAR, share: 0.2, seed: 12, pane: "#141c2c", room: "#ffcf87", yaw: 0.16 }); flats(P, 27, -88, 14, 38, "#2d3548", { lit: FAR, share: 0.16, seed: 31, pane: "#141c2c", yaw: -0.3 }); gasholder(P, 17, -112, 17, 30, "#0b1122");
  town.in({ at: [5.4, 0, -44], rot: [0, -0.06, 0] }, () => town.row(0, 4, { seed: 33, plain: true, lit: (i) => ({ 0: { group: HOUSE, which: ["up"] as const }, 1: { group: HOUSE, which: ["down", "door"] as const }, 3: { group: HOUSE, which: ["down"] as const } } as any)[i] })); P.box(24, 1.3, 0.24, 14, 0.65, -40, "#3e3a38");
  // the way in from the road, where you came from; a wall one side, a bank the other
  flats(P, 2, 31, 34, 9, "#4b4a50", { lit: FAR, share: 0.3, seed: 5, pane: "#141c2c", yaw: Math.PI, deep: 8 }); P.box(0.24, 2.2, 20, -11.4, 1.1, 0, "#6a5148"); P.box(0.34, 0.1, 20.1, -11.4, 2.24, 0, "#8a8278"); green.hedge(8.6, -9, 8.6, 9, 1.7, 0.9, "#8b9a90"); for (const [x, z, h] of [[9.6, -27, 7.5], [12.4, -9, 6.6], [-14.5, 5, 7], [7.5, 15.5, 6.5]]) green.tree(x, z, h, r() * 3, "#6d7688");
  for (let i = 0; i < 30; i++) { const e = i % 4; green.tuft(e < 2 ? (e ? x1 + 0.16 : x0 - 0.16) : x0 + r() * 13.4, e < 2 ? z0 + r() * 16 : e === 2 ? z1 + 0.14 : z0 - 0.3, 0.16 + r() * 0.24, r() * 3, "#7d8a78"); }
  const OL = streetLamp(P, 9.6, -20, -2.2, { h: 6, lit: HOUSE, color: "#ffb765" }), OB = streetLamp(P, -7.5, 14.6, 2.9, { h: 6, lit: HOUSE, color: "#ffb765" }); for (const a of [OL, OB]) halo.add([a[0], a[1] - 0.1, a[2]], 1.3, "#ff9d45", 0.55);

  // ── by the gate: the wall you leave your chips on, the council's sign ──
  const W = C.wall; town.lowWall(W.x0, W.x1, W.z, W.h - 0.09, "#8a5b48");
  const council = signs.cell(150, 116, (g, w, h) => { g.fillStyle = "#e9ebe6"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f4e7a"; g.fillRect(0, 0, w, 27); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "900 12px Arial, sans-serif"; g.fillText("KINGSMOOR COUNCIL", w / 2, 18, w - 10); g.fillStyle = "#1a1d22"; g.font = "900 19px Arial, sans-serif"; g.fillText("BALL COURT", w / 2, 49, w - 12); g.font = "900 13px Arial, sans-serif"; g.fillText("LIGHT GOES OFF AT 10", w / 2, 68, w - 10); g.font = "700 12px Arial, sans-serif"; g.fillStyle = "#a3241c"; g.fillText("NO GOLF", w / 2, 85); g.strokeStyle = "rgba(150,90,40,0.6)"; g.lineWidth = 3; g.beginPath(); g.moveTo(12, h); g.quadraticCurveTo(18, 88, 9, 64); g.stroke(); });
  signs.bag.panel(0.62, 0.48, 1.62, 1.75, z1 + 0.05, "#ffffff", { cell: council }); P.box(0.64, 0.5, 0.012, 1.62, 1.75, z1 + 0.036, "#6d757a");
  const nbg = signs.cell(170, 60, (g, w, h) => { g.fillStyle = "#d9d6c8"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a2a22"; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = "#8a2a22"; g.font = "900 24px Arial, sans-serif"; g.textAlign = "center"; g.fillText("NO BALL GAMES", w / 2, 38, w - 16); }); signs.bag.panel(2.5, 0.88, 0.4, 1.5, -15.3, "#ffffff", { cell: nbg });

  // ── a paper of chips ──
  const chips = new Bag(T), [cx, cy, cz] = C.chips; chips.in({ at: [cx, cy, cz], rot: [0, 0.35, 0] }, () => { const pp = "#e9e4d4"; chips.quad([-0.17, 0.006, 0.13], [0.17, 0.006, 0.13], [0.16, 0.008, -0.13], [-0.16, 0.008, -0.13], pp); for (const [a, b, c, d] of [[[-0.17, 0.006, 0.13], [-0.21, 0.07, 0.15], [-0.2, 0.08, -0.13], [-0.16, 0.008, -0.13]], [[0.16, 0.008, -0.13], [0.21, 0.09, -0.15], [0.2, 0.06, 0.14], [0.17, 0.006, 0.13]], [[-0.16, 0.008, -0.13], [-0.19, 0.1, -0.16], [0.18, 0.08, -0.17], [0.16, 0.008, -0.13]]] as [P3, P3, P3, P3][]) { chips.quad(a, d, c, b, pp); chips.quad(a, b, c, d, tone(pp, -0.12)); } for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.11; chips.box(0.062 + r() * 0.03, 0.013, 0.013, Math.cos(a) * d, 0.02 + r() * 0.035 * (1 - d * 6), Math.sin(a) * d * 0.8, ["#e6bd5c", "#d9a743", "#efcf7c", "#c98f35"][i % 4], { rot: [(r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.7] }); } chips.box(0.1, 0.006, 0.016, 0.07, 0.05, 0.06, "#d8c08e", { rot: [0, 0.5, 0.2] }); });
  const cm = S.bag(chips, { name: "chips" }); S.switch("chips", 0, (k) => { cm.visible = k > 0.5; });

  // ── a pigeon on the boards ──
  const bird = new Bag(T); bird.ball(0.075, 0, 0.1, 0, "#77808e", 9, [0.82, 0.86, 1.5]); bird.ball(0.042, 0, 0.19, 0.095, "#4f6b66", 8, [0.9, 1.1, 1]); bird.box(0.012, 0.012, 0.035, 0, 0.185, 0.143, "#2a2a2c"); bird.ball(0.05, 0, 0.145, 0.07, "#5c7a74", 7, [0.8, 1.2, 0.9]); bird.box(0.07, 0.014, 0.12, 0, 0.09, -0.145, "#3a4250", { rot: [0.25, 0, 0] }); for (const s of [-1, 1]) { bird.box(0.01, 0.05, 0.01, s * 0.022, 0.02, 0, "#b5584a"); bird.quad([s * 0.045, 0.125, 0.07], [s * 0.3, 0.125, 0.03], [s * 0.27, 0.125, -0.09], [s * 0.045, 0.125, -0.1], "#8f98a6"); }
  const fl = { uFlap: { value: 0 }, uOpen: { value: 0 } }, bm = S.keep(paintMat(kit, S.lit, { side: T.DoubleSide, move: { key: "bird", uniforms: fl, head: "uniform float uFlap, uOpen;", body: "  { float ax = abs(position.x); if (ax > 0.0445 && position.y > 0.12) { float s = sign(position.x), q = ax - 0.0445, a = mix(-1.35, uFlap, uOpen); transformed.x = s * (0.0445 + q * cos(a) * mix(0.5, 1.0, uOpen)); transformed.y = position.y + q * sin(a) * mix(0.45, 1.0, uOpen); } }" } })), pig = S.add(bird.mesh(bm, { cast: false, receive: false, pass: true, name: "pigeon" })); S.keep(pig.geometry); S.switch("pigeon", 1);
  S.calls.pigeon = () => S.sw("pigeon")(0, 3.4);
  S.onTime((t) => {
    const k = 1 - S.value("pigeon"), [px, py, pz] = [GX - 4.35, BOARDS.h + 0.08, z0 + 0.02], up = Math.pow(k, 0.8); pig.visible = k < 0.995; fl.uOpen.value = Math.min(1, k * 14); fl.uFlap.value = Math.sin(t * 38) * 1.05 * (1 - k * 0.3);
    const peck = Math.max(0, Math.sin(t * 0.9) - 0.75) * 3; pig.position.set(px - k * 9 + Math.sin(k * 5) * 0.6, py + up * 7.5, pz - k * 14); pig.rotation.set(k > 0 ? -0.5 + k * 0.3 : peck * 0.35, k > 0 ? 3.5 : 0.35 + Math.sin(Math.floor(t * 0.7) * 2.4) * 0.7, 0);
  });

  // ── people with somewhere to go: along the walkways, over the grass ──
  passers(S, { hood: true }, [{ from: [-25, -17.7], to: [-4.6, -17.7], v: 1.1, wait: 5, off: 11, coat: "#4d5a78", y: 2.97 }, { from: [19, -22.5], to: [1.6, -20.5], v: 1.25, wait: 7, off: 3, coat: "#6a4a42" }, { from: [-24, 13.8], to: [26, 13.8], v: 1.35, wait: 4, off: 9, coat: "#3f5a55" }]);
  passers(S, { bag: "#d9dbd6" }, [{ from: [-5, -17.72], to: [-25, -17.72], v: 0.95, wait: 9, off: 4, coat: "#7a7266", y: 5.82 }]);
  // somebody out on the top deck for a smoke, watching you
  const smoke = passers(S, {}, [{ from: [0, 0], to: [0, 1], coat: "#5b5f72" }]); S.onTime((t) => smoke.set(0, { x: -8.2, z: -17.55, yaw: 0.2 + Math.sin(t * 0.3) * 0.25, gone: 0, go: 0, y: 5.82 }, 1.3)); const fag = halo.add([-8.02, 7.3, -17.3], 0.1, "#ff7a2e", 0);

  // ── breath ──
  const puffs = Array.from({ length: 6 }, () => ({ s: halo.add([0, -9, 0], 0.1, "#b9cbe6", 0), at: [0, -9, 0] as P3, yaw: 0, t0: -9 })); let np = 0;
  S.calls.breath = (o) => { const p = puffs[np++ % 6]; p.at = o?.at ?? [0, 1.6, 0]; p.yaw = o?.yaw ?? 0; p.t0 = S.t; };

  // ── everything that is on or off ──
  let ember = 0; S.switch("light", 1); S.switch("buzz", 0); S.calls.buzz = () => { const b = S.sw("buzz"); b(1, 0); S.after(1.1, () => b(0, 0.4)); };
  S.calls.rattle = (o) => { const at: P3 = o?.at ?? [GX, 1.2, z0]; shake.hit(at, o?.k ?? 1, S.t); };
  S.lit.value[ROOM] = 1.35; S.lit.value[STAIR] = 0.75; S.lit.value[DECK] = 1.6; S.lit.value[FAR] = 1.1; S.lit.value[HOUSE] = 1.5;
  const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  S.onTime((t) => {
    shake.uniforms.uShT.value = t; S.lit.value[TV] = 0.7 + hash(Math.floor(t * 2.3)) * 0.8;
    // it hums, it dips now and then, and when it is bad it stutters
    const on = S.value("light"), bz = S.value("buzz"), dip = hash(Math.floor(t * 1.1)) > 0.93 && (t * 1.1) % 1 < 0.12 ? 0.55 : 1, k = on * dip * (1 - bz * (hash(Math.floor(t * 21)) > 0.5 ? 0.75 : 0.1)) * (0.985 + 0.015 * Math.sin(t * 60)); ember = on > 0.98 ? 0.35 : Math.max(0, ember - 0.0016);
    S.lit.value[LAMP] = 0.12 + k * 2.6 + (on < 0.5 ? ember * 0.5 : 0); lamp.intensity = 165 * k; key.intensity = 38 * k; core.k = k; big.k = 0.5 * k + (on < 0.5 ? ember * 0.12 : 0); beam.k[0] = 0.17 * k; ground.lamp(0, L, 0.16, "#dbe7ff", 1.5 * k); ground.lamp(1, OL, 0.1, "#ffa550", 0.3);
    for (const m of moth) { const a = t * m.v + m.q; m.s.at = [L[0] - 0.15 + Math.cos(a) * m.d + Math.sin(a * 2.7) * 0.08, L[1] - 0.16 + Math.sin(a * 1.7 + m.q) * 0.26, L[2] + 0.3 + Math.sin(a) * m.d * 0.7]; m.s.k = k * 0.85; }
    fag.k = 0.25 + Math.max(0, Math.sin(t * 0.8)) * 0.6;
    for (const p of puffs) { const q = (t - p.t0) / 1.9; p.s.k = q >= 0 && q < 1 ? 0.34 * Math.sin(Math.min(1, q * 5) * 1.57) * (1 - q) : 0; p.s.size = 0.05 + q * 0.26; const d = 0.1 + q * 0.42; p.s.at = [p.at[0] + Math.sin(p.yaw) * d, p.at[1] + q * 0.12, p.at[2] + Math.cos(p.yaw) * d]; }
    halo.flush();
  });

  S.town(town); S.greens(green); S.decals(marks); S.add(signs.mesh(S));
  { const t = S.keep(tex(T, goalBoards(), { aniso: 8 })), m = S.keep(paintMat(kit, S.lit, { map: t, move: shake.move })), me = S.add(board.mesh(m, { cast: false, pass: true, name: "boards" })); S.keep(me.geometry); }
  S.wire(rails, railCanvas("#59636b"), { order: 1 }); const wm = S.wire(wire, chainCanvas("#99a4aa"), { move: shake.move, order: 3 }); wm.userData.mirror = true;
}
