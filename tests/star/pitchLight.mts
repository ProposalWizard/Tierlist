import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { matchGrade, matchLights, packSpecOf, SKY_LIGHT as SKY, skyStandIn } from "../../lib/star/style3d/real/lights";
import { playPitch } from "../../lib/star/style3d/real/playGrass";
import { TODS } from "../../lib/star/style3d/real/tod";
import type { TimeOfDay } from "../../lib/star/style3d/real/assets";
import { lookParams } from "../../lib/star/look/params";
import { gradeToneMapGlsl } from "../../lib/star/style3d/real/toneGrade";
import { MATCH_LIGHT } from "../../lib/star/style3d/toon/shader";
import type { TexturePack } from "../../lib/star/style3d/texturePack";

/**
 * THE PITCH IS LIT, AT EVERY HOUR AND IN EVERY WEATHER (25 Dec 2026). An evening match's grass from the feet of your
 * player to the box was 3 to 6 out of 255: black, with dark red patches for mud (Harry: "very gloomy and non vivid").
 *
 * This works the picture out the way the graphics card does, in numbers: the grass paint (playGrass.ts) under the sun,
 * the sky, the lamps and the stands' shade (lights.ts, the bake), then the broadcast grade with its real colour cube
 * (Medium and High) or its formula (Low). It fails when, at any hour, in any texture pack, on any quality:
 *   1. the grass near the camera, in the deepest shade there is, is under FLOOR, or is not green;
 *   2. the shade is under SHADE of the sunny grass beside it (a black half of the pitch);
 *   3. the mud is not brown (redder than a little over its green), or is a black smear;
 *   4. the same while the sky's light is still downloading, or never comes;
 *   5. a white shirt is washed out, or a player does not stand out from the grass under him.
 * `npx tsx tests/star/pitchLight.mts --table` prints every number.
 */
const FLOOR = 60, SHADE = 0.8;
type V = [number, number, number];
const TIMES: TimeOfDay[] = ["day", "golden", "night"];
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const srgb = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => lin(x / 255)) as V; };
const map = (f: (i: number) => number) => [0, 1, 2].map(f) as V;
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const step = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const luma = (c: V) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];

/** The grass picture's mean, measured from the game's own file (the sky's light: lights.ts SKY_LIGHT). */
const BLADES: V = [0.604, 0.779, 0.155];
/** The stands' bake over the playing area: the least open sky in front of the goal, out on the grass, and the bounce. */
const BAKE = { mouth: 0.62, near: 0.76, bounce: 0.25, k: { day: 0.01777, golden: 0.02159, night: 0.01721 } as Record<TimeOfDay, number> };

/** The colour cube, read from its picture (8 bit RGB, no interlace). */
function cube(tod: TimeOfDay): (c: V) => V {
  const b = readFileSync(new URL(`../../public/star/look/lut-${tod}.png`, import.meta.url)), parts: Buffer[] = [];
  for (let at = 8; at < b.length;) { const n = b.readUInt32BE(at), k = b.toString("latin1", at + 4, at + 8); if (k === "IDAT") parts.push(b.subarray(at + 8, at + 8 + n)); at += 12 + n; }
  const raw = inflateSync(Buffer.concat(parts)), W = 1024 * 3, px = new Uint8Array(W * 32);
  for (let y = 0; y < 32; y++) for (let x = 0; x < W; x++) {
    const f = raw[y * (W + 1)], v = raw[y * (W + 1) + 1 + x], a = x >= 3 ? px[y * W + x - 3] : 0, u = y ? px[(y - 1) * W + x] : 0, c = x >= 3 && y ? px[(y - 1) * W + x - 3] : 0;
    const p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c);
    px[y * W + x] = v + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f];
  }
  const at = (r: number, g: number, bl: number, i: number) => px[(g * 1024 + bl * 32 + r) * 3 + i] / 255;
  return (c) => {
    const q = c.map((x) => Math.max(0, Math.min(1, x)) * 31), l = q.map((x) => Math.min(30, Math.floor(x))), f = q.map((x, i) => x - l[i]);
    return map((i) => { let s = 0; for (let k = 0; k < 8; k++) { const o = [k & 1, (k >> 1) & 1, k >> 2]; s += o.reduce((w, on, j) => w * (on ? f[j] : 1 - f[j]), 1) * at(l[0] + o[0], l[1] + o[1], l[2] + o[2], i); } return s; });
  };
}
const CUBE = Object.fromEntries(TIMES.map((t) => [t, cube(t)])) as Record<TimeOfDay, (c: V) => V>;
/** Low's formula for the same cube, read out of the shader it really uses. */
const FORMULA = (() => { const t = gradeToneMapGlsl(), s = t.slice(t.indexOf("HG_LUT[")), rows = Array.from(s.slice(s.indexOf("=")).matchAll(/vec3\((-?[\d.]+), (-?[\d.]+), (-?[\d.]+)\)/g)).slice(0, 30).map((m) => [+m[1], +m[2], +m[3]] as V);
  return (tod: TimeOfDay) => (c: V) => { const [r, g, b] = c.map((x) => Math.max(0, Math.min(1, x))), k = [1, r, g, b, r * r, g * g, b * b, r * g, r * b, g * b], at = TIMES.indexOf(tod) * 10; return map((i) => k.reduce((s, x, j) => s + x * rows[at + j][i], 0)); }; })();

const aces = (x: number) => Math.max(0, Math.min(1, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));
/** post.ts FINAL (or toneGrade.ts on Low); `kit`: a match man's shirt, spared most of the grade. */
function screen(c: V, tod: TimeOfDay, pack: TexturePack, low: boolean, kit = 0): V {
  const g = matchGrade({ tod, look: TODS[tod], p: lookParams(tod), pack: low ? "real" : pack, play: true }), ex = matchGrade({ tod, look: TODS[tod], p: lookParams(tod), pack, play: true }).exposure;
  const x = c.map((v) => v * ex) as V, m = Math.max(...x), sk = kit * 0.75;
  let s = map((i) => srgb(mix(aces(x[i]), x[i] * (aces(m) / Math.max(m, 1e-5)), kit * 0.6)));
  s = map((i) => s[i] * mix(g.tint[i], 1, sk) + g.lift[i] * (1 - sk));
  const cv = Math.max(0, Math.min(1, g.contrast - 1)) * 2 * (1 - sk); s = map((i) => mix(s[i], s[i] * s[i] * (3 - 2 * s[i]), cv));
  const w = step(0.15, 0.75, luma(s)); s = map((i) => s[i] * mix(mix([0.97, 1, 1.04][i], [1.03, 1, 0.97][i], w), 1, sk));
  const l = luma(s), sat = mix(g.sat, 1, kit * 0.8); s = map((i) => mix(l, s[i], sat));
  const lut = (low ? FORMULA(tod) : CUBE[tod])(s); s = map((i) => mix(s[i], lut[i], g.lutAmt * (1 - sk)));
  return map((i) => 255 * Math.max(0, Math.min(1, s[i])));
}

const before = process.argv.includes("--before");
/** The ground's light: the sun (and the lamps), the stands' shade over it, the sky, the bounce, the rim. */
function light(tod: TimeOfDay, pack: TexturePack, low: boolean, shaded: boolean, sky: number, noSky = false) {
  const look = TODS[tod], p = lookParams(tod), spec = packSpecOf(pack), L = matchLights({ tod, look, p, pack, play: true, low }), b = L.bake ?? { ao: 0, shade: 0, bounce: 0, shadePow: 1 };
  const up = look.sunDir[1] / Math.hypot(...look.sunDir), sunC = hex(spec?.sunColor ?? look.sunColor), lamp = hex("#dfe8ff"), hs = hex(look.hemi.sky), rim = hex("#fff6ea");
  // until 25 Dec 2026 the stands also threw their live shadow over the pitch, on top of the baked one
  const live = before && shaded && !low ? 1 - L.cast : 1, bake = shaded ? 1 - b.shade : 1;
  const direct = map((i) => ((sunC[i] * L.sun * up * live + (look.floods ? 3 * lamp[i] * L.sun * up * live : 0)) * bake + rim[i] * (look.floods ? 0.6 : 0.45) * p.rim * 0.23 * bake) / Math.PI);
  const fill = noSky ? skyStandIn(tod, L.env, look.hemi.sky) : 0;
  const ind = map((i) => ((noSky ? 0 : SKY[tod][i] * L.env) + (hs[i] * (L.hemi + fill)) / Math.PI) * mix(1, sky, b.ao) + (sunC[i] * L.sun * b.bounce * BAKE.k[tod] * BAKE.bounce) / Math.PI);
  return { E: map((i) => direct[i] + ind[i]), pitch: playPitch(tod, L.pitch) };
}
/** One spot of grass (a band, 0 dark or 1 light) or mud, as the playing camera sees it near your player or by the goal. */
function ground(tod: TimeOfDay, pack: TexturePack, low: boolean, what: 0 | 1 | "mud", shaded: boolean, near = true, noSky = false): V {
  const { E, pitch } = light(tod, pack, low, shaded, what === "mud" ? BAKE.mouth : BAKE.near, noSky), t = pitch.turf as any, g = t.ground;
  const k = pitch.blades ?? 1, det = map((i) => { const d = Math.max(0, BLADES[i] + (BLADES[i] - 1) * (k - 1)); return mix(1, near ? d : [0.76, 0.86, 0.45][i], 0.85); });
  // (a dark band looked along, in a dark patch: the worst grass there is, measured on real pictures)
  const low2 = g && what === 0 ? (1 - g.lay * 0.5 - g.cross * 0.2) * (1 - g.patch * 0.35) : 1;
  const paint = what === "mud" ? hex(t.dirt) : map((i) => hex(pitch.grass[what])[i] * det[i] * low2);
  const pool = g ? (what === "mud" ? 1 + g.pool * 0.5 : 1 - g.edge * 0.86 + g.pool * 0.14) * (1 + g.haze * (near ? 0.35 : 0.85)) : 0.97;
  const fr = pitch.frost ? 0.08 * pitch.frost : 0, wet = g ? 1 - step(0.3, 0.9, pitch.wet) * 0.2 : 1;
  return screen(map((i) => mix(paint[i] * pool * wet, [0.62, 0.7, 0.72][i], fr) * E[i]), tod, pack, low);
}
/** A man's cloth towards the camera (toon/shader.ts, a match man's light). */
const man = (tod: TimeOfDay, pack: TexturePack, low: boolean, paint: string, shaded: boolean): V => {
  const l = MATCH_LIGHT[tod], c = hex(paint), k = (shaded ? l.sunInShade : 1);
  return screen(map((i) => Math.min(0.95, (c[i] / Math.PI) * (mix(l.ground[i], l.sky[i], 0.6) * [0.9, 0.9, 1.06][i] + l.sun[i] * k))), tod, pack, low, 1);
};

const problems: string[] = [], check = (ok: boolean, s: string) => { if (!ok) problems.push(s); };
const PACKS: TexturePack[] = ["real", "light", "bright", "soft", "broadcast", "sunset", "night", "rain", "winter", "retro"];
const f = (c: V) => c.map((x) => String(Math.round(x)).padStart(3)).join(" ");
let n = 0, least = 999, leastAt = "";
for (const pack of PACKS) for (const t of TIMES) for (const low of [false, true]) {
  const only = packSpecOf(pack)?.tod; if (only && only !== t) continue;
  n++;
  const where = `${pack}, ${t}${low ? ", Low" : ""}`;
  const sun = ground(t, pack, low, 1, false), lit = ground(t, pack, low, 1, true), dark = ground(t, pack, low, 0, true), far = ground(t, pack, low, 1, true, false), mud = ground(t, pack, low, "mud", true), shirt = man(t, pack, low, "#f2f2f2", false), shade = man(t, pack, low, "#f2f2f2", true);
  if (process.argv.includes("--table")) console.log(`${where.padEnd(24)} sun ${f(sun)} | shade ${f(lit)} | dark band ${f(dark)} | far ${f(far)} | mud ${f(mud)} | white ${f(shirt)} | in shade ${f(shade)}`);
  if (luma(dark) < least) { least = luma(dark); leastAt = where; }
  check(luma(dark) >= FLOOR, `${where}: the near pitch is ${luma(dark).toFixed(0)} of 255 bright (${f(dark)}); at least ${FLOOR}`);
  // (the Sunset pack is an orange evening on purpose: green, but only just)
  for (const c of [sun, dark]) check(c[1] > c[0] * (pack === "sunset" ? 1.05 : 1.15) && c[1] > c[2] * 1.2, `${where}: the grass is green (${f(c)})`);
  const late = ground(t, pack, low, 0, true, true, true); check(luma(late) >= FLOOR * 0.9 && late[1] > late[0], `${where}: the sky's light has not come down yet, and the near pitch is ${luma(late).toFixed(0)} (${f(late)})`);
  check(luma(far) <= luma(lit) * 1.6, `${where}: the far grass is not washed out beside the near (${f(far)} by ${f(lit)})`);
  check(luma(lit) >= luma(sun) * SHADE, `${where}: the shade is ${((100 * luma(lit)) / luma(sun)).toFixed(0)}% of the sun beside it`);
  check(mud[0] > mud[1] && mud[1] > mud[2] && mud[0] < mud[1] * (pack === "sunset" ? 2.1 : 1.6), `${where}: the mud is brown, not red (${f(mud)})`);
  check(luma(mud) >= FLOOR * 0.75, `${where}: the mud is not a black smear (${f(mud)})`);
  check(luma(shirt) <= 236, `${where}: a white shirt in the sun is not washed out (${f(shirt)})`);
check(Math.hypot(...map((i) => shade[i] - sun[i])) >= 70, `${where}: a player stands out from the grass (${f(shade)} on ${f(sun)})`);
  if (pack === "real" || pack === "rain" || pack === "night") check(luma(shade) >= luma(sun) * 1.35, `${where}: a player is brighter than the grass (${f(shade)} on ${f(sun)})`);
}
if (problems.length) { console.error(`FAIL pitchLight\n- ${problems.join("\n- ")}`); process.exit(1); }
console.log(`PASS pitchLight (${n} lights: the darkest near grass is ${least.toFixed(0)} of 255, ${leastAt})`);
