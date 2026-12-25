/**
 * TATTOOS ON THE SKIN (lib/star/people/tattoo.ts says who has what). Each person's designs are drawn once in lines on
 * one small canvas (512 × 384, kept while the same set is worn) and the body's shader lays it round the arm, the back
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

/** Each design in a square 100 across, its middle at 0, 0, its top up. Black ink; alpha is how much of it. */
const DRAW: Record<TattooDesign, (g: C2, text: string) => void> = {
  rose(g) {
    // petals from the outside in, each laid over the one before, then the bud's curl
    const petal = (x: number, y: number, rx: number, ry: number, a: number, shade: number) => {
      const p = () => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); };
      g.save(); g.globalCompositeOperation = "destination-out"; p(); g.fill(); g.restore();
      g.save(); g.globalAlpha = shade; p(); g.fill(); g.restore(); p(); g.stroke();
    };
    g.beginPath(); g.moveTo(0, 10); g.quadraticCurveTo(8, 30, -2, 49); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(3, 30); g.quadraticCurveTo(s * 20, 12, s * 36, 24); g.quadraticCurveTo(s * 20, 38, 3, 30); g.globalAlpha = 0.5; g.fill(); g.globalAlpha = 1; g.stroke(); }
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + ((k + 0.5) / 5) * TAU; petal(Math.cos(a) * 17, -16 + Math.sin(a) * 15, 17, 13, a + Math.PI / 2, 0.12); }
    for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k / 3) * TAU; petal(Math.cos(a) * 8, -17 + Math.sin(a) * 7, 12, 9, a + Math.PI / 2, 0.28); }
    petal(0, -18, 8, 7, 0, 0.5); g.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.42, q = 0.6 + i * 0.24; g.lineTo(Math.cos(a) * q, -18 + Math.sin(a) * q); } g.stroke();
  },
  swallow(g) {
    g.beginPath(); g.moveTo(-6, 10); g.quadraticCurveTo(-46, -8, -42, -40); g.quadraticCurveTo(-20, -28, 2, -8); g.quadraticCurveTo(22, -36, 46, -34); g.quadraticCurveTo(40, -6, 14, 10); g.quadraticCurveTo(6, 22, 20, 44); g.quadraticCurveTo(2, 34, -2, 24); g.quadraticCurveTo(-8, 36, -26, 42); g.quadraticCurveTo(-8, 22, -6, 10); g.closePath(); g.globalAlpha = 0.72; g.fill(); g.globalAlpha = 1; g.stroke();
  },
  bands(g) { for (const [x, w] of [[-34, 9], [-18, 3], [-9, 3], [22, 14]] as const) g.fillRect(-50, x, 100, w); for (let x = -50; x < 50; x += 10) line(g, [[x, 14], [x + 5, 6], [x + 10, 14]]); },
  waves(g) { for (let j = -2; j <= 2; j++) { g.beginPath(); for (let x = -48; x <= 48; x += 2) g.lineTo(x, j * 15 + Math.sin(x * 0.2 + j * 0.9) * 6); g.stroke(); } for (let j = -2; j < 2; j++) for (let k = -2; k <= 2; k++) { g.beginPath(); g.arc(k * 20 + (j & 1) * 8, j * 15 + 6, 5, Math.PI, 0); g.stroke(); } },
  compass(g) { ring(g, 0, 0, 44); ring(g, 0, 0, 38); ring(g, 0, 0, 12); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, r = i % 2 ? 24 : 42, w = 0.24; const P = (q: number, b: number): [number, number] => [Math.sin(b) * q, -Math.cos(b) * q]; line(g, [P(r, a), P(10, a + w * 2), P(0, 0), P(10, a - w * 2)], true); g.beginPath(); g.moveTo(...P(r, a)); g.lineTo(...P(10, a + w * 2)); g.lineTo(0, 0); g.closePath(); g.fill(); } },
  feather(g) { g.beginPath(); g.moveTo(-6, 48); g.quadraticCurveTo(-2, 0, 14, -46); g.stroke(); for (let i = 0; i < 16; i++) { const t = i / 15, x = -4 + 17 * t * t, y = 30 - 74 * t, w = 22 * Math.sin(Math.PI * (0.12 + 0.86 * t)); line(g, [[x, y], [x + w, y - 12]]); line(g, [[x, y], [x - w * 0.9, y - 8]]); } },
  crown(g) { g.beginPath(); g.moveTo(-36, 26); g.lineTo(-42, -20); g.lineTo(-20, 4); g.lineTo(0, -34); g.lineTo(20, 4); g.lineTo(42, -20); g.lineTo(36, 26); g.closePath(); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; g.stroke(); line(g, [[-36, 34], [36, 34]]); },
  stars(g) { for (const [x, y, r] of [[-22, 14, 22], [16, -16, 17], [30, 26, 10]] as const) { star(g, x, y, r); g.globalAlpha = 0.6; g.fill(); g.globalAlpha = 1; g.stroke(); } },
  number(g, text) { g.font = "700 74px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.globalAlpha = 0.45; g.fillText(text, 0, 2); g.globalAlpha = 1; g.strokeText(text, 0, 2); },
  mountains(g) { line(g, [[-48, 30], [-26, -14], [-14, 8], [6, -38], [26, 4], [34, -8], [48, 30]]); line(g, [[-32, -2], [-26, 4], [-20, -2]]); line(g, [[-5, -14], [2, -6], [8, -14], [16, -8]]); for (let i = 0; i < 9; i++) line(g, [[-44 + i * 11, 38], [-38 + i * 11, 30]]); ring(g, 32, -34, 9); },
  mumName(g, text) {
    // (her name on a ribbon, a small heart over it; the date goes under it in the story's own words)
    g.beginPath(); g.moveTo(0, -18); g.bezierCurveTo(-26, -36, -12, -52, 0, -38); g.bezierCurveTo(12, -52, 26, -36, 0, -18); g.closePath(); g.globalAlpha = 0.7; g.fill(); g.globalAlpha = 1; g.stroke();
    const n = Math.max(3, text.length); g.font = `italic 700 ${Math.min(30, 84 / n)}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 0, 6);
    g.beginPath(); g.moveTo(-36, 22); g.quadraticCurveTo(0, 34, 36, 22); g.stroke(); g.beginPath(); g.moveTo(-36, -10); g.quadraticCurveTo(-42, 8, -36, 22); g.moveTo(36, -10); g.quadraticCurveTo(42, 8, 36, 22); g.stroke();
  },
  mumFace(g) {
    // her face in a frame of hair, a kind smile … and the shading round her jaw he should never have paid for
    g.beginPath(); g.moveTo(-34, 26); g.bezierCurveTo(-52, -20, -34, -50, 0, -48); g.bezierCurveTo(34, -50, 52, -20, 34, 26); g.stroke();
    g.beginPath(); g.moveTo(-24, -22); g.bezierCurveTo(-28, 16, -16, 38, 0, 40); g.bezierCurveTo(16, 38, 28, 16, 24, -22); g.bezierCurveTo(12, -32, -8, -34, -24, -22); g.stroke();
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 11, -8, 5.5, 3, 0, 0, TAU); g.stroke(); g.beginPath(); g.arc(s * 11, -8, 1.8, 0, TAU); g.fill(); g.beginPath(); g.moveTo(s * 5, -16); g.quadraticCurveTo(s * 12, -21, s * 18, -15); g.stroke(); g.beginPath(); g.moveTo(s * 30, -30); g.bezierCurveTo(s * 42, -10, s * 28, 6, s * 38, 26); g.stroke(); }
    line(g, [[0, -6], [-3, 6], [2, 7]]);
    g.beginPath(); g.moveTo(-10, 16); g.quadraticCurveTo(0, 23, 10, 16); g.stroke();
    // the beard that is not one
    g.globalAlpha = 0.62; for (let i = 0; i < 190; i++) { const a = Math.PI * (0.02 + 0.96 * ((i * 0.61803) % 1)), q = 0.5 + 0.42 * ((i * 0.3817) % 1), x = Math.cos(a) * 23 * q, y = 9 + Math.sin(a) * 30 * q; if (Math.hypot(x / 12, (y - 18) / 5) < 1) continue; line(g, [[x, y], [x * 0.94, y + 3.4]]); } g.globalAlpha = 1;
  },
};

/** One design on the canvas: its middle, its size, its up turned (on a limb its top points at the shoulder or the knee). */
function stamp(g: C2, d: TattooDesign, x: number, y: number, size: number, turn: number, text: string, sy = 1) {
  g.save(); g.translate(x, y); g.scale(1, sy); g.rotate(turn); g.scale(size / 100, size / 100);
  g.lineWidth = Math.max(3.2, 260 / size); g.lineJoin = g.lineCap = "round"; DRAW[d](g, text); g.restore();
}

const KEEP = new Map<string, THREE.CanvasTexture>();
function sheet(T: Three, list: readonly Tattoo[]): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const key = JSON.stringify(list.map((t) => [t.place, t.design, t.text ?? ""]));
  const had = KEEP.get(key);
  if (had) return had;
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 384;
  const g = cv.getContext("2d");
  if (!g) return null;
  g.fillStyle = g.strokeStyle = "#000";
  const clip = (x: number, y: number, w: number, h: number, f: () => void) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); f(); g.restore(); };
  // (round the arm the canvas is 256 for about 28 cm, along it 512 for about 52 cm: near enough square. A design's top points at the shoulder)
  for (const t of list) {
    const tx = t.text ?? "";
    if (t.place === "forearm") clip(0, 0, 512, 256, () => (t.design === "bands" ? (() => { for (const [x, w] of [[330, 10], [348, 4], [360, 22]] as const) g.fillRect(x, 0, w, 256); })() : stamp(g, t.design, 372, 128, 118, -Math.PI / 2, tx)));
    else if (t.place === "sleeve") clip(0, 0, 512, 256, () => {
      // the whole arm: the big one, others round it, and shading and leaves between so it reads as one piece
      g.globalAlpha = 0.2; g.fillRect(40, 0, 440, 256); g.globalAlpha = 1;
      const rest = (["waves", "feather", "stars", "mountains", "swallow", "rose"] as const).filter((d) => d !== t.design);
      g.save(); g.globalAlpha = 1; for (const [d, x, y, s] of [[t.design, 372, 128, 124], [t.design, 150, 128, 120], [rest[0], 262, 70, 96], [rest[1], 262, 190, 96], [rest[2], 372, 16, 84], [rest[2], 372, 272, 84], [rest[3], 150, 16, 92], [rest[3], 150, 272, 92], [rest[4], 60, 80, 70], [rest[1], 452, 60, 60], [rest[4], 452, 200, 60]] as const) stamp(g, d, x, y, s, -Math.PI / 2, tx); g.restore();
      g.fillRect(474, 0, 5, 256); g.fillRect(483, 0, 3, 256);
    });
    else if (t.place === "neck") clip(0, 256, 128, 128, () => stamp(g, t.design, 64, 320, 104, 0, tx));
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
export function setTattoos(T: Three, p: Person3D, list: readonly Tattoo[]): void {
  const mat = p.body.material as THREE.MeshStandardMaterial, u = p.u as Record<string, { value: any }>; // eslint-disable-line @typescript-eslint/no-explicit-any
  if (!u.uFiLm1) return;
  const tex = list.length ? sheet(T, list) : null, on = !!mat.defines && mat.defines.TOON_INK !== undefined;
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
    col = mix(col, mix(vec3(0.022, 0.03, 0.038), vec3(0.004, 0.005, 0.008), deep_) + col * mix(0.1, 0.02, deep_), ink_ * tnSkin * mix(0.9, 0.95, deep_));
  }
#endif
`;
