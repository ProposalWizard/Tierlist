// Shared bits for the moment generator: maths, the clip database (every clip's joints measured on the real body by
// film-moves.mjs --measure), team shapes from data/managers.json, squads, kits and likeness.
import fs from "node:fs";
import path from "node:path";

export const HERE = path.dirname(new URL(import.meta.url).pathname);
export const UCL = path.join(HERE, "../..");
export const CACHE = process.env.MOVES_CACHE || "/home/user/Tierlist/.recordings/ucl-imperialism/moves-cache";
// Another war's team data (PL Past & Present): IMP_DATA = its data folder (managers, squads, likeness). Unset = UCL.
const DATA = process.env.IMP_DATA || path.join(UCL, "data");
export const CX = 34, LEN = 105, GOAL_W = 7.32, BAR = 2.44, BALL_R = 0.11, G = 9.81;

// ── maths ──
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smoothstep = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
export const V = (x, y) => ({ x, y });
export const add = (a, b) => V(a.x + b.x, a.y + b.y);
export const sub = (a, b) => V(a.x - b.x, a.y - b.y);
export const mul = (a, k) => V(a.x * k, a.y * k);
export const len = (a) => Math.hypot(a.x, a.y);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const norm = (a) => { const l = len(a) || 1; return V(a.x / l, a.y / l); };
export const perp = (a) => V(-a.y, a.x);
export const ang = (a) => Math.atan2(a.y, a.x);
export const dirOf = (t) => V(Math.cos(t), Math.sin(t));
export const wrap = (d) => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
export const onPitch = (p, m = 0.6) => V(clamp(p.x, m, 68 - m), clamp(p.y, m, LEN - m));
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  let a = h >>> 0 || 1;
  const r = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.pick = (xs) => xs[Math.floor(r() * xs.length) % xs.length];
  r.range = (a, b) => a + (b - a) * r();
  r.sign = () => (r() < 0.5 ? -1 : 1);
  return r;
}
/** A man facing `facing` (pitch angle): his local (x = his left… measured frame, y = forward) to pitch metres. */
export function toWorld(local, facing, mirror = false) {
  const a = facing - Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
  const lx = mirror ? -local[0] : local[0], ly = local[1];
  return V(lx * c - ly * s, lx * s + ly * c);
}

// ── the clip database ──
let DB = null;
export const J = {};
export function clipdb() {
  if (DB) return DB;
  DB = JSON.parse(fs.readFileSync(path.join(CACHE, "clipdb.json"), "utf8"));
  DB.joints.forEach((n, i) => (J[n] = i));
  return DB;
}
export const has = (clip) => !!clipdb().clips[clip];
export const dur = (clip) => clipdb().clips[clip]?.d ?? 1;
/** Every joint of a clip at clip time t (local frame: x his left, y forward, z up; root at 0, facing +y). */
export function jointsAt(clip, t, loop = false) {
  const c = clipdb().clips[clip] ?? clipdb().clips.idle;
  const n = c.joints.length;
  let f = t * 30;
  if (loop) { f = ((f % (n - 1)) + (n - 1)) % (n - 1); } else f = clamp(f, 0, n - 1);
  const i = Math.min(n - 2, Math.floor(f)), k = f - i;
  return c.joints[i].map((p, j) => [lerp(p[0], c.joints[i + 1][j][0], k), lerp(p[1], c.joints[i + 1][j][1], k), lerp(p[2], c.joints[i + 1][j][2], k)]);
}
export const footPt = (js, side) => { const f = js[J[side === "L" ? "LeftFoot" : "RightFoot"]], t = js[J[side === "L" ? "LeftToeBase" : "RightToeBase"]]; return [f[0] * 0.45 + t[0] * 0.55, f[1] * 0.45 + t[1] * 0.55, f[2] * 0.45 + t[2] * 0.55]; };
export const headPt = (js) => { const h = js[J.Head], s = js[J.Spine02]; const u = [h[0] - s[0], h[1] - s[1], h[2] - s[2]]; const l = Math.hypot(...u) || 1; return [h[0] + (u[0] / l) * 0.12 + 0, h[1] + (u[1] / l) * 0.12, h[2] + (u[2] / l) * 0.12]; };
export const handsPt = (js) => { const a = js[J.LeftHand], b = js[J.RightHand]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; };

/** The measured moments (public/star/anims3d/mocap.glb + football.glb extras; the extra keyed clips: clips/build_clips.py). */
export const INFO = {
  kick_r: { c: 1.367, part: "R" }, kick_l: { c: 1.367, part: "L" }, shot_low: { c: 1.525, part: "R" }, shot_r: { c: 0.417, part: "R" },
  chip: { c: 0.833, part: "R" }, pass_lofted: { c: 0.717, part: "R" }, pass_inside: { c: 0.442, part: "R" }, volley: { c: 0.542, part: "R" },
  first_touch: { c: 0.508, part: "R" }, header_stand: { c: 0.7, part: "head" }, header_diving: { c: 0.4, part: "head" },
  high_claim: { c: 0.67, part: "hands" }, catch_chest: { c: 0.55, part: "hands" }, chest_control: { c: 0.45, part: "chest" },
  thigh_control: { c: 0.36, part: "R" }, sliding_tackle: { c: 0.62, part: "R" }, poke_tackle: { c: 0.36, part: "R" },
  dive_left: { c: 0.44, part: "hands", launch: 0.16, land: 0.66 }, dive_right: { c: 0.44, part: "hands", launch: 0.16, land: 0.66 },
  dive_left_low: { c: 0.4, part: "hands", launch: 0.16, land: 0.56 }, dive_right_low: { c: 0.4, part: "hands", launch: 0.16, land: 0.56 },
  dive_left_high: { c: 0.48, part: "hands", launch: 0.16, land: 0.8 }, dive_right_high: { c: 0.48, part: "hands", launch: 0.16, land: 0.8 },
  bicycle_kick: { c: 0.56, part: "R" }, throw_out: { c: 0.48, part: "hands" },
};
/** Where the clip meets the ball at its contact (local), and which way that part is moving then (local unit xy). */
export function contactOf(clip, mirror = false) {
  const inf = INFO[clip];
  const at = (t) => {
    const js = jointsAt(clip, t);
    // a dive: the leading hand (the one stretched furthest out), which is the one that meets the ball
    // (a high dive: the top hand; a low one: the lower; else the one furthest out from his hips)
    const lead = () => { const h = js[J.Hips], a = js[J.LeftHand], b = js[J.RightHand]; if (/_high$/.test(clip)) return a[2] > b[2] ? a : b; if (/_low$/.test(clip)) return a[2] < b[2] ? a : b; const da = Math.hypot(a[0] - h[0], a[1] - h[1], a[2] - h[2]), db = Math.hypot(b[0] - h[0], b[1] - h[1], b[2] - h[2]); return da > db ? a : b; };
    const p = inf.part === "head" ? headPt(js) : inf.part === "hands" ? (/^dive_/.test(clip) ? lead() : handsPt(js)) : inf.part === "chest" ? js[J.Spine02] : footPt(js, inf.part);
    return p;
  };
  const p = at(inf.c), a = at(inf.c - 1 / 30), b = at(inf.c + 1 / 30);
  let d = V(b[0] - a[0], b[1] - a[1]);
  if (len(d) < 1e-3) d = V(0, 1);
  d = norm(d);
  return { p: mirror ? [-p[0], p[1], p[2]] : p, dir: mirror ? V(-d.x, d.y) : d, t: inf.c };
}

// ── locomotion ──
// ground speed of each loop at timeScale 1 (the GLB's measured speed; look H widens the body 1.1 along the ground)
export const LOOP = { idle: 0, ready_shuffle: 0, walk: 1.05 * 1.1, jog: 2.88 * 1.1, run: 3.354 * 1.1, sprint: 6.364 * 1.1, dribble_run: 2.68 * 1.1, slump_walk: 0.986 * 1.1, celebrate_safe: 2.88 * 1.1, walk_relaxed: 0.938 * 1.1 };
export const GAITS = [["idle", 0], ["walk", 1.2], ["jog", 3.0], ["run", 4.4], ["sprint", 6.2]];

// ── teams ──
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8"));
export const managers = () => read("managers.json");
export const squads = () => { const s = read("squads.json"); try { Object.assign(s, read("extra_squads.json")); } catch { /* none */ } return s; };
export function likeness() {
  try { return JSON.parse(fs.readFileSync(path.join(DATA, "likeness.json"), "utf8")); } catch { return {}; }
}

/** Slots per shape: [label, lateral l (+1 = the team's own left), depth d (0 back line … 1 front)]. */
export const SHAPES = {
  "4-3-3": [["LB", 0.82, 0.03], ["LCB", 0.28, 0], ["RCB", -0.28, 0], ["RB", -0.82, 0.03], ["LCM", 0.46, 0.45], ["CM", 0, 0.36], ["RCM", -0.46, 0.45], ["LW", 0.82, 0.9], ["ST", 0, 1], ["RW", -0.82, 0.9]],
  "4-2-3-1": [["LB", 0.82, 0.03], ["LCB", 0.28, 0], ["RCB", -0.28, 0], ["RB", -0.82, 0.03], ["LDM", 0.26, 0.32], ["RDM", -0.26, 0.32], ["LAM", 0.8, 0.72], ["CAM", 0, 0.66], ["RAM", -0.8, 0.72], ["ST", 0, 1]],
  "3-4-2-1": [["LCB", 0.5, 0], ["CB", 0, -0.02], ["RCB", -0.5, 0], ["LWB", 0.88, 0.42], ["LCM", 0.24, 0.38], ["RCM", -0.24, 0.38], ["RWB", -0.88, 0.42], ["LF", 0.34, 0.8], ["RF", -0.34, 0.8], ["ST", 0, 1]],
  "3-5-2": [["LCB", 0.5, 0], ["CB", 0, -0.02], ["RCB", -0.5, 0], ["LWB", 0.88, 0.45], ["LCM", 0.42, 0.42], ["CM", 0, 0.34], ["RCM", -0.42, 0.42], ["RWB", -0.88, 0.45], ["LST", 0.22, 1], ["RST", -0.22, 1]],
  "4-4-2": [["LB", 0.82, 0.03], ["LCB", 0.28, 0], ["RCB", -0.28, 0], ["RB", -0.82, 0.03], ["LM", 0.84, 0.52], ["LCM", 0.28, 0.45], ["RCM", -0.28, 0.45], ["RM", -0.84, 0.52], ["LST", 0.22, 1], ["RST", -0.22, 1]],
  "4-1-4-1": [["LB", 0.82, 0.03], ["LCB", 0.28, 0], ["RCB", -0.28, 0], ["RB", -0.82, 0.03], ["DM", 0, 0.28], ["LM", 0.84, 0.6], ["LCM", 0.3, 0.55], ["RCM", -0.3, 0.55], ["RM", -0.84, 0.6], ["ST", 0, 1]],
  "5-3-2": [["LWB", 0.86, 0.08], ["LCB", 0.46, 0], ["CB", 0, -0.02], ["RCB", -0.46, 0], ["RWB", -0.86, 0.08], ["LCM", 0.42, 0.45], ["CM", 0, 0.38], ["RCM", -0.42, 0.45], ["LST", 0.22, 1], ["RST", -0.22, 1]],
  "3-4-3": [["LCB", 0.5, 0], ["CB", 0, -0.02], ["RCB", -0.5, 0], ["LM", 0.86, 0.45], ["LCM", 0.24, 0.4], ["RCM", -0.24, 0.4], ["RM", -0.86, 0.45], ["LW", 0.78, 0.92], ["ST", 0, 1], ["RW", -0.78, 0.92]],
};
const FAMILY = (s) => {
  s = String(s).toUpperCase();
  if (s === "GK") return "GK";
  if (/WB$/.test(s)) return s[0] + "WB";
  if (/^(LB|RB)$/.test(s)) return s;
  if (/CB/.test(s)) return "CB";
  if (/DM/.test(s)) return "DM";
  if (/AM/.test(s) && s.length > 2 && s !== "CAM") return s[0] + "W";
  if (/^(LW|RW|LM|RM|LF|RF)$/.test(s)) return s[0] + "W";
  if (/CAM|^AM/.test(s)) return "AM";
  if (/CM|^M$/.test(s)) return "CM";
  if (/ST|CF|^F/.test(s)) return "ST";
  return "CM";
};
const AFFINITY = { GK: { GK: 10 }, LB: { LB: 10, LWB: 8, CB: 3 }, RB: { RB: 10, RWB: 8, CB: 3 }, LWB: { LWB: 10, LB: 9, LW: 4 }, RWB: { RWB: 10, RB: 9, RW: 4 }, CB: { CB: 10, DM: 3, LB: 2, RB: 2 },
  DM: { DM: 10, CM: 7, CB: 3 }, CM: { CM: 10, DM: 7, AM: 6 }, AM: { AM: 10, CM: 6, ST: 4, LW: 3, RW: 3 }, LW: { LW: 10, RW: 7, AM: 5, ST: 4, LWB: 2 }, RW: { RW: 10, LW: 7, AM: 5, ST: 4, RWB: 2 }, ST: { ST: 10, AM: 4, LW: 3, RW: 3 } };
/** Put an XI (names with slot labels) on the shape's slots: best affinity first. Returns [{slot,l,d,name,label}] + the keeper. */
export function lineUp(shapeName, xi) {
  const shape = SHAPES[shapeName] ?? SHAPES["4-3-3"];
  const gk = xi.find((p) => FAMILY(p.slot ?? p.pos) === "GK") ?? xi[0];
  const pool = xi.filter((p) => p !== gk);
  const out = [];
  const used = new Set();
  const want = shape.map((s) => FAMILY(s[0]));
  // greedy: each slot takes the free man with the best affinity (ties: listed order)
  const order = shape.map((s, i) => i).sort((a, b) => ["ST", "CB", "GK"].indexOf(want[b]) - ["ST", "CB", "GK"].indexOf(want[a]));
  const pick = new Array(shape.length);
  for (const i of order) {
    let best = -1, bs = -1;
    pool.forEach((p, j) => { if (used.has(j)) return; const sc = AFFINITY[want[i]]?.[FAMILY(p.slot ?? p.pos)] ?? 1; if (sc > bs) { bs = sc; best = j; } });
    if (best >= 0) { used.add(best); pick[i] = pool[best]; }
  }
  shape.forEach((s, i) => out.push({ label: s[0], l: s[1], d: s[2], name: pick[i]?.name ?? `${s[0]} player`, family: want[i] }));
  return { keeper: { label: "GK", name: gk?.name ?? "Keeper" }, outfield: out };
}
/** A plausible XI from the squad list for a shape (best rating per slot), when the game did not hand one over. */
export function xiFromSquad(club, shapeName) {
  const sq = squads()[club]?.players ?? [];
  const posOf = (p) => String((p.pos ?? [])[0] ?? "CM").split(",").map((s) => FAMILY(s));
  const shape = SHAPES[shapeName] ?? SHAPES["4-3-3"];
  const used = new Set();
  const take = (fam) => {
    let best = null;
    for (const p of sq) if (!used.has(p.name) && posOf(p).some((f) => (AFFINITY[fam]?.[f] ?? 0) >= 7)) { if (!best || p.ovr > best.ovr) best = p; }
    if (!best) for (const p of sq) if (!used.has(p.name) && !posOf(p).includes("GK")) { best = p; break; }
    if (best) used.add(best.name);
    return best;
  };
  const gk = sq.filter((p) => posOf(p).includes("GK")).sort((a, b) => b.ovr - a.ovr)[0];
  if (gk) used.add(gk.name);
  const xi = [{ name: gk?.name ?? `${club} keeper`, slot: "GK" }];
  for (const s of shape) { const p = take(FAMILY(s[0])); xi.push({ name: p?.name ?? `${club} ${s[0]}`, slot: s[0] }); }
  return xi;
}

// ── looks ──
export const SKIN = { porcelain: "#f7dcc4", fair: "#eec095", light: "#d4a373", tan: "#c68642", olive: "#a9714b", brown: "#8d5524", deep: "#6b3d1f", dark: "#4a2b18" };
export const HAIR = { black: "#1b120c", dark: "#2b1b12", brown: "#5a3b22", fair: "#a67c48", blond: "#d8b36a", red: "#9a4a22", grey: "#9a9a9a", white: "#dcdcdc", bleached: "#e6d39a" };
const HEADS = ["h1", "h2", "h3", "h4", "h5", "h6"];
function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; }
/** lib/star/style3d/toon/bodies.ts toonHeadFor (the scene picks a man's head from his id): an id that gives `head`. */
export function idForHead(base, head) {
  for (let k = 0; k < 400; k++) { const id = k ? `${base}~${k}` : base; if (HEADS[fnv(`${id}#head`) % HEADS.length] === head) return id; }
  return base;
}
/** A man's look from data/likeness.json (skinTone, hair, hairColour, facialHair); missing → neutral, and noted. */
export function lookFor(club, name, missing) {
  const all = likeness();
  const lk = all[club]?.[name] ?? all[name] ?? null;
  if (!lk) { missing?.add(`${club}: ${name}`); return { skin: SKIN.tan, hair: HAIR.black, head: null, hairCut: null, known: false }; }
  const tone = String(lk.skinTone ?? lk.skin ?? "tan").toLowerCase();
  const skin = SKIN[tone] ?? (/^#/.test(tone) ? tone : SKIN.tan);
  const hc = String(lk.hairColour ?? lk.hairColor ?? "black").toLowerCase();
  const hair = HAIR[hc] ?? (/^#/.test(hc) ? hc : HAIR.black);
  const style = String(lk.hair ?? lk.hairStyle ?? "short").toLowerCase();
  const beard = String(lk.facialHair ?? lk.beard ?? "none").toLowerCase();
  // the six player heads: h1 Curls, h2 Quiff, h3 Buzz & beard, h4 Bun, h5 Fringe, h6 Crop & beard
  let head = /curl|afro|coil|twist|dread/.test(style) ? "h1" : /bald|shav|buzz/.test(style) ? "h3" : /bun|long|ponytail|man.?bun/.test(style) ? "h4"
    : /fringe|mop|bowl/.test(style) ? "h5" : /quiff|slick|pomp|swept/.test(style) ? "h2" : /beard/.test(beard) ? "h6" : "h2";
  const hairCut = {};
  if (/bald|shav/.test(style)) hairCut.scalp = 1;
  if ((head === "h3" || head === "h6") && /none|clean/.test(beard)) hairCut.beard = 1;
  if (/stubble/.test(beard)) hairCut.stubble = 1;
  if (/beard/.test(beard) && !["h3", "h6"].includes(head) && /short|crop|fade/.test(style)) head = "h6";
  // the likeness hook: the four words go to the page as they are; lib/star/people/likeness.ts (the game's shared code)
  // turns them into his head, modelled hair, beard and skin there. skin/hair/head above stay for old tracks and the 2D.
  const lookWords = { skinTone: lk.skinTone ?? lk.skin ?? tone, hairColour: lk.hairColour ?? lk.hairColor ?? hc, hairStyle: lk.hairStyle ?? lk.hair ?? style, facialHair: lk.facialHair ?? lk.beard ?? beard };
  return { skin, hair, head, hairCut: Object.keys(hairCut).length ? hairCut : null, foot: lk.foot ?? null, known: true, likeness: lookWords };
}
