/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE STORY'S HAND-HELD THINGS (story mode, 25 Dec 2026): every paper you read and every object people hold.
 *
 * They are ordinary props (props3d.ts `buildProp` asks here first), so any cut scene can use one:
 *   props: [{ id: "sheet", kind: "teamsheet", at: [0.2, 0.75, 0] }]
 *
 * HOW THEY SIT
 *   - Thin things (papers, phones, folders) lie on their back when they are put down and stand up by themselves in a
 *     hand: one prop, no second copy. `state: "wall"` / `"door"` is the same paper pinned upright.
 *   - Heavy things (boots, a bucket, a bag, a shirt) hang straight down from the fist however the arm is held.
 *   - `holdTracks` gives the arm, the hand and the prop for a hold that has been looked at; `STORY_PROPS` turns a word
 *     of the script ("teamsheet", "chips") into the right thing; `closeShot` is a camera close enough to read it.
 *
 * `state` says how the thing is (folded, back, half, video …): see each builder. Some names were already taken by the
 * career's cut scenes ("sheet", "boots", "phone", "clipboard", "mug", "scarf", "pen", "ball"): those give the story's
 * version only when a `state` is given, so no old scene changes.
 *
 * The words on the papers are the script's own (lib/star/storyMode/script). Change them there and here together.
 */
import type { CameraTrack, PropSpec, Track, Vec3 } from "./types";
import type { StyleKit } from "../style3d/kit";
import type { PropObj, PropText } from "./props3d";
import type { Signature } from "./signature";
import { makeSignature, signatureAt } from "./signature";
import { hashStr, rng } from "./math";
import { realBallCanvas } from "../three3d/realBall";
import {
  Parts, canvas, fillText, hand, handFit, handWidth, mix, paintMat, paperCanvas, photo, printLines, sheet, speckle, storyPhotos, surface, tone, loft,
  type P3, type Pen, type SheetFolds,
} from "./storyMesh";

export type StoryPropKind =
  // papers
  | "teamsheet" | "newspaper" | "notebook" | "folder" | "contract2" | "letter" | "drawing" | "note"
  // boots and clothes
  | "boot" | "box" | "boot-bag" | "trainers" | "shirt9" | "training-top" | "coat"
  // food and drink
  | "chips" | "flask" | "cup" | "mixed-grill" | "orange"
  // the rest
  | "freezer-bag" | "stapler" | "lozenges" | "scissors" | "sponge" | "bucket" | "hose" | "pillow" | "remote" | "pass" | "beer-mat";

/** The story's clubs (invented): their colours everywhere in it. */
export const STORY_COLOURS = {
  city: { shirt: "#f0a11f", trim: "#17181b" },
  feathers: { shirt: "#32405f", trim: "#e8e3d4" },
  stanmere: { shirt: "#c3272f", trim: "#f3f0e8" },
  redlion: { shirt: "#6d1f26", trim: "#e8dcc4" },
  dunmere: { shirt: "#eeece6", trim: "#23262c" },
  ashcombe: { shirt: "#1f7a4a", trim: "#f0efe6" },
} as const;

const PAPER = "#f3eee2", INK = "#1d1f26", BIRO = "#1f3f9e";
const SANS = "'Helvetica Neue', Arial, system-ui, sans-serif", SERIF = "Georgia, 'Times New Roman', serif";
const ease = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
/** A curve through these points (x rising). */
const curve = (pts: [number, number][]) => (x: number) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const k = ease(pts[i - 1][0], pts[i][0], x); return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k; } return pts[pts.length - 1][1]; };

/**
 * How a hand goes round it, for a hand that closes on a thing by its size (people/grip.ts `PropGrip`, the same shape):
 * `r` half its thickness; a flat thing is `wide` up the hand and `long` along the fingers; `edge`: held by its near edge.
 */
interface InHand { r: number; wide?: number; long?: number; edge?: boolean; thumb?: "round" | "along" | "off"; way?: "fist" | "fingers"; slide?: number; side?: number }
/** A paper by its edge: fingers behind it, the thumb on its front. */
const byEdge = (w: number, h: number, r = 0.0015): InHand => ({ r, wide: h, long: w, edge: true });

/** What every builder works with. */
class Build {
  /** A hand that knows its size is holding it (it takes it by its middle; the old fist by the palm's side of it). */
  sized = false;
  readonly g: any;
  readonly disp: any[] = [];
  private updates: ((t: number, rest: boolean) => void)[] = [];
  ready: Promise<void> | undefined;
  constructor(readonly T: any, readonly kit: StyleKit, readonly spec: PropSpec, readonly txt: PropText, readonly sig?: Signature) { this.g = new T.Group(); this.g.name = `prop:${spec.id}`; }
  get state() { return this.spec.state; }
  parts() { return new Parts(this.T); }
  mat(c: string, o: any = {}) { const m = this.kit.mat(c, o); this.disp.push(m); return m; }
  tex(c: HTMLCanvasElement) { const t = new this.T.CanvasTexture(c); t.colorSpace = this.T.SRGBColorSpace; t.anisotropy = 4; this.disp.push(t); return t; }
  /** Coloured pieces, one mesh. */
  solid(p: Parts, o: any = {}, parent: any = this.g) { const m = paintMat(this.kit, o); this.disp.push(m); const me = p.mesh(m); this.disp.push(me.geometry); parent.add(me); return me; }
  /** A mesh with a picture on it. */
  pic(geo: any, map: any, o: any = {}, parent: any = this.g) { const me = new this.T.Mesh(geo, this.mat("#ffffff", { map, rough: 0.85, ...o })); me.castShadow = true; me.receiveShadow = true; this.disp.push(geo); parent.add(me); return me; }
  onUpdate(f: (t: number, rest: boolean) => void) { this.updates.push(f); }

  /** A thin thing's body: on its back when put down, upright in a hand (or always upright: `up`). `thick`: how far its back is behind its middle. */
  thin(up = false, thick = 0.0012) {
    const body = new this.T.Group(); this.g.add(body);
    const lay = (rest: boolean) => { body.rotation.x = rest && !up ? -Math.PI / 2 : 0; body.position.set(0, rest && !up ? thick : 0, 0); };
    lay(true);
    this.onUpdate((_, rest) => lay(rest));
    return body;
  }
  /**
   * A thing that hangs from the fist: its own point `at` stays in the hand and its down is the world's down. At rest it
   * stands as built. Returns the two bodies (the same one unless a second layout is asked for). `ahead`: its front turns
   * the way his fingers point (away from him: a shirt held out, in his right hand), not the way his palm faces.
   */
  hanging(at: P3, two = false, ahead = false) {
    const T = this.T;
    const stand = new T.Group(), hang = two ? new T.Group() : stand;
    this.g.add(stand); if (two) { this.g.add(hang); hang.visible = false; }
    const grip = new T.Vector3(...at), z = new T.Vector3(), Y = new T.Vector3(0, 1, 0), q = new T.Quaternion(), sw = new T.Quaternion();
    const s0 = (hashStr(this.spec.id) % 100) / 16;
    this.onUpdate((t, rest) => {
      if (two) { stand.visible = rest; hang.visible = !rest; }
      if (rest) { hang.quaternion.identity(); hang.position.set(0, 0, 0); return; }
      z.set(ahead ? -1 : 0, 0, ahead ? 0 : 1).applyQuaternion(this.g.quaternion);
      if (Math.hypot(z.x, z.z) < 0.2) z.set(0, 1, 0).applyQuaternion(this.g.quaternion);
      q.setFromAxisAngle(Y, Math.atan2(z.x, z.z)).multiply(sw.setFromAxisAngle(new T.Vector3(0, 0, 1), 0.035 * Math.sin(t * 2.3 + s0)));
      hang.quaternion.copy(this.g.quaternion).invert().multiply(q);
      hang.position.copy(grip).applyQuaternion(hang.quaternion).negate().add(grip);
    });
    return { stand, hang };
  }

  /** `hold` and `mid`: its size in a hand, and its own point that sits in the middle of the fingers. */
  done(handles: Record<string, P3>, more: Partial<PropObj> & { hold?: InHand; mid?: P3 } = {}): PropObj {
    const g = this.g, disp = this.disp, ups = this.updates;
    const tick = (t: number) => { const q = g.quaternion, rest = q.x === 0 && q.z === 0; for (const f of ups) f(t, rest); };
    // (a prop drawn once with no director behind it still sits right)
    tick(0);
    const { update: extra, hold, mid, ...rest } = more;
    const out: PropObj = { spec: this.spec, group: g, grip: "grip", handles, ready: this.ready, dispose() { for (const d of disp) d.dispose?.(); }, ...(ups.length || extra ? { update: (t: number) => { tick(t); extra?.(t); } } : {}), ...rest };
    if (hold) {
      const palm = handles.grip;
      Object.defineProperty(out, "hold", { enumerable: true, get: () => { this.sized = true; return hold; } });
      Object.defineProperty(handles, "grip", { enumerable: true, get: () => (this.sized ? mid ?? palm : palm) });
    }
    return out;
  }
}

/** Draw a canvas again when the photographs have come. */
function withPhotos(b: Build, tex: any, draw: (im: HTMLImageElement | null) => void) {
  draw(null);
  const p = storyPhotos().then((im) => { if (im) { draw(im); tex.needsUpdate = true; } });
  b.ready = b.ready ? Promise.all([b.ready, p]).then(() => undefined) : p.then(() => undefined);
}

// ═════════════════════════════ papers ═════════════════════════════

/** One sheet of paper: `front` and `back` are what is on it (a colour: nothing). */
function paper(b: Build, body: any, w: number, h: number, f: SheetFolds, front: HTMLCanvasElement | string, back: HTMLCanvasElement | string = "#ebe5d6") {
  const s = sheet(b.T, w, h, f);
  const side = (geo: any, what: HTMLCanvasElement | string) => {
    if (typeof what !== "string") return b.pic(geo, b.tex(what), {}, body);
    const me = new b.T.Mesh(geo, b.mat(what, { rough: 0.9 })); me.castShadow = me.receiveShadow = true; b.disp.push(geo); body.add(me); return me;
  };
  return { front: side(s.front, front), back: side(s.back, back) };
}
/** A paper's grips: his right hand on its right edge, a little under the middle, the thumb over the front. */
const paperHandles = (w: number, h: number): Record<string, P3> => ({ grip: [w / 2 - 0.022, -h * 0.16, 0.012], R: [w / 2 - 0.012, -h * 0.16, 0], L: [-w / 2 + 0.012, -h * 0.16, 0], centre: [0, 0, 0], top: [0, h / 2, 0] });
const paperHold = (w: number, h: number, r?: number): { hold: InHand; mid: P3 } => ({ hold: byEdge(w, h, r), mid: [0, -h * 0.16, 0] });

/** Dad's team sheet: a page off a pad, his capitals, folded in four. state: "folded". */
function teamsheet(b: Build): PropObj {
  const W = 0.21, H = 0.297;
  if (b.state === "folded") {
    const body = b.thin(false, 0.004), P = b.parts(), R = rng(4);
    for (let i = 0; i < 4; i++) P.box(W / 2, H / 2, 0.0008, i < 3 ? (R.next() - 0.5) * 0.004 : 0, i < 3 ? (R.next() - 0.5) * 0.004 : 0, -0.0025 + i * 0.0017, tone(PAPER, -0.03 * (3 - i)), [0, i < 3 ? 0.012 * (i - 1) : 0, i < 3 ? (R.next() - 0.5) * 0.05 : 0]);
    // the two folded edges, rounded
    P.cyl(0.0032, 0.0032, H / 2 - 0.004, -W / 4, 0, 0, tone(PAPER, -0.05), 6); P.cyl(0.0032, 0.0032, W / 2 - 0.004, 0, H / 4, 0, tone(PAPER, -0.05), 6, [0, 0, Math.PI / 2]);
    b.solid(P, {}, body);
    // the blue ink showing through the outside, back to front
    const c = paperCanvas(256, 362, "#efeadd", { lines: 44, seed: 9 }), g = c.getContext("2d")!; g.translate(256, 0); g.scale(-1, 1);
    ["1. P. OAKES", "2. D. HOBDAY", "3. S. MARSH", "4. T. LUMB", "5. G. LUMB", "6. A. PEEL", "7. C. WREN"].forEach((l, i) => hand(g, l, 22, 66 + i * 44, { size: 27, colour: "rgba(31,63,158,0.3)", thick: 0.12, wobble: 0.42, seed: 11 + i }));
    b.pic(new b.T.PlaneGeometry(W / 2 - 0.001, H / 2 - 0.001), b.tex(c), {}, body).position.set(0, 0, 0.0036);
    return b.done({ grip: [W / 4 - 0.02, 0, 0.01], centre: [0, 0, 0] }, { hold: byEdge(W / 2, H / 2, 0.004), mid: [0, 0, 0] });
  }
  const c = paperCanvas(512, 724, "#f2eee3", { lines: 44, margin: false, seed: 7, creases: { x: [0.5], y: [0.5] } }), g = c.getContext("2d")!;
  const pen: Pen = { size: 28, colour: BIRO, thick: 0.115, wobble: 0.42, seed: 3 };
  hand(g, "THE FEATHERS", 34, 62, { ...pen, size: 34 });
  g.strokeStyle = BIRO; g.lineWidth = 3; g.beginPath(); g.moveTo(32, 76); g.quadraticCurveTo(170, 70, 34 + handWidth("THE FEATHERS", 34), 74); g.stroke();
  hand(g, "OCT", 408, 62, { ...pen, size: 30, seed: 5 });
  hand(g, "SUN. 10.30. THE REC", 34, 116, { ...pen, size: 21, seed: 6 });
  const team = ["1. P. OAKES", "2. D. HOBDAY", "3. S. MARSH", "4. T. LUMB", "5. G. LUMB", "6. A. PEEL", "7. C. WREN", "8. R. TULLY", "9. J. ROOK", "10. N. FROST", "11. B. SHAW"];
  team.forEach((l, i) => hand(g, l, i > 8 ? 34 : 46, 168 + i * 43, { ...pen, seed: 11 + i, thick: i === 8 ? 0.14 : 0.115 }));
  hand(g, "12. M. DEVLIN", 34, 652, { ...pen, seed: 41, thick: 0.125 });
  hand(g, "(IF HE TURNS UP)", 104, 700, { ...pen, size: 26, seed: 43, thick: 0.125 });
  // his drawing of it: who stands where
  g.strokeStyle = BIRO; g.lineWidth = 2.6; g.lineCap = "round"; g.beginPath(); g.moveTo(292, 158); g.lineTo(486, 153); g.lineTo(489, 452); g.lineTo(289, 455); g.lineTo(293, 156); g.moveTo(291, 306); g.lineTo(488, 303); g.stroke(); g.beginPath(); g.arc(390, 305, 30, 0.2, 6.5); g.stroke();
  for (const [n, x, y] of [[1, 384, 442], [2, 462, 396], [3, 308, 398], [5, 362, 404], [6, 414, 402], [7, 460, 326], [4, 408, 338], [8, 352, 340], [11, 306, 328], [10, 418, 238], [9, 356, 214]] as const) hand(g, String(n), x - (n > 9 ? 8 : 2), y, { ...pen, size: n === 9 ? 30 : 20, seed: 60 + n, thick: n === 9 ? 0.16 : 0.13 });
  g.lineWidth = 3; g.beginPath(); g.ellipse(365, 199, 27, 26, 0.2, 0.3, 6.9); g.stroke();
  const body = b.thin();
  paper(b, body, W, H, { x: [0.5], y: [0.5], rise: 0.007 }, c, "#ece6d8");
  return b.done(paperHandles(W, H), paperHold(W, H));
}

/** The team sheet on the dressing-room door: printed, the club's badge, tape on its corners. */
function doorSheet(b: Build): PropObj {
  const W = 0.21, H = 0.297, c = paperCanvas(512, 724, "#f6f4ee", { seed: 12 }), g = c.getContext("2d")!;
  const { shirt, trim } = STORY_COLOURS.city;
  g.fillStyle = trim; g.fillRect(0, 0, 512, 92); g.fillStyle = shirt; g.fillRect(0, 92, 512, 8);
  badge(g, 48, 46, 34, shirt, trim);
  g.fillStyle = "#ffffff"; g.font = `800 34px ${SANS}`; g.textBaseline = "middle"; g.fillText("KINGSMOOR CITY", 98, 48);
  g.textBaseline = "alphabetic"; g.fillStyle = "#4b4d55"; g.font = `700 24px ${SANS}`; g.fillText("v DUNMERE", 40, 136); g.textAlign = "right"; g.fillText("HOME", 472, 136); g.textAlign = "left";
  const row = (n: number | string, name: string, y: number, big = false) => { g.fillStyle = big ? "#000000" : "#2c2e35"; g.font = `${big ? 900 : 700} ${big ? 37 : 30}px ${SANS}`; g.textAlign = "right"; g.fillText(String(n), 96, y); g.textAlign = "left"; g.fillText(name, 118, y); };
  ["HALLAM", "OSEI", "PRITCHARD", "NOLAN", "SOWDEN", "TEMPLE", "BARROW", "IDRIS", "CRANE", "GARRITY", "WICKS"].forEach((n, i) => row(i + 1, n, 182 + i * 37, i === 8));
  g.fillStyle = "#c9c6bd"; g.fillRect(40, 578, 432, 3);
  g.fillStyle = "#6b6d74"; g.font = `800 22px ${SANS}`; g.fillText("BENCH", 40, 610);
  row(13, "LOWE", 648); g.font = `700 30px ${SANS}`; g.fillText("16  DYER", 290, 648); row(39, "ROOK", 698, true);
  const body = b.thin(b.state !== "loose");
  paper(b, body, W, H, { y: [0.5], rise: 0.002, curl: 0.006 }, c, "#efece4");
  const P = b.parts();
  if (b.state !== "loose") for (const [x, y, r] of [[-1, 1, 0.7], [1, 1, -0.75], [-1, -1, -0.6], [1, -1, 0.8]] as const) P.box(0.045, 0.017, 0.0006, x * (W / 2 - 0.006), y * (H / 2 - 0.006), 0.0085, "#e6dcae", [0, 0, r]);
  if (!P.empty) b.solid(P, { transparent: true, opacity: 0.75 }, body);
  return b.done(paperHandles(W, H), paperHold(W, H));
}

/** A club badge: a shield, a rook (a chess castle would be too much: a bird on a bar). */
function badge(g: CanvasRenderingContext2D, x: number, y: number, r: number, a: string, d: string) {
  g.save(); g.translate(x, y); g.scale(r / 34, r / 34);
  const shield = () => { g.beginPath(); g.moveTo(-28, -32); g.lineTo(28, -32); g.lineTo(28, 2); g.quadraticCurveTo(26, 24, 0, 36); g.quadraticCurveTo(-26, 24, -28, 2); g.closePath(); };
  shield(); g.fillStyle = a; g.fill(); g.lineWidth = 5; g.strokeStyle = d; g.stroke();
  g.fillStyle = d; g.beginPath(); g.moveTo(-15, 10); g.quadraticCurveTo(-13, -10, 4, -12); g.quadraticCurveTo(8, -20, 15, -14); g.lineTo(21, -11); g.lineTo(14, -8); g.quadraticCurveTo(14, 8, -4, 10); g.lineTo(-20, 17); g.closePath(); g.fill();
  g.fillRect(-16, 16, 32, 5); g.restore();
}

/** Tuesday's Kingsmoor Post. state: "cass" | "ellis" | "keith" (who it came from: the line under the headline). */
function newspaper(b: Build): PropObj {
  if (b.state === "open") return openPaper(b);
  const W = 0.285, H = 0.37, CW = 512, CH = 664;
  const c = canvas(CW, CH), g = c.getContext("2d")!;
  const draw = (im: HTMLImageElement | null) => {
    g.drawImage(paperCanvas(CW, CH, "#e9e5da", { seed: 21, creases: { y: [0.5] } }), 0, 0);
    g.fillStyle = INK; g.textAlign = "center"; g.font = `900 50px ${SERIF}`; g.textBaseline = "alphabetic";
    fillText(g, "Kingsmoor Post", 70, 56, 372, 38, `900 60px ${SERIF}`);
    g.fillRect(20, 70, 472, 2.5); g.font = `600 13px ${SERIF}`; g.textAlign = "left"; g.fillText("FEBRUARY", 24, 88); g.textAlign = "right"; g.fillText("85p", 488, 88); g.fillRect(20, 95, 472, 2.5);
    g.textAlign = "left";
    // the one word
    fillText(g, "ROOKED", 18, 244, 476, 134);
    g.font = `800 25px ${SERIF}`; g.fillText("City's new hero is not", 22, 284); g.fillText("the lad they scouted", 22, 312);
    const strap = b.state === "ellis" ? "Documents seen by this newspaper" : b.state === "cass" ? "By CASS DEVLIN" : "";
    if (strap) { g.font = `700 16px ${SANS}`; g.fillStyle = "#6b1d1d"; g.fillText(strap, 22, 336); g.fillStyle = INK; }
    const py = strap ? 350 : 332, ph = CH - py - 60;
    g.fillStyle = "#77808a"; g.fillRect(168, py, 324, ph);
    if (!im || !photo(g, im, "hero", 168, py, 324, ph)) drawLad(g, 168, py, 324, ph);
    g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 1.5; g.strokeRect(168, py, 324, ph);
    printLines(g, 22, py + 4, 132, Math.floor(ph / 11), 11, 5);
    // the small picture of the landlord and the wall
    if (b.state === "keith" && im) { g.fillStyle = "#e9e5da"; g.fillRect(18, py + ph - 128, 144, 132); photo(g, im, "landlord", 22, py + ph - 122, 132, 122); }
    g.font = `italic 600 14px ${SERIF}`; g.fillText("Rook, 19, on his debut", 170, py + ph + 16);
    g.fillRect(20, CH - 34, 472, 2); g.font = `700 14px ${SANS}`; g.fillText("ROADWORKS: PAGE 4", 22, CH - 14); g.textAlign = "right"; g.fillText("BIN DAYS: PAGE 9", 490, CH - 14); g.textAlign = "left";
  };
  const t = b.tex(c);
  withPhotos(b, t, draw);
  const body = b.thin(false, 0.008);
  const s = sheet(b.T, W, H, { y: [0.5], rise: 0.003, curl: 0.004 });
  b.pic(s.front, t, {}, body); s.back.dispose();
  const bc = canvas(256, 332), bg = bc.getContext("2d")!; bg.drawImage(paperCanvas(256, 332, "#e4dfd3", { seed: 22, creases: { y: [0.5] } }), 0, 0); bg.scale(0.5, 0.5); backPage(bg, 26, 0);
  const bk = new b.T.PlaneGeometry(W - 0.012, H - 0.008); bk.rotateY(Math.PI); b.pic(bk, b.tex(bc), {}, body).position.z = -0.0078;
  // the pages under it: a soft wad with a rounded fold on the left
  const P = b.parts(), R = rng(8);
  for (let i = 0; i < 4; i++) P.box(W - 0.004 - i * 0.002, H - 0.004 - i * 0.001, 0.0012, 0.001 * i - 0.002, (R.next() - 0.5) * 0.003, -0.0012 - i * 0.0018, i % 2 ? "#d8d3c6" : "#e4dfd2");
  P.cyl(0.0045, 0.0045, H - 0.004, -W / 2 + 0.001, 0, -0.0035, "#d2cdc0", 8);
  b.solid(P, {}, body);
  return b.done({ ...paperHandles(W, H), grip: [W / 2 - 0.025, -H * 0.12, 0.014] }, { hold: byEdge(W, H, 0.005), mid: [0, -H * 0.12, -0.004] });
}

/** The back page: a crossword, an advert, small print. `x`, `y`: its top left corner, 470 × 640 across it. */
function backPage(g: CanvasRenderingContext2D, x: number, y: number) {
  const cw = 26, gy = y + 90;
  g.fillStyle = INK; g.font = `900 40px ${SERIF}`; g.textAlign = "left"; g.fillText("CROSSWORD", x, y + 66); g.fillStyle = "#f3f0e7"; g.fillRect(x, gy, cw * 11, cw * 11);
  for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) { const black = (i % 2 && j % 2) || ((i * 7 + j * 3) % 13 === 5 && (i + j) % 2 === 0); g.fillStyle = "#1c1d21"; if (black) g.fillRect(x + i * cw, gy + j * cw, cw, cw); g.strokeStyle = "#1c1d21"; g.lineWidth = 1.4; g.strokeRect(x + i * cw, gy + j * cw, cw, cw); }
  printLines(g, x + 306, y + 96, 144, 26, 11, 8); g.fillStyle = "#2b3a63"; g.fillRect(x, y + 404, 214, 236); g.fillStyle = "#f1ecdc"; g.font = `900 74px ${SANS}`; g.textAlign = "center"; g.fillText("SOFA", x + 107, y + 490); g.fillText("SALE", x + 107, y + 566); g.textAlign = "left"; printLines(g, x + 230, y + 408, 104, 21, 11, 9); printLines(g, x + 348, y + 408, 104, 21, 11, 10);
}

/** Dad's paper, opened out in both hands: the front page towards everybody else (ROADWORKS), the inside towards him. */
function openPaper(b: Build): PropObj {
  const W = 0.56, H = 0.37, R = rng(15);
  const out = canvas(1024, 680), g = out.getContext("2d")!;
  g.drawImage(paperCanvas(1024, 680, "#e6e2d6", { seed: 23, creases: { y: [0.5] } }), 0, 0);
  // seen from outside: the back page on the left, the front page on the right
  const x = 532;
  g.fillStyle = INK; fillText(g, "Kingsmoor Post", x + 50, 58, 372, 38, `900 60px ${SERIF}`); g.fillRect(x, 72, 472, 2.5); g.fillRect(x, 96, 472, 2.5);
  fillText(g, "ROADWORKS", x, 206, 472, 96);
  // the picture: a hole in the road, cones, a set of lights on red
  g.save(); g.beginPath(); g.rect(x + 160, 232, 312, 250); g.clip(); g.fillStyle = "#aab3bb"; g.fillRect(x + 160, 232, 312, 130); g.fillStyle = "#6b4f3f"; g.fillRect(x + 160, 290, 90, 80); g.fillStyle = "#8a5f49"; g.fillRect(x + 262, 276, 210, 92); g.fillStyle = "#5b5f66"; g.fillRect(x + 160, 356, 312, 130); g.fillStyle = "#1d1a18"; g.beginPath(); g.ellipse(x + 330, 424, 86, 26, 0, 0, 7); g.fill();
  for (const [cx, cy, s] of [[206, 440, 1], [262, 462, 1.2], [396, 466, 1.25], [444, 430, 0.95]]) { g.fillStyle = "#d9521e"; g.beginPath(); g.moveTo(x + cx, cy - 56 * s); g.lineTo(x + cx + 17 * s, cy); g.lineTo(x + cx - 17 * s, cy); g.fill(); g.fillStyle = "#f3efe6"; g.fillRect(x + cx - 9.5 * s, cy - 30 * s, 19 * s, 11 * s); g.fillStyle = "#c24516"; g.fillRect(x + cx - 23 * s, cy - 4, 46 * s, 8); }
  g.fillStyle = "#22252b"; g.fillRect(x + 300, 262, 34, 84); g.fillRect(x + 313, 340, 8, 76); g.fillStyle = "#e03b2c"; g.beginPath(); g.arc(x + 317, 279, 11, 0, 7); g.fill(); g.fillStyle = "#4b4f57"; for (const y of [304, 330]) { g.beginPath(); g.arc(x + 317, y, 10, 0, 7); g.fill(); }
  g.restore(); g.strokeStyle = "rgba(0,0,0,0.5)"; g.lineWidth = 1.5; g.strokeRect(x + 160, 232, 312, 250);
  printLines(g, x + 4, 236, 140, 38, 11, 5); printLines(g, x + 164, 508, 144, 14, 11, 6); printLines(g, x + 324, 508, 144, 14, 11, 7);
  backPage(g, 34, 0);
  // his side: columns, two small pictures
  const inn = canvas(512, 340), h = inn.getContext("2d")!; h.drawImage(paperCanvas(512, 340, "#e2ddd0", { seed: 24, creases: { y: [0.5] } }), 0, 0);
  for (let i = 0; i < 6; i++) printLines(h, 16 + i * 82 + (i > 2 ? 6 : 0), i % 3 === 1 ? 150 : 40, 68, i % 3 === 1 ? 21 : 34, 8, 20 + i);
  h.fillStyle = "#8d949b"; h.fillRect(98, 40, 68, 96); h.fillRect(350, 40, 68, 96); h.fillStyle = INK; h.fillRect(16, 16, 226, 12); h.fillRect(268, 16, 200, 12);
  const body = b.thin(false, 0.02);
  // two leaves, a shallow V at the fold, each bellied a little, the top corners tired
  const leaf = (u: number, v: number, off: number): P3 => { const x = (u - 0.5) * W, a = Math.abs(x) / (W / 2); return [x * 0.985, (v - 0.5) * H - (v > 0.8 ? 0.02 * Math.pow(a, 3) * (v - 0.8) * 5 : 0), 0.034 * a * a - 0.012 * Math.sin(a * Math.PI) + 0.006 * Math.sin(v * 5 + a * 3) * a + off - 0.012]; };
  b.pic(surface(b.T, 24, 10, (u, v) => leaf(u, v, 0.0015)), b.tex(inn), {}, body);
  b.pic(surface(b.T, 24, 10, (u, v) => leaf(1 - u, v, -0.0015)), b.tex(out), {}, body);
  // the edges of the pages between
  const P = b.parts(); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) P.add(surface(b.T, 2, 8, (u, v) => { const p = leaf(s > 0 ? 0.985 + 0.012 * u + i * 0.002 : 0.015 - 0.012 * u - i * 0.002, 0.012 + v * 0.976 - i * 0.004, (i - 1) * 0.0009); return s > 0 ? p : p; }), "#d6d1c4");
  b.solid(P, { side: b.T.DoubleSide }, body); void R;
  return b.done({ grip: [W / 2 - 0.03, -H * 0.1, 0.03], R: [W / 2 - 0.02, -H * 0.1, 0.02], L: [-W / 2 + 0.02, -H * 0.1, 0.02], centre: [0, 0, 0] }, { hold: byEdge(W, H, 0.004), mid: [0, -H * 0.1, 0.02] });
}

/** The stand-in for a photograph that has not come: a lad in the shirt, arms up, the floodlights behind. */
function drawLad(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x + w / 2, y);
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#1c2531"); bg.addColorStop(0.7, "#4a5a5a"); bg.addColorStop(1, "#3c6b3a"); g.fillStyle = bg; g.fillRect(-w / 2, 0, w, h);
  for (const lx of [-0.36, 0.38]) { const gr = g.createRadialGradient(lx * w, h * 0.12, 2, lx * w, h * 0.12, w * 0.22); gr.addColorStop(0, "rgba(255,252,235,1)"); gr.addColorStop(1, "rgba(255,252,235,0)"); g.fillStyle = gr; g.fillRect(-w / 2, 0, w, h); }
  const k = h / 200; g.scale(k, k);
  g.strokeStyle = "#f0a11f"; g.lineWidth = 26; g.lineCap = "round"; g.beginPath(); g.moveTo(-30, 112); g.lineTo(-62, 60); g.moveTo(30, 112); g.lineTo(62, 60); g.stroke();
  g.strokeStyle = "#c99a78"; g.lineWidth = 15; g.beginPath(); g.moveTo(-64, 56); g.lineTo(-58, 16); g.moveTo(64, 56); g.lineTo(58, 16); g.stroke();
  g.fillStyle = "#f0a11f"; g.beginPath(); g.moveTo(-38, 96); g.lineTo(38, 96); g.lineTo(34, 210); g.lineTo(-34, 210); g.closePath(); g.fill();
  g.fillStyle = "#c99a78"; g.fillRect(-9, 78, 18, 24); g.beginPath(); g.ellipse(0, 60, 21, 27, 0, 0, 7); g.fill();
  g.fillStyle = "#33241b"; g.beginPath(); g.ellipse(0, 44, 24, 18, 0, 0, 7); g.fill();
  g.fillStyle = "#3a1518"; g.beginPath(); g.ellipse(0, 74, 8, 6, 0, 0, 7); g.fill();
  g.restore();
}

/** Len's notebook, open at the page. state: "shut" | "page" (the page he tore out). */
function notebook(b: Build): PropObj {
  const W = 0.128, H = 0.2;
  const c = paperCanvas(512, 800, "#f4efdc", { lines: 62, seed: 31, stains: 2 }), g = c.getContext("2d")!;
  // his pencil, and the name put in later with a pen
  const pencil: Pen = { size: 46, colour: "#4a4b52", thick: 0.1, wobble: 0.5, slant: 6, seed: 9 };
  hand(g, "OCTOBER.", 44, 122, pencil); hand(g, "THE REC.", 44, 214, { ...pencil, seed: 10 });
  hand(g, "9.", 44, 322, { ...pencil, size: 66, seed: 12 }); hand(g, "LEFT.", 44, 414, { ...pencil, seed: 13 });
  hand(g, "OH MY WORD.", 44, 524, { ...pencil, size: 50, thick: 0.12, seed: 14 });
  hand(g, "JAMIE ROOK", 150, 322, { size: 40, colour: "#1c49b8", thick: 0.115, wobble: 0.3, slant: 2, seed: 15 });
  g.strokeStyle = "rgba(74,75,82,0.7)"; g.lineWidth = 4; g.beginPath(); g.moveTo(46, 542); g.quadraticCurveTo(210, 552, 420, 538); g.stroke();
  if (b.state === "page") {
    // torn along the wire: a ragged top
    const e = c.getContext("2d")!; e.globalCompositeOperation = "destination-out"; for (let i = 0; i < 26; i++) { e.beginPath(); e.arc(i * 20 + 8, 4, 8 + (i % 3) * 3, 0, 7); e.fill(); } e.globalCompositeOperation = "source-over";
    const body = b.thin(); const s = sheet(b.T, W, H, { curl: 0.006, y: [0.5], rise: 0.002 });
    b.pic(s.front, b.tex(c), { alphaTest: 0.5 }, body); const back = new b.T.Mesh(s.back, b.mat("#ece6d2")); back.scale.y = 0.985; b.disp.push(s.back); body.add(back);
    return b.done(paperHandles(W, H), paperHold(W, H));
  }
  const body = b.thin(false, 0.01), P = b.parts(), open = b.state !== "shut";
  P.rbox(W + 0.006, H + 0.006, 0.002, 0.001, 0, 0, -0.0085, "#7d2a22");
  P.box(W, H, 0.007, 0, 0, -0.004, (x, y, z, nx, ny) => (Math.abs(nx) + Math.abs(ny) > 0.5 ? "#d9d2bd" : "#f2ecd8"));
  for (let i = 0; i < 13; i++) P.ring(0.0062, 0.0009, -W / 2 + 0.01 + i * ((W - 0.02) / 12), H / 2 + 0.001, -0.003, "#8d9096", [0, Math.PI / 2, 0], Math.PI * 2, 9);
  if (!open) { P.rbox(W + 0.006, H + 0.006, 0.002, 0.001, 0, 0, 0.0012, "#8a3027"); P.box(W * 0.62, 0.05, 0.0006, 0, 0.03, 0.0026, "#efe6cc"); P.box(0.05, 0.006, 0.0003, -0.006, 0.036, 0.003, "#6a5a48"); }
  b.solid(P, {}, body);
  if (open) b.pic(new b.T.PlaneGeometry(W - 0.002, H - 0.002), b.tex(c), {}, body);
  return b.done({ grip: [W / 2 - 0.02, -0.04, 0.008], L: [-W / 2, -0.03, 0], R: [W / 2, -0.03, 0], centre: [0, 0, 0], top: [0, H / 2, 0] }, { hold: byEdge(W, H, 0.0055), mid: [0, -0.03, -0.004] });
}

const DIVIDERS = ["#d8433c", "#f0a11f", "#3f9a57", "#3b78c9", "#8a56b0"];
/** Ellis's folder, his coloured dividers down the side. state: "open" (at December). */
function folder(b: Build): PropObj {
  const W = 0.25, H = 0.315, D = 0.03, P = b.parts(), col = "#23262e";
  if (b.state !== "open") {
    const body = b.thin(false, D / 2 + 0.003);
    P.rbox(W, H, 0.0035, 0.0015, 0, 0, D / 2, col); P.rbox(W, H, 0.0035, 0.0015, 0, 0, -D / 2, col); P.rbox(0.004, H, D, 0.0015, -W / 2 + 0.002, 0, 0, col);
    P.box(W - 0.03, H - 0.018, D - 0.008, -0.001, 0, 0, (x, y, z, nx, ny) => (Math.abs(nx) + Math.abs(ny) > 0.5 ? (Math.sin(z * 2600) > 0 ? "#dcd6c8" : "#f4f0e6") : "#f4f0e6"));
    DIVIDERS.forEach((d, i) => { const z = D / 2 - 0.006 - i * 0.0046, y = H / 2 - 0.045 - i * 0.052; P.box(W - 0.022, H - 0.012, 0.0009, 0.004, 0, z, d); P.rbox(0.022, 0.044, 0.0012, 0.0005, W / 2 + 0.002, y, z, d); });
    // a clean label, nothing on it
    P.box(0.1, 0.05, 0.0006, 0.005, 0.07, D / 2 + 0.002, "#f4f1e8"); P.box(0.088, 0.0012, 0.0004, 0.005, 0.064, D / 2 + 0.0024, "#b9b4a6");
    P.cyl(0.011, 0.011, 0.004, -W / 2 - 0.0005, -0.09, 0, "#9ba0a8", 14, [0, 0, Math.PI / 2]);
    b.solid(P, { rough: 0.5 }, body);
    return b.done({ grip: [W / 2 - 0.012, -0.05, 0.006], R: [W / 2, -0.04, 0], L: [-W / 2, -0.04, 0], centre: [0, 0, D / 2], top: [0, H / 2, 0] }, { hold: byEdge(W, H, D / 2 + 0.002), mid: [0, -0.04, 0] });
  }
  const body = b.thin(false, 0.018);
  for (const s of [-1, 1]) { P.rbox(W, H, 0.0035, 0.0015, s * (W / 2 + 0.016), 0, -0.014, col, [0, -s * 0.03, 0]); P.box(W - 0.03, H - 0.02, 0.012, s * (W / 2 + 0.014), 0, -0.006, (x, y, z, nx, ny) => (Math.abs(nx) + Math.abs(ny) > 0.5 ? "#dcd6c8" : "#f6f2e8")); }
  P.rbox(0.032, H, 0.003, 0.001, 0, 0, -0.015, col);
  for (const y of [-0.1, -0.034, 0.034, 0.1]) { P.ring(0.015, 0.0016, 0, y, 0, "#b8bcc4", [Math.PI / 2, 0, 0], Math.PI, 12); }
  P.box(0.012, 0.23, 0.002, 0, 0, -0.012, "#b8bcc4");
  DIVIDERS.forEach((d, i) => P.rbox(0.024, 0.044, 0.0012, 0.0005, W + 0.014, H / 2 - 0.045 - i * 0.052, -0.001 - i * 0.002, d));
  b.solid(P, { rough: 0.5 }, body);
  const neat: Pen = { size: 23, colour: "#23242c", thick: 0.09, wobble: 0.08, seed: 2 };
  const page = (head: string, rows: [string, string, string][], mark?: string[]) => {
    const c = paperCanvas(512, 676, "#f7f4ec", { seed: head.length }), g = c.getContext("2d")!;
    hand(g, head, 40, 66, { ...neat, size: 34, thick: 0.12 }); g.fillStyle = "#d8433c"; g.fillRect(40, 82, 432, 3);
    hand(g, "Date", 40, 122, { ...neat, size: 19, colour: "#7c7f88" }); hand(g, "Right", 190, 122, { ...neat, size: 19, colour: "#7c7f88" }); hand(g, "Left", 360, 122, { ...neat, size: 19, colour: "#7c7f88" });
    let y = 166;
    for (const [d, r, l] of rows) {
      hand(g, d, 40, y, neat);
      if (r) { hand(g, r, 200, y, neat); hand(g, l, 372, y, neat); }
      else if (mark) { g.fillStyle = "rgba(240,190,60,0.35)"; g.fillRect(30, y - 34, 452, 132); hand(g, d, 40, y, { ...neat, thick: 0.11 }); hand(g, mark[0], 200, y, { ...neat, size: 27, thick: 0.12 }); hand(g, mark[1], 40, y + 42, { ...neat, size: 25, thick: 0.11 }); hand(g, mark[2], 40, y + 82, { ...neat, size: 25, thick: 0.11 }); y += 88; }
      g.fillStyle = "rgba(60,70,90,0.16)"; g.fillRect(40, y + 14, 432, 1.5);
      y += 48;
    }
    return c;
  };
  const right = page("DECEMBER", [["1st", "31", "2"], ["2nd", "28", "3"], ["3rd", "", ""], ["4th", "26", "6"], ["5th", "24", "9"], ["8th", "25", "11"], ["9th", "22", "14"], ["10th", "20", "17"]], ["Left: 4.", "Stays behind again.", "In the dark."]);
  const left = page("NOVEMBER", [["17th", "35", "0"], ["18th", "33", "0"], ["19th", "36", "1"], ["20th", "34", "0"], ["21st", "31", "1"], ["24th", "35", "1"], ["25th", "30", "2"], ["26th", "32", "1"], ["27th", "33", "2"], ["28th", "29", "2"]]);
  const pw = W - 0.034, ph = H - 0.024;
  // both pages on one mesh and one picture
  const both = canvas(1024, 676); both.getContext("2d")!.drawImage(left, 0, 0); both.getContext("2d")!.drawImage(right, 512, 0);
  const Pt = new Parts(b.T, true);
  for (const s of [0, 1]) { const q = new b.T.PlaneGeometry(pw, ph), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / 2 + s / 2); Pt.add(q, "#ffffff", { at: [(s ? 1 : -1) * (W / 2 + 0.012), 0, 0.0006] }); }
  b.solid(Pt, { map: b.tex(both) }, body);
  return b.done({ grip: [W + 0.005, -0.05, 0.004], R: [W, -0.04, 0], L: [-W, -0.04, 0], centre: [0, 0, 0], page: [W / 2 + 0.012, 0, 0], top: [0, H / 2, 0] }, { hold: byEdge(W * 2 + 0.03, H, 0.009), mid: [0, -0.05, -0.007] });
}

/**
 * One sheet with a name on it, and the pen writes on it like the career's contract (same page, same signature place).
 * state: "down" (face down) | "new" (three years) | "marv" (the second sheet: his statement). Unset: the first one, till May.
 */
function contract2(b: Build): PropObj {
  if (b.state === "ellis") return ellisPage(b);
  const CW = 640, CH = 886, PW = 0.21, PH = 0.29, SIG = { x: 330, y: 692, w: 260, h: 70 };
  const st = b.state, marv = st === "marv";
  const c = canvas(CW, CH), t = b.tex(c), blank = paperCanvas(CW, CH, "#f6f3ea", { seed: 17 });
  const name = (b.spec.label ?? (marv ? "MARVIN DEVLIN" : b.txt.player)).toUpperCase();
  // (his own hand on his own paper: "all the letters, like on a form")
  const own = b.spec.label ?? (marv ? "Marvin Devlin" : null), sig = own ? makeSignature(own.toLowerCase().replace(/(^|[ '-])\w/g, (x) => x.toUpperCase())) : b.sig;
  const draw = (ink: number) => {
    const g = c.getContext("2d")!; g.drawImage(blank, 0, 0);
    const mid = (s: string, y: number, font: string, col = INK) => { g.font = font; g.fillStyle = col; g.textAlign = "center"; g.fillText(s, CW / 2, y); g.textAlign = "left"; };
    badge(g, CW / 2, 74, 34, STORY_COLOURS.city.shirt, STORY_COLOURS.city.trim);
    mid("KINGSMOOR CITY", 152, `800 32px ${SERIF}`);
    mid(marv ? "STATEMENT" : "PLAYER'S CONTRACT", 190, `600 21px ${SERIF}`, "#5a5c64");
    g.fillStyle = "#1d1f26"; g.fillRect(56, 214, 528, 2);
    let size = 62; g.font = `900 ${size}px ${SERIF}`; while (g.measureText(name).width > 540 && size > 30) { size -= 2; g.font = `900 ${size}px ${SERIF}`; }
    mid(name, 292, `900 ${size}px ${SERIF}`);
    if (marv) {
      g.font = `600 31px ${SERIF}`; g.fillStyle = INK;
      ["\u201CI did not play in the first", "half. The first half, and all", "three goals, were Jamie Rook.\u201D"].forEach((l, i) => g.fillText(l, 62, 372 + i * 44));
      g.fillStyle = "#1d1f26"; g.fillRect(56, 520, 528, 2); g.font = `900 78px ${SERIF}`; g.textAlign = "center"; g.fillText("\u00A35,000", CW / 2, 604); g.textAlign = "left";
    } else {
      const rows: [string, string][] = st === "new" ? [["For", "Three years"], ["Pay", "\u00A31,400 a week"], ["Parking", "One space"]] : [["For", "Till May"], ["Pay", "\u00A3400 a week"], ["Parking", "One space. Not to be used."]];
      rows.forEach(([a, v], i) => { const y = 380 + i * 74; g.fillStyle = "#6a6c74"; g.font = `600 27px ${SERIF}`; g.fillText(a, 62, y); g.fillStyle = INK; g.font = `800 ${v.length > 18 ? 29 : 40}px ${SERIF}`; g.textAlign = "right"; g.fillText(v, 578, y); g.textAlign = "left"; g.fillStyle = "rgba(29,31,38,0.22)"; g.fillRect(56, y + 18, 528, 1.5); });
    }
    // the club's own signature, and the box: a small one
    g.fillStyle = "#6a6c74"; g.font = `600 19px ${SANS}`; g.fillText("For the club", 62, 790); g.fillText("Sign in the box", 384, 790);
    hand(g, "C. Marchbank", 62, 746, { size: 30, colour: "#2a2f45", thick: 0.09, wobble: 0.9, slant: 22, track: 0.4, seed: 4 });
    g.fillStyle = "rgba(29,31,38,0.5)"; g.fillRect(56, 762, 220, 2);
    g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(384, 712, 168, 48);
    if (sig && ink > 0) inkSignature(g, sig, ink, SIG);
  };
  draw(0);
  if (st === "down") { const ghost = canvas(CW, CH); ghost.getContext("2d")!.drawImage(c, 0, 0); const g = c.getContext("2d")!; g.drawImage(blank, 0, 0); g.save(); g.globalAlpha = 0.1; g.translate(CW, 0); g.scale(-1, 1); g.drawImage(ghost, 0, 0); g.restore(); }
  const body = b.thin();
  const s = sheet(b.T, PW, PH, st === "down" ? { curl: 0.002 } : { curl: 0.001 });
  b.pic(s.front, t, {}, body); const back = new b.T.Mesh(s.back, b.mat("#eee9dc")); b.disp.push(s.back); body.add(back);
  let last = -1;
  return b.done(paperHandles(PW, PH), {
    ...paperHold(PW, PH),
    surface: (px, py, lift = 0) => [(px / CW - 0.5) * PW, 0.0016 + lift, (py / CH - 0.5) * PH],
    paths: sig ? { signature: sig } : {},
    setInk(u) { const q = Math.round(u * 120) / 120; if (q === last || st === "down") return; last = q; draw(q); t.needsUpdate = true; },
  });
}
/** The signature as far as the pen has got (props3d.ts's own rule: by time, so the line ends at the nib). */
function inkSignature(g: CanvasRenderingContext2D, sig: Signature, ink: number, S: { x: number; y: number; w: number; h: number }) {
  let left = signatureAt(sig, ink).ink * sig.total;
  g.strokeStyle = "#14204e"; g.lineWidth = 4.5; g.lineCap = "round"; g.lineJoin = "round";
  const X = (p: number[]) => S.x + (p[0] / 300) * S.w, Y = (p: number[]) => S.y + (p[1] / 60) * S.h;
  for (const s of sig.strokes) {
    if (left <= 0) break;
    g.beginPath(); g.moveTo(X(s[0]), Y(s[0]));
    for (let i = 1; i < s.length; i++) { const d = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]), f = d > left ? left / d : 1; g.lineTo(X(s[i - 1]) + (X(s[i]) - X(s[i - 1])) * f, Y(s[i - 1]) + (Y(s[i]) - Y(s[i - 1])) * f); left -= d; if (left <= 0) break; }
    g.stroke();
  }
}

/** Marv's letter. The front is typed and gone soft; the list on the back is a boy's, in felt tip. state: "back" | "envelope". */
function letter(b: Build): PropObj {
  const W = 0.2, H = 0.282;
  if (b.state === "envelope") {
    const c = paperCanvas(512, 268, "#e4dac2", { seed: 3, stains: 5 }), g = c.getContext("2d")!;
    g.strokeStyle = "rgba(110,90,60,0.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 118); g.lineTo(512, 0); g.stroke();
    g.fillStyle = "#3a3630"; g.font = `600 30px ${SERIF}`; g.fillText("Marvin Devlin", 150, 170);
    const body = b.thin(false, 0.003), P = b.parts(); P.rbox(0.22, 0.114, 0.004, 0.0015, 0, 0, -0.0015, "#d6cbb0"); b.solid(P, {}, body);
    b.pic(new b.T.PlaneGeometry(0.216, 0.11), b.tex(c), {}, body).position.z = 0.0009;
    return b.done({ grip: [0.088, -0.01, 0.01], centre: [0, 0, 0] }, { hold: byEdge(0.22, 0.114, 0.003), mid: [0, 0, 0] });
  }
  const folds = { x: [], y: [1 / 3, 2 / 3] };
  const front = paperCanvas(512, 722, "#eadfc6", { seed: 41, stains: 6, creases: folds }), g = front.getContext("2d")!;
  g.globalAlpha = 0.8; badge(g, 256, 66, 32, "#7d8894", "#424a55"); g.globalAlpha = 1;
  g.fillStyle = "#3b3a3a"; g.textAlign = "center"; g.font = `700 24px ${SERIF}`; g.fillText("FOOTBALL ACADEMY", 256, 130); g.textAlign = "left";
  g.font = `600 36px ${SERIF}`; g.fillText("Dear Marvin,", 44, 212); g.fillText("Thank you for coming.", 44, 276); g.fillText("On this occasion", 44, 340);
  // the rest has been read so often it has nearly gone
  printLines(g, 340, 322, 130, 1, 22, 2, "rgba(59,58,58,0.34)"); printLines(g, 44, 366, 424, 8, 27, 6, "rgba(59,58,58,0.28)");
  hand(g, "R. Vance", 48, 660, { size: 38, colour: "rgba(40,48,90,0.55)", thick: 0.08, wobble: 1, slant: 20, track: 0.4 });
  const back = paperCanvas(512, 722, "#eadfc6", { seed: 42, stains: 6, creases: folds }), h = back.getContext("2d")!;
  const felt: Pen = { size: 58, colour: "#1f6b46", thick: 0.17, wobble: 1, seed: 5, track: 1.1 };
  hand(h, "Right foot", 46, 150, felt); hand(h, "Heading", 46, 292, { ...felt, seed: 8 }); hand(h, "Be on time", 46, 434, { ...felt, seed: 11 }); hand(h, "Be taller", 46, 588, { ...felt, seed: 14, size: 62 });
  const body = b.thin(), turned = b.state === "back";
  paper(b, body, W, H, { y: folds.y, rise: 0.006, curl: 0.004 }, turned ? back : front, turned ? front : back);
  return b.done(paperHandles(W, H), paperHold(W, H));
}

/** Len's drawing for the gaffer, on the back of a petrol receipt. state: "wall" (pinned up). */
function drawing(b: Build): PropObj {
  const W = 0.086, H = 0.176, c = paperCanvas(250, 512, "#f1efe6", { seed: 51 }), g = c.getContext("2d")!;
  // the petrol showing through from the front
  g.save(); g.translate(250, 0); g.scale(-1, 1); g.globalAlpha = 0.13; g.fillStyle = "#3a3a46"; g.font = "700 22px 'Courier New', monospace"; ["UNLEADED", "14.2 L", "TOTAL 20.00", "THANK YOU"].forEach((s, i) => g.fillText(s, 40, 350 + i * 34)); g.restore();
  const pencil = (w: number) => { g.strokeStyle = "#3f4048"; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; };
  const line = (pts: [number, number][], w = 4) => { const R = rng(pts.length * 7 + w); pencil(w); g.beginPath(); pts.forEach(([x, y], i) => { const jx = (R.next() - 0.5) * 3, jy = (R.next() - 0.5) * 3; if (i) g.lineTo(x + jx, y + jy); else g.moveTo(x + jx, y + jy); }); g.stroke(); };
  line([[18, 52], [232, 50], [234, 372], [120, 376], [16, 372], [19, 50]]);
  line([[92, 52], [92, 26], [160, 25], [161, 51]], 5);
  line([[54, 52], [55, 134], [198, 135], [197, 52]], 3.5); line([[88, 52], [88, 88], [164, 88], [164, 52]], 3);
  pencil(3); g.beginPath(); g.arc(126, 376, 46, Math.PI, 0); g.stroke(); g.beginPath(); g.arc(126, 136, 30, 0, Math.PI); g.stroke();
  // the run, and the goal
  pencil(6); g.beginPath(); g.moveTo(66, 300); g.bezierCurveTo(56, 220, 176, 226, 138, 74); g.stroke(); g.beginPath(); g.moveTo(118, 100); g.lineTo(136, 66); g.lineTo(162, 94); g.stroke();
  hand(g, "9", 34, 352, { size: 62, colour: "#33343c", thick: 0.13, wobble: 0.4, seed: 3 });
  pencil(3); g.beginPath(); g.ellipse(52, 322, 38, 44, 0.1, 0, 6.4); g.stroke();
  hand(g, "LEFT", 118, 330, { size: 30, colour: "#33343c", thick: 0.12, wobble: 0.5, seed: 6 });
  hand(g, "L.", 196, 470, { size: 32, colour: "#4a4b52", thick: 0.1, wobble: 0.6, slant: 10 });
  const wall = b.state === "wall", body = b.thin(wall);
  const s = surface(b.T, 6, 12, (u, v) => [(u - 0.5) * W, (v - 0.5) * H, 0.001 + 0.016 * Math.pow(1 - v, 2.4) + 0.003 * Math.pow(Math.abs(u - 0.5) * 2, 2)]);
  b.pic(s, b.tex(c), { side: b.T.DoubleSide }, body);
  if (wall) { const P = b.parts(); P.cyl(0.006, 0.0045, 0.006, 0, H / 2 - 0.012, 0.005, "#c0302b", 12, [Math.PI / 2, 0, 0]); P.ball(0.0062, 0, H / 2 - 0.012, 0.009, "#d23a33", 10); b.solid(P, { rough: 0.35 }, body); }
  return b.done(paperHandles(W, H), paperHold(W, H));
}

/** The pub's page, printed and folded in half very neatly. state: "draw" (3 each; unset: 4-3, and your name on it). */
function note(b: Build): PropObj {
  const W = 0.148, H = 0.205, c = paperCanvas(512, 708, "#f8f6f0", { seed: 61, creases: { y: [0.5] } }), g = c.getContext("2d")!;
  g.fillStyle = STORY_COLOURS.feathers.shirt; g.fillRect(0, 0, 512, 78); g.fillStyle = "#ffffff"; g.font = `800 32px ${SERIF}`; g.fillText("THE FEATHERS", 34, 52);
  g.fillStyle = "#7b7f88"; g.font = `600 20px ${SANS}`; g.fillText("Sunday", 34, 116);
  g.fillStyle = INK; g.font = `800 45px ${SANS}`; g.fillText("The Feathers", 34, 184); g.fillText("The Red Lion", 34, 248);
  g.textAlign = "right"; g.font = `900 54px ${SANS}`; g.fillText(b.state === "draw" ? "3" : "4", 476, 186); g.fillText("3", 476, 250); g.textAlign = "left";
  g.fillStyle = "#d9d5ca"; g.fillRect(34, 276, 444, 2.5);
  g.fillStyle = INK; g.font = `700 38px ${SANS}`; g.fillText(b.state === "draw" ? "Devlin 3." : "Devlin 3, Rook.", 34, 330);
  hand(g, "Who's Devlin?", 40, 560, { size: Math.min(60, handFit(["Who's Devlin?"], 430, 60)), colour: "#62646c", thick: 0.085, wobble: 0.12, seed: 7 });
  const body = b.thin(b.state === "peg");
  paper(b, body, W, H, { y: [0.5], rise: 0.012 }, c, "#efece3");
  return b.done(paperHandles(W, H), paperHold(W, H));
}

/** The Feathers' clipboard. There is nothing on it. state: any ("blank"). */
function clipboard(b: Build): PropObj {
  const W = 0.23, H = 0.32, c = paperCanvas(512, 700, "#f6f3ea", { seed: 71 }), g = c.getContext("2d")!;
  g.fillStyle = INK; g.font = `800 32px ${SERIF}`; g.fillText("THE FEATHERS", 34, 88); g.fillRect(34, 104, 444, 3);
  for (let i = 0; i < 11; i++) { g.fillStyle = "#6c6f78"; g.font = `700 24px ${SANS}`; g.fillText(`${i + 1}`, 34, 154 + i * 48); g.fillStyle = "rgba(40,45,60,0.35)"; g.fillRect(80, 158 + i * 48, 398, 1.8); }
  const body = b.thin(false, 0.006), P = b.parts();
  P.rbox(W, H, 0.005, 0.002, 0, 0, -0.003, "#8a5c34"); P.rbox(0.1, 0.03, 0.012, 0.003, 0, H / 2 - 0.018, 0.005, "#a9adb4"); P.cyl(0.006, 0.006, 0.09, 0, H / 2 - 0.004, 0.006, "#8d9199", 8, [0, 0, Math.PI / 2]);
  b.solid(P, { rough: 0.55 }, body);
  b.pic(new b.T.PlaneGeometry(0.205, 0.28), b.tex(c), {}, body).position.set(0, -0.012, 0.0012);
  return b.done({ grip: [W / 2 - 0.016, -0.05, 0.01], L: [-W / 2, -0.05, 0], R: [W / 2, -0.05, 0], centre: [0, 0, 0], top: [0, H / 2, 0] }, { hold: byEdge(W, H, 0.005), mid: [0, -0.05, -0.002] });
}

// ═════════════════════════════ boots ═════════════════════════════

const BL = 0.285;
/** The boot's half width, and its height over the sole, from the heel (0) to the toe (1). */
const bootW = (v: number) => (0.031 + 0.0125 * ease(0.32, 0.66, v) - 0.004 * Math.exp(-Math.pow((v - 0.36) / 0.1, 2))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, 1 - v / 0.13), 2))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (v - 0.74) / 0.26), 2.4)));
const bootH = curve([[0, 0.058], [0.05, 0.074], [0.26, 0.078], [0.4, 0.066], [0.56, 0.05], [0.74, 0.039], [0.9, 0.031], [1, 0.014]]);
const bootX = (v: number) => 0.007 * Math.sin(Math.PI * Math.min(1, v * 1.05)) - 0.003;
const VS = [0, 0.012, 0.04, 0.09, 0.16, 0.24, 0.32, 0.4, 0.48, 0.56, 0.64, 0.72, 0.8, 0.87, 0.93, 0.975, 1];
/** A point on the boot's skin: `a` −90°..90° over the top from side to side, `off` standing off it. */
const skin = (a: number, v: number, sole: number, off = 0, tall = 1): P3 => {
  const e = 2 / (v < 0.3 ? 3.2 : 2.3 + 0.9 * (1 - ease(0.3, 0.5, v))), s = Math.sin(a), c = Math.cos(a);
  const w = bootW(v) + off, h = bootH(v) * tall + off;
  return [bootX(v) + w * Math.sign(s) * Math.pow(Math.abs(s), e), sole + h * Math.pow(Math.max(0, c), e), (v - 0.5) * BL];
};
interface BootLook { upper: string; sole: string; lace: string; flash?: string; studs?: boolean; mud?: number; /** bands of tape round it, [from, to] along the boot */ tape?: [number, number][]; /** the big X */ cross?: boolean; tapeColour?: string; laces?: boolean }
/** One left boot (put it in a mirrored frame for the right), standing on its studs, its toe to +z. */
function boot(b: Build, P: Parts, o: BootLook) {
  const T = b.T, studs = o.studs ?? true, base = studs ? 0.012 : 0, thick = studs ? 0.009 : 0.026, top = base + thick;
  const mud = "#4d3d2a", M = o.mud ?? 0;
  const skinCol = (x: number, y: number, z: number) => { const n = Math.sin(z * 90 + x * 140) * 0.5 + Math.sin(z * 41 - y * 200) * 0.5; const k = M * ease(top + 0.045, top + 0.004, y) * (0.65 + 0.35 * n); return mix(o.upper, mud, Math.max(0, Math.min(0.85, k))); };
  P.add(surface(T, 12, 24, (u, k) => { const i = k * (VS.length - 1), j = Math.min(VS.length - 2, Math.floor(i)); return skin((0.5 - u) * Math.PI, VS[j] + (VS[j + 1] - VS[j]) * (i - j), top); }), skinCol);
  // the hole his foot goes in, the tongue, the heel tab
  const hole = new T.CircleGeometry(1, 16); hole.rotateX(-Math.PI / 2); P.add(hole, "#0d0c0c", { at: [bootX(0.17), top + bootH(0.17) + 0.0012, (0.165 - 0.5) * BL], scale: [0.0235, 1, 0.033] });
  P.ring(0.0245, 0.0042, bootX(0.17), top + bootH(0.17) - 0.001, (0.165 - 0.5) * BL, tone(o.upper, 0.12), [Math.PI / 2, 0, 0], Math.PI * 2, 16);
  P.rbox(0.034, 0.03, 0.006, 0.0025, bootX(0.33), top + 0.081, (0.325 - 0.5) * BL, tone(o.upper, 0.1), [-0.5, 0, 0]);
  // the sole
  const N = 16, ring = (y: number, grow: number): P3[] => { const out: P3[] = []; for (let i = 0; i <= N; i++) { const v = i / N; out.push([bootX(v) + bootW(v) + (bootW(v) > 0.002 ? grow : 0), y, (v - 0.5) * (BL + grow)]); } for (let i = N - 1; i > 0; i--) { const v = i / N; out.push([bootX(v) - bootW(v) - grow, y, (v - 0.5) * (BL + grow)]); } return out; };
  P.add(loft(T, [ring(base, 0), ring(base + thick * 0.5, 0.0024), ring(top + 0.002, 0.0016)].map((r) => r.reverse())), (x, y) => mix(o.sole, mud, M * 0.6 * ease(top, base, y)));
  if (studs) for (const [v, x] of [[0.09, -0.017], [0.09, 0.017], [0.22, -0.018], [0.22, 0.018], [0.58, -0.03], [0.58, 0.03], [0.74, -0.031], [0.74, 0.028], [0.89, 0]] as const) P.cyl(0.0072, 0.005, 0.0125, bootX(v) + x, 0.006, (v - 0.5) * BL, mix(o.sole, mud, M * 0.7), 8);
  const strip = (a0: number, a1: number, v0: number, v1: number, half: number, off: number, col: string, n = 10) => P.add(surface(T, 1, n, (u, k) => skin(a0 + (a1 - a0) * k, v0 + (v1 - v0) * k + (u - 0.5) * 2 * half, top, off)), col);
  if (o.laces !== false) for (let i = 0; i < 5; i++) strip(-0.55, 0.55, 0.385 + i * 0.056, 0.392 + i * 0.056, 0.011, 0.0032, o.lace, 6);
  if (o.flash) for (const s of [-1, 1]) for (const k of [0, 1]) strip(s * (s > 0 ? 0.75 : 0.75), s * 1.45, 0.5 + k * 0.07, 0.38 + k * 0.07, 0.016, 0.0014, o.flash, 6);
  // the tape: right round it, sole and all
  const tc = o.tapeColour ?? "#c3c6c9";
  for (const [v0, v1] of o.tape ?? []) {
    P.add(surface(T, 14, 3, (u, k) => skin((0.5 - u) * Math.PI, v0 + (v1 - v0) * k, top, 0.0022 + 0.0008 * Math.sin(k * 9))), (x, y, z) => (Math.sin(z * 900) > 0.72 ? tone(tc, -0.16) : tc));
    const vm = (v0 + v1) / 2; P.box(bootW(vm) * 2 + 0.0055, thick + 0.0045, (v1 - v0) * BL, bootX(vm), base + thick / 2 - 0.0005, (vm - 0.5) * BL, tone(tc, -0.1));
  }
  if (o.cross) { strip(-1.12, 1.12, 0.36, 0.9, 0.056, 0.0044, tc, 16); strip(-1.12, 1.12, 0.9, 0.36, 0.056, 0.0058, tone(tc, 0.2), 16); }
}
export const BOOT_LOOKS = {
  /** Marv's and yours: old, black, held together with tape. */
  old: { upper: "#26242a", sole: "#3c3a3d", lace: "#cfc8b8", mud: 0.75, flash: "#8e8b88" },
  taped: { upper: "#26242a", sole: "#3c3a3d", lace: "#cfc8b8", mud: 0.75, tape: [[0.42, 0.55], [0.6, 0.76]] },
  mostly: { upper: "#26242a", sole: "#3c3a3d", lace: "#cfc8b8", mud: 0.7, laces: false, tape: [[0.1, 0.22], [0.36, 0.5], [0.52, 0.64], [0.66, 0.8], [0.84, 0.94]] },
  cross: { upper: "#26242a", sole: "#3c3a3d", lace: "#cfc8b8", mud: 0.35, cross: true, tapeColour: "#f1efe8" },
  new: { upper: "#f4f4f1", sole: "#2f63c4", lace: "#ffffff", flash: "#2f63c4" },
} satisfies Record<string, BootLook>;

/** A pair standing side by side, toes to +z (his left one at +x). */
function pair(b: Build, P: Parts, left: BootLook, right: BootLook, gap = 0.062, out = 0.1) {
  P.in({ at: [gap, 0, 0], rot: [0, out, 0] }, () => boot(b, P, left));
  P.in({ at: [-gap, 0, 0], rot: [0, -out, 0], scale: [-1, 1, 1] }, () => boot(b, P, right));
}

/** The boots. state: "old" (one of them held together with tape) | "tape" (Marv's: both mostly tape) | "new". */
function boots(b: Build): PropObj {
  const st = b.state, L: BootLook = st === "new" ? BOOT_LOOKS.new : st === "tape" ? BOOT_LOOKS.mostly : BOOT_LOOKS.old, R: BootLook = st === "new" ? BOOT_LOOKS.new : st === "tape" ? BOOT_LOOKS.taped : BOOT_LOOKS.taped;
  const top = 0.2, { stand, hang } = b.hanging([0, top, 0], true);
  const P = b.parts(); pair(b, P, L, R); b.solid(P, { rough: 0.55 }, stand);
  // held by the knotted laces: they hang toes down, one lower than the other
  const Q = b.parts();
  Q.in({ at: [0.028, top - 0.215, 0.03], rot: [0.95, 0.35, 0.06] }, () => boot(b, Q, L));
  Q.in({ at: [-0.032, top - 0.185, -0.03], rot: [0.8, -0.5, -0.08], scale: [-1, 1, 1] }, () => boot(b, Q, R));
  const lc = L.lace;
  Q.tube([[0, top + 0.01, 0], [0.012, top - 0.03, 0.006], [0.024, top - 0.1, 0.02]], 0.0022, lc, 10, 5); Q.tube([[0, top + 0.01, 0], [-0.012, top - 0.03, -0.004], [-0.028, top - 0.09, -0.02]], 0.0022, lc, 10, 5);
  Q.tube([[0.004, top, 0], [0.03, top - 0.05, -0.02], [0.02, top - 0.08, -0.03]], 0.002, lc, 8, 4); Q.ball(0.008, 0, top, 0, lc, 8);
  b.solid(Q, { rough: 0.55 }, hang);
  return b.done({ grip: [0, top, 0], L: [0.07, 0.1, 0], R: [-0.07, 0.1, 0], centre: [0, 0.05, 0] }, { hold: { r: 0.007 } });
}

/** His feet, for a close shot: the banned boot with its big X. A pair of legs from the shin down. state: "clean" (no tape). */
function bootLegs(b: Build): PropObj {
  const P = b.parts(), sock = "#1b1c20", cuff = STORY_COLOURS.city.shirt;
  const look: BootLook = BOOT_LOOKS.cross, plain: BootLook = { ...BOOT_LOOKS.old, mud: 0.35 };
  pair(b, P, plain, b.state === "clean" ? plain : look, 0.125, 0.16);
  for (const s of [-1, 1]) { P.add(new b.T.CylinderGeometry(0.058, 0.04, 0.4, 16), sock, { at: [s * 0.121, 0.27, -0.092], rot: [-0.05, 0, s * 0.02] }); P.cyl(0.0612, 0.0598, 0.03, s * 0.1245, 0.452, -0.101, cuff, 16, [-0.05, 0, s * 0.02]); }
  b.solid(P, { rough: 0.7 });
  return b.done({ grip: [-0.125, 0.09, 0], centre: [-0.11, 0.05, 0.03] });
}

/** The trainers he plays in, with a carrier bag in one: his legs from the shin down, for a close shot. */
function trainers(b: Build): PropObj {
  const P = b.parts(), T = b.T, look: BootLook = { upper: "#b9bcc0", sole: "#ece9e0", lace: "#f2f0ea", flash: "#5a6a86", studs: false, mud: 0.6 };
  pair(b, P, look, look, 0.12, 0.17);
  const leg = "#4a4e57";
  for (const s of [-1, 1]) { P.add(new T.CylinderGeometry(0.078, 0.062, 0.36, 16), leg, { at: [s * 0.117, 0.315, -0.092], rot: [-0.04, 0, s * 0.02] }); P.cyl(0.056, 0.05, 0.03, s * 0.116, 0.13, -0.09, tone(leg, -0.2), 14); }
  // the carrier bag, sticking out all round his ankle
  const R = rng(5), ring = (r: number, y: number, jag: number): P3[] => Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2, k = r * (1 + (R.next() - 0.5) * jag); return [0.117 + Math.sin(a) * k, y + (R.next() - 0.5) * jag * 0.05, -0.09 + Math.cos(a) * k * 1.15]; });
  const stripe = (x: number, y: number, z: number) => (Math.sin(Math.atan2(x - 0.117, z + 0.09) * 5) > 0.35 ? "#d8473f" : "#f4f5f6");
  P.add(loft(T, [ring(0.045, 0.108, 0.1), ring(0.062, 0.128, 0.25), ring(0.088, 0.158, 0.5), ring(0.074, 0.176, 0.7)], [false, false]), stripe);
  P.add(loft(T, [ring(0.05, 0.112, 0.1).reverse(), ring(0.08, 0.15, 0.4).reverse(), ring(0.07, 0.178, 0.6).reverse()], [false, false]), "#dfe3e6");
  b.solid(P, { rough: 0.6 });
  return b.done({ grip: [0.12, 0.1, 0], centre: [0.09, 0.09, 0.0] });
}

/** New boots in their box. state: "shut" | "open" (lid off beside it). Unset: the lid pushed back, the boots showing. */
function box(b: Build): PropObj {
  const T = b.T, W = 0.205, H = 0.118, L = 0.335, card = "#c9783a", lidC = "#d6853f", P = b.parts(), t = 0.003;
  P.box(W, t, L, 0, t / 2, 0, tone(card, -0.3));
  for (const s of [-1, 1]) { P.box(t, H, L, s * (W / 2 - t / 2), H / 2, 0, card); P.box(W, H, t, 0, H / 2, s * (L / 2 - t / 2), card); }
  const lidG = new T.Group(), LP = b.parts(); b.g.add(lidG);
  const lid = () => LP.in({}, () => { const P = LP; P.box(W + 0.008, t, L + 0.008, 0, 0, 0, lidC); for (const s of [-1, 1]) { P.box(t, 0.032, L + 0.008, s * (W / 2 + 0.0035), -0.016, 0, lidC); P.box(W + 0.008, 0.032, t, 0, -0.016, s * (L / 2 + 0.0035), lidC); } });
  const on = { at: [0.0015, H + 0.003, 0], rot: [0, 0.012, 0] }, put = b.state === "shut" ? on : b.state === "open" ? { at: [W + 0.04, 0.036, 0.02], rot: [0, 0.12, 0] } : { at: [0.004, H + 0.012, -0.152], rot: [0.2, 0.05, 0] };
  lid(); b.solid(LP, { rough: 0.7 }, lidG);
  // carried, its lid is on
  b.onUpdate((_, rest) => { const p = rest ? put : on; lidG.position.set(p.at[0], p.at[1], p.at[2]); lidG.rotation.set(p.rot[0], p.rot[1], p.rot[2]); });
  if (b.state !== "shut") {
    // tissue, and the boots nose to tail (out of sight with the lid on)
    const R = rng(12), inG = new T.Group(); b.g.add(inG); b.onUpdate((_, rest) => { inG.visible = rest; });
    const inside = b.parts(); { const P = inside; P.add(surface(T, 9, 13, (u, v) => [(0.5 - u) * (W - 0.012), 0.045 + 0.045 * Math.pow(Math.abs(u - 0.5) * 2, 2) + 0.018 * R.next() + 0.02 * Math.pow(Math.abs(v - 0.5) * 2, 4), (v - 0.5) * (L - 0.012)]), (x, y) => mix("#cfd3d8", "#ffffff", ease(0.05, 0.1, y)));
    P.in({ at: [0.046, 0.042, 0.004], rot: [0.02, 0.04, -0.25], scale: 0.97 }, () => boot(b, P, BOOT_LOOKS.new));
    P.in({ at: [-0.046, 0.044, -0.004], rot: [0.02, Math.PI + 0.05, 0.25], scale: 0.97 }, () => boot(b, P, BOOT_LOOKS.new));
    b.solid(P, { rough: 0.6 }, inG); }
  }
  b.solid(P, { rough: 0.7 });
  // the end label and the sticker on the lid: one picture
  const c = canvas(256, 256), g = c.getContext("2d")!;
  g.fillStyle = "#f6f3ea"; g.fillRect(0, 0, 256, 128); g.fillStyle = INK; g.font = `800 25px ${SANS}`; g.fillText("PARKIN SPORTS", 14, 36); g.font = `700 21px ${SANS}`; g.fillStyle = "#6c6f78"; g.fillText("BOOTS", 14, 70); g.fillText("SIZE", 14, 108); g.fillStyle = INK; g.font = `900 88px ${SANS}`; g.fillText("9", 180, 110);
  g.fillStyle = "#d42f2f"; g.fillRect(0, 128, 256, 128); g.fillStyle = "#ffe14a"; g.textAlign = "center"; g.font = `900 60px ${SANS}`; g.fillText("ON", 128, 182); g.fillText("OFFER", 128, 240);
  const Q = new Parts(T, true), cut = (w: number, h: number, v0: number) => { const q = new T.PlaneGeometry(w, h), uv = q.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) / 2 + v0); return q; };
  Q.add(cut(0.13, 0.065, 0.5), "#ffffff", { at: [0.012, H * 0.45, L / 2 + 0.0008] });
  const Q2 = new Parts(T, true), pics = b.tex(c); Q2.add(cut(0.11, 0.055, 0), "#ffffff", { at: [0.02, 0.0022, 0.07], rot: [-Math.PI / 2, 0, 0.32] });
  b.solid(Q, { map: pics }); b.solid(Q2, { map: pics }, lidG);
  return b.done({ grip: [0, H * 0.45, -L / 2 + 0.018], L: [0, H * 0.45, L / 2], R: [0, H * 0.45, -L / 2], under: [0, 0, 0], centre: [0, H, 0] }, { hold: { r: L / 2, wide: H, long: W, thumb: "off" }, mid: [0, H * 0.45, 0] });
}

/** Marv's boot bag, by the back door: unzipped, its lid thrown back, the boots mostly tape, an envelope under them. state: "shut" | "bare" (open, the boots gone: the envelope). */
function bootBag(b: Build): PropObj {
  const T = b.T, P = b.parts(), city = b.state === "city19", open = b.state !== "shut" && !city, col = city ? "#22242a" : "#7a2f35", pipe = city ? STORY_COLOURS.city.shirt : "#d8cdb4", zip = city ? "#9a9ea4" : "#caa75a", R = rng(3);
  const L = 0.38, W = 0.22, H = 0.15, E = 2 / 5; let city19: { geo: any; tex: any } | null = null;
  /** Round the bag at a height: a box with soft corners. */
  const at = (a: number, y: number, k = 1, out = 0): P3 => { const c = Math.cos(a), s = Math.sin(a); return [Math.sign(s) * Math.pow(Math.abs(s), E) * ((L / 2) * k + out), y, Math.sign(c) * Math.pow(Math.abs(c), E) * ((W / 2) * k + out)]; };
  const ring = (y: number, k: number, wob = 0): P3[] => Array.from({ length: 40 }, (_, i) => { const p = at((i / 40) * Math.PI * 2, y, k); return [p[0], p[1] + wob * Math.sin(i * 0.9), p[2]]; });
  const cloth = (x: number, y: number) => mix(tone(col, -0.4), col, ease(0, H * 0.55, y));
  P.add(loft(T, [ring(0.002, 0.93), ring(0.018, 1), ring(H * 0.5, 1.03, 0.002), ring(H, 0.97, 0.003), ...(open ? [] : [ring(H + 0.012, 0.8), ring(H + 0.017, 0.35)])], [true, !open]), cloth);
  // piping round the bottom, a pale panel along the front, a tag
  const line = (y: number, k: number, out: number): P3[] => Array.from({ length: 41 }, (_, i) => at((i / 40) * Math.PI * 2, y, k, out));
  P.tube(line(0.02, 1, 0.001), 0.0036, pipe, 64, 5, true);
  P.box(0.13, 0.062, 0.002, 0.03, H * 0.5, W / 2 + 0.004, pipe); P.box(0.092, 0.006, 0.0006, 0.03, H * 0.58, W / 2 + 0.0055, tone(col, -0.2)); P.box(0.06, 0.006, 0.0006, 0.014, H * 0.42, W / 2 + 0.0055, tone(col, -0.2));
  if (city) { const c = canvas(256, 128), g = c.getContext("2d")!; g.fillStyle = STORY_COLOURS.city.shirt; g.fillRect(0, 0, 256, 128); g.fillStyle = STORY_COLOURS.city.trim; g.textAlign = "center"; g.font = `900 108px ${SANS}`; g.fillText("19", 186, 102); g.font = `900 27px ${SANS}`; g.fillText("K.C.F.C.", 66, 74, 104); const p = new T.PlaneGeometry(0.21, 0.105); city19 = { geo: p, tex: b.tex(c) }; }
  if (open) {
    P.add(loft(T, [ring(H * 0.99, 0.93, 0.003).reverse(), ring(0.05, 0.9).reverse()], [false, false]), tone(col, -0.62));
    const fl = new T.PlaneGeometry(L * 0.88, W * 0.86); fl.rotateX(-Math.PI / 2); P.add(fl, "#241216", { at: [0, 0.052, 0] });
    P.tube(line(H + 0.001, 0.97, 0.001), 0.0042, zip, 80, 5, true);
    // the lid, thrown back over the far side: its lining shows
    const lid = (u: number, v: number, off: number): P3 => { const w = (L / 2) * 0.95 * Math.pow(1 - Math.pow(v, 5), 0.3), a = v * 2.35, z = -W / 2 + 0.008 - 0.085 * Math.sin(a) - 0.03 * v, y = H + 0.056 * Math.sin(Math.min(Math.PI, a * 1.25)) - 0.062 * v * v; return [(0.5 - u) * 2 * w, y + off * Math.cos(a * 0.8), z - off * Math.sin(a * 0.8)]; };
    P.add(surface(T, 12, 9, (u, v) => lid(1 - u, 1 - v, 0.002)), "#8f8a86"); P.add(surface(T, 12, 9, (u, v) => lid(u, 1 - v, -0.002)), cloth(0, H));
    P.tube(Array.from({ length: 19 }, (_, i): P3 => { const k = i / 18; return k < 0.3 ? lid(0, k / 0.3, 0.001) : k > 0.7 ? lid(1, (1 - k) / 0.3, 0.001) : lid((k - 0.3) / 0.4, 1, 0.001); }), 0.004, zip, 40, 5);
    // the envelope under them, one corner out
    P.rbox(0.2, 0.004, 0.11, 0.0015, b.state === "bare" ? 0 : 0.045, b.state === "bare" ? 0.062 : 0.118, b.state === "bare" ? 0 : 0.062, "#e6dcc3", b.state === "bare" ? [0.02, 0.24, 0] : [0.42, 0.3, 0.1]);
    if (b.state !== "bare") {
      P.in({ at: [0.0, 0.078, -0.052], rot: [-0.2, Math.PI / 2 + 0.08, -0.25] }, () => boot(b, P, BOOT_LOOKS.mostly));
      P.in({ at: [-0.005, 0.086, 0.036], rot: [-0.26, Math.PI / 2 - 0.2, 0.3], scale: [-1, 1, 1] }, () => boot(b, P, BOOT_LOOKS.mostly));
    }
    // the carry straps fallen down the sides
    for (const s of [-1, 1]) P.tube([[-0.1, H * 0.78, s * (W / 2 + 0.006)], [-0.09, H * 0.5, s * (W / 2 + 0.022)], [-0.03, H * 0.2, s * (W / 2 + 0.03)], [0.06, H * 0.2, s * (W / 2 + 0.03)], [0.1, H * 0.5, s * (W / 2 + 0.022)], [0.105, H * 0.78, s * (W / 2 + 0.006)]], 0.0062, "#2a1a1c", 26, 6);
  } else {
    P.tube([[-L * 0.44, H - 0.004, 0], [-L * 0.3, H + 0.018, 0.002], [0, H + 0.02, 0], [L * 0.3, H + 0.018, -0.002], [L * 0.44, H - 0.004, 0]], 0.0045, zip, 24, 5);
    for (const s of [-1, 1]) P.tube([[-0.1, H * 0.5, s * (W / 2 + 0.006)], [-0.095, H * 0.9, s * (W / 2 + 0.004)], [-0.05, H + 0.1, s * 0.022], [0.05, H + 0.1, s * 0.022], [0.095, H * 0.9, s * (W / 2 + 0.004)], [0.1, H * 0.5, s * (W / 2 + 0.006)]], 0.0068, "#2a1a1c", 30, 6);
  }
  void R;
  const { stand } = b.hanging([0, H + 0.1, 0]);
  b.solid(P, { rough: 0.8 }, stand);
  if (city19) b.pic(city19.geo, city19.tex, { rough: 0.7 }, stand).position.set(0, H * 0.5, W / 2 + 0.0072);
  return b.done({ grip: [0, H + 0.1, 0], centre: [0, 0.1, 0] }, { hold: { r: 0.014 } });
}

// ═════════════════════════════ clothes ═════════════════════════════

const SHIRT_CUT: [number, number][] = [[0.33, 0], [0.4, 0.045], [0.5, 0.06], [0.6, 0.045], [0.67, 0], [0.97, 0.12], [1.0, 0.33], [0.815, 0.345], [0.795, 1], [0.205, 1], [0.185, 0.345], [0.0, 0.33], [0.03, 0.12]];
const cutOut = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => { g.beginPath(); SHIRT_CUT.forEach(([a, c], i) => { if (i) g.lineTo(x + a * w, y + c * h); else g.moveTo(x + a * w, y + c * h); }); g.closePath(); };
/**
 * A real shirt hanging: cloth with folds, the cut drawn into it, its back (the number) on the +z side and its front on
 * the other. `gather` 0: held out by both shoulders; 1: bunched at the collar (one fist, or a hook).
 */
function cloth(b: Build, parent: any, o: { W: number; H: number; gather: number; base: string; trim: string; number: string; name?: string; wet?: number; crest?: (g: CanvasRenderingContext2D, x: number, y: number) => void; flip?: boolean }) {
  const T = b.T, c = canvas(768, 448), g = c.getContext("2d")!;
  const half = (x: number, back: boolean) => {
    g.save(); cutOut(g, x + 4, 4, 376, 440); g.clip();
    g.fillStyle = o.base; g.fillRect(x, 0, 384, 448);
    speckle(g, 384, 448, 500, "rgba(0,0,0,0.05)", "rgba(255,255,255,0.045)", 4, 5);
    // folds from the shoulders down, and the wet
    for (let i = 0; i < 7; i++) { const fx = x + 60 + i * 44 + (i % 2) * 12, gr = g.createLinearGradient(fx - 20, 0, fx + 20, 0); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.45, "rgba(0,0,0,0.2)"); gr.addColorStop(0.6, "rgba(255,255,255,0.09)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(fx - 20, 60 + (i % 3) * 30, 40, 400); }
    if (o.wet) { const gr = g.createLinearGradient(0, 0, 0, 448); gr.addColorStop(0, "rgba(6,10,22,0.0)"); gr.addColorStop(1, `rgba(6,10,22,${0.4 * o.wet})`); g.fillStyle = gr; g.fillRect(x, 0, 384, 448); for (let i = 0; i < 26; i++) { g.fillStyle = "rgba(190,205,230,0.13)"; g.fillRect(x + 80 + ((i * 53) % 230), 90 + ((i * 97) % 300), 2, 14 + (i % 5) * 7); } speckle(g, 768, 448, 60, "rgba(82,62,38,0.5)", "rgba(82,62,38,0.32)", 77, 9); }
    g.fillStyle = o.trim; g.strokeStyle = o.trim; g.lineWidth = 13; g.beginPath(); g.moveTo(x + 4 + 0.33 * 376, 0); g.quadraticCurveTo(x + 192, back ? 44 : 74, x + 4 + 0.67 * 376, 0); g.stroke();
    if (back) { g.textAlign = "center"; if (o.name) { g.font = `900 38px ${SANS}`; g.fillText(o.name, x + 192, 108); } g.font = `900 ${o.number.length > 1 ? 210 : 250}px ${SANS}`; g.lineWidth = 5; g.fillText(o.number, x + 192, o.name ? 306 : 296); }
    else o.crest?.(g, x + 246, 118);
    g.restore();
  };
  half(0, true); half(384, false);
  const G = o.gather, NU = 20, NV = 18;
  const at = (u: number, v: number): P3 => {
    // u 0 (his left as worn, +x) .. 1; v 0 top .. 1 hem
    const x = 0.5 - u, ax = Math.abs(x) * 2;
    const drop = G * (0.34 * Math.pow(ax, 1.25) + (ax > 0.62 ? 0.32 * (ax - 0.62) : 0)) * (1 - 0.35 * v);
    const narrow = 1 - G * (0.52 - 0.2 * v);
    const sag = (1 - G) * 0.03 * (1 - Math.pow(ax, 2)) * (1 - v);
    const y = -v * o.H * (1 - 0.06 * G) - drop * o.H - sag;
    const z = (0.012 + 0.03 * v + G * 0.024) * Math.sin(x * 17 + 0.9 + v * 1.4) * (0.35 + 0.65 * v) + G * 0.05 * Math.sin(x * 9 + 2.2) * Math.min(1, v * 2.5) - 0.03 * v * v;
    return [x * o.W * narrow, y, z];
  };
  const Q = new Parts(T, true);
  // the two sides of the cloth, a little apart, each with its own half of the picture
  Q.add(surface(T, NU, NV, (u, v) => { const p = at(1 - u, 1 - v); return [p[0], p[1], p[2] + 0.0025]; }, (u, v) => [u / 2, v]), "#ffffff");
  Q.add(surface(T, NU, NV, (u, v) => { const p = at(u, 1 - v); return [p[0], p[1], p[2] - 0.0025]; }, (u, v) => [0.5 + u / 2, v]), "#ffffff");
  const me = b.solid(Q, { map: b.tex(c), alphaTest: 0.5, rough: o.wet ? 0.45 : 0.85, side: T.DoubleSide }, parent);
  if (o.flip) me.rotation.y = Math.PI;
  return me;
}
const feather = (g: CanvasRenderingContext2D, x: number, y: number) => { g.save(); g.translate(x, y); g.rotate(0.5); g.fillStyle = "#e8e3d4"; g.beginPath(); g.moveTo(0, 26); g.quadraticCurveTo(-15, 0, 0, -26); g.quadraticCurveTo(15, 0, 0, 26); g.fill(); g.strokeStyle = STORY_COLOURS.feathers.shirt; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 34); g.lineTo(0, -18); g.stroke(); g.restore(); };

/**
 * The Feathers' nine: faded navy, wet, no sponsor. The number is on its +z side.
 * state: "give" (held out in one hand, the number to whoever he is giving it to) | "one" (one hand, the number to himself) | "hook". Unset: by both shoulders.
 */
function shirt9(b: Build): PropObj {
  const W = 0.6, H = 0.7, one = b.state === "give" || b.state === "one" || b.state === "hook";
  const o = { W, H, base: b.spec.color ?? STORY_COLOURS.feathers.shirt, trim: b.spec.color2 ?? STORY_COLOURS.feathers.trim, number: String(b.spec.number ?? 9), wet: b.state === "hook" ? 0 : 1, crest: feather };
  if (one) {
    const { stand } = b.hanging([0, 0, 0], false, true);
    const me = cloth(b, stand, { ...o, gather: 0.5, flip: b.state === "one" });
    me.position.set(0, 0.03, b.state === "hook" ? 0.05 : 0);
    return b.done({ grip: [0, 0, 0], centre: [0, -0.4, 0] }, { hold: { r: 0.016 } });
  }
  const me = cloth(b, b.g, { ...o, gather: 0 }); me.position.y = H * 0.44;
  return b.done({ L: [W * 0.27, H * 0.42, 0], R: [-W * 0.27, H * 0.42, 0], grip: [0, H * 0.42, 0], centre: [0, 0, 0] });
}

/** The training top on your hook: thirty-nine, the tag still on. Its origin is the hook. */
function trainingTop(b: Build): PropObj {
  const { stand } = b.hanging([0, 0, 0], false, true);
  const me = cloth(b, stand, { W: 0.62, H: 0.68, gather: 0.55, base: "#24262c", trim: STORY_COLOURS.city.shirt, number: String(b.spec.number ?? 39), crest: (g, x, y) => badge(g, x, y, 24, STORY_COLOURS.city.shirt, "#24262c") });
  me.position.set(0, 0.015, 0.055);
  // the shop's tag on its string, turning a little
  const tag = new b.T.Group(), P = b.parts(); stand.add(tag); tag.position.set(0.155, -0.235, 0.115);
  P.tube([[0, 0.05, -0.01], [0.006, 0.02, 0.004], [0, 0, 0]], 0.0012, "#e8e4d8", 8, 4); P.rbox(0.044, 0.07, 0.0016, 0.0006, 0, -0.035, 0, "#fbfaf5"); P.box(0.03, 0.005, 0.0004, 0, -0.022, 0.001, "#17181b"); P.box(0.03, 0.014, 0.0004, 0, -0.045, 0.001, STORY_COLOURS.city.shirt); P.cyl(0.003, 0.003, 0.003, 0, -0.006, 0, "#b2a58a", 8, [Math.PI / 2, 0, 0]);
  b.solid(P, {}, tag);
  b.onUpdate((t) => { tag.rotation.y = 0.35 * Math.sin(t * 0.9); tag.rotation.z = 0.06 * Math.sin(t * 1.7); });
  return b.done({ grip: [0, 0, 0], centre: [0, -0.33, 0.05], tag: [0.155, -0.27, 0.12] }, { hold: { r: 0.016 } });
}

/** The coat you left, over the back of a chair. Its origin is the middle of the chair's top rail, the seat to +z. */
function coat(b: Build): PropObj {
  const T = b.T, P = b.parts(), col = b.spec.color ?? "#3f4a3f", lin = "#7a4a2c";
  const over = (u: number, v: number, off: number): P3 => {
    // v 0: the hem behind the chair .. 0.55 the rail .. 1: the front hem on the seat side
    const x = (u - 0.5) * (0.5 + 0.06 * Math.abs(v - 0.55)), w = Math.sin(u * 13 + v * 3) * 0.012 * Math.min(1, Math.abs(v - 0.55) * 4);
    if (v < 0.48) return [x, -(0.48 - v) * 1.18, -0.055 - off + w - 0.02 * (0.48 - v)];
    if (v > 0.62) return [x, -(v - 0.62) * 0.92, 0.04 + off + w + 0.05 * (v - 0.62)];
    const a = ((v - 0.48) / 0.14) * Math.PI; return [x, Math.sin(a) * (0.022 + off), -Math.cos(a) * (0.0475 + off) - 0.0075];
  };
  P.add(surface(T, 16, 28, (u, v) => over(1 - u, v, 0.012)), (x, y) => mix(tone(col, -0.2), col, ease(-0.5, -0.05, y)));
  P.add(surface(T, 10, 20, (u, v) => over(u, v, -0.004)), lin);
  // the hood fallen back, the sleeves hanging down
  P.in({ at: [0, -0.05, -0.09], rot: [0.35, 0, 0] }, () => { P.add(new T.SphereGeometry(0.13, 14, 9), tone(col, 0.06), { scale: [1.15, 0.8, 0.42] }); P.ring(0.105, 0.014, 0, 0.01, 0.028, "#a08a68", [0.2, 0, 0], Math.PI * 2, 18); });
  for (const s of [-1, 1]) { P.tube([[s * 0.24, -0.02, -0.03], [s * 0.3, -0.12, -0.05], [s * 0.285, -0.3, -0.03], [s * 0.3, -0.5, -0.045]], 0.052, tone(col, -0.06), 12, 9); P.cyl(0.046, 0.05, 0.04, s * 0.3, -0.52, -0.047, tone(col, -0.3), 10); }
  P.box(0.006, 0.34, 0.004, 0.02, -0.19, 0.072, "#c8b27a", [-0.14, 0, 0]);
  b.solid(P, { rough: 0.85 });
  return b.done({ grip: [0, 0, 0], centre: [0, -0.15, 0] });
}

// ═════════════════════════════ food and drink ═════════════════════════════

const CHIP = ["#e8b950", "#dfa73d", "#f0c866", "#d6983a"];
/** Chips in paper. state: "half" (half eaten) | "open" (opened flat on a table or a bench). */
function chips(b: Build): PropObj {
  const T = b.T, P = b.parts(), R = rng(9), white = "#f3f1ea";
  const grease = (x: number, y: number, z: number) => (Math.sin(x * 160) + Math.sin(y * 120 + 2) + Math.sin(z * 150 + 1) > 1.35 ? "#ddd4b8" : white);
  const chip = (at: P3, rot: P3, l = 0.05 + R.next() * 0.035) => P.rbox(0.0125, l, 0.0125, 0.002, ...at, CHIP[Math.floor(R.next() * 4)], rot);
  if (b.state === "open") {
    P.add(surface(T, 12, 12, (u, v) => { const x = 0.5 - u, z = v - 0.5, r = Math.max(Math.abs(x), Math.abs(z)) * 2; return [x * 0.34, 0.002 + 0.05 * Math.pow(r, 5) + 0.006 * R.next(), z * 0.28]; }), grease);
    for (let i = 0; i < 46; i++) { const a = R.next() * 6.3, r = Math.sqrt(R.next()) * 0.085; chip([Math.sin(a) * r * 1.15, 0.012 + (0.045 - r * 0.42) * R.next() + 0.006, Math.cos(a) * r], [Math.PI / 2 + (R.next() - 0.5) * 0.7, R.next() * 6, 0]); }
    P.rbox(0.013, 0.1, 0.003, 0.001, 0.05, 0.062, 0.01, "#e3c792", [1.0, 0.8, 0]);
    b.solid(P, { rough: 0.8 });
    return b.done({ grip: [0.13, 0.02, 0], centre: [0, 0.03, 0] });
  }
  const half = b.state === "half", N = 20;
  const ring = (y: number, r: number, jag: number): P3[] => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, k = 1 + (R.next() - 0.5) * jag; return [Math.sin(a) * r * k, y + (R.next() - 0.5) * jag * 0.09 + (i % 5 === 0 ? jag * 0.03 : 0), Math.cos(a) * r * k * 0.86]; });
  // (inside and outside: one sheet twisted into a parcel, narrow where his fist goes)
  const prof: [number, number, number][] = [[0, 0.016, 0.1], [0.02, 0.024, 0.12], [0.06, 0.03, 0.1], [0.095, 0.045, 0.1], [0.125, 0.06, 0.16], [half ? 0.135 : 0.15, half ? 0.074 : 0.068, 0.34]];
  P.add(loft(T, prof.map(([y, r, j]) => ring(y, r, j)), [true, false]), grease);
  P.add(loft(T, prof.slice(2).map(([y, r, j]) => ring(y, r * 0.95, j).reverse()), [false, false]), tone(white, -0.08));
  const rim = half ? 0.036 : 0.047, lid = new T.CircleGeometry(rim, 14); lid.rotateX(-Math.PI / 2); P.add(lid, half ? "#e9e3cf" : "#c98f38", { at: [0, half ? 0.092 : 0.116, 0], scale: [1, 1, 0.86] });
  for (let i = 0; i < (half ? 7 : 30); i++) { const a = i * 2.4, r = (rim - 0.008) * Math.sqrt((i + 0.5) / (half ? 7 : 30)), up = half ? 6 : 11, tilt = up * (0.6 + R.next() * 0.8), l = half ? 0.05 : 0.055 + R.next() * 0.03; chip([Math.sin(a) * r, (half ? 0.092 : 0.112) + l * 0.36 + R.next() * 0.008, Math.cos(a) * r * 0.86], [Math.cos(a) * r * tilt, R.next() * 3, -Math.sin(a) * r * tilt], l); }
  P.rbox(0.013, 0.11, 0.003, 0.001, 0.018, half ? 0.12 : 0.165, 0.016, "#e3c792", [0.35, 0.5, -0.3]);
  b.solid(P, { rough: 0.8 });
  return b.done({ grip: [0, 0.052, -0.014], centre: [0, 0.12, 0] }, { hold: { r: 0.029 }, mid: [0, 0.052, 0] });
}

function tartan(): HTMLCanvasElement {
  const c = canvas(128, 128), g = c.getContext("2d")!;
  g.fillStyle = "#a3282c"; g.fillRect(0, 0, 128, 128);
  for (const [at, w, col] of [[0, 26, "rgba(24,60,46,0.72)"], [64, 26, "rgba(24,60,46,0.72)"], [44, 5, "rgba(240,226,180,0.8)"], [108, 5, "rgba(240,226,180,0.8)"], [52, 3, "rgba(20,20,40,0.6)"], [116, 3, "rgba(20,20,40,0.6)"]] as const) { g.fillStyle = col; g.fillRect(at, 0, w, 128); g.fillRect(0, at, 128, w); }
  return c;
}
/** Len's flask. state: "open" (the cup off it). */
function flask(b: Build): PropObj {
  const P = b.parts(), open = b.state === "open", cream = "#e9dfc6";
  P.lathe([[0.001, 0], [0.035, 0], [0.038, 0.004], [0.038, 0.018], [0.036, 0.02]], 0, 0, 0, "#8d2126");
  P.lathe([[0.0365, 0.2], [0.038, 0.202], [0.038, 0.21], [0.03, 0.228], [0.025, 0.232], [0.025, 0.245], [0.001, 0.245]], 0, 0, 0, open ? "#c9ccd2" : "#8d2126");
  if (open) P.lathe([[0.016, 0.24], [0.018, 0.244], [0.018, 0.262], [0.001, 0.264]], 0, 0, 0, "#b9302f", 14);
  else { P.lathe([[0.0375, 0.222], [0.0385, 0.226], [0.034, 0.288], [0.031, 0.292], [0.001, 0.292]], 0, 0, 0, cream); P.ring(0.014, 0.0038, 0.043, 0.256, 0, cream, [0, 0, -Math.PI / 2], Math.PI, 12); }
  b.solid(P, { rough: 0.45 });
  const t = b.tex(tartan()); t.wrapS = t.wrapT = b.T.RepeatWrapping; t.repeat.set(3, 2.4);
  const me = b.pic(new b.T.CylinderGeometry(0.0366, 0.0366, 0.182, 22, 1, true), t, { rough: 0.5 }); me.position.y = 0.11;
  return b.done({ grip: [0, 0.11, -0.016], tip: [0, 0.264, 0], centre: [0, 0.14, 0] }, { hold: { r: 0.037 }, mid: [0, 0.11, 0] });
}

/** Steam off something hot: one soft picture rising, from t alone. */
function steam(b: Build, at: P3, size = 0.09, parent: any = b.g) {
  const T = b.T, c = canvas(64, 128), g = c.getContext("2d")!;
  for (let i = 0; i < 9; i++) { const y = 116 - i * 13, x = 32 + Math.sin(i * 0.9) * 9, r = 9 + i * 1.6, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${0.3 - i * 0.026})`); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 128); }
  const m = new T.MeshBasicMaterial({ map: b.tex(c), transparent: true, opacity: 0.6, depthWrite: false, side: T.DoubleSide }); b.disp.push(m);
  const geo = new T.PlaneGeometry(size, size * 2); geo.translate(0, size, 0); b.disp.push(geo);
  const s = new T.Group(); parent.add(s); s.position.set(...at);
  for (const r of [0, Math.PI / 2]) { const me = new T.Mesh(geo, m); me.rotation.y = r; me.castShadow = me.receiveShadow = false; s.add(me); }
  b.onUpdate((t) => { const k = 0.5 + 0.5 * Math.sin(t * 1.3); s.scale.set(0.8 + 0.25 * k, 0.9 + 0.2 * Math.sin(t * 0.9), 0.8 + 0.25 * k); s.rotation.y = t * 0.35; m.opacity = 0.42 + 0.2 * k; });
}

/** The flask's cup, hot. state: "empty". */
function cup(b: Build): PropObj {
  const P = b.parts(), cream = "#e9dfc6";
  P.lathe([[0.001, 0.002], [0.026, 0], [0.028, 0.003], [0.0345, 0.062], [0.0335, 0.064], [0.0315, 0.06], [0.0265, 0.007], [0.001, 0.006]], 0, 0, 0, (x, y) => (Math.hypot(x, 0) < 0 ? cream : y > 0.058 ? tone(cream, 0.15) : cream));
  P.ring(0.015, 0.0038, 0.036, 0.034, 0, cream, [0, 0, -Math.PI / 2], Math.PI, 12);
  const hot = b.state !== "empty";
  if (hot) { const d = new b.T.CircleGeometry(0.0305, 18); d.rotateX(-Math.PI / 2); P.add(d, "#a86a35", { at: [0, 0.05, 0] }); }
  b.solid(P, { rough: 0.45 });
  if (hot) steam(b, [0, 0.055, 0]);
  return b.done({ grip: [0, 0.03, -0.012], centre: [0, 0.04, 0] }, { hold: { r: 0.031, side: 0 }, mid: [0, 0.032, 0] });
}

/** A mug of tea. state: "tea" (any). `color`: the mug. */
function mug(b: Build): PropObj {
  const P = b.parts(), col = b.spec.color ?? "#e8e2d2", band = b.spec.color2 ?? "#3b6ea8";
  P.lathe([[0.001, 0.002], [0.034, 0], [0.038, 0.004], [0.041, 0.02], [0.041, 0.052], [0.0413, 0.0525], [0.0413, 0.078], [0.041, 0.0785], [0.041, 0.092], [0.039, 0.095], [0.037, 0.09], [0.036, 0.01], [0.001, 0.008]], 0, 0, 0, (x, y, z) => (Math.hypot(x, z) > 0.04115 ? band : col), 26);
  P.ring(0.024, 0.0062, 0.041, 0.048, 0, col, [0, 0, -Math.PI / 2], Math.PI, 14);
  // state "foot": the club shop's, your left foot on both sides of it, six pounds; "sponge": the same one at the car wash
  const foot = b.state === "foot" || b.state === "sponge", wet = b.state === "sponge";
  if (foot) for (const s of [1, -1]) {
    /** A soft oval on the mug's side: across and up from the print's middle (metres), half width and height. */
    const oval = (x: number, y: number, w: number, h: number, c: string, lift: number) => P.add(surface(b.T, 26, 4, (u, v) => { const a = u * Math.PI * 2, r = v, px = x + Math.cos(a) * w * r, py = y + Math.sin(a) * h * r, q = px / 0.0415, R0 = 0.0413 + lift; return [Math.sin(q) * R0 * s, 0.05 + py, Math.cos(q) * R0 * s]; }), c);
    // a left foot from underneath: the big toe to the right, the heel narrow, the arch cut in
    const c = "#17181b"; oval(0.0015, 0.0115, 0.0135, 0.0115, c, 0.0006); oval(-0.004, -0.001, 0.0085, 0.013, c, 0.0007); oval(-0.002, -0.017, 0.0092, 0.0098, c, 0.0008); oval(0.0125, 0.0285, 0.0052, 0.0062, c, 0.0009); [[0.0035, 0.0292, 0.0036], [-0.0035, 0.0275, 0.0032], [-0.0092, 0.0245, 0.0029], [-0.0137, 0.0205, 0.0026]].forEach(([x, y, r]) => oval(x, y, r, r * 1.2, c, 0.0009));
  }
  if (wet) { P.rbox(0.05, 0.075, 0.034, 0.008, 0.002, 0.088, 0, "#f0cf45", [0.12, 0.3, 0.16], undefined, 2); for (let i = 0; i < 9; i++) P.ball(0.0035, 0.004 + 0.017 * Math.sin(i * 2.1), 0.075 + (i % 5) * 0.012, 0.0185 + 0.003 * Math.sin(i), "#c9a52e", 5); }
  else { const d = new b.T.CircleGeometry(0.0365, 20); d.rotateX(-Math.PI / 2); P.add(d, "#b0763f", { at: [0, 0.078, 0] }); }
  b.solid(P, { rough: 0.35, side: b.T.DoubleSide });
  if (!wet) steam(b, [0, 0.085, 0], 0.08);
  return b.done({ grip: [0, 0.048, -0.02], centre: [0, 0.05, 0] }, { hold: { r: 0.041, side: 0 }, mid: [0, 0.048, 0] });
}

/** One of Nicky's four fingers has got a sausage on it: his fork, the prongs up. */
function sausageFork(b: Build): PropObj {
  const T = b.T, P = b.parts(), steel = "#c6cbd0";
  P.tube([[0, 0, 0], [0, 0.07, 0.002], [0, 0.125, -0.003], [0, 0.14, 0.001]], 0.0032, steel, 16, 6); P.rbox(0.011, 0.075, 0.003, 0.0012, 0, 0.03, 0, steel); P.rbox(0.023, 0.016, 0.003, 0.0012, 0, 0.146, 0.002, steel); for (const x of [-0.0095, -0.0032, 0.0032, 0.0095]) P.box(0.0024, 0.045, 0.002, x, 0.173, 0.003, steel);
  P.add(new T.CapsuleGeometry(0.0145, 0.076, 6, 12), (x: number, y: number, z: number) => (Math.sin(y * 190 + z * 60) > 0.72 ? "#4a2413" : "#8f4d27"), { at: [0.004, 0.186, 0.004], rot: [0, 0, 1.38] });
  P.add(new T.SphereGeometry(0.004, 6, 5), "#c99a5a", { at: [-0.018, 0.171, 0.008] });
  b.solid(P, { rough: 0.35 });
  return b.done({ grip: [0, 0.03, 0], centre: [0, 0.1, 0], tip: [0, 0.2, 0] }, { hold: { r: 0.005 }, mid: [0, 0.03, 0] });
}

/** A beer mat off the bar. state: "four" (Dad has folded it in four), "two". */
function beerMat(b: Build): PropObj {
  const c = canvas(256, 256), g = c.getContext("2d")!, W = 0.094, n = b.state === "four" ? 4 : b.state === "two" ? 2 : 1;
  g.fillStyle = "#e9e1cc"; g.fillRect(0, 0, 256, 256); g.strokeStyle = STORY_COLOURS.feathers.shirt; g.lineWidth = 9; g.strokeRect(14, 14, 228, 228); g.fillStyle = STORY_COLOURS.feathers.shirt; g.textAlign = "center"; g.font = `700 32px ${SERIF}`; g.fillText("The", 128, 84); g.font = `700 47px ${SERIF}`; g.fillText("Feathers", 128, 134, 208); g.font = `600 18px ${SANS}`; g.fillText("KEITH'S HOUSE", 128, 178); g.strokeStyle = "rgba(96,60,24,0.4)"; g.lineWidth = 5; g.beginPath(); g.arc(150, 142, 82, 0.4, 5.2); g.stroke();
  const tex = b.tex(c), body = b.thin(false, 0.002 * n), P = b.parts(), w = n > 1 ? W / 2 : W, h = n > 2 ? W / 2 : W;
  for (let i = 0; i < n; i++) P.rbox(w - 0.0006 * i, h - 0.0008 * i, 0.0017, 0.0006, 0.0004 * i, -0.0003 * i, (i - (n - 1) / 2) * 0.0021, i % 2 ? "#cdbf9f" : "#dacdae", i ? [0, 0.012 * i, 0] : undefined);
  b.solid(P, { rough: 0.9 }, body); const q = new b.T.PlaneGeometry(w * 0.985, h * 0.985), uv = q.attributes.uv; if (n > 1) for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2, n > 2 ? uv.getY(i) / 2 + 0.5 : uv.getY(i)); b.pic(q, tex, { rough: 0.9 }, body).position.z = ((n - 1) / 2) * 0.0021 + 0.0011;
  return b.done({ grip: [0, -h * 0.3, 0], centre: [0, 0, 0], L: [-w / 2, 0, 0], R: [w / 2, 0, 0] }, { hold: { r: 0.002 * n, wide: h, long: w }, mid: [0, -h * 0.2, 0] });
}

/** Ellis's page: he writes every match down like this. label: his lines, a | between them. */
function ellisPage(b: Build): PropObj {
  const W = 0.148, H = 0.205, c = paperCanvas(512, 708, "#f6f3e8", { lines: 54, seed: 44, creases: { y: [0.5], x: [0.5] } }), g = c.getContext("2d")!, pen: Pen = { size: 54, colour: "#26408f", thick: 0.085, wobble: 0.1, slant: -3, seed: 21 };
  g.fillStyle = "rgba(196,70,70,0.5)"; g.fillRect(62, 0, 3, 708); const L = (b.spec.label ?? "Stanmere.|Left: six.").split("|"); let y = 140; const wrapped: string[] = []; for (const l of L) { let cur = ""; for (const w of l.split(" ")) { if ((cur + " " + w).length > 17 && cur) { wrapped.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w; } wrapped.push(cur); }
  const size = Math.min(56, handFit(wrapped, 400, 56)); wrapped.forEach((l, i) => { hand(g, l, 84, y, { ...pen, size, seed: 21 + i }); y += 81; });
  // six strokes, the fifth through the other four: he counts your left foot
  g.strokeStyle = "#26408f"; g.lineWidth = 5; g.lineCap = "round"; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(96 + i * 20, 616); g.lineTo(93 + i * 20, 668); g.stroke(); } g.beginPath(); g.moveTo(80, 660); g.lineTo(178, 622); g.stroke(); g.beginPath(); g.moveTo(206, 616); g.lineTo(203, 668); g.stroke();
  paper(b, b.thin(false), W, H, { y: [0.5], x: [0.5], rise: 0.008 }, c, "#ece8da");
  return b.done(paperHandles(W, H), paperHold(W, H));
}

/** Nicky's mixed grill, a fork with it. state: "half" (half eaten). */
function mixedGrill(b: Build): PropObj {
  if (b.state === "fork") return sausageFork(b);
  const T = b.T, P = b.parts(), R = rng(14), half = b.state === "half";
  P.lathe([[0.001, 0.004], [0.075, 0.003], [0.095, 0.007], [0.145, 0.021], [0.147, 0.023], [0.143, 0.024], [0.092, 0.011], [0.001, 0.009]], 0, 0, 0, (x, y, z) => { const r = Math.hypot(x, z); return r > 0.128 && r < 0.134 ? "#8a9bb8" : "#f5f3ec"; }, 34);
  const sausage = (x: number, z: number, ry: number, y = 0.026) => { P.add(new T.CapsuleGeometry(0.0135, 0.075, 5, 10), (a, c, d) => (Math.sin(c * 170 + d * 60) > 0.75 ? "#4a2413" : "#8a4a24"), { at: [x, y, z], rot: [Math.PI / 2, ry, 0] }); };
  // the steak, the gammon, the egg on it, two sausages, half a tomato, mushrooms, chips, peas
  if (!half) P.add(new T.SphereGeometry(1, 16, 9), (x, y, z) => (Math.sin(x * 9 + z * 5) > 0.7 ? "#3a1d10" : "#6e3b20"), { at: [-0.045, 0.016, -0.03], rot: [0, 0.5, 0], scale: [0.058, 0.016, 0.042] });
  P.add(surface(T, 10, 4, (u, v) => [0.1 * (0.5 - u), 0.022 + 0.006 * Math.sin(u * 14), (v - 0.5) * 0.04]), (x, y, z) => (Math.abs(z) > 0.013 ? "#f0c9b0" : "#cf6f5e"), { at: [0.03, 0, -0.07], rot: [0, 0.3, 0] });
  const egg = new T.CircleGeometry(0.04, 18); egg.rotateX(-Math.PI / 2); { const p = egg.attributes.position; for (let i = 1; i < p.count; i++) { const k = 1 + 0.16 * Math.sin(i * 1.7); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } } P.add(egg, "#fdfbf4", { at: [0.062, 0.03, -0.018] }); P.add(new T.SphereGeometry(0.0165, 14, 8), "#f5a81c", { at: [0.062, 0.03, -0.018], scale: [1, 0.62, 1] });
  sausage(-0.02, 0.035, 0.9); if (!half) sausage(-0.05, 0.028, 1.1);
  P.add(new T.SphereGeometry(0.024, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), (x, y) => (y < 0.004 ? "#e8806a" : "#cf3a2a"), { at: [0.09, 0.034, 0.04], rot: [Math.PI, 0, 0] }); { const d = new T.CircleGeometry(0.024, 14); d.rotateX(-Math.PI / 2); P.add(d, "#d9543f", { at: [0.09, 0.0345, 0.04] }); }
  for (const [x, z] of [[-0.09, 0.02], [-0.1, -0.012]] as const) P.add(new T.SphereGeometry(0.0165, 12, 7), "#8f6a48", { at: [x, 0.026, z], scale: [1, 0.6, 1] });
  for (let i = 0; i < (half ? 9 : 20); i++) P.rbox(0.0125, 0.058, 0.0125, 0.002, 0.025 + (R.next() - 0.5) * 0.075, 0.022 + R.next() * 0.022, 0.082 + (R.next() - 0.5) * 0.045, CHIP[i % 4], [Math.PI / 2 + (R.next() - 0.5) * 0.5, R.next() * 6, 0]);
  for (let i = 0; i < 34; i++) P.add(new T.IcosahedronGeometry(0.0052, 1), i % 3 ? "#4f9c3d" : "#63b24d", { at: [-0.062 + (R.next() - 0.5) * 0.05, 0.02 + R.next() * 0.008, 0.082 + (R.next() - 0.5) * 0.036] });
  // the fork, propped on the rim, and the knife
  P.in({ at: [0.152, 0.03, 0.02], rot: [0.12, 0.25, 0] }, () => { P.rbox(0.011, 0.003, 0.11, 0.001, 0, 0, 0.07, "#c4c8cf"); P.rbox(0.022, 0.003, 0.022, 0.001, 0, 0, 0.002, "#c4c8cf"); for (const x of [-0.0085, -0.003, 0.003, 0.0085]) P.box(0.0026, 0.0025, 0.04, x, 0, -0.026, "#c4c8cf"); });
  P.in({ at: [-0.165, 0.006, 0.01], rot: [0, -0.05, 0] }, () => { P.rbox(0.013, 0.006, 0.09, 0.002, 0, 0, 0.06, "#b9bdc5"); P.rbox(0.018, 0.002, 0.11, 0.001, 0, 0, -0.04, "#d0d4da"); });
  b.solid(P, { rough: 0.5 });
  if (!half) steam(b, [-0.01, 0.04, 0], 0.12);
  return b.done({ grip: [-0.13, 0.02, 0], centre: [0, 0.03, 0] });
}

/** Half an orange. state: "peel" (sucked dry). */
function orange(b: Build): PropObj {
  const T = b.T, P = b.parts(), c = canvas(128, 128), g = c.getContext("2d")!;
  g.fillStyle = "#f7e6c4"; g.fillRect(0, 0, 128, 128); g.translate(64, 64);
  for (let i = 0; i < 9; i++) { g.save(); g.rotate((i / 9) * Math.PI * 2); g.fillStyle = b.state === "peel" ? "#f3d6a0" : "#f58a1f"; g.beginPath(); g.moveTo(0, -5); g.quadraticCurveTo(-19, -40, -13, -53); g.quadraticCurveTo(0, -58, 13, -53); g.quadraticCurveTo(19, -40, 0, -5); g.fill(); g.restore(); }
  P.add(new T.SphereGeometry(0.038, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), "#ef7d14", { rot: [Math.PI, 0, 0], at: [0, 0.037, 0], scale: [1, 0.95, 1] });
  const body = new T.Group(); b.g.add(body); body.rotation.set(0.3, 0, 0.14); b.solid(P, { rough: 0.6 }, body);
  const d = new T.CircleGeometry(0.038, 22); d.rotateX(-Math.PI / 2); b.pic(d, b.tex(c), { rough: 0.35 }, body).position.y = 0.0375;
  return b.done({ grip: [0, 0.02, -0.02], centre: [0, 0.03, 0] }, { hold: { r: 0.036 }, mid: [0, 0.03, 0] });
}

// ═════════════════════════════ phones ═════════════════════════════

/**
 * What is on the phone. state:
 *   "chat"   label "Cass|feb. dont forget" (who | the message; more than one: another |)
 *   "call"   label "Cass"
 *   "video"  Cass's two halves side by side, her thumb over one
 *   "result" the pub's page: label "The Feathers|5|The Red Lion|1"
 *   "photo"  your mum's picture of the car wash
 *   "dark"
 */
function phoneScreen(b: Build): HTMLCanvasElement {
  const W = 256, H = 540, c = canvas(W, H), g = c.getContext("2d")!, st = b.state ?? "dark";
  const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  const wrap = (s: string, w: number) => { const out: string[] = []; let l = ""; for (const x of s.split(" ")) { if (g.measureText(l ? `${l} ${x}` : x).width > w && l) { out.push(l); l = x; } else l = l ? `${l} ${x}` : x; } if (l) out.push(l); return out; };
  const bg = (a: string, z: string) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, z); g.fillStyle = gr; g.fillRect(0, 0, W, H); };
  const round = (x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const label = b.spec.label ?? "";
  if (st === "chat") {
    const [who, ...lines] = label.split("|");
    bg("#cfd8e4", "#b9c6d6"); g.fillStyle = "#ffffff"; g.fillRect(0, 0, W, 92); g.fillStyle = "#d7dbe2"; g.fillRect(0, 91, W, 1.5);
    g.fillStyle = "#e08a4a"; g.beginPath(); g.arc(40, 58, 20, 0, 7); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `700 22px ${FONT}`; g.fillText((who[0] ?? "").toUpperCase(), 40, 66);
    g.textAlign = "left"; g.fillStyle = "#15171c"; g.font = `700 28px ${FONT}`; g.fillText(who, 72, 68);
    let y = 122; g.font = `700 33px ${FONT}`;
    for (const l of lines) { const ls = wrap(l, 200), w = Math.max(...ls.map((s) => g.measureText(s).width)) + 30, h = ls.length * 41 + 22; g.fillStyle = "#ffffff"; round(11, y, w, h, 20); g.fillStyle = "#0c0e12"; ls.forEach((s, i) => g.fillText(s, 26, y + 42 + i * 41)); y += h + 12; }
    g.fillStyle = "#ffffff"; round(14, H - 62, W - 28, 42, 21);
  } else if (st === "call") {
    bg("#28384d", "#141a24"); g.fillStyle = "#e08a4a"; g.beginPath(); g.arc(W / 2, 176, 46, 0, 7); g.fill(); g.textAlign = "center"; g.fillStyle = "#fff"; g.font = `700 50px ${FONT}`; g.fillText((label[0] ?? "").toUpperCase(), W / 2, 194); g.font = `700 46px ${FONT}`; g.fillText(label, W / 2, 288);
    g.fillStyle = "#df3f3a"; g.beginPath(); g.arc(70, 446, 30, 0, 7); g.fill(); g.fillStyle = "#37b25a"; g.beginPath(); g.arc(186, 446, 30, 0, 7); g.fill();
  } else if (st === "result") {
    const [a, x, z, y, from, says] = (label || "The Feathers|5|The Red Lion|1").split("|");
    bg("#f4f2ec", "#eae6dc"); g.fillStyle = STORY_COLOURS.feathers.shirt; g.fillRect(0, 0, W, 104); g.fillStyle = "#fff"; g.font = `800 24px ${SERIF}`; g.fillText("THE FEATHERS", 18, 74);
    g.fillStyle = "#6a6d76"; g.font = `600 18px ${FONT}`; g.fillText("Sunday", 18, 144); g.fillStyle = "#15171c"; g.font = `800 27px ${FONT}`; g.fillText(a, 18, 196); g.fillText(z, 18, 246); g.textAlign = "right"; g.font = `900 38px ${FONT}`; g.fillText(x, W - 18, 199); g.fillText(y, W - 18, 249); g.textAlign = "left"; g.fillStyle = "#cfcabd"; g.fillRect(18, 270, W - 36, 2);
    // (a text come in on top of it)
    if (from) { g.fillStyle = "rgba(20,22,28,0.28)"; round(10, 40, W - 20, 82, 18); g.fillStyle = "#ffffff"; round(8, 36, W - 16, 82, 18); g.fillStyle = "#e08a4a"; g.beginPath(); g.arc(40, 77, 19, 0, 7); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `700 22px ${FONT}`; g.fillText(from[0], 40, 85); g.textAlign = "left"; g.fillStyle = "#15171c"; g.font = `700 21px ${FONT}`; g.fillText(from, 70, 66); g.font = `600 29px ${FONT}`; g.fillText(says ?? "", 70, 100, 170); }
  } else if (st === "video") {
    bg("#0f1116", "#0f1116");
    for (const [i, t] of [[0, "First half"], [1, "Second half"]] as const) {
      const x = 6 + i * 124; const gr = g.createLinearGradient(0, 120, 0, 380); gr.addColorStop(0, "#7d8893"); gr.addColorStop(0.42, "#69737a"); gr.addColorStop(0.44, "#4d6340"); gr.addColorStop(1, "#3c4d2f"); g.fillStyle = gr; g.fillRect(x, 120, 120, 262);
      // the goal, the rain, the same number nine from behind: a wide one and a thin one
      g.strokeStyle = "#e9ecee"; g.lineWidth = 3; g.strokeRect(x + 34, 206, 54, 26); g.strokeStyle = "rgba(225,232,240,0.4)"; g.lineWidth = 1; for (let k = 0; k < 34; k++) { const rx = x + ((k * 37) % 116), ry = 122 + ((k * 61) % 236); g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 15); g.stroke(); }
      const w = i ? 0.82 : 1.08, cx = x + 60; g.fillStyle = i ? "#4a2f1f" : "#c25a24"; g.beginPath(); g.arc(cx, 262, 12, 0, 7); g.fill(); g.fillStyle = "#36456a"; g.beginPath(); g.roundRect(cx - 24 * w, 274, 48 * w, 52, 7); g.fill(); g.fillStyle = "#f2efe4"; g.font = `900 38px ${FONT}`; g.textAlign = "center"; g.fillText("9", cx, 314); g.fillStyle = "#20242c"; g.fillRect(cx - 18 * w, 324, 36 * w, 20); g.fillStyle = "#d9b196"; g.fillRect(cx - 15 * w, 344, 9, 26); g.fillRect(cx + 7 * w, 344, 9, 26);
      g.fillStyle = "#ffffff"; g.font = `700 20px ${FONT}`; g.fillText(t, cx, 410); g.textAlign = "left";
    }
    // that is her thumb
    g.fillStyle = "#d99f82"; g.beginPath(); g.ellipse(262, 356, 66, 41, 0.5, 0, 7); g.fill(); g.fillStyle = "#e6b196"; g.beginPath(); g.ellipse(258, 351, 60, 35, 0.5, 0, 7); g.fill(); g.fillStyle = "#f3cfba"; g.beginPath(); g.ellipse(222, 332, 22, 17, 0.5, 0, 7); g.fill();
    g.fillStyle = "rgba(255,255,255,0.85)"; g.beginPath(); g.moveTo(116, 466); g.lineTo(116, 498); g.lineTo(143, 482); g.closePath(); g.fill();
  } else if (st === "photo") {
    bg("#101216", "#101216"); drawWash(g, 0, 92, W, 330);
    g.fillStyle = "#ffffff"; g.font = `700 26px ${FONT}`; g.fillText("Mum", 18, 62);
  } else bg("#14161b", "#0c0d10");
  if (st !== "dark") { g.fillStyle = st === "video" || st === "call" || st === "photo" || st === "result" ? "rgba(255,255,255,0.85)" : "rgba(20,22,28,0.8)"; g.font = `700 15px ${FONT}`; g.textAlign = "left"; g.fillText("9:41", 20, 26); g.fillRect(W - 44, 14, 24, 12); g.textAlign = "left"; }
  return c;
}
/** The stand-in for Mum's photo: Marv with the sponge and his scarf, the hut behind. */
function drawWash(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(w / 256, h / 330);
  g.fillStyle = "#b9c4cc"; g.fillRect(0, 0, 256, 330); g.fillStyle = "#8d949a"; g.fillRect(0, 210, 256, 120); g.fillStyle = "#3f7a8c"; g.fillRect(150, 70, 106, 150); g.fillStyle = "#f5e3a4"; g.fillRect(172, 100, 62, 46); g.fillStyle = "#4c8a3e"; g.fillRect(176, 104, 54, 38); g.fillStyle = "#e9ecef"; g.fillRect(150, 58, 106, 16);
  g.fillStyle = "#c4322f"; g.beginPath(); g.roundRect(-40, 232, 190, 70, 26); g.fill(); g.fillStyle = "#20242a"; g.beginPath(); g.arc(20, 304, 20, 0, 7); g.arc(118, 304, 20, 0, 7); g.fill();
  g.fillStyle = "#30363f"; g.beginPath(); g.roundRect(84, 128, 62, 110, 14); g.fill(); g.fillStyle = "#f0a11f"; g.fillRect(86, 124, 58, 17); g.fillRect(126, 138, 17, 54); g.fillStyle = "#17181b"; g.fillRect(126, 150, 17, 8); g.fillRect(126, 168, 17, 8);
  g.fillStyle = "#e6bfa6"; g.beginPath(); g.ellipse(115, 100, 20, 25, 0, 0, 7); g.fill(); g.fillStyle = "#c25a24"; g.beginPath(); g.ellipse(115, 82, 23, 15, 0, 0, 7); g.fill();
  g.strokeStyle = "#30363f"; g.lineWidth = 20; g.lineCap = "round"; g.beginPath(); g.moveTo(94, 146); g.lineTo(60, 186); g.stroke(); g.fillStyle = "#f3d23c"; g.beginPath(); g.roundRect(34, 182, 40, 26, 6); g.fill();
  g.restore();
}
function phoneBody(b: Build, P: Parts, back = "#1b1d22") { P.rbox(0.073, 0.152, 0.0085, 0.004, 0, 0, 0, back, [0, 0, 0], undefined, 2); P.rbox(0.022, 0.03, 0.002, 0.001, -0.019, 0.053, -0.005, tone(back, -0.3)); }
/** The house phone's receiver: cream, two round ends, its curly flex hanging. */
function handset(b: Build): PropObj {
  const c = "#e6dcc3", P = b.parts();
  P.rbox(0.03, 0.15, 0.022, 0.009, 0, 0, -0.012, c); P.rbox(0.052, 0.05, 0.036, 0.016, 0, 0.078, 0.002, c); P.rbox(0.052, 0.05, 0.036, 0.016, 0, -0.078, 0.002, c);
  P.rbox(0.03, 0.03, 0.004, 0.002, 0, 0.078, 0.02, "#6f675a"); P.rbox(0.03, 0.03, 0.004, 0.002, 0, -0.078, 0.02, "#6f675a");
  for (let i = 0; i < 11; i++) P.rbox(0.013, 0.007, 0.013, 0.003, 0.004 * (i % 2 ? 1 : -1), -0.112 - i * 0.012, -0.008 - i * 0.004, tone(c, -0.12));
  b.solid(P, { rough: 0.42 });
  return b.done({ grip: [0, 0, -0.004], centre: [0, 0, 0], tip: [0, 0.1, 0] }, { hold: { r: 0.014, wide: 0.2, long: 0.03 }, mid: [0, 0, -0.012] });
}
function phone(b: Build): PropObj {
  if (b.state === "handset") return handset(b);
  const body = b.thin(false, 0.0055), P = b.parts(); phoneBody(b, P); b.solid(P, { rough: 0.25 }, body);
  const c = phoneScreen(b), t = b.tex(c);
  const m = new b.T.MeshBasicMaterial({ map: t }); b.disp.push(m);
  const geo = new b.T.PlaneGeometry(0.0675, 0.1424); b.disp.push(geo);
  const scr = new b.T.Mesh(geo, m); scr.position.z = 0.0045; body.add(scr);
  if (b.state === "photo") withPhotos(b, t, (im) => { if (im) { const g = c.getContext("2d")!; if (!photo(g, im, "wash", 0, 92, 256, 330)) drawWash(g, 0, 92, 256, 330); } });
  return b.done({ grip: [0.012, -0.045, 0.014], centre: [0, 0, 0], tip: [0, 0.07, 0] }, { hold: { r: 0.0045, wide: 0.152, long: 0.073 }, mid: [0, -0.035, 0] });
}

/** A freezer bag. state: "empty" (nothing in it) | "peg" (empty, pegged up). Unset: Marv's phone in it, on, turned up loud. */
function freezerBag(b: Build): PropObj {
  const T = b.T, W = 0.17, H = 0.2, st = b.state, body = b.thin(st === "peg", 0.012);
  if (st !== "empty" && st !== "peg") {
    const P = b.parts(); P.in({ rot: [0, 0, 0.06], at: [0, -0.012, 0] }, () => phoneBody(b, P)); b.solid(P, { rough: 0.3 }, body);
    // the match on it: a green pitch and a score
    const c = canvas(128, 256), g = c.getContext("2d")!; g.fillStyle = "#0e1014"; g.fillRect(0, 0, 128, 256); g.fillStyle = "#3f8a3c"; g.fillRect(4, 76, 120, 76); g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 2; g.strokeRect(12, 84, 104, 60); g.beginPath(); g.moveTo(64, 84); g.lineTo(64, 144); g.stroke(); g.fillStyle = "#ffffff"; g.font = `800 20px ${SANS}`; g.textAlign = "center"; g.fillText("LIVE", 64, 58);
    const m = new T.MeshBasicMaterial({ map: b.tex(c) }); b.disp.push(m); const geo = new T.PlaneGeometry(0.066, 0.14); b.disp.push(geo); const s = new T.Mesh(geo, m); s.position.set(0, -0.012, 0.0046); s.rotation.z = 0.06; body.add(s);
  }
  // the bag: soft, creased, see-through, with its coloured strip
  const c = canvas(256, 300), g = c.getContext("2d")!, R = rng(6);
  g.fillStyle = "rgba(236,243,250,0.13)"; g.fillRect(0, 0, 256, 300);
  for (let i = 0; i < 17; i++) { g.strokeStyle = `rgba(255,255,255,${0.15 + R.next() * 0.4})`; g.lineWidth = 1 + R.next() * 2.5; const x = R.next() * 256, y = 40 + R.next() * 250; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (R.next() - 0.5) * 60, y + (R.next() - 0.5) * 60, x + (R.next() - 0.5) * 110, y + (R.next() - 0.5) * 120); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,0.8)"; g.lineWidth = 5; g.strokeRect(2, 2, 252, 296); g.fillStyle = "rgba(60,130,215,0.9)"; g.fillRect(0, 20, 256, 9); g.fillStyle = "rgba(225,80,120,0.85)"; g.fillRect(0, 33, 256, 5);
  const Rz = rng(4), geo = surface(T, 8, 9, (u, v) => { const e = Math.sin(u * Math.PI) * Math.sin(Math.min(1, v * 1.2) * Math.PI * 0.8); return [(u - 0.5) * W, (v - 0.5) * H, 0.0065 * e + 0.002 * Rz.next()]; });
  const m = b.mat("#ffffff", { map: b.tex(c), transparent: true, rough: 0.15, side: T.DoubleSide }); m.depthWrite = false; b.disp.push(geo);
  for (const s of [1, -1]) { const me = new T.Mesh(geo, m); me.scale.z = s; me.position.z = s * 0.004; me.castShadow = false; me.renderOrder = 3; body.add(me); }
  if (st === "peg") { const P = b.parts(); for (const s of [-1, 1]) P.rbox(0.011, 0.07, 0.008, 0.002, 0, H / 2 - 0.004, s * 0.0055, "#d2ab70", [s * 0.09, 0, 0]); P.ring(0.006, 0.0018, 0, H / 2 + 0.008, 0, "#8d9199", [0, Math.PI / 2, 0], Math.PI * 2, 10); b.solid(P, {}, body); }
  return b.done({ grip: [0, 0.085, 0.004], centre: [0, 0, 0], pocket: [0, -0.02, 0] }, { hold: { r: 0.007, wide: H, long: 0.09 }, mid: [0, -0.02, 0] });
}

// ═════════════════════════════ the rest ═════════════════════════════

/** Vic's stapler. He moves it over, then moves it back. */
function stapler(b: Build): PropObj {
  const P = b.parts(), red = b.spec.color ?? "#b7352c";
  P.rbox(0.036, 0.009, 0.15, 0.003, 0, 0.0045, 0, "#2a2c31"); P.rbox(0.022, 0.004, 0.03, 0.001, 0, 0.011, 0.055, "#a9adb4");
  P.in({ at: [0, 0.024, -0.058], rot: [-0.14, 0, 0] }, () => { P.rbox(0.03, 0.02, 0.142, 0.006, 0, 0.008, 0.062, red, undefined, [0.75, 1.05], 2); P.rbox(0.024, 0.012, 0.135, 0.002, 0, -0.005, 0.062, "#c2c6cc"); P.rbox(0.034, 0.012, 0.05, 0.005, 0, 0.019, 0.108, tone(red, -0.25)); });
  P.cyl(0.005, 0.005, 0.034, 0, 0.022, -0.06, "#8d9199", 10, [0, 0, Math.PI / 2]); P.rbox(0.03, 0.024, 0.02, 0.003, 0, 0.018, -0.062, "#2a2c31");
  b.solid(P, { rough: 0.35 });
  return b.done({ grip: [0, 0.02, 0], centre: [0, 0.02, 0], top: [0, 0.055, 0.03] }, { hold: { r: 0.018 }, mid: [0, 0.024, 0] });
}

/** Vic's lozenges: a tin, open, or one in his fingers. state: "one" | "shut". */
function lozenges(b: Build): PropObj {
  const P = b.parts(), T = b.T;
  if (b.state === "one") { P.add(new T.SphereGeometry(0.011, 14, 9), "#d98a2b", { scale: [1, 0.62, 1.35] }); b.solid(P, { rough: 0.2 }); return b.done({ grip: [0, 0.03, 0], centre: [0, 0, 0] }, { hold: { r: 0.0065, wide: 0.02, long: 0.026, edge: true, slide: -0.03 }, mid: [0, 0, 0] }); }
  const W = 0.092, D = 0.06, H = 0.018, open = b.state !== "shut", body = new T.Group(); b.g.add(body);
  P.rbox(W, H, D, 0.004, 0, H / 2, 0, "#1f5a4c", undefined, [0.8, 1]);
  if (open) { P.rbox(W - 0.006, 0.002, D - 0.006, 0.0008, 0, H, 0, "#efe9d8"); const R = rng(3); for (let i = 0; i < 9; i++) P.add(new T.SphereGeometry(0.0095, 10, 6), i % 2 ? "#d98a2b" : "#e39c3e", { at: [-0.03 + (i % 5) * 0.0155 + (R.next() - 0.5) * 0.004, H + 0.003, i < 5 ? -0.012 : 0.013], rot: [0, R.next() * 3, 0], scale: [1, 0.55, 1.35] }); }
  b.solid(P, { rough: 0.35 }, body);
  const c = canvas(256, 168), g = c.getContext("2d")!; g.fillStyle = "#1f5a4c"; g.fillRect(0, 0, 256, 168); g.strokeStyle = "#e8d9a4"; g.lineWidth = 5; g.strokeRect(9, 9, 238, 150); g.fillStyle = "#e8d9a4"; g.textAlign = "center"; g.font = `800 22px ${SERIF}`; g.fillText("STRONG", 128, 50); fillText(g, "LOZENGES", 24, 104, 208, 34, `900 40px ${SERIF}`); g.font = `600 18px ${SERIF}`; g.fillText("FOR THE CHEST", 128, 138);
  // the lid on its hinge, standing open behind, the words on its face
  const lid = new T.Group(); body.add(lid); lid.position.set(0, H, -D / 2); lid.rotation.x = open ? -1.95 : 0;
  const Q = b.parts(); Q.rbox(W, 0.005, D, 0.002, 0, 0.0025, D / 2, "#1f5a4c"); b.solid(Q, { rough: 0.35 }, lid);
  const face = new T.PlaneGeometry(W - 0.006, D - 0.006); face.rotateX(open ? Math.PI / 2 : -Math.PI / 2); if (open) { const uv = face.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i), uv.getY(i)); }
  b.pic(face, b.tex(c), { rough: 0.35 }, lid).position.set(0, open ? -0.0006 : 0.0056, D / 2);
  return b.done({ grip: [0, 0.009, -0.018], centre: [0, 0.02, 0] }, { hold: { r: 0.03 }, mid: [0, 0.009, 0] });
}

/** Mum's scissors. They lie flat, and point up out of her hand. */
function scissors(b: Build): PropObj {
  const T = b.T, body = b.thin(false, 0.004), P = b.parts(), steel = "#c9ced6", open = 0.17;
  for (const s of [-1, 1]) P.in({ rot: [0, 0, s * open], at: [0, 0, s * 0.0012] }, () => {
    P.add(new T.CylinderGeometry(0.0008, 0.0062, 0.108, 4), steel, { at: [s * 0.0015, 0.062, 0], scale: [1, 1, 0.22] });
    P.rbox(0.0062, 0.052, 0.0028, 0.001, s * 0.001, -0.018, 0, steel, [0, 0, s * 0.05]);
    P.ring(0.0135, 0.0036, s * 0.0085, -0.056, 0, "#26282d", [0, 0, 0], Math.PI * 2, 18);
  });
  P.cyl(0.0042, 0.0042, 0.006, 0, 0.006, 0, "#e9ecf0", 10, [Math.PI / 2, 0, 0]);
  b.solid(P, { rough: 0.22, metal: 0.25 }, body);
  return b.done({ grip: [0, -0.045, 0.004], tip: [0, 0.115, 0], centre: [0, 0.02, 0] }, { hold: { r: 0.01 }, mid: [0, -0.05, 0] });
}

/** The car wash's sponge, soapy. state: "dry". */
function sponge(b: Build): PropObj {
  const P = b.parts(), T = b.T, R = rng(7), c = canvas(128, 128), x2 = c.getContext("2d")!;
  x2.fillStyle = "#f4cf3e"; x2.fillRect(0, 0, 128, 128); for (let i = 0; i < 130; i++) { x2.fillStyle = i % 3 ? "#d9a927" : "#b98718"; x2.beginPath(); x2.ellipse(R.next() * 128, R.next() * 128, 1.2 + R.next() * R.next() * 7, 1 + R.next() * R.next() * 5, R.next() * 3, 0, 7); x2.fill(); }
  const g = new T.BoxGeometry(0.19, 0.075, 0.115, 10, 4, 6), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.095, y = p.getY(i) / 0.0375, z = p.getZ(i) / 0.0575, k = Math.pow(Math.pow(Math.abs(x), 7) + Math.pow(Math.abs(y), 7) + Math.pow(Math.abs(z), 7), -1 / 7); p.setXYZ(i, p.getX(i) * k * (1 + 0.02 * Math.sin(y * 4 + z * 3)), p.getY(i) * k, p.getZ(i) * k); }
  g.computeVertexNormals(); g.translate(0, 0.037, 0); b.pic(g, b.tex(c), { rough: 0.95 });
  if (b.state !== "dry") for (let i = 0; i < 26; i++) { const a = R.next() * 6.3, r = 0.35 + R.next() * 0.6; P.ball(0.007 + R.next() * 0.012, Math.sin(a) * r * 0.092, 0.068 + R.next() * 0.012 - r * 0.012, Math.cos(a) * r * 0.055, "#fbfdff", 7); }
  if (!P.empty) b.solid(P, { rough: 0.9 });
  return b.done({ grip: [0, 0.045, -0.03], centre: [0, 0.04, 0] }, { hold: { r: 0.052, thumb: "along" }, mid: [0, 0.037, 0] });
}

/** A bucket of suds. state: "empty". */
function bucket(b: Build): PropObj {
  const P = b.parts(), T = b.T, R = rng(11), col = b.spec.color ?? "#2f6fb2", H = 0.27, full = b.state !== "empty";
  P.lathe([[0.001, 0.004], [0.104, 0], [0.108, 0.006], [0.139, H - 0.02], [0.147, H - 0.018], [0.147, H], [0.139, H], [0.134, H - 0.01], [0.103, 0.014], [0.001, 0.012]], 0, 0, 0, (x, y) => (y > H - 0.022 ? tone(col, 0.15) : mix(tone(col, -0.25), col, ease(0, 0.16, y))), 28);
  if (full) { const d = new T.CircleGeometry(0.13, 24); d.rotateX(-Math.PI / 2); P.add(d, "#a9c6d6", { at: [0, H - 0.045, 0] }); for (let i = 0; i < 48; i++) { const a = R.next() * 6.3, r = Math.sqrt(R.next()) * 0.118; P.ball(0.012 + R.next() * 0.02, Math.sin(a) * r, H - 0.042 + R.next() * 0.012, Math.cos(a) * r, i % 4 ? "#f7fbfd" : "#dfeaf0", 8); } }
  for (const s of [-1, 1]) P.rbox(0.02, 0.03, 0.016, 0.003, s * 0.147, H - 0.025, 0, tone(col, -0.2));
  const { stand } = b.hanging([0, H + 0.132, 0]);
  b.solid(P, { rough: 0.45 }, stand);
  // the handle: up in the hand, fallen to one side on the floor
  const Q = b.parts(), arc: P3[] = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * Math.PI; return [Math.cos(a) * 0.15, Math.sin(a) * 0.155, 0]; });
  Q.tube(arc, 0.0032, "#b9bdc4", 26, 6); Q.cyl(0.0095, 0.0095, 0.1, 0, 0.155, 0, "#e9e6dc", 10, [0, 0, Math.PI / 2]);
  const h = new T.Group(); stand.add(h); h.position.set(0, H - 0.024, 0); b.solid(Q, { rough: 0.4 }, h);
  b.onUpdate((_, rest) => { h.rotation.x = rest ? 1.42 : 0; });
  return b.done({ grip: [0, H + 0.132, 0], centre: [0, H * 0.6, 0] }, { hold: { r: 0.0095 } });
}

/** The hose and its gun. On the ground: a coil. In a hand: the hose falls away behind it. */
function hose(b: Build): PropObj {
  const T = b.T, green = "#2f8a4a", gun = (P: Parts) => {
    P.cyl(0.0155, 0.018, 0.034, 0, 0.034, 0.122, "#2a2c31", 14, [Math.PI / 2, 0, 0]); P.cyl(0.0125, 0.0125, 0.1, 0, 0.034, 0.066, "#e0a31c", 12, [Math.PI / 2, 0, 0]); P.rbox(0.027, 0.112, 0.036, 0.009, 0, -0.012, 0, "#e0a31c", [0.22, 0, 0], undefined, 2); P.rbox(0.012, 0.06, 0.008, 0.003, 0, 0.0, 0.034, "#2a2c31", [0.12, 0, 0]); P.cyl(0.0135, 0.0135, 0.026, 0, -0.072, -0.014, "#2a2c31", 12, [0.22, 0, 0]);
  };
  const stand = new T.Group(), held = new T.Group(); b.g.add(stand, held);
  const P = b.parts(), loop: P3[] = []; for (let i = 0; i <= 84; i++) { const a = (i / 84) * Math.PI * 7, r = 0.2 - (i / 84) * 0.045 + 0.008 * Math.sin(i * 1.1); loop.push([Math.sin(a) * r, 0.011 + (i / 84) * 0.05 + 0.006 * Math.sin(i * 0.7), Math.cos(a) * r]); }
  P.tube(loop, 0.0105, green, 190, 7); P.in({ at: [0.03, 0.085, 0.09], rot: [0, 0.7, 1.45] }, () => gun(P)); b.solid(P, { rough: 0.5 }, stand);
  const Q = b.parts(); gun(Q); b.solid(Q, { rough: 0.5 }, held);
  // the hose out of the handle, falling
  const tail = new T.Group(); held.add(tail); tail.position.set(0, -0.082, -0.016); const z0 = new T.Quaternion(), Z = b.parts(); Z.tube([[0, 0, 0], [0, -0.05, -0.012], [0.02, -0.2, -0.06], [0.05, -0.42, -0.05], [0.04, -0.66, 0.02], [0.1, -0.86, 0.1]], 0.0105, green, 34, 8); b.solid(Z, { rough: 0.5 }, tail);
  const z = new T.Vector3(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
  b.onUpdate((_, rest) => {
    stand.visible = rest; held.visible = !rest; if (rest) return;
    // held like a pistol: the barrel out past his knuckles (the old fist: its x runs back up his right arm)
    held.rotation.y = b.sized ? Math.PI / 2 : -Math.PI / 2;
    z.set(b.sized ? -1 : 1, 0, 0).applyQuaternion(b.g.quaternion); q.setFromAxisAngle(Y, Math.atan2(-z.x, -z.z));
    tail.quaternion.copy(held.quaternion).invert().multiply(z0.copy(b.g.quaternion).invert()).multiply(q);
  });
  return b.done({ grip: [0, -0.01, 0], tip: [0.14, 0.034, 0], centre: [0, 0.04, 0] }, { hold: { r: 0.019, side: 90 }, mid: [0, -0.012, 0] });
}

/** A biro (state "biro"; "dead": the first one, that doesn't work). The career's lacquer pen is the good one. */
function biro(b: Build): PropObj {
  const P = b.parts(), blue = b.state === "dead" ? "#b7352c" : "#1f4fb0", body = new b.T.Group(); b.g.add(body);
  b.onUpdate((_, rest) => { body.rotation.set(rest ? Math.PI / 2 - 0.02 : 0, 0, 0); body.position.y = rest ? 0.0048 : 0; });
  P.cyl(0.0042, 0.0042, 0.112, 0, 0.074, 0, "#e9eef2", 6); P.cyl(0.0016, 0.0016, 0.1, 0, 0.072, 0, blue, 6); P.cyl(0.0042, 0.0014, 0.018, 0, 0.0105, 0, "#c9a14a", 10); P.cyl(0.0046, 0.0044, 0.012, 0, 0.134, 0, blue, 10); P.cyl(0.0008, 0.0008, 0.004, 0, 0.0015, 0, "#8d9199", 6);
  b.solid(P, { rough: 0.3 }, body);
  b.g.scale.setScalar(1.25 * (b.spec.scale ?? 1));
  return b.done({ grip: [0, 0, 0], tip: [0, 0, 0] }, { grip: "pen" });
}

/** The amber scarf. state: "knit" (held up in both hands) | "folded" | "worn" (attach it to his "chest": round his neck, both ends down his front). */
function scarf(b: Build): PropObj {
  const T = b.T, a = b.spec.color ?? STORY_COLOURS.city.shirt, z = b.spec.color2 ?? STORY_COLOURS.city.trim;
  // one knitted bar and a half of it is the whole picture: it repeats along the scarf
  const c = canvas(128, 64), g = c.getContext("2d")!;
  g.fillStyle = a; g.fillRect(0, 0, 128, 64); g.fillStyle = z; g.fillRect(88, 0, 40, 64);
  for (let x = 0; x < 128; x += 8) for (let y = 0; y < 64; y += 6) { g.strokeStyle = "rgba(0,0,0,0.2)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 4); g.lineTo(x + 8, y); g.stroke(); g.strokeStyle = "rgba(255,255,255,0.14)"; g.beginPath(); g.moveTo(x, y + 2.6); g.lineTo(x + 4, y + 6.6); g.lineTo(x + 8, y + 2.6); g.stroke(); }
  const t = b.tex(c); t.wrapS = t.wrapT = T.RepeatWrapping;
  const wool = { map: t, rough: 0.95, side: T.DoubleSide }, P = b.parts(), Q = new Parts(T, true), BAR = 0.135; // one repeat, metres
  /** A band of scarf along a path given by (k along 0..1, w across −.5...5). */
  const band = (len: number, n: number, f: (k: number, w: number) => P3, from = 0) => Q.add(surface(T, 3, n, (u, v) => f(1 - v, 0.5 - u), (u, v) => [from + ((1 - v) * len) / BAR, u * 1.3]), "#ffffff");
  const fringe = (n: number, at: (k: number) => P3, rot: P3, len = 0.05) => { for (let i = 0; i < n; i++) P.cyl(0.0026, 0.0036, len, ...at((i + 0.5) / n - 0.5), i % 2 ? a : z, 5, rot); };
  if (b.state === "folded") {
    for (let i = 0; i < 4; i++) {
      const W = 0.27 - i * 0.004, y = 0.009 + i * 0.0165, turn = (i % 2 ? 1 : -1) * 0.03, bx = new T.BoxGeometry(W, 0.0158, 0.17), uv = bx.attributes.uv, p = bx.attributes.position;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, p.getX(k) / BAR + 0.32 * i, p.getZ(k) * 7 + p.getY(k) * 20);
      Q.add(bx, "#ffffff", { at: [0, y, 0], rot: [0, turn, 0] });
    }
    fringe(11, (k) => [0.152, 0.01, k * 0.15], [0, 0, Math.PI / 2 + 0.2]);
    b.solid(Q, wool); b.solid(P, { rough: 0.95 });
    return b.done({ grip: [0, 0.03, -0.02], centre: [0, 0.03, 0] }, { hold: { r: 0.034, wide: 0.17, long: 0.26 }, mid: [0, 0.034, 0] });
  }
  if (b.state === "worn") {
    // from the point on his chest (10 cm in front of his top spine): the loop goes back round the neck
    const R0 = 0.084, tube = new T.TorusGeometry(R0, 0.03, 9, 30), uv = tube.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * ((Math.PI * 2 * R0) / BAR));
    Q.add(tube, "#ffffff", { at: [0, 0.085, -0.108], rot: [Math.PI / 2 + 0.3, 0, 0], scale: [1, 1.04, 1] });
    for (const s of [-1, 1]) {
      const len = s > 0 ? 0.36 : 0.3;
      band(len, 12, (k, w) => [s * (0.05 + 0.014 * k) + w * 0.11, 0.055 - k * len, 0.004 + 0.03 * Math.sin(Math.min(1, k * 1.6) * 2.2) - 0.02 * w * w], s > 0 ? 0.2 : 0.55);
      fringe(6, (k) => [s * 0.064 + k * 0.1, 0.055 - len - 0.022, 0.006], [0, 0, 0], 0.046);
    }
    b.solid(Q, wool); b.solid(P, { rough: 0.95 });
    return b.done({ grip: [0, 0, 0], centre: [0, 0, 0] });
  }
  const L = 1.36, hh = 0.17;
  band(L, 40, (k, w) => { const x = (0.5 - k) * L; return [x, w * hh - (1 - Math.pow((2 * x) / L, 2)) * 0.11, 0.012 * Math.sin(x * 9)]; });
  for (const s of [-1, 1]) fringe(9, (k) => [s * (L / 2 + 0.024), k * hh, 0], [0, 0, s * (Math.PI / 2 - 0.35)], 0.06);
  b.solid(Q, wool); b.solid(P, { rough: 0.95 });
  return b.done({ L: [L * 0.44, 0, 0], R: [-L * 0.44, 0, 0], grip: [0, -0.11, 0], centre: [0, -0.1, 0] });
}

/** The pillow. */
function pillow(b: Build): PropObj {
  const T = b.T, P = b.parts(), W = 0.66, D = 0.44, H = 0.16, col = b.spec.color ?? "#e9e6ee", stripe = b.spec.color2 ?? "#9fb2cf";
  const side = (s: number) => surface(T, 18, 14, (u, v) => { const x = (s > 0 ? 0.5 - u : u - 0.5) * 2, z = (v - 0.5) * 2, k = Math.pow(1 - Math.pow(Math.abs(x), 3), 0.55) * Math.pow(1 - Math.pow(Math.abs(z), 3), 0.55), pinch = 1 - 0.06 * (1 - Math.abs(x)) * Math.abs(z) ** 4 - 0.06 * (1 - Math.abs(z)) * Math.abs(x) ** 4; return [(x * W * pinch) / 2, H / 2 + s * (H / 2) * k * (s < 0 ? 0.8 : 1) - (s > 0 ? 0.022 * Math.exp(-(x * x * 5 + z * z * 7)) : 0), (z * D * pinch) / 2]; });
  for (const s of [1, -1]) P.add(side(s), (x) => (Math.abs(((x * 17) % 1 + 1) % 1 - 0.5) < 0.12 ? stripe : col));
  // put down it lies flat; carried it stands on its long edge, a hand at each end
  const turn = new T.Group(), body = new T.Group(); b.g.add(turn); turn.position.y = H / 2; turn.add(body); body.position.y = -H / 2;
  b.onUpdate((_, rest) => { turn.rotation.set(rest ? 0 : -1.25, rest ? 0 : Math.PI / 2, 0, "YXZ"); });
  b.solid(P, { rough: 0.95 }, body);
  return b.done({ grip: [0, H / 2, -D / 2 + 0.03], L: [W / 2, H / 2, 0], R: [-W / 2, H / 2, 0], centre: [0, H / 2, 0] }, { hold: { r: W / 2 - 0.035, wide: D, long: H, thumb: "off" }, mid: [0, H / 2, 0] });
}

/** The telly's remote. */
function remote(b: Build): PropObj {
  const body = b.thin(false, 0.009), P = b.parts();
  P.rbox(0.045, 0.17, 0.017, 0.006, 0, 0, 0, "#24262b", undefined, undefined, 2); P.cyl(0.0055, 0.0055, 0.004, -0.012, 0.068, 0.009, "#c9352e", 10, [Math.PI / 2, 0, 0]);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) P.rbox(0.0085, 0.0062, 0.003, 0.001, -0.013 + c * 0.013, 0.042 - r * 0.0125, 0.009, "#d8d9d4");
  P.ring(0.0125, 0.0026, 0, -0.026, 0.0088, "#8f939b", [0, 0, 0], Math.PI * 2, 16); P.box(0.03, 0.02, 0.0005, 0, -0.062, 0.0088, "#e6e1d0");
  b.solid(P, { rough: 0.5 }, body);
  return b.done({ grip: [0, -0.03, 0.006], centre: [0, 0, 0] }, { hold: { r: 0.0085, wide: 0.17, long: 0.045 }, mid: [0, -0.03, 0] });
}

/** Len's pass: a card on a ribbon. In a hand it hangs; on the desk it lies in a heap. */
function pass(b: Build): PropObj {
  const T = b.T, W = 0.062, H = 0.09, c = canvas(256, 372), g = c.getContext("2d")!, { shirt, trim } = STORY_COLOURS.city;
  const draw = (im: HTMLImageElement | null) => {
    g.fillStyle = "#f7f4ec"; g.fillRect(0, 0, 256, 372); g.fillStyle = shirt; g.fillRect(0, 0, 256, 84); badge(g, 42, 42, 28, "#fbe3b4", trim); g.fillStyle = trim; g.font = `800 25px ${SANS}`; g.fillText("KINGSMOOR", 80, 38); g.fillText("CITY", 80, 66);
    g.fillStyle = "#c5cbd2"; g.fillRect(68, 102, 120, 138); if (!im || !photo(g, im, "len", 68, 102, 120, 138)) { g.fillStyle = "#e3c0a8"; g.beginPath(); g.ellipse(128, 172, 30, 38, 0, 0, 7); g.fill(); g.fillStyle = "#b8a888"; g.beginPath(); g.ellipse(128, 142, 40, 16, 0, 0, 7); g.fill(); g.fillStyle = "#c9b99a"; g.fillRect(84, 214, 88, 26); }
    g.fillStyle = INK; g.textAlign = "center"; g.font = `900 44px ${SANS}`; g.fillText("LEN", 128, 290); g.font = `700 26px ${SANS}`; g.fillStyle = "#5c5f68"; g.fillText("SCOUT", 128, 328); g.textAlign = "left";
  };
  const t = b.tex(c); withPhotos(b, t, draw);
  const flat = new T.Group(), hang = new T.Group(); b.g.add(flat, hang);
  const card = (p: any) => { const P = b.parts(); P.rbox(W, H, 0.002, 0.0008, 0, 0, -0.0012, "#e9e6dc"); P.rbox(0.014, 0.014, 0.004, 0.001, 0, H / 2 + 0.006, 0, "#b9bdc4"); b.solid(P, { rough: 0.4 }, p); b.pic(new T.PlaneGeometry(W - 0.002, H - 0.002), t, { rough: 0.35 }, p); };
  const cf = new T.Group(); flat.add(cf); cf.rotation.x = -Math.PI / 2; cf.position.y = 0.003; card(cf);
  const P = b.parts(); P.add(surface(T, 1, 48, (u, v) => { const a = v * Math.PI * 2, r = 0.075 + 0.02 * Math.sin(a * 3); return [Math.sin(a) * r * 1.2 + 0.02, 0.003 + 0.004 * (1 + Math.sin(a * 2)), -0.115 + Math.cos(a) * r * 0.8 + (u - 0.5) * 0.013]; }), trim); b.solid(P, { side: T.DoubleSide, rough: 0.8 }, flat);
  const ch = new T.Group(); hang.add(ch); ch.position.y = -0.4 - H / 2; card(ch);
  const Q = b.parts(); for (const s of [-1, 1]) Q.add(surface(T, 1, 10, (u, v) => [s * 0.03 * Math.sin(v * Math.PI) + (0.5 - u) * 0.013 * s, -v * 0.4, 0.002 * s]), trim); b.solid(Q, { side: T.DoubleSide, rough: 0.8 }, hang);
  const z = new T.Vector3(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
  b.onUpdate((tt, rest) => { flat.visible = rest; hang.visible = !rest; if (rest) return; z.set(0, 0, 1).applyQuaternion(b.g.quaternion); q.setFromAxisAngle(Y, Math.atan2(z.x, z.z) + 0.25 * Math.sin(tt * 1.1)); hang.quaternion.copy(b.g.quaternion).invert().multiply(q); });
  return b.done({ grip: [0, 0, 0], centre: [0, 0, 0] }, { hold: { r: 0.007 } });
}

/** The ball after a Sunday on the Rec: the real ball (its real size, RUL-3D-006), muddy. state: "muddy". */
function muddyBall(b: Build): PropObj {
  const src = realBallCanvas(), c = canvas(src.width, src.height), g = c.getContext("2d")!; g.drawImage(src, 0, 0);
  const R = rng(17), W = c.width, H = c.height;
  g.fillStyle = "rgba(120,100,70,0.2)"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { const x = R.next() * W, y = R.next() * H, r = W * (0.008 + R.next() * R.next() * 0.06), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, "rgba(84,66,40,0.85)"); gr.addColorStop(0.7, "rgba(84,66,40,0.55)"); gr.addColorStop(1, "rgba(84,66,40,0)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  b.pic(new b.T.SphereGeometry(0.11, 32, 24), b.tex(c), { rough: 0.7 });
  return b.done({ grip: [0, 0, -0.075], centre: [0, 0, 0] }, { hold: { r: 0.11, thumb: "off" }, mid: [0, 0, 0] });
}

const BUILDERS: Record<StoryPropKind, (b: Build) => PropObj> = {
  teamsheet, newspaper, notebook, folder, contract2, letter, drawing, note,
  boot: bootLegs, box, "boot-bag": bootBag, trainers, shirt9, "training-top": trainingTop, coat,
  chips, flask, cup, "mixed-grill": mixedGrill, orange,
  "freezer-bag": freezerBag, stapler, lozenges, scissors, sponge, bucket, hose, pillow, remote, pass, "beer-mat": beerMat,
};
/** Names the career's scenes use too: the story's version only with a `state`. */
const WITH_STATE: Partial<Record<string, (b: Build) => PropObj>> = { sheet: doorSheet, boots, phone, clipboard, mug, scarf, pen: biro, ball: muddyBall };

/** The story's version of a prop, or null (props3d.ts goes on as before). */
export function buildStoryProp(T: any, kit: StyleKit, spec: PropSpec, txt: PropText, sig?: Signature): PropObj | null {
  const make = BUILDERS[spec.kind as StoryPropKind] ?? (spec.state ? WITH_STATE[spec.kind] : undefined);
  return make ? make(new Build(T, kit, spec, txt, sig)) : null;
}

// ═════════════════════════════ for the stage ═════════════════════════════

export type HoldHow =
  /** Reading it: up in front of him, both hands on it (a paper) or one (a phone). */
  | "read" | "phone"
  /** Upright in one fist by his chest (chips, a mug, a cup). */
  | "cup"
  /** Out to somebody (boots, a shirt, a paper to take). */
  | "out"
  /** Down at his side (a bucket, a bag, boots carried). */
  | "side"
  /** In front of him in both arms (a box, a pillow). */
  | "carry"
  /** Opened out in both hands, arms apart (a newspaper). */
  | "wide"
  /** Under his arm (a folder). */
  | "under"
  /** To his ear (a telephone). */
  | "ear";

interface StoryThing { kind: PropSpec["kind"]; state?: string; label?: string; hold: HoldHow; /** Width and height of what a close shot must show, metres. */ size: [number, number]; /** How a close camera looks at it at rest: degrees above level (90 straight down), and round it. */ look: [number, number]; /** Its middle from where it is put (a flask's is half way up, a hanging shirt's below the hook). */ mid?: Vec3; /** Carried in both hands: half the way between them. */ span?: number }
/** The script's words for things → the thing. A word can carry the scene or the case after an @ ("phone@video"). */
export const STORY_PROPS: Record<string, StoryThing> = {
  teamsheet: { kind: "teamsheet", hold: "read", size: [0.21, 0.297], look: [72, 0] },
  "teamsheet@folded": { kind: "teamsheet", state: "folded", hold: "phone", size: [0.12, 0.16], look: [65, 0] },
  "teamsheet@sheet": { kind: "sheet", state: "door", hold: "read", size: [0.21, 0.297], look: [2, 0] },
  sheet: { kind: "sheet", state: "door", hold: "read", size: [0.21, 0.297], look: [2, 0] },
  newspaper: { kind: "newspaper", hold: "read", size: [0.285, 0.37], look: [70, 0] },
  /** Dad's, in the kitchen: opened out in both hands, ROADWORKS towards us. */
  "newspaper@open": { kind: "newspaper", state: "open", hold: "wide", size: [0.56, 0.4], look: [68, 180] },
  notebook: { kind: "notebook", hold: "read", size: [0.13, 0.21], look: [70, 0] },
  "notebook@page": { kind: "notebook", state: "page", hold: "read", size: [0.13, 0.21], look: [70, 0] },
  folder: { kind: "folder", hold: "under", size: [0.36, 0.38], look: [60, 12] },
  "folder@open": { kind: "folder", state: "open", hold: "read", size: [0.26, 0.32], look: [76, 0], mid: [0.137, 0, 0], span: 0.275 },
  paper: { kind: "contract2", label: "JAMIE ROOK", hold: "read", size: [0.21, 0.29], look: [72, 0] },
  "paper@down": { kind: "contract2", state: "down", label: "JAMIE ROOK", hold: "read", size: [0.21, 0.29], look: [60, 0] },
  "paper@new": { kind: "contract2", state: "new", label: "JAMIE ROOK", hold: "read", size: [0.21, 0.29], look: [72, 0] },
  "paper@marv": { kind: "contract2", state: "marv", hold: "read", size: [0.21, 0.29], look: [72, 0] },
  letter: { kind: "letter", hold: "read", size: [0.2, 0.282], look: [72, 0] },
  "letter@back": { kind: "letter", state: "back", hold: "read", size: [0.2, 0.282], look: [72, 0] },
  "letter@envelope": { kind: "letter", state: "envelope", hold: "phone", size: [0.23, 0.14], look: [70, 0] },
  drawing: { kind: "drawing", state: "wall", hold: "read", size: [0.1, 0.19], look: [2, 0] },
  note: { kind: "note", hold: "read", size: [0.148, 0.205], look: [72, 0] },
  "note@draw": { kind: "note", state: "draw", hold: "read", size: [0.148, 0.205], look: [72, 0] },
  clipboard: { kind: "clipboard", state: "blank", hold: "read", size: [0.23, 0.33], look: [72, 0] },
  boots: { kind: "boots", state: "old", hold: "out", size: [0.34, 0.24], look: [32, 34], mid: [0, 0.045, 0] },
  "boots@tape": { kind: "boots", state: "tape", hold: "out", size: [0.34, 0.24], look: [32, 34], mid: [0, 0.045, 0] },
  "boots@new": { kind: "boots", state: "new", hold: "out", size: [0.34, 0.24], look: [32, 34], mid: [0, 0.045, 0] },
  boot: { kind: "boot", hold: "out", size: [0.27, 0.32], look: [44, -12], mid: [-0.115, 0.08, 0.02] },
  box: { kind: "box", hold: "carry", size: [0.4, 0.36], look: [46, 22], mid: [0, 0.09, -0.02], span: 0.168 },
  "box@shut": { kind: "box", state: "shut", hold: "carry", size: [0.38, 0.3], look: [40, 26], mid: [0, 0.06, 0], span: 0.168 },
  "bag@shut": { kind: "boot-bag", state: "shut", hold: "side", size: [0.46, 0.4], look: [40, 12], mid: [0, 0.09, 0] },
  bag: { kind: "boot-bag", hold: "side", size: [0.46, 0.4], look: [56, 12], mid: [0, 0.09, -0.04] },
  "bag@freezer": { kind: "freezer-bag", state: "peg", hold: "phone", size: [0.2, 0.26], look: [2, 0] },
  trainers: { kind: "trainers", hold: "out", size: [0.44, 0.38], look: [34, 20], mid: [0, 0.12, -0.02] },
  shirt: { kind: "shirt9", state: "give", hold: "out", size: [0.6, 0.84], look: [4, 0], mid: [0, -0.36, 0] },
  "shirt@foot": { kind: "training-top", hold: "out", size: [0.62, 0.82], look: [3, 0], mid: [0, -0.36, 0.05] },
  coat: { kind: "coat", hold: "side", size: [0.72, 0.62], look: [16, 24], mid: [0, -0.18, 0] },
  chips: { kind: "chips", hold: "cup", size: [0.18, 0.24], look: [30, 20], mid: [0, 0.1, 0] },
  "chips@half": { kind: "chips", state: "half", hold: "cup", size: [0.18, 0.2], look: [42, 20], mid: [0, 0.085, 0] },
  "chips@open": { kind: "chips", state: "open", hold: "carry", size: [0.36, 0.32], look: [48, 14], mid: [0, 0.02, 0], span: 0.17 },
  flask: { kind: "flask", hold: "cup", size: [0.16, 0.34], look: [14, 24], mid: [0, 0.146, 0] },
  cup: { kind: "cup", hold: "cup", size: [0.13, 0.15], look: [28, 24], mid: [0.008, 0.055, 0] },
  mug: { kind: "mug", state: "tea", hold: "cup", size: [0.15, 0.17], look: [28, 24], mid: [0.01, 0.07, 0] },
  "mug@foot": { kind: "mug", state: "foot", hold: "cup", size: [0.15, 0.17], look: [16, 14], mid: [0.01, 0.055, 0] },
  "mug@sponge": { kind: "mug", state: "sponge", hold: "cup", size: [0.17, 0.22], look: [18, 14], mid: [0.01, 0.07, 0] },
  "bag@city": { kind: "boot-bag", state: "city19", hold: "side", size: [0.46, 0.36], look: [24, 14], mid: [0, 0.1, 0] },
  "paper@ellis": { kind: "contract2", state: "ellis", hold: "read", size: [0.148, 0.205], look: [72, 0] },
  sausage: { kind: "mixed-grill", state: "fork", hold: "cup", size: [0.12, 0.24], look: [10, 10], mid: [0, 0.11, 0] },
  beermat: { kind: "beer-mat", hold: "phone", size: [0.12, 0.12], look: [60, 12] },
  "beermat@four": { kind: "beer-mat", state: "four", hold: "phone", size: [0.08, 0.08], look: [60, 12] },
  "phone@marv": { kind: "phone", state: "chat", label: "Marv|did u see it", hold: "phone", size: [0.078, 0.156], look: [74, 0] },
  "phone@howmuch": { kind: "phone", state: "result", label: "The Feathers|5|The Red Lion|1|Cass|how much", hold: "phone", size: [0.078, 0.156], look: [74, 0] },
  grill: { kind: "mixed-grill", hold: "carry", size: [0.38, 0.32], look: [48, 0], mid: [0, 0.03, 0], span: 0.135 },
  orange: { kind: "orange", hold: "cup", size: [0.12, 0.12], look: [42, 12], mid: [0, 0.03, 0] },
  phone: { kind: "phone", state: "dark", hold: "phone", size: [0.078, 0.156], look: [74, 0] },
  /** The house phone, to his ear. */
  handset: { kind: "phone", state: "handset", hold: "ear", size: [0.09, 0.24], look: [60, 0] },
  "phone@call": { kind: "phone", state: "call", label: "Cass", hold: "phone", size: [0.078, 0.156], look: [74, 0] },
  "phone@chat": { kind: "phone", state: "chat", label: "Cass|feb. dont forget", hold: "phone", size: [0.078, 0.156], look: [74, 0] },
  "phone@video": { kind: "phone", state: "video", hold: "phone", size: [0.078, 0.156], look: [74, 0] },
  "phone@result": { kind: "phone", state: "result", hold: "phone", size: [0.078, 0.156], look: [74, 0] },
  "phone@photo": { kind: "phone", state: "photo", hold: "phone", size: [0.078, 0.156], look: [74, 0] },
  "phone@bag": { kind: "freezer-bag", hold: "phone", size: [0.18, 0.22], look: [66, 0] },
  stapler: { kind: "stapler", hold: "cup", size: [0.2, 0.12], look: [24, 52], mid: [0, 0.025, 0] },
  /** In a hand it is the open tin (one lozenge is lost in a fist); "lozenge@one" is the one by itself. */
  lozenge: { kind: "lozenges", hold: "cup", size: [0.14, 0.13], look: [30, 10], mid: [0, 0.032, -0.01] },
  "lozenge@one": { kind: "lozenges", state: "one", hold: "cup", size: [0.06, 0.06], look: [30, 20] },
  lozenges: { kind: "lozenges", hold: "cup", size: [0.14, 0.13], look: [30, 10], mid: [0, 0.032, -0.01] },
  scissors: { kind: "scissors", hold: "cup", size: [0.13, 0.22], look: [66, 20] },
  sponge: { kind: "sponge", hold: "cup", size: [0.24, 0.16], look: [30, 24], mid: [0, 0.04, 0] },
  bucket: { kind: "bucket", hold: "side", size: [0.36, 0.42], look: [30, 16], mid: [0, 0.15, 0] },
  hose: { kind: "hose", hold: "out", size: [0.5, 0.4], look: [44, 18], mid: [0, 0.05, 0] },
  pen: { kind: "pen", state: "biro", hold: "out", size: [0.18, 0.18], look: [52, 40], mid: [0, 0.005, 0.09] },
  "pen@good": { kind: "pen", hold: "out", size: [0.18, 0.18], look: [30, 60] },
  scarf: { kind: "scarf", state: "folded", hold: "cup", size: [0.36, 0.24], look: [38, 20], mid: [0.01, 0.035, 0] },
  pillow: { kind: "pillow", hold: "carry", size: [0.74, 0.5], look: [34, 24], mid: [0, 0.07, 0], span: 0.3 },
  remote: { kind: "remote", hold: "phone", size: [0.06, 0.18], look: [66, 18] },
  pass: { kind: "pass", hold: "phone", size: [0.2, 0.25], look: [70, 0], mid: [0.01, 0, -0.045] },
  ball: { kind: "ball", state: "muddy", hold: "carry", size: [0.26, 0.26], look: [20, 20], span: 0.11 },
};

/** A prop for a word of the script. `where`: the scene or the case ("video", "door"); `label`: a phone's words. */
export function storyProp(word: string, o: { id?: string; where?: string; label?: string; at?: PropSpec["at"]; yaw?: number } = {}): PropSpec | null {
  const t = (o.where && STORY_PROPS[`${word}@${o.where}`]) || STORY_PROPS[word];
  if (!t) return null;
  return { id: o.id ?? word, kind: t.kind, ...(t.state ? { state: t.state } : {}), ...(o.label ?? t.label ? { label: o.label ?? t.label } : {}), ...(o.at !== undefined ? { at: o.at } : {}), ...(o.yaw !== undefined ? { yaw: o.yaw } : {}) };
}

/**
 * A camera close enough to read it: the thing at `at` (its turn in degrees), the whole of it in the clear band of a
 * phone (the top fifth is the bubble's, the bottom third the answers'), or in the middle of a wide screen.
 */
export function closeShot(word: string, where: Vec3, yaw = 0, o: { where?: string; aspect?: number; lens?: number; tight?: number } = {}): { pos: Vec3; look: Vec3; lens: number } {
  const t = (o.where && STORY_PROPS[`${word}@${o.where}`]) || STORY_PROPS[word] || STORY_PROPS.teamsheet;
  const lens = o.lens ?? 50, asp = o.aspect ?? 390 / 844, tight = o.tight ?? 1;
  const [w, h] = t.size, el = (t.look[0] * Math.PI) / 180, az = ((yaw + t.look[1]) * Math.PI) / 180;
  const M = t.mid ?? [0, 0, 0], yr = (yaw * Math.PI) / 180, at: Vec3 = [where[0] + M[0] * Math.cos(yr) + M[2] * Math.sin(yr), where[1] + M[1], where[2] - M[0] * Math.sin(yr) + M[2] * Math.cos(yr)];
  // how far: the width inside 84% of the screen's, and the height inside 46% of a phone's (72% of a wide screen's)
  const half = 12 / lens; // the frame's short side at one metre, half of it
  const tanX = asp < 1 ? half : half * asp, tanY = asp < 1 ? half / asp : half;
  const d = Math.max(w / 2 / (0.84 * tanX), h / 2 / ((asp < 1 ? 0.46 : 0.74) * tanY)) / tight;
  const dir: Vec3 = [Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)];
  // on a phone the clear band's middle is a little above the screen's: aim under the thing
  const up: Vec3 = [-Math.sin(az) * Math.sin(el), Math.cos(el), -Math.cos(az) * Math.sin(el)], sink = asp < 1 ? 0.13 * tanY * d : 0;
  const look: Vec3 = [at[0] - up[0] * sink, at[1] - up[1] * sink, at[2] - up[2] * sink];
  return { pos: [look[0] + dir[0] * d, look[1] + dir[1] * d, look[2] + dir[2] * d], look, lens };
}
/** The word's own hold, as tracks (`where`: its scene or case, as in storyProp). */
export const holdWord = (actor: string, prop: string, word: string, at: number, dur: number, o: { where?: string } & NonNullable<Parameters<typeof holdTracks>[5]> = {}): Track[] => { const t = (o.where && STORY_PROPS[`${word}@${o.where}`]) || STORY_PROPS[word]; return t ? holdTracks(actor, prop, t.hold, at, dur, { span: spanOf(t), ...o }) : []; };
/** Half the way between his hands: a paper's is half its width. */
export const spanOf = (t: { hold: HoldHow; span?: number; size: [number, number] }) => t.span ?? (t.hold === "read" || t.hold === "wide" ? t.size[0] / 2 : undefined);
/** The same as a camera track. */
export const closeTrack = (word: string, at: Vec3, yaw: number, t: number, dur: number, o: Parameters<typeof closeShot>[3] = {}): CameraTrack => { const s = closeShot(word, at, yaw, o); return { type: "camera", at: t, dur, shot: { preset: "wide", subject: { point: s.look }, fixed: { pos: s.pos, look: s.look, lens: s.lens } } }; };

/**
 * Somebody holding it, as tracks: the prop into his hand, his arm (or both) to a place that has been looked at, his
 * fingers round it. `seated`: he is on a chair (his shoulders about 0.88 m up; standing about 1.4). `hand`: which.
 */
export function holdTracks(actor: string, prop: string, how: HoldHow, at: number, dur: number, o: { seated?: boolean; hand?: "L" | "R"; blend?: number; /** "carry": half the way between his hands. */ span?: number } = {}): Track[] {
  const H = o.hand ?? "R", other = H === "R" ? "L" : "R", y0 = o.seated ? 0.86 : 1.4, b = o.blend ?? 0.35;
  const reach = (hand: "L" | "R", local: Vec3, along: Vec3, palm: Vec3, grip: string, pole?: Vec3): Track => ({ type: "reach", actor, hand, at, dur, target: { actor, local }, along, palm, grip: grip as never, toolGrip: true, blendIn: b, blendOut: b, pole: pole ?? [hand === "R" ? -0.7 : 0.7, -0.7, -0.1] });
  const take: Track = { type: "prop", prop, action: "attach", actor, hand: H, at, dur: Math.max(0.12, b * 0.6) } as Track;
  const m = (v: Vec3): Vec3 => [v[0] * (H === "R" ? 1 : -1), v[1], v[2]];
  switch (how) {
    case "read": { const w = (o.span ?? 0.105) - 0.027; return [take, reach(H, m([-w, y0 - 0.2, 0.3]), m([0.97, 0.13, 0.14]), m([0.04, 0.5, -0.86]), "open"), reach(other, m([w, y0 - 0.2, 0.3]), m([-0.97, 0.13, 0.14]), m([-0.04, 0.5, -0.86]), "open")]; }
    case "phone": return [take, reach(H, m([-0.07, y0 - 0.13, 0.27]), m([0.55, 0.62, 0.35]), m([0.25, 0.42, -0.87]), "open")];
    case "cup": return [take, reach(H, m([-0.13, y0 - 0.25, 0.27]), m([0.45, 0.05, 0.9]), m([0.88, 0, -0.45]), "grip")];
    case "out": return [take, reach(H, m([-0.14, y0 - 0.16, 0.46]), m([0.35, 0.05, 0.94]), m([0.93, -0.1, -0.35]), "grip")];
    case "side": return [take, reach(H, m([-0.27, y0 - 0.66, 0.06]), m([0, -0.96, 0.28]), m([1, 0, 0]), "fist", m([-0.4, 0, -1]))];
    case "carry": { const w = (o.span ?? 0.15) - 0.012, y = y0 - (o.seated ? 0.24 : 0.34); return [take, reach(H, m([-w, y, 0.33]), m([0.1, -0.1, 1]), m([1, 0.1, 0]), "flat"), reach(other, m([w, y, 0.33]), m([-0.1, -0.1, 1]), m([-1, 0.1, 0]), "flat")]; }
    case "wide": { const w = (o.span ?? 0.28) - 0.027; return [take, reach(H, m([-w, y0 - 0.17, 0.34]), m([0.98, 0.1, 0.12]), m([0.04, 0.42, -0.9]), "open"), reach(other, m([w, y0 - 0.17, 0.34]), m([-0.98, 0.1, 0.12]), m([-0.04, 0.42, -0.9]), "open")]; }
    case "ear": return [take, reach(H, m([-0.115, y0 + 0.17, 0.1]), m([0.12, 0.8, 0.58]), m([0.98, 0.05, -0.18]), "grip", m([-0.8, -0.6, 0.25]))];
    case "under": return [take, reach(H, m([-0.2, y0 - 0.42, 0.16]), m([0.25, -0.25, 0.93]), m([0.95, 0.1, -0.25]), "open", m([-0.5, 0, -1]))];
  }
}
