/**
 * TATTOOS ON THE SKIN (lib/star/people/tattoo.ts says who has what). Each person's designs are drawn once in lines on
 * one canvas (1024 × 768, its places counted as 512 × 384, kept while the same set is worn) and the body's shader lays it round the arm, the back
 * of the hand, the side of the neck and the calf, only where there is bare skin (a sleeve or a sock covers it). No
 * download, no draw call, no triangle; only a man with ink pays for the one extra picture.
 *
 * The canvas: the arm along x (0 shoulder … 0.45 elbow … 1 wrist), round it down y, the outside of the arm in the middle
 * (0..512 × 0..256); below it the neck (0..128), the hand (128..256) and the calf (256..512, knee to ankle along x).
 */
import type * as THREE from "three";
import type { Person3D } from "../../people3d";
import type { Tattoo, TattooDesign } from "../../people/tattoo";

type Three = typeof THREE;
type C2 = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

const line = (g: C2, pts: readonly (readonly [number, number])[], close = false) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (close) g.closePath(); g.stroke(); };
const ring = (g: C2, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); };
const star = (g: C2, x: number, y: number, r: number, n = 5, inner = 0.42) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); };

/** A soft patch of shade (a shader's needle: no edge to it). `rub`: skin showing through instead. */
const soft = (g: C2, x: number, y: number, rx: number, ry: number, k: number, rub = false, turn = 0) => {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(rx, ry); g.globalAlpha = 1; if (rub) g.globalCompositeOperation = "destination-out";
  const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, `rgba(0,0,0,${k})`); r.addColorStop(0.55, `rgba(0,0,0,${k * 0.6})`); r.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = r; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore();
};
/** What is behind is cleared, then the shape is shaded from solid (x0, y0) to nothing (x1, y1) and lined. */
const body = (g: C2, path: () => void, x0: number, y0: number, x1: number, y1: number, k0: number, k1 = 0) => {
  g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); path(); g.fill(); g.restore();
  g.save(); const r = g.createLinearGradient(x0, y0, x1, y1); r.addColorStop(0, `rgba(0,0,0,${k0})`); r.addColorStop(1, `rgba(0,0,0,${k1})`); g.fillStyle = r; g.beginPath(); path(); g.fill(); g.restore();
  g.beginPath(); path(); g.stroke();
};
/** A leaf from (x, y), pointing along `a`: dark on one side of its vein. */
const leaf = (g: C2, x: number, y: number, a: number, l: number, w = 0.36) => {
  g.save(); g.translate(x, y); g.rotate(a);
  body(g, () => { g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -l * w, l, 0); g.quadraticCurveTo(l * 0.45, l * w, 0, 0); }, 0, l * w, 0, -l * w, 0.95, 0.15);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.92, 0); g.stroke(); g.restore();
};

/** Each design in a square 100 across, its middle at 0, 0, its top up. Black ink, solid in the shadows; alpha is how much of it. */
const DRAW: Record<TattooDesign, (g: C2, text: string) => void> = {
  rose(g) {
    g.beginPath(); g.moveTo(0, 14); g.quadraticCurveTo(9, 32, -2, 50); g.stroke();
    leaf(g, 3, 26, -0.35, 42); leaf(g, 3, 28, Math.PI + 0.4, 42); leaf(g, -20, 6, Math.PI + 0.1, 28); leaf(g, 22, 4, -0.05, 26);
    // petals from the outside in, each laid over the one before and dark where it goes under the next, then the bud
    const petal = (cx: number, cy: number, a: number, r: number, k: number) => {
      g.save(); g.translate(cx, cy); g.rotate(a);
      body(g, () => { g.moveTo(-r * 0.55, 0); g.bezierCurveTo(-r * 1.15, -r * 0.7, -r * 0.6, -r * 1.35, 0, -r * 1.12); g.bezierCurveTo(r * 0.6, -r * 1.35, r * 1.15, -r * 0.7, r * 0.55, 0); g.closePath(); }, 0, 0, 0, -r * 1.1, k, 0.04);
      g.restore();
    };
    for (let k = 0; k < 6; k++) petal(0, -14, (k / 6) * TAU + 0.3, 27, 0.95);
    for (let k = 0; k < 5; k++) petal(0, -14, (k / 5) * TAU + 0.7, 18, 0.95);
    for (let k = 0; k < 3; k++) petal(0, -13, (k / 3) * TAU + 0.2, 11, 1);
    g.beginPath(); g.arc(0, -14, 4, 0, TAU); g.fill();
  },
  swallow(g) {
    body(g, () => { g.moveTo(-6, 10); g.quadraticCurveTo(-46, -8, -44, -42); g.quadraticCurveTo(-20, -30, 2, -8); g.quadraticCurveTo(22, -38, 48, -36); g.quadraticCurveTo(42, -6, 14, 10); g.quadraticCurveTo(6, 22, 20, 46); g.quadraticCurveTo(2, 34, -2, 24); g.quadraticCurveTo(-8, 38, -28, 44); g.quadraticCurveTo(-14, 26, -6, 10); g.closePath(); }, 0, -40, 0, 30, 1, 0.55);
    g.save(); g.globalCompositeOperation = "destination-out"; g.lineWidth *= 0.7; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-38 + i * 7, -34 + i * 5); g.quadraticCurveTo(-26 + i * 5, -14 + i * 4, -8, 4); g.stroke(); g.beginPath(); g.moveTo(42 - i * 7, -30 + i * 5); g.quadraticCurveTo(30 - i * 5, -12 + i * 4, 12, 4); g.stroke(); } g.restore();
    soft(g, 3, 10, 6, 10, 0.8, true); g.beginPath(); g.arc(6, -6, 1.6, 0, TAU); g.fill();
  },
  bands(g) { g.fillRect(-50, -36, 100, 14); g.fillRect(-50, -17, 100, 4); g.fillRect(-50, 20, 100, 18); for (let x = -50; x < 50; x += 12.5) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x + 6.25, -8); g.lineTo(x + 12.5, 14); g.closePath(); g.fill(); } },
  waves(g) {
    for (let j = -2; j <= 2; j++) {
      const y = j * 19;
      body(g, () => { g.moveTo(-50, y + 14); for (let x = -50; x <= 50; x += 2) g.lineTo(x, y + Math.sin(x * 0.19 + j * 1.3) * 7); g.lineTo(50, y + 14); g.closePath(); }, 0, y + 12, 0, y - 7, 0.95, 0.1);
      for (let k = -1; k <= 1; k++) { const x = k * 33 + (j & 1) * 14; g.beginPath(); g.arc(x, y - 2, 7, Math.PI * 0.9, Math.PI * 2.3); g.stroke(); g.beginPath(); g.arc(x + 1, y - 1, 3, Math.PI, TAU + 0.4); g.stroke(); }
    }
  },
  compass(g) {
    soft(g, 0, 0, 50, 50, 0.55); ring(g, 0, 0, 46); ring(g, 0, 0, 40); for (let i = 0; i < 32; i++) { const a = (i * TAU) / 32; line(g, [[Math.cos(a) * 40, Math.sin(a) * 40], [Math.cos(a) * 46, Math.sin(a) * 46]]); }
    const pts = (from: number, r: number, w: number) => { for (let i = 0; i < 4; i++) { const a = from + (i * TAU) / 4, P = (q: number, b: number): [number, number] => [Math.sin(b) * q, -Math.cos(b) * q]; for (const s of [-1, 1]) { const q = [P(r, a), P(w, a + (s * TAU) / 8), [0, 0] as [number, number]]; g.save(); if (s < 0) g.globalCompositeOperation = "destination-out"; g.beginPath(); q.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); g.restore(); line(g, q, true); } } };
    pts(TAU / 8, 27, 9); pts(0, 45, 12);
  },
  feather(g) {
    for (let i = 0; i < 26; i++) { const t = i / 25, x = -6 + 20 * t * t, y = 32 - 74 * t, w = 24 * Math.sin(Math.PI * (0.1 + 0.86 * t)); if (i % 9 === 5) continue; g.lineWidth = 4.2; g.globalAlpha = 0.95; line(g, [[x, y], [x + w, y - 13]]); g.globalAlpha = 0.5 + 0.45 * t; line(g, [[x, y], [x - w * 0.95, y - 8]]); }
    g.globalAlpha = 1; g.save(); g.globalCompositeOperation = "destination-out"; g.lineWidth = 5; g.beginPath(); g.moveTo(-6, 34); g.quadraticCurveTo(-1, 0, 14, -44); g.stroke(); g.restore(); g.lineWidth = 2.4; g.beginPath(); g.moveTo(-8, 50); g.quadraticCurveTo(-2, 0, 14, -46); g.stroke();
  },
  crown(g) {
    body(g, () => { g.moveTo(-36, 26); g.lineTo(-44, -18); g.lineTo(-21, 4); g.lineTo(0, -36); g.lineTo(21, 4); g.lineTo(44, -18); g.lineTo(36, 26); g.closePath(); }, 0, 28, 0, -30, 1, 0.12);
    g.fillRect(-38, 32, 76, 8); for (const [x, y] of [[-44, -23], [0, -42], [44, -23]] as const) { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }
    g.save(); g.globalCompositeOperation = "destination-out"; for (const x of [-20, 0, 20]) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x + 6, 14); g.lineTo(x, 22); g.lineTo(x - 6, 14); g.closePath(); g.fill(); } g.restore();
  },
  stars(g) { for (const [x, y, r] of [[-22, 14, 26], [18, -18, 20], [32, 28, 13], [-26, -30, 9]] as const) { star(g, x, y, r); g.fill(); g.save(); g.globalCompositeOperation = "destination-out"; star(g, x, y, r * 0.55); g.fill(); g.restore(); star(g, x, y, r * 0.34); g.fill(); } },
  number(g, text) {
    g.font = "800 80px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 2);
    g.save(); g.globalCompositeOperation = "source-atop"; const r = g.createLinearGradient(0, -30, 0, 30); g.globalCompositeOperation = "destination-out"; r.addColorStop(0, "rgba(0,0,0,0.5)"); r.addColorStop(0.7, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillText(text, 0, 2); g.restore(); g.strokeText(text, 0, 2);
  },
  mountains(g) {
    soft(g, 0, 34, 52, 18, 0.7);
    for (const [x, y, w, h] of [[-24, -14, 30, 44], [28, -8, 26, 38], [4, -40, 36, 70]] as const) {
      body(g, () => { g.moveTo(x, y); g.lineTo(x + w, y + h); g.lineTo(x - w, y + h); g.closePath(); }, x, y + h, x, y, 0.35, 0);
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h); g.lineTo(x + w * 0.1, y + h); g.lineTo(x + w * 0.24, y + h * 0.62); g.lineTo(x - w * 0.04, y + h * 0.4); g.closePath(); g.fill();
    }
    for (let i = 0; i < 9; i++) { const x = -44 + i * 11, h = 13 + ((i * 7) % 5) * 2; g.beginPath(); g.moveTo(x, 40 - h); g.lineTo(x + 5, 41); g.lineTo(x - 5, 41); g.closePath(); g.fill(); }
    g.beginPath(); g.arc(34, -36, 8, 0, TAU); g.fill();
  },
  mumName(g, text) {
    // her name in heavy script on a ribbon, a heart and a rose's leaves over it (drawn long: it runs down his arm, see `sheet`)
    soft(g, 0, 4, 92, 40, 0.55);
    body(g, () => { g.moveTo(-84, -6); g.quadraticCurveTo(0, -22, 84, -6); g.lineTo(84, 26); g.quadraticCurveTo(0, 10, -84, 26); g.closePath(); }, 0, 30, 0, 6, 0.18, 0);
    for (const q of [-1, 1]) { g.beginPath(); g.moveTo(q * 84, 0); g.lineTo(q * 100, 8); g.lineTo(q * 90, 19); g.lineTo(q * 100, 34); g.lineTo(q * 76, 27); g.lineTo(q * 84, 24); g.closePath(); g.fill(); }
    const n = Math.max(3, text.length), f = Math.min(38, 178 / n); g.font = `italic 800 ${f}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 1.6; g.fillText(text, 0, 4); g.strokeText(text, 0, 4);
    g.lineWidth = 3;
    for (const q of [-1, 1]) { leaf(g, q * 14, -30, q > 0 ? -0.12 : Math.PI + 0.12, 34); leaf(g, q * 12, -24, q > 0 ? 0.24 : Math.PI - 0.24, 26); }
    body(g, () => { g.moveTo(0, -14); g.bezierCurveTo(-30, -34, -14, -54, 0, -39); g.bezierCurveTo(14, -54, 30, -34, 0, -14); }, 0, -14, 0, -48, 1, 0.45);
    leaf(g, 0, 40, 0, 22, 0.2); leaf(g, 0, 40, Math.PI, 22, 0.2);
  },
  mumFace(g) {
    // her portrait: dark hair, kind eyes, a smile, MUM on a ribbon … and a jaw the man with the needle should never have shaded
    soft(g, 0, 0, 58, 60, 0.4);
    const hair = () => { g.moveTo(-32, 30); g.bezierCurveTo(-56, -14, -40, -56, 0, -54); g.bezierCurveTo(40, -56, 56, -14, 32, 30); g.closePath(); };
    body(g, hair, 0, 30, 0, -54, 1, 0.9);
    g.save(); g.globalCompositeOperation = "destination-out"; g.lineWidth = 1.5; for (const q of [-1, 1]) for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(q * (4 + i * 2), -50 + i); g.bezierCurveTo(q * (24 + i * 4), -46 + i * 3, q * (34 + i * 2.4), -16, q * (30 + i * 2), 22); g.stroke(); } g.restore();
    body(g, () => { g.moveTo(-25, -20); g.bezierCurveTo(-30, 16, -17, 38, 0, 40); g.bezierCurveTo(17, 38, 30, 16, 25, -20); g.bezierCurveTo(14, -36, -10, -38, -25, -20); }, 24, 0, -20, 0, 0.3, 0);
    for (const q of [-1, 1]) {
      soft(g, q * 11, -12, 9, 6, 0.55);
      g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.ellipse(q * 11, -8, 6, 3.4, 0, 0, TAU); g.fill(); g.restore();
      g.lineWidth = 2.2; g.beginPath(); g.ellipse(q * 11, -8, 6, 3.4, 0, Math.PI, TAU); g.stroke(); g.beginPath(); g.arc(q * 11, -8, 2.4, 0, TAU); g.fill();
      g.lineWidth = 2.6; g.beginPath(); g.moveTo(q * 4, -16); g.quadraticCurveTo(q * 12, -21, q * 19, -15); g.stroke();
    }
    g.lineWidth = 2; line(g, [[-1, -6], [-4, 5], [1, 7], [4, 5]]);
    // the beard that is not one: a full one, moustache and all
    g.save(); g.beginPath(); g.moveTo(-26, 2); g.bezierCurveTo(-26, 20, -16, 39, 0, 41); g.bezierCurveTo(16, 39, 26, 20, 26, 2); g.bezierCurveTo(20, 14, 13, 9, 0, 9); g.bezierCurveTo(-13, 9, -20, 14, -26, 2); g.clip();
    const b = g.createLinearGradient(0, 4, 0, 40); b.addColorStop(0, "rgba(0,0,0,0.6)"); b.addColorStop(1, "rgba(0,0,0,0.95)"); g.fillStyle = b; g.fillRect(-30, 0, 60, 44);
    g.globalCompositeOperation = "destination-out"; g.lineWidth = 0.9; for (let i = 0; i < 40; i++) { const x = -24 + ((i * 0.618) % 1) * 48, y = 10 + ((i * 0.38) % 1) * 28; line(g, [[x, y], [x * 0.95, y + 4]]); } g.restore();
    g.save(); g.globalCompositeOperation = "destination-out"; g.beginPath(); g.ellipse(0, 19, 11, 4.6, 0, 0, TAU); g.fill(); g.restore();
    g.lineWidth = 2; g.beginPath(); g.moveTo(-11, 17); g.quadraticCurveTo(0, 25, 11, 17); g.stroke(); g.beginPath(); g.moveTo(-6, 22); g.quadraticCurveTo(0, 26, 6, 22); g.stroke();
    // the ribbon
    g.lineWidth = 2.6; body(g, () => { g.moveTo(-40, 46); g.quadraticCurveTo(0, 56, 40, 46); g.lineTo(40, 64); g.quadraticCurveTo(0, 74, -40, 64); g.closePath(); }, 0, 70, 0, 50, 0.2, 0);
    g.font = "800 17px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("MUM", 0, 61);
  },
};

/** One design on the canvas: its middle, its size, its up turned (on a limb its top points at the shoulder or the knee). */
function stamp(g: C2, d: TattooDesign, x: number, y: number, size: number, turn: number, text: string, sy = 1) {
  g.save(); g.translate(x, y); g.scale(1, sy); g.rotate(turn); g.scale(size / 100, size / 100);
  g.lineWidth = Math.max(2.4, 230 / size); g.lineJoin = g.lineCap = "round"; DRAW[d](g, text); g.restore();
}

const KEEP = new Map<string, THREE.CanvasTexture>();
function sheet(T: Three, list: readonly Tattoo[], size = 1): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const key = `${size}${JSON.stringify(list.map((t) => [t.place, t.design, t.text ?? ""]))}`;
  const had = KEEP.get(key);
  if (had) return had;
  const cv = document.createElement("canvas"); cv.width = 1024 * size; cv.height = 768 * size;
  const g = cv.getContext("2d");
  if (!g) return null;
  g.scale(2 * size, 2 * size);
  g.fillStyle = g.strokeStyle = "#000";
  const clip = (x: number, y: number, w: number, h: number, f: () => void) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore(); };
  // (round the arm the canvas is 256 for about 28 cm, along it 512 for about 52 cm: near enough square. A design's top points at the shoulder)
  for (const t of list) {
    const tx = t.text ?? "";
    if (t.place === "forearm") clip(0, 0, 512, 256, () => {
      if (t.design === "bands") { for (const [x, w] of [[300, 26], [334, 5], [346, 5], [392, 34], [434, 6]] as const) g.fillRect(x, 0, w, 256); for (let y = 0; y < 256; y += 16) { g.beginPath(); g.moveTo(386, y); g.lineTo(358, y + 8); g.lineTo(386, y + 16); g.closePath(); g.fill(); } return; }
      // a name reads down the arm, elbow to wrist: across it, its ends went round the back
      if (t.design === "mumName") { stamp(g, t.design, 372, 128, 116, 0, tx); return; }
      // the piece fills the forearm: shade behind it and round the sides, leaves and dots to both ends
      const face = t.design === "mumFace";
      soft(g, 372, 128, 118, 112, 0.5);
      g.lineWidth = 2.4; g.lineJoin = g.lineCap = "round";
      if (!face) for (const q of [-1, 1]) { leaf(g, 300, 128 + q * 34, Math.PI - q * 0.7, 40); leaf(g, 432, 128 + q * 34, q * 0.55, 42); }
      for (let i = 0; i < 26; i++) { const q = i % 2 ? 1 : -1, e = i < 13 ? 272 - ((i * 7) % 20) : 474 + ((i * 7) % 20); g.beginPath(); g.arc(e, 128 + q * ((i * 13) % 62), 1 + (i % 3) * 0.5, 0, TAU); g.fill(); }
      stamp(g, t.design, face ? 366 : 370, 128, face ? 136 : 142, -Math.PI / 2, tx);
    });
    else if (t.place === "sleeve") clip(0, 0, 512, 256, () => {
      // the whole arm: the big one, others round it, and solid shade between so it reads as one piece
      g.globalAlpha = 0.32; g.fillRect(40, 0, 440, 256); g.globalAlpha = 1;
      for (const [x, y] of [[90, 30], [90, 200], [210, 128], [270, 10], [270, 250], [320, 60], [320, 200], [440, 60], [440, 196], [470, 128]] as const) soft(g, x, y, 62, 54, 0.85);
      const rest = (["waves", "feather", "stars", "mountains", "swallow", "rose"] as const).filter((d) => d !== t.design);
      for (const [d, x, y, z] of [[rest[0], 262, 62, 108], [rest[1], 262, 196, 104], [rest[2], 372, 6, 84], [rest[2], 372, 262, 84], [rest[3], 150, 10, 96], [rest[3], 150, 266, 96], [rest[4], 64, 84, 78], [rest[0], 452, 60, 66], [rest[1], 456, 196, 66], [t.design, 150, 128, 132], [t.design, 372, 128, 140]] as const) stamp(g, d, x, y, z, -Math.PI / 2, tx);
      g.fillRect(474, 0, 8, 256); g.fillRect(486, 0, 4, 256);
    });
    else if (t.place === "neck") clip(0, 256, 128, 128, () => stamp(g, t.design, 64, 320, 108, 0, tx));
    else if (t.place === "hand") clip(128, 256, 128, 128, () => stamp(g, t.design, 192, 320, 92, -Math.PI / 2, tx));
    else clip(256, 256, 256, 128, () => stamp(g, t.design, 352, 320, 108, -Math.PI / 2, tx, 0.62));
  }
  const tex = new T.CanvasTexture(cv);
  tex.anisotropy = 4; tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  if (KEEP.size > 24) { const [k0, old] = Array.from(KEEP)[0]; old.dispose(); KEEP.delete(k0); }
  KEEP.set(key, tex);
  return tex;
}

/** Give this person these tattoos (an empty list takes them off). Works on a person already standing in a scene. */
export function setTattoos(T: Three, p: Person3D, list: readonly Tattoo[], size = 1): void {
  const mat = p.body.material as THREE.MeshStandardMaterial, u = p.u as Record<string, { value: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!u.uFiLm1) return;
  const tex = list.length ? sheet(T, list, size) : null, on = !!mat.defines && mat.defines.TOON_INK !== undefined;
  if (tex) {
    const side = (...of: Tattoo["place"][]) => { const t = list.find((x) => of.includes(x.place)); return t ? (t.side === "right" ? -1 : 1) : 0; };
    u.uInk = u.uInk ?? { value: null }; u.uInkSide = u.uInkSide ?? { value: null }; u.uInkLeg = u.uInkLeg ?? { value: null };
    u.uInk.value = tex;
    u.uInkSide.value = new T.Vector4(side("forearm", "sleeve"), side("neck"), side("hand"), side("calf"));
    const j = p.meta.joints as Record<string, readonly number[]>, knee = j.LeftLeg ?? [0.1, 0.48, 0], foot = j.LeftFoot ?? [0.11, 0.09, 0];
    u.uInkLeg.value = new T.Vector4(knee[1], foot[1], Math.abs(knee[0] + foot[0]) / 2, (knee[2] + foot[2]) / 2);
  }
  if (!!tex === on) return;
  mat.defines = { ...(mat.defines ?? {}) };
  if (tex) mat.defines.TOON_INK = ""; else delete mat.defines.TOON_INK;
  mat.needsUpdate = true;
}

/** The shader's side (shader.ts TOON_BODY, where the bare skin is settled): the ink sits IN the skin, a little faded. */
export const INK_HEAD = `
#ifdef TOON_INK
uniform sampler2D uInk;
uniform vec4 uInkSide;   // which arm, neck side, hand, calf (1 his left, -1 his right, 0 none)
uniform vec4 uInkLeg;    // knee y, ankle y, the leg's x, z
float inkAt(vec2 uv, vec4 box) {
  vec2 dx = dFdx(uv), dy = dFdy(uv); dx -= floor(dx + 0.5); dy -= floor(dy + 0.5);     // (round the back of the arm the picture starts again: no line there)
  float in_ = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
  vec2 q = box.xy + clamp(uv, 0.004, 0.996) * box.zw;
  return in_ * textureGrad(uInk, vec2(q.x, 1.0 - q.y), dx * box.zw, dy * box.zw).a;
}
#endif
`;
export const INK_BODY = `
#ifdef TOON_INK
  {
    float iS = r.x < 0.0 ? -1.0 : 1.0;
    vec3 iW = tL ? uWrL : uWrR, iA = normalize(iW - tE), iU = normalize(tE - tS);
    float tF = p3SegT(r, tE, iW), up_ = step(tF, 0.0);
    vec3 ax = mix(iA, iU, up_);
    // the outside of the arm (away from the body and a little forward) is the middle of the picture
    vec3 rf = vec3(iS, 0.25, 0.55); rf = normalize(rf - ax * dot(rf, ax)); vec3 sd = cross(ax, rf) * iS;
    vec3 q_ = r - (tF > 0.0 ? tE : tS);
    float ang = atan(dot(q_, sd), dot(q_, rf)) / 6.2832 + 0.5;
    float ink_ = inkAt(vec2(tF > 0.0 ? 0.45 + 0.55 * tF : 0.45 * tTu, ang), vec4(0.0, 0.0, 1.0, 0.6667)) * step(0.5, uInkSide.x * iS) * step(0.12, abs(r.x)) * step(tF, 1.0) * step(0.05, tTu) * (1.0 - head);
    // the side of the neck, under the ear
    ink_ = max(ink_, inkAt(vec2(0.5 - (r.z - uNeck.z - 0.012) / 0.085, 0.5 - (r.y - (uKit2.x + 0.062)) / 0.085), vec4(0.0, 0.6667, 0.25, 0.3333)) * step(0.5, uInkSide.y * iS) * step(0.03, abs(r.x)) * step(abs(r.x), 0.12) * smoothstep(0.25, 0.5, abs(vRestN.x)) * step(r.y, uFaceF.x - 0.005));
    // the back of the hand
    vec3 hq = r - iW; float ha = dot(hq, iA), hs = dot(hq, sd);
    ink_ = max(ink_, inkAt(vec2((ha - 0.012) / 0.075, 0.5 + hs / 0.075), vec4(0.25, 0.6667, 0.25, 0.3333)) * step(0.5, uInkSide.z * iS) * step(0.0, ha) * smoothstep(0.1, 0.4, dot(vRestN, rf)) * (1.0 - head) * step(0.12, abs(r.x)));
    // the calf (seen when he has no socks on)
    ink_ = max(ink_, inkAt(vec2((uInkLeg.x - r.y) / (uInkLeg.x - uInkLeg.y), atan(r.z - uInkLeg.w, (abs(r.x) - uInkLeg.z)) / 6.2832 + 0.5), vec4(0.5, 0.6667, 0.5, 0.3333)) * step(0.5, uInkSide.w * iS) * step(r.y, uInkLeg.x) * step(uInkLeg.y, r.y) * step(abs(r.x), 0.25));
    // healed ink: blue-black, a little of the skin through it, and near solid on deep skin, where a faint line is lost
    float deep_ = 1.0 - smoothstep(0.06, 0.24, dot(col, vec3(0.2126, 0.7152, 0.0722)));
    col = mix(col, mix(vec3(0.008, 0.012, 0.018), vec3(0.003, 0.004, 0.006), deep_) + col * mix(0.035, 0.02, deep_), ink_ * tnSkin * 0.95);
  }
#endif
`;
