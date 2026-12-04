/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE CASINO, DRESSED (3 Dec 2026). Harry, after looking at it: "casino needs alot of work texturally and to
 * look interesting". It read as flat red: flat red walls, one repeating carpet, a plain ceiling, lit the same
 * everywhere. ./scene.ts now builds its surfaces from the house materials (houseLook/materials.ts: the
 * patterned casinoCarpet, damask, panelling, marble, felt); this file adds the things a casino has that this
 * one did not, and the light pools that give it contrast:
 *
 *   pillars       two marble columns at the back, dark green with gold veins, brass base and capital, an
 *                 antique mirror panel on each face at eye height; four half-columns set into the side walls
 *   slot banks    three machines either side of the doors with lit screens and lit toppers (invented names),
 *                 a coloured spill of light on the carpet in front of each bank
 *   cashier cage  a panelled counter with a marble top and brass bars on the right wall, a warm window
 *                 behind the bars, a lit "CASHIER" sign
 *   ropes         brass posts and red velvet ropes: a lane in from the doors and a queue at the cage
 *   bar front     the bar's front panelled, its top in cream marble (./scene.ts), a warm pool along it
 *   light pools   warm pools under the chandeliers, on each table's felt, at the bar and the cage; dimmer
 *                 carpet between them (the room's sky light and key are lower: ./scene.ts CASINO_OWN)
 *   felt wear     a paler, flattened band round each table where arms rest and chips slide
 *
 * Cost: everything here is static and shares a handful of materials, so ./scene.ts's freezeStatic joins it
 * into about a dozen draws. No new lights (the pools are painted light). Nothing is downloaded. Look New only
 * (Settings → Casino look; Old stays exactly as it was).
 */
import { boxGeometryM, metresUV, type HouseMaterials } from "../houseLook/materials";
import { poolCanvas, neonCanvas } from "../shop3d/textures";
import { ROOM, ROUL, BJ, BAR, SCREEN } from "./plan";
import { layCarpetTrim } from "./carpet";

export type Box = [number, number, number, number];
export type Circle = [number, number, number];

export interface DressingParts {
  tier: "low" | "medium" | "high";
  mats: HouseMaterials;
  goldM: any;
  darkWoodM: any;
  blackM: any;
  /** The carpet (its pile bump map is shared by the border bands and runners). */
  floorM?: any;
}
export interface CasinoDressing {
  /** Things you can't walk through, added to the room's own. */
  boxes: Box[];
  circles: Circle[];
  /** Counts for the report: pieces added. */
  pieces: number;
}

/**
 * Where the two free-standing pillars stand: the back of the room, clear of every table, station and walk.
 * (A front pair at x ±1.9, z 2.9 filled every view across the room in the first after-stills: gone. The
 * front half of the room has marble pillars set into the side walls instead: WALL_PILLARS.)
 */
export const PILLARS: [number, number][] = [[-3.1, -3.7], [1.2, -4.3]];
/** Half-pillars set into the side walls [x of the wall face, z, facing +1 / -1 along x]: where the gold pilasters at z = 0 stood. */
export const WALL_PILLARS: [number, number, number][] = [[-ROOM.x, 0, 1], [ROOM.x, 0, -1], [-ROOM.x, 6.4, 1], [ROOM.x, 6.4, -1]];
/** The front slot banks: three machines each side of the doors, facing in. */
export const FRONT_SLOTS_X = [3.4, 4.4, 5.4];
export const FRONT_SLOTS_Z = ROOM.z - 0.55;
/** The cashier cage on the right wall. */
export const CAGE = { x0: 6.3, z0: -5.3, z1: -2.9 };
/** Rope lines (each a run of posts). */
export const ROPES: [number, number][][] = [
  [[-1.55, 7.55], [-1.55, 6.75], [-1.55, 5.95]],
  [[1.55, 7.55], [1.55, 6.75], [1.55, 5.95]],
  [[5.55, -4.55], [5.55, -3.6], [5.55, -2.65]],
];

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

/** Four slot screens in one picture (one material for every front machine): reels and a pay line. */
function screensAtlas(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 256; c.height = 640;
  const g = c.getContext("2d")!;
  const rows = [["7", "7", "7"], ["★", "BAR", "★"], ["🍒", "7", "🔔"], ["BAR", "BAR", "7"]];
  const bgs = ["#2a0b3a", "#0b2a3a", "#3a0b16", "#0b3a22"];
  rows.forEach((syms, k) => {
    const y0 = k * 160;
    const bg = g.createLinearGradient(0, y0, 0, y0 + 160); bg.addColorStop(0, bgs[k]); bg.addColorStop(1, "#050307");
    g.fillStyle = bg; g.fillRect(0, y0, 256, 160);
    syms.forEach((s, i) => {
      const x = 14 + i * 80;
      const gr = g.createLinearGradient(0, y0 + 16, 0, y0 + 144);
      gr.addColorStop(0, "#8d8d8d"); gr.addColorStop(0.5, "#ffffff"); gr.addColorStop(1, "#8d8d8d");
      g.fillStyle = gr; g.fillRect(x, y0 + 16, 68, 128);
      g.textAlign = "center"; g.textBaseline = "middle";
      g.font = `900 ${s.length > 2 ? 24 : 46}px ${FONT}`;
      g.fillStyle = s === "7" ? "#d1121e" : "#1b1b1b";
      g.fillText(s, x + 34, y0 + 80);
    });
    g.fillStyle = "rgba(255,210,90,0.9)"; g.fillRect(6, y0 + 78, 244, 3);
    g.strokeStyle = "#ffd27a"; g.lineWidth = 6; g.strokeRect(3, y0 + 3, 250, 154);
  });
  return c;
}
/** Four lit toppers in one picture: invented machine names on a coloured ground. */
function toppersAtlas(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 512; c.height = 640;
  const g = c.getContext("2d")!;
  const rows: [string, string, string][] = [["MEGA SPIN", "#5b0f7a", "#ffd9ff"], ["GOLDEN GOAL", "#7a5208", "#fff1b8"], ["DIAMOND 7s", "#0b4a7a", "#d6f3ff"], ["LUCKY BOOT", "#7a0b16", "#ffd6b8"]];
  rows.forEach(([t, bg, ink], k) => {
    const y0 = k * 160;
    const gr = g.createLinearGradient(0, y0, 0, y0 + 160); gr.addColorStop(0, bg); gr.addColorStop(1, "#140610");
    g.fillStyle = gr; g.fillRect(0, y0, 512, 160);
    for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? "#ffe9a8" : "#ff9a3c"; g.beginPath(); g.arc(14 + i * 19, y0 + 10, 4, 0, Math.PI * 2); g.arc(14 + i * 19, y0 + 150, 4, 0, Math.PI * 2); g.fill(); }
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = `900 64px ${FONT}`;
    g.shadowColor = ink; g.shadowBlur = 18; g.fillStyle = ink; g.fillText(t, 256, y0 + 82);
    g.shadowBlur = 0;
  });
  return c;
}
/** The worn band round a table's felt: paler where arms rest and chips slide, a few scuffs. Alpha = how worn. */
function feltWearCanvas(): HTMLCanvasElement {
  const S = 256, c = document.createElement("canvas"); c.width = c.height = S;
  const g = c.getContext("2d")!;
  const gr = g.createRadialGradient(S / 2, S / 2, S * 0.3, S / 2, S / 2, S / 2);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.10)"); gr.addColorStop(0.85, "rgba(255,255,255,0.32)"); gr.addColorStop(1, "rgba(255,255,255,0.12)");
  g.fillStyle = gr; g.fillRect(0, 0, S, S);
  let s = 7;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < 60; i++) {
    const a = r() * Math.PI * 2, d = S * (0.32 + r() * 0.16);
    g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.12})`;
    g.save(); g.translate(S / 2 + Math.cos(a) * d, S / 2 + Math.sin(a) * d); g.rotate(a + Math.PI / 2);
    g.beginPath(); g.ellipse(0, 0, 4 + r() * 10, 1.5 + r() * 3, 0, 0, Math.PI * 2); g.fill(); g.restore();
  }
  return c;
}

/** Old silvered glass, 0.36 x 1.16 m: a pale silver-gold sheen, a soft bright band, darker foxing round the edge. */
function mirrorCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 128; c.height = 384;
  const g = c.getContext("2d")!;
  const lg = g.createLinearGradient(0, 0, 128, 384);
  lg.addColorStop(0, "#8d8478"); lg.addColorStop(0.35, "#d8cfbf"); lg.addColorStop(0.5, "#f2ead9"); lg.addColorStop(0.65, "#c9bfae"); lg.addColorStop(1, "#7a7064");
  g.fillStyle = lg; g.fillRect(0, 0, 128, 384);
  let s = 7;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < 90; i++) {
    // foxing: more of it near the edges
    const edge = r() < 0.7;
    const x = edge ? (r() < 0.5 ? r() * 22 : 128 - r() * 22) : r() * 128, y = r() * 384, rad = 2 + r() * 9;
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, `rgba(70,58,40,${0.25 + r() * 0.3})`); rg.addColorStop(1, "rgba(70,58,40,0)");
    g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const vg = g.createLinearGradient(0, 0, 128, 0);
  vg.addColorStop(0, "rgba(40,30,20,0.35)"); vg.addColorStop(0.15, "rgba(40,30,20,0)"); vg.addColorStop(0.85, "rgba(40,30,20,0)"); vg.addColorStop(1, "rgba(40,30,20,0.35)");
  g.fillStyle = vg; g.fillRect(0, 0, 128, 384);
  return c;
}

/**
 * THE ROOM THE MIRRORS SHOW (round 6, 4 Dec 2026: the antique mirrors "read as grey boards"). A real-time
 * reflection is too dear on a phone, so the mirror glass reflects this painted casino instead: an equirect
 * picture (512 x 256; top = up) of the room as a blur. Warm coffered ceiling with chandeliers, the red damask
 * walls with gold pilasters, felt-green and slot-screen glows, a dark red carpet. three.js turns it into a
 * reflection map once, at build: every tier, no cost per frame. Turning round a pillar, each face shows a
 * different part of it, and it slides as you walk: it reads as glass, not paint.
 */
function reflectCanvas(): HTMLCanvasElement {
  const W = 512, H = 256, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  // a lit room seen in old glass: warm and bright round the horizon (the walls and lamps at eye height), a dark
  // ceiling above, the red carpet below
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#3a2a1c"); sky.addColorStop(0.28, "#6a4a2e"); sky.addColorStop(0.44, "#c89a66"); sky.addColorStop(0.52, "#d8b07a"); sky.addColorStop(0.6, "#8a4a32"); sky.addColorStop(0.75, "#4a1a16"); sky.addColorStop(1, "#24090b");
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  let s = 5;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const blob = (x: number, y: number, rad: number, col: string) => {
    for (const dx of [-W, 0, W]) { const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, rad); gr.addColorStop(0, col); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2); }
  };
  // coffer beams across the ceiling
  for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(20,10,5,0.4)"; g.fillRect(0, 10 + k * 13, W, 4); }
  // the red damask walls between gold pilasters, a dado rail
  for (let x = 0; x < W; x += 64) { g.fillStyle = "rgba(120,30,36,0.35)"; g.fillRect(x + 8, 112, 48, 34); g.fillStyle = "rgba(240,200,120,0.6)"; g.fillRect(x, 100, 6, 50); }
  g.fillStyle = "rgba(245,210,140,0.7)"; g.fillRect(0, 146, W, 3);
  // wall lights and the felt's green glow, softly
  for (let k = 0; k < 8; k++) blob(32 + k * 64, 112, 14, "rgba(255,236,200,0.9)");
  blob(150, 140, 34, "rgba(90,190,130,0.35)"); blob(390, 140, 30, "rgba(90,190,130,0.3)");
  // chandeliers: bright warm cores in the ceiling, with a soft halo
  for (let k = 0; k < 6; k++) { const x = 40 + k * 86 + r() * 20, y = 52 + r() * 22; blob(x, y, 40, "rgba(255,206,130,0.6)"); blob(x, y, 12, "rgba(255,248,228,1)"); }
  // a long bright streak across the glass (the room's light along the mirror's plane)
  const st = g.createLinearGradient(0, 118, 0, 134); st.addColorStop(0, "rgba(255,240,210,0)"); st.addColorStop(0.5, "rgba(255,244,220,0.55)"); st.addColorStop(1, "rgba(255,240,210,0)");
  g.fillStyle = st; g.fillRect(0, 118, W, 16);
  return c;
}
/** Foxing on the old glass (multiplies the reflection): near white, darker spots towards the edges. */
function foxingCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 128; c.height = 384;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 384);
  let s = 7;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  for (let i = 0; i < 70; i++) {
    const edge = r() < 0.75;
    const x = edge ? (r() < 0.5 ? r() * 20 : 128 - r() * 20) : r() * 128, y = r() * 384, rad = 2 + r() * 8;
    const rg = g.createRadialGradient(x, y, 0, x, y, rad);
    rg.addColorStop(0, `rgba(90,72,50,${0.3 + r() * 0.3})`); rg.addColorStop(1, "rgba(90,72,50,0)");
    g.fillStyle = rg; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const vg = g.createLinearGradient(0, 0, 128, 0);
  vg.addColorStop(0, "rgba(60,45,30,0.4)"); vg.addColorStop(0.12, "rgba(60,45,30,0)"); vg.addColorStop(0.88, "rgba(60,45,30,0)"); vg.addColorStop(1, "rgba(60,45,30,0.4)");
  g.fillStyle = vg; g.fillRect(0, 0, 128, 384);
  return c;
}

/** The back office seen through the cage's bars, 2.3 x 1.2 m: warm wall, wooden shelves of chip racks, cash bags, a clock. */
function cageBackCanvas(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256;
  const g = c.getContext("2d")!;
  const wall = g.createLinearGradient(0, 0, 0, 256);
  wall.addColorStop(0, "#5a3a22"); wall.addColorStop(0.5, "#9a7148"); wall.addColorStop(1, "#6a4428");
  g.fillStyle = wall; g.fillRect(0, 0, 512, 256);
  let s = 11;
  const r = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const chips = ["#c8202e", "#1d4fa8", "#1d7a46", "#e8e2d4", "#141414", "#7a2a9a"];
  // two shelf units with a clock between them
  for (const [x0, x1] of [[20, 220], [292, 492]]) {
    g.fillStyle = "#3a2414"; g.fillRect(x0 - 6, 40, x1 - x0 + 12, 200);
    for (const y of [58, 118, 178]) {
      g.fillStyle = "#2a180c"; g.fillRect(x0, y, x1 - x0, 50);
      // chip columns, and now and then a cash bag
      for (let x = x0 + 6; x < x1 - 14; x += 14 + r() * 6) {
        if (r() < 0.2) { g.fillStyle = "#8a7a5a"; g.beginPath(); g.ellipse(x + 8, y + 36, 9, 13, 0, 0, Math.PI * 2); g.fill(); x += 8; continue; }
        const h = 18 + r() * 26;
        g.fillStyle = chips[Math.floor(r() * chips.length)]; g.fillRect(x, y + 50 - h, 10, h);
        g.fillStyle = "rgba(255,255,255,0.25)";
        for (let k = y + 50 - h + 3; k < y + 50; k += 5) g.fillRect(x, k, 10, 1);
      }
      g.fillStyle = "#c9a45a"; g.fillRect(x0, y + 50, x1 - x0, 3);
    }
  }
  g.fillStyle = "#e9dcc0"; g.beginPath(); g.arc(256, 90, 22, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#c9a45a"; g.lineWidth = 4; g.stroke();
  g.strokeStyle = "#2a1a10"; g.lineWidth = 3; g.beginPath(); g.moveTo(256, 90); g.lineTo(256, 74); g.moveTo(256, 90); g.lineTo(268, 96); g.stroke();
  return c;
}

export function dressCasinoRich(T: any, scene: any, p: DressingParts): CasinoDressing {
  const { mats, goldM, darkWoodM, tier } = p;
  const boxes: Box[] = [], circles: Circle[] = [];
  let pieces = 0;
  const tex = (cv: HTMLCanvasElement) => { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const put = (geo: any, m: any, x: number, y: number, z: number, ry = 0, rx = 0) => {
    // turn first, then tilt about the piece's own x (a slot machine's sloped button deck)
    const me = new T.Mesh(geo, m); me.position.set(x, y, z); me.rotation.order = "YXZ"; me.rotation.set(rx, ry, 0); scene.add(me); pieces++; return me;
  };
  const boxM = (w: number, h: number, d: number, m: any, x: number, y: number, z: number, ry = 0) => put(boxGeometryM(T, w, h, d), m, x, y, z, ry);
  const brass = goldM;
  // antique mirror glass. Round 5 lit a painted silver sheen (it read as grey boards: r5 stills). Now it is smoked
  // bronze glass that REFLECTS a painted casino (reflectCanvas: a fake reflection map, no real-time reflection on
  // any tier), with the old glass's foxing over it
  const reflT = tex(reflectCanvas());
  reflT.mapping = T.EquirectangularReflectionMapping;
  const mirrorM = new T.MeshStandardMaterial({ map: tex(foxingCanvas()), color: "#d9ccb6", metalness: 1, roughness: 0.04, envMap: reflT, envMapIntensity: 1.25 });
  void mirrorCanvas;
  const darkMarble = mats.marble({ colour: "#16241f", vein: "#c9a45a" });
  const creamMarble = mats.marble({ colour: "#ece3d3", vein: "#9b8a74" });
  const panelling = mats.panelling();

  // ── pillars ──
  const PH = ROOM.h;
  for (const [x, z] of PILLARS) {
    boxM(0.52, PH, 0.52, darkMarble, x, PH / 2, z);
    boxM(0.7, 0.3, 0.7, darkMarble, x, 0.15, z);
    boxM(0.64, 0.05, 0.64, brass, x, 0.325, z);
    boxM(0.66, 0.06, 0.66, brass, x, PH - 0.52, z);
    boxM(0.74, 0.22, 0.74, darkMarble, x, PH - 0.38, z);
    boxM(0.78, 0.05, 0.78, brass, x, PH - 0.245, z);
    // a mirror panel on each face at eye height, in a brass frame
    for (let f = 0; f < 4; f++) {
      const a = (f * Math.PI) / 2, nx = Math.sin(a), nz = Math.cos(a);
      boxM(0.4, 1.2, 0.012, brass, x + nx * 0.262, 1.85, z + nz * 0.262, a);
      boxM(0.36, 1.16, 0.01, mirrorM, x + nx * 0.27, 1.85, z + nz * 0.27, a);
    }
    circles.push([x, z, 0.42]);
  }
  // half-pillars in the side walls: the same column cut in half, one mirror facing the room
  for (const [wx, z, s] of WALL_PILLARS) {
    const x = wx + s * 0.13;
    boxM(0.26, PH, 0.56, darkMarble, x, PH / 2, z);
    boxM(0.36, 0.3, 0.7, darkMarble, wx + s * 0.18, 0.15, z);
    boxM(0.33, 0.05, 0.64, brass, wx + s * 0.165, 0.325, z);
    boxM(0.33, 0.06, 0.66, brass, wx + s * 0.165, PH - 0.52, z);
    boxM(0.38, 0.22, 0.74, darkMarble, wx + s * 0.19, PH - 0.38, z);
    boxM(0.4, 0.05, 0.78, brass, wx + s * 0.2, PH - 0.245, z);
    const a = (s * Math.PI) / 2;
    boxM(0.42, 1.2, 0.012, brass, wx + s * 0.262, 1.85, z, a);
    boxM(0.38, 1.16, 0.01, mirrorM, wx + s * 0.27, 1.85, z, a);
    boxes.push(s > 0 ? [wx, wx + 0.36, z - 0.35, z + 0.35] : [wx - 0.36, wx, z - 0.35, z + 0.35]);
  }

  // ── slot banks either side of the doors (facing in, -z) ──
  // the three body colours in one tiny picture (one material, one draw for every cabinet; round 6): each box's
  // UVs sit on its swatch
  const BODY_COLOURS = ["#5b0f2a", "#1c1440", "#3a1a08"];
  const swatches = document.createElement("canvas"); swatches.width = BODY_COLOURS.length; swatches.height = 1;
  { const sg = swatches.getContext("2d")!; BODY_COLOURS.forEach((c, k) => { sg.fillStyle = c; sg.fillRect(k, 0, 1, 1); }); }
  const swatchT = tex(swatches); swatchT.magFilter = swatchT.minFilter = T.NearestFilter; swatchT.generateMipmaps = false;
  const bodyM = new T.MeshStandardMaterial({ map: swatchT, roughness: 0.32, metalness: 0.45 });
  const bodyBox = (w: number, h: number, d: number, k: number) => {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (k + 0.5) / BODY_COLOURS.length, 0.5);
    return g;
  };
  const screensT = tex(screensAtlas()), toppersT = tex(toppersAtlas());
  const screenM = new T.MeshBasicMaterial({ map: screensT, color: new T.Color(1.15, 1.15, 1.15), toneMapped: false });
  const topperM = new T.MeshBasicMaterial({ map: toppersT, color: new T.Color(1.2, 1.2, 1.2), toneMapped: false });
  const btnM = new T.MeshStandardMaterial({ color: "#000000", emissive: "#ffcf5a", emissiveIntensity: 1.6 });
  /** A plane whose picture is row k (of n) of an atlas. */
  const atlasPlane = (w: number, h: number, k: number, n: number) => {
    const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (k + 1 - uv.getY(i)) / n);
    return g;
  };
  let mk = 0;
  for (const side of [-1, 1]) {
    for (const ax of FRONT_SLOTS_X) {
      const x = side * ax, z = FRONT_SLOTS_Z, bk = mk % BODY_COLOURS.length;
      // each piece goes straight into the scene (freezeStatic joins pieces that share a parent and a material):
      // the machine faces -z, so its local (lx, ly, lz) is the world's (x - lx, ly, z - lz), turned half round
      const add = (geo: any, m: any, lx: number, ly: number, lz: number, rx = 0) => put(geo, m, x - lx, ly, z - lz, Math.PI, rx);
      add(bodyBox(0.9, 1.0, 0.7, bk), bodyM, 0, 0.5, 0);
      add(bodyBox(0.9, 0.95, 0.46, bk), bodyM, 0, 1.475, -0.12);
      add(new T.BoxGeometry(0.94, 0.05, 0.74), brass, 0, 1.025, 0);
      add(atlasPlane(0.72, 0.5, mk % 4, 4), screenM, 0, 1.5, 0.112);
      for (const y of [1.22, 1.78]) add(new T.BoxGeometry(0.8, 0.04, 0.04), brass, 0, y, 0.12);
      const deck = add(new T.BoxGeometry(0.82, 0.05, 0.3), p.blackM, 0, 1.0, 0.27, -0.35); void deck;
      for (const bx of [-0.22, 0, 0.22]) add(new T.CylinderGeometry(0.04, 0.04, 0.03, 10), btnM, bx, 1.04, 0.3, -0.35);
      add(new T.BoxGeometry(0.92, 0.36, 0.42), brass, 0, 2.13, -0.12);
      add(atlasPlane(0.86, 0.3, (mk + 1) % 4, 4), topperM, 0, 2.13, 0.095);
      mk++;
    }
  }
  // the bank's coloured spill on the carpet in front of it
  const poolT = tex(poolCanvas(1));
  // Every pool is a flat quad in ONE mesh, its colour in the vertices: one draw for all of them (a material each
  // cost 11 draws; freezeStatic drops vertex colours, so the mesh is built here, whole). Added at the end.
  const poolPos: number[] = [], poolUv: number[] = [], poolCol: number[] = [];
  const pool = (colour: string, k: number, w: number, d: number, x: number, y: number, z: number, ry = 0) => {
    const col = new T.Color(colour).multiplyScalar(k), c = Math.cos(ry), sn = Math.sin(ry);
    const at = (u: number, v: number) => { const lx = (u - 0.5) * w, lz = (0.5 - v) * d; return [x + lx * c + lz * sn, y, z - lx * sn + lz * c]; };
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { poolPos.push(...at(u, v)); poolUv.push(u, v); poolCol.push(col.r, col.g, col.b); }
  };
  const lowK = tier === "low" ? 1.25 : 1; // Low has no finishing pass: the pools read a touch weaker, so a touch more
  pool("#ff4fd8", 0.1 * lowK, 3.6, 1.7, -4.4, 0.014, FRONT_SLOTS_Z - 0.9);
  pool("#4fd6ff", 0.1 * lowK, 3.6, 1.7, 4.4, 0.014, FRONT_SLOTS_Z - 0.9);
  boxes.push([-5.9, -2.9, FRONT_SLOTS_Z - 0.45, ROOM.z], [2.9, 5.9, FRONT_SLOTS_Z - 0.45, ROOM.z]);
  // the three neon signs share one picture (a row each) and one material: one draw (round 6; was three)
  const NEON_ROWS = 3, neonAtlas = document.createElement("canvas");
  neonAtlas.width = 1024; neonAtlas.height = 192 * NEON_ROWS;
  const neonM = new T.MeshBasicMaterial({ map: tex(neonAtlas), transparent: true, depthWrite: false, toneMapped: false, fog: false });
  let neonRow = 0;
  const neon = (text: string, ink: string, w: number, x: number, y: number, z: number, ry: number) => {
    const cv = neonCanvas(text, ink), k = neonRow++;
    neonAtlas.getContext("2d")!.drawImage(cv, 0, k * 192, 1024, 192);
    neonM.map.needsUpdate = true;
    return put(atlasPlane(w, (w * cv.height) / cv.width, k, NEON_ROWS), neonM, x, y, z, ry);
  };
  neon("JACKPOT ALLEY", "#ff4fd8", 2.6, -4.4, 2.9, ROOM.z - 0.08, Math.PI);
  neon("LUCKY SEVENS", "#4fd6ff", 2.6, 4.4, 2.9, ROOM.z - 0.08, Math.PI);

  // ── the cashier cage on the right wall ──
  {
    const { x0, z0, z1 } = CAGE, len = z1 - z0, zc = (z0 + z1) / 2, d = ROOM.x - x0, xc = (x0 + ROOM.x) / 2;
    boxM(d, 1.05, len, darkWoodM, xc, 0.525, zc);
    put(metresUV(new T.PlaneGeometry(len, 1.05), len, 1.05), panelling, x0 - 0.002, 0.525, zc, -Math.PI / 2);
    boxM(d + 0.12, 0.05, len + 0.1, creamMarble, xc - 0.05, 1.075, zc);
    // brass bars to the header, two teller windows left open
    const barG = new T.CylinderGeometry(0.009, 0.009, 1.3, 6);
    for (let zz = z0 + 0.06; zz < z1 - 0.03; zz += 0.1) {
      if (Math.abs(zz - (zc - 0.55)) < 0.22 || Math.abs(zz - (zc + 0.55)) < 0.22) continue;
      put(barG, brass, x0 + 0.03, 1.75, zz);
    }
    for (const y of [1.12, 2.4]) boxM(0.05, 0.04, len, brass, x0 + 0.03, y, zc);
    // the header with its sign
    boxM(d + 0.1, 0.55, len + 0.1, darkWoodM, xc - 0.05, 2.7, zc);
    boxM(0.03, 0.04, len + 0.1, brass, x0 - 0.112, 2.44, zc);
    boxM(0.03, 0.04, len + 0.1, brass, x0 - 0.112, 2.96, zc);
    // the sign stands on the header, on its own dark board with brass edges, at 3.2 m: at 2.7 (on the header's
    // face) the BLACKJACK sign over the table (2.4 m) hid it from the middle of the room (r5 cage still)
    boxM(0.04, 0.4, 1.95, darkWoodM, x0 - 0.02, 3.17, zc);
    for (const y of [2.98, 3.36]) boxM(0.05, 0.03, 1.99, brass, x0 - 0.025, y, zc);
    neon("CASHIER", "#ffd27a", 1.7, x0 - 0.06, 3.17, zc, -Math.PI / 2);
    // the warm window behind the bars, its light on the counter and the carpet
    // (a plain glowing plane read as a blank white board in the first after-still: now the back office, lit warm)
    const officeT = tex(cageBackCanvas());
    put(new T.PlaneGeometry(len - 0.1, 1.2), new T.MeshStandardMaterial({ color: "#000000", emissive: "#ffffff", emissiveMap: officeT, emissiveIntensity: 0.62 }), ROOM.x - 0.04, 1.75, zc, -Math.PI / 2);
    pool("#ffc98a", 0.14 * lowK, 2.0, len + 0.6, x0 - 0.9, 0.014, zc);
    boxes.push([x0 - 0.1, ROOM.x, z0 - 0.05, z1 + 0.05]);
  }

  // ── the carpet's border bands round the table rugs and the runners along the walkways (./carpet.ts) ──
  pieces += layCarpetTrim(T, scene, p.floorM?.normalMap ?? null, tex).length;

  // ── velvet ropes on brass posts ──
  {
    const postG = new T.CylinderGeometry(0.022, 0.022, 0.9, 10), baseG = new T.CylinderGeometry(0.15, 0.17, 0.03, 18), ballG = new T.SphereGeometry(0.045, 12, 8);
    const ropeM = new T.MeshStandardMaterial({ color: "#7a0c1c", roughness: 0.55 });
    for (const line of ROPES) {
      for (const [x, z] of line) {
        put(baseG, brass, x, 0.015, z); put(postG, brass, x, 0.48, z); put(ballG, brass, x, 0.95, z);
      }
      for (let i = 0; i < line.length - 1; i++) {
        const [ax, az] = line[i], [bx, bz] = line[i + 1];
        const pts: any[] = [];
        for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push(new T.Vector3(ax + (bx - ax) * t, 0.86 - 0.16 * Math.sin(Math.PI * t), az + (bz - az) * t)); }
        put(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 16, 0.018, 6, false), ropeM, 0, 0, 0);
      }
      const xs = line.map((q) => q[0]), zs = line.map((q) => q[1]);
      boxes.push([Math.min(...xs) - 0.06, Math.max(...xs) + 0.06, Math.min(...zs) - 0.06, Math.max(...zs) + 0.06]);
    }
  }

  // ── the bar's panelled front and its pool of light ──
  {
    const zc = (BAR.z0 + BAR.z1) / 2, len = BAR.z1 - BAR.z0, h = BAR.top - 0.05;
    put(metresUV(new T.PlaneGeometry(len, h), len, h), panelling, BAR.x + 0.302, h / 2, zc, Math.PI / 2);
    pool("#ffb45a", 0.12 * lowK, 1.6, len + 0.8, BAR.x + 1.0, 0.014, zc);
  }

  // ── light pools under the chandeliers, on the felt, at the screen ──
  pool("#ffd09a", 0.11 * lowK, 5.2, 4.4, ROUL.x, 0.013, ROUL.z);
  pool("#ffd09a", 0.11 * lowK, 4.6, 4.6, BJ.x, 0.013, BJ.z + 0.6);
  pool("#ffe2b8", 0.16 * lowK, ROUL.rx * 2, ROUL.rz * 2, ROUL.x, 0.893, ROUL.z);
  pool("#ffe2b8", 0.16 * lowK, BJ.r * 2, BJ.r * 1.6, BJ.x, 0.892, BJ.z + 0.3);
  pool("#7df5c0", 0.05 * lowK, SCREEN.w, 2.0, SCREEN.x, 0.013, -ROOM.z + 1.6);

  // ── felt wear round both tables (one material, so one draw) ──
  {
    const wearM = new T.MeshStandardMaterial({ map: tex(feltWearCanvas()), color: "#cfe6d6", transparent: true, opacity: 0.55, roughness: 1, depthWrite: false });
    const r = put(new T.CircleGeometry(1, 48), wearM, ROUL.x, 0.887, ROUL.z, 0, -Math.PI / 2);
    r.scale.set(ROUL.rx - 0.14, ROUL.rz - 0.14, 1); r.renderOrder = 1;
    const b = put(new T.CircleGeometry(BJ.r - 0.14, 48, Math.PI, Math.PI), wearM, BJ.x, 0.8775, BJ.z, 0, -Math.PI / 2);
    b.renderOrder = 1;
  }

  // ── all the light pools: one mesh, one draw ──
  {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(poolPos, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(poolUv, 2));
    g.setAttribute("color", new T.Float32BufferAttribute(poolCol, 3));
    const m = new T.MeshBasicMaterial({ map: poolT, vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false });
    m.userData.keep = true;
    const me = new T.Mesh(g, m);
    me.renderOrder = 1;
    scene.add(me); pieces++;
  }

  return { boxes, circles, pieces };
}
