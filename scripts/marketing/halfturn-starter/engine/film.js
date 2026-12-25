/*
 * THE FILM ENGINE. Plays the FILM described in my-film.js, draws any moment of it, checks it, and saves it as an mp4.
 * Everything on screen is worked out from the time alone, so a moment always looks the same. README.md explains the parts.
 * You may change this file, or add your own code to my-film.js: `onFrame` gives you the whole three.js scene.
 */
(() => {
const L = KIBLIB, T = THREE, rad = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const mix3 = (a, b, k) => [0, 1, 2].map((i) => mix(a[i], b[i], k));
const EASE = { linear: (k) => k, in: (k) => k * k, out: (k) => 1 - (1 - k) * (1 - k), inout: (k) => k * k * (3 - 2 * k) };
const BALL_R = 0.11, G = 9.81;
const K = window.KIB = { BALL_R, mix, mix3, clamp, EASE, GOAL: { halfWidth: 3.66, height: 2.44, nearZ: 0, farZ: 105, depth: 2 } };

// ── looks ──
const S = L.STYLES;
const NIGHT = { ...S.ink, id: "night", rain: false, toonSteps: 3, hemi: { sky: "#7f9cc8", ground: "#1b2a18", intensity: 0.9 }, grass: ["#2c5230", "#345d37"], apron: "#22402a", post: { ...S.ink.post, bloom: 0.35, bloomThresh: 1, halftone: 0, posterMix: 0.12, edge: 0.4, edgeWidth: 1, contrast: 1.12, sat: 0.98 } };
K.LOOKS = {
  day: { ...S.golden, id: "day", sky: { ...S.anime.sky }, sunDir: [0.5, 0.65, 0.4], sun: { color: "#fff6e8", intensity: 3 }, hemi: { sky: "#d2e4ff", ground: "#5a6a3a", intensity: 1.1 }, fog: { color: "#c9d8e4", near: 110, far: 320 }, grass: ["#3f7a3a", "#478741"], apron: "#376b33", stand: "#4b525c", roof: "#2c3138", post: { ...S.golden.post, tint: [1, 1, 1], lift: [0, 0, 0], posterMix: 0.15, edge: 0.35, bloom: 0.25 } },
  golden: { ...S.golden, post: { ...S.golden.post, posterMix: 0.2, edge: 0.35 } },
  // before the town wakes up: a low cold-pink sun, mist on the grass, dew
  dawn: { ...S.golden, id: "dawn", sky: { top: "#3c4d7c", mid: "#a88fb0", horizon: "#ffc9a0", ground: "#5b5462", sun: "#ffdcb4", sunSize: 0.008, sunGlow: 0.9, clouds: 0.5, cloud: "#e0a0a4", stars: 0 }, sunDir: [-0.5, 0.2, -0.84], sun: { color: "#ffc79a", intensity: 2.6 }, hemi: { sky: "#b9c3e6", ground: "#5a5a4a", intensity: 0.95 }, fog: { color: "#d3b6ba", near: 22, far: 170 }, mistColour: "#f0d9d6", grass: ["#4f7f4a", "#5b8d53"], apron: "#46713f", stand: "#5a5560", roof: "#3c3a46", floodOn: false, dew: 0.8, weather: { mist: 0.7 }, post: { ...S.golden.post, tint: [1.02, 0.98, 1], lift: [0.02, 0.012, 0.022], posterMix: 0.12, edge: 0.3, bloom: 0.4, sat: 0.98, exposure: 1.3 } },
  night: NIGHT,
  // floodlights and hard rain
  rain: { ...NIGHT, id: "rain", sky: { top: "#04070d", mid: "#0c1420", horizon: "#223044", ground: "#070a0e", sun: "#000000", sunSize: 0, sunGlow: 0, clouds: 0.9, cloud: "#1b2636", stars: 0 }, hemi: { sky: "#86a2ca", ground: "#141d1a", intensity: 0.8 }, fog: { color: "#1c2838", near: 16, far: 125 }, mistColour: "#5d7391", rainColour: "#c4d3e8", grass: ["#1f4029", "#264a2f"], apron: "#1a3323", weather: { rain: 1, mist: 0.18 }, post: { ...NIGHT.post, contrast: 1.16, sat: 0.92, tint: [0.94, 1, 1.1], bloom: 0.45 } },
  // indoors, with the light of the ground at the far end
  tunnel: { ...NIGHT, id: "tunnel", floodLight: 0.32, sunDir: [0.92, 0.36, 0.14], sun: { color: "#eef3ff", intensity: 2.5 }, hemi: { sky: "#c4ccd8", ground: "#34373e", intensity: 0.75 }, fog: { color: "#0c1220", near: 40, far: 190 }, post: { ...NIGHT.post, contrast: 1.18, bloom: 0.55, bloomThresh: 0.9, vignette: 0.7 } },
};

// ── a value along timed points: [[t, a, b, …], …], smooth, and it really stops where two points are the same ──
function along(keys, t) {
  const n = keys.length, d = keys[0].length - 1;
  if (t <= keys[0][0]) return keys[0].slice(1);
  if (t >= keys[n - 1][0]) return keys[n - 1].slice(1);
  let i = 0; while (t >= keys[i + 1][0]) i++;
  const A = keys[i], B = keys[i + 1], h = B[0] - A[0], u = (t - A[0]) / h, out = [];
  for (let c = 1; c <= d; c++) {
    const slope = (j) => (j < 0 || j >= n - 1 ? null : (keys[j + 1][c] - keys[j][c]) / (keys[j + 1][0] - keys[j][0]));
    const s = slope(i), tan = (a, b) => (a === null ? b : b === null ? a : a === 0 || b === 0 ? 0 : (a + b) / 2);
    const m0 = tan(slope(i - 1), s) * h, m1 = tan(s, slope(i + 1)) * h, u2 = u * u, u3 = u2 * u;
    out.push((2 * u3 - 3 * u2 + 1) * A[c] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * B[c] + (u3 - u2) * m1);
  }
  return out;
}
K.along = along;

let film, renderer, scene, camera, kit, set, ball, out, g2, clipsFile, places, light, shotNow = null, lastT = 0, nowT = 0;
const men = {}, STEP = 1 / 60;

function numberTexture(n) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d");
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 190px Arial, sans-serif"; g.fillText(String(n), 128, 138);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const bootsOf = (b) => (b && typeof b === "object" ? { slot: "boots", color: b.upper ?? "#f4f4f4", look: { upper: b.upper ?? "#f4f4f4", sole: b.sole ?? "#14161c", studs: b.studs ?? b.sole ?? "#d8dade", accent: b.accent ?? b.sole ?? "#14161c", heel: !!b.heel, flash: !!b.flash } } : { slot: "boots", color: b ?? "#f4f4f4" });
/** Put a kit, skin, hair and number on a player. Works at any time, also from onFrame. */
function dress(p, d) {
  L.dressPerson3d(T, p, { skin: d.skin ?? "#c68642", hair: d.hair ?? "#1b120c", name: d.name ?? null,
    kit: { shirt: "#f4f4f4", trim: "#14161c", ...d.kit }, number: d.number != null ? numberTexture(d.number) : null,
    accessories: [bootsOf(d.boots), ...(d.gloves ? [{ slot: "hands", color: d.gloves }] : []), ...(d.sleeves ? [{ slot: "arms", color: d.sleeves }] : []), ...(d.armband ? [{ slot: "armband", color: d.armband }] : []), ...(d.headband ? [{ slot: "head", color: d.headband }] : [])],
    suit: d.suit });
}
K.dress = dress;

/** What a clip knows about itself for this player: seconds, loop, contact, where the ball is, its own running speed. */
function info(man, name) {
  const p = man.p, a = p.actions[name]; if (!a) throw new Error(`no clip called "${name}". The list is in README.md`);
  const c = a.getClip(), i = L.scaleInfo(L.clipInfo(clipsFile, name) ?? { duration: c.duration, loop: false }, man.k);
  return { ...i, duration: c.duration, speed: L.groundSpeedOf(c) ?? i.speed };
}
K.info = (who, clip) => info(men[who], clip);
const LOOPS = new Set("idle walk jog run sprint dribble_run side_step_l side_step_r shuffle_l shuffle_r celebrate_safe slump_walk walk_confident walk_relaxed walk_formal jog_easy idle_relaxed idle_relaxed_m idle_talk seated_idle seated_talk sit_idle juggle pass stretch cone_dribble ready_shuffle talk applause".split(" "));

// ── where a player is ──
const pathOf = (tr) => tr.path ?? [[0, ...(tr.at ?? [0, 52])]];
const posAt = (tr, t) => along(pathOf(tr), t);
function turnAt(tr, t) {
  if (tr.turn !== undefined) return (Array.isArray(tr.turn) ? along(tr.turn, t)[0] : tr.turn) * rad;
  const dir = (s) => { const a = posAt(tr, s - 0.06), b = posAt(tr, s + 0.06), dx = b[0] - a[0], dz = b[1] - a[1]; return Math.hypot(dx, dz) > 0.015 ? Math.atan2(dx, dz) : null; };
  for (let s = t; s > -0.1; s -= 0.1) { const d = dir(s); if (d !== null) return d; }
  for (let s = t; s < t + 12; s += 0.1) { const d = dir(s); if (d !== null) return d; }
  return 0;
}
function gone(tr, a, b) { let d = 0, p = posAt(tr, a); for (let s = a + STEP; s <= b; s += STEP) { const q = posAt(tr, s); d += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } return d; }
const place = (x, z, turn, [lx, ly, lz]) => [x + lx * Math.cos(turn) + lz * Math.sin(turn), ly, z - lx * Math.sin(turn) + lz * Math.cos(turn)];
/** Where the ball must be when `clip` meets it, for a player at x, z facing `turn` degrees: { at: [x, y, z], t }. */
K.meet = (who, clip, x, z, turn) => { const s = touchSpot(who, clip), p = place(x, z, turn * rad, s.at); return { at: [p[0], Math.max(BALL_R, p[1]), p[2]], t: s.t }; };
const spots = new Map(), UP = 1e-4;
/** The ball's place beside him at that moment, moved out until it only touches the boot, the head or the chest. */
function touchSpot(who, clip) {
  const key = who + "|" + clip; if (spots.has(key)) return spots.get(key);
  const man = men[who], i = info(man, clip), c = i.contactPoint, q = i.ball ? [i.ball[0], c ? c[1] : BALL_R, i.ball[1] + (i.part === "foot" ? 0.06 : 0)] : [...(c ?? [0, BALL_R, 0.5])], low = i.part === "foot" && q[1] < 0.3; if (low) q[1] = BALL_R;
  const spot = { at: q, t: i.contact ?? 0 }; spots.set(key, spot); if (!i.contact) return spot;
  const was = shotNow?.players?.[who], r = man.p.root, keep = [r.position.clone(), r.rotation.y, r.visible, man.turn]; poseMan(man, { at: [0, 0], turn: 0, clips: [[0, clip]] }, Math.max(i.contact, +i.contact.toFixed(2))); // the table in README.md is rounded to 0.01 s
  const limbs = LIMBS.map(([a, b, w]) => [K.bone(who, a), K.bone(who, b), w]);
  for (let n = 0; n < 60; n++) {
    const b = V(q), b2 = V([q[0], q[1] + UP, q[2]]); let deep = 0, on = null; for (const [A, B, w] of limbs) { const d = w + BALL_R - segGap(A, B, b, b2); if (d > deep) { deep = d; on = [A, B]; } }
    if (deep < 0.012) break;
    let dir = new T.Vector3(0, 0, 1); if (!low) { const ab = on[1].clone().sub(on[0]), k = clamp(b.clone().sub(on[0]).dot(ab) / ab.lengthSq()), away = b.clone().sub(on[0].clone().addScaledVector(ab, k)); if (away.length() > 0.02) dir = away.normalize(); }
    dir.multiplyScalar(0.005); q[0] += dir.x; q[1] += dir.y; q[2] += dir.z;
  }
  r.position.copy(keep[0]); r.rotation.y = keep[1]; r.visible = keep[2]; man.turn = keep[3]; if (was) poseMan(man, was, nowT);
  return spot;
}

function clipTime(man, tr, key, t) {
  const [t0, name, o = {}] = key, i = info(man, name), rate = o.rate ?? 1;
  if (o.time) return clamp(o.time(t), 0, i.duration - 1e-3);
  if (!(o.loop ?? (i.loop || LOOPS.has(name)))) return clamp((o.from ?? 0) + (t - t0) * rate, 0, i.duration - 1e-3);
  // a run or a walk goes as fast as the player really moves, so his feet do not skate
  const moving = i.speed && !o.rate && gone(tr, t0, Math.max(t0, t));
  const s = (o.from ?? 0) + (moving ? moving / i.speed : (t - t0) * rate);
  return ((s % i.duration) + i.duration) % i.duration;
}
function poseMan(man, tr, t) {
  const p = man.p, [x, z] = posAt(tr, t), turn = turnAt(tr, t), keys = tr.clips ?? [[0, "idle"]];
  p.root.visible = !(tr.hideAfter !== undefined && t > tr.hideAfter);
  p.root.position.set(x, tr.y ?? 0, z); p.root.rotation.y = turn; man.turn = turn;
  let n = 0; while (n + 1 < keys.length && t >= keys[n + 1][0]) n++;
  const blend = keys[n][2]?.blend ?? 0.18, w = n && blend ? EASE.inout(clamp((t - keys[n][0]) / blend)) : 1;
  const e = [[keys[n][1], clipTime(man, tr, keys[n], t), w]];
  if (w < 1) { if (keys[n - 1][1] === keys[n][1]) e[0][2] = 1; else e.push([keys[n - 1][1], clipTime(man, tr, keys[n - 1], t), 1 - w]); }
  L.poseClips(p, e);
  // a dive or a slide never sinks into the grass
  if (!tr.y) { let low = 0; for (const b of ["Hips", "Head", "head_end", "LeftHand", "RightHand", "LeftForeArm", "RightForeArm", "LeftLeg", "RightLeg", "LeftFoot", "RightFoot", "LeftToeBase", "RightToeBase"]) low = Math.min(low, K.bone(man.id, b).y - (b.endsWith("ToeBase") ? 0 : 0.05)); p.root.position.y = -low; }
}
const V = (a) => new T.Vector3(...a);
function whereIs(what) {
  if (Array.isArray(what)) return V(what);
  if (what === "camera") return camera.position.clone();
  if (what === "ball") return ball.position.clone();
  return K.bone(what, "Head");
}
/** Where a bone is in the world, for example KIB.bone("nine", "RightToeBase"). */
K.bone = (who, name) => { const v = new T.Vector3(); men[who].p.bones[name].updateWorldMatrix(true, false); return v.setFromMatrixPosition(men[who].p.bones[name].matrixWorld); };
function faceMan(man, tr, t) {
  const p = man.p;
  if (tr.look) {
    const eye = K.bone(man.id, "Head"), f = K.bone(man.id, "headfront").sub(eye), to = whereIs(tr.look).sub(eye);
    const yaw = (v) => Math.atan2(v.x, v.z), pitch = (v) => Math.atan2(v.y, Math.hypot(v.x, v.z));
    let dy = yaw(to) - yaw(f); dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    // never past 65 degrees from the way his chest points
    let rel = yaw(f) - man.turn; rel = Math.atan2(Math.sin(rel), Math.cos(rel)); dy = clamp(rel + dy, -65 * rad, 65 * rad) - rel;
    const dp = clamp(pitch(to) - pitch(f), -30 * rad, 30 * rad), side = [Math.cos(rel + dy), 0, -Math.sin(rel + dy)];
    for (const [b, k] of [["neck", 0.4], ["Head", 0.6]]) { L.turnBoneInBody(T, p, b, [0, 1, 0], dy * k / rad); L.turnBoneInBody(T, p, b, side, -dp * k / rad); }
  }
  const m = Array.isArray(tr.mood) ? [...tr.mood].reverse().find((q) => t >= q[0])?.[1] ?? "neutral" : tr.mood ?? "neutral";
  man.face?.set({ face: L.toonFaceFor(typeof m === "string" ? { [m]: 1 } : m), blink: L.blinkAt(t + man.seed * 3, man.seed), gaze: [0, 0], talk: 0 });
  p.root.updateMatrixWorld(true);
}

// ── the ball ──
function ballAt(shot, t) {
  const keys = shot.ball; let i = 0; while (i + 1 < keys.length && t >= keys[i + 1][0]) i++;
  const met = (k) => K.meet(k[1].meet[0], k[1].meet[1], ...posAt(shot.players[k[1].meet[0]], k[0]), turnAt(shot.players[k[1].meet[0]], k[0]) / rad).at;
  const start = (j) => { const k = keys[j]; return k[1]?.net ? K.inNet(...k[1].net, k[1].stretch, k[1].far) : k[1]?.meet ? met(k) : typeof k[1] === "string" ? feet(shot, k[1], k[0]) : Array.isArray(k[1]) ? k[1] : j ? ballAt(shot, k[0] - 1e-4) : [0, BALL_R, 52.5]; };
  const k = keys[i]; if (typeof k[1] === "string") return feet(shot, k[1], t);
  const a = start(i); if (i + 1 >= keys.length) return a;
  const b = start(i + 1), d = keys[i + 1][0] - k[0], s = t - k[0], u = clamp(s / d), p = mix3(a, b, k[2] === "roll" ? EASE.out(u) * 0.35 + u * 0.65 : u);
  if (k[2] === "fly") p[1] += 0.5 * G * s * (d - s);
  if (k[3]?.bend) { const n = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, c = Math.sin(u * Math.PI) * k[3].bend; p[0] += (b[2] - a[2]) / n * c; p[2] -= (b[0] - a[0]) / n * c; }
  p[1] = Math.max(BALL_R, p[1]); return p;
}
/** When did the ball first touch a net in this shot? */
function netHit(shot, t) {
  if (shot.hit === undefined) { shot.hit = null; if (shot.ball) for (let a = actionTime(shot, 0), b = actionTime(shot, shot.seconds), s = Math.min(a, b); s <= Math.max(a, b); s += 1 / 120) { const h = places.netTouch(ballAt(shot, s)); if (h) { shot.hit = { ...h, at: s }; break; } } }
  return shot.hit && { ...shot.hit, t: t - shot.hit.at };
}
/** The ball at a runner's feet: a touch every stride, running on in between. */
function feet(shot, who, t) {
  const tr = shot.players[who], [x, z] = posAt(tr, t), turn = turnAt(tr, t), u = (gone(tr, 0, t) / 3.2) % 1;
  return place(x, z, turn, [-0.12, BALL_R, 0.72 + 0.55 * Math.sin(Math.PI * u)]);
}
function poseBall(shot, t) {
  ball.visible = !!shot.ball; if (!shot.ball) return;
  const q = new T.Quaternion(), ax = new T.Vector3(); let a = ballAt(shot, 0);
  for (let s = 1 / 30; s <= t; s += 1 / 30) { const b = ballAt(shot, s), dx = b[0] - a[0], dz = b[2] - a[2], d = Math.hypot(dx, dz); if (d > 1e-5 && d < 3) q.premultiply(new T.Quaternion().setFromAxisAngle(ax.set(dz / d, 0, -dx / d), d / BALL_R * (a[1] > 0.2 ? 0.3 : 1))); a = b; }
  ball.position.set(...ballAt(shot, t)); ball.quaternion.copy(q);
}

// ── the camera ──
const half = (a, b, k) => a.lerp(b, k), up = (v, y) => { v.y += y; return v; };
/** A point on his face: metres above the head joint, metres in front of it, turning with his head. */
function onHead(who, y, z) { const h = K.bone(who, "Head"), f = K.bone(who, "headfront").sub(h).normalize(), u = K.bone(who, "head_end").sub(h); u.addScaledVector(f, -u.dot(f)).normalize(); return h.addScaledVector(u, y).addScaledVector(f, z); }
const faceOf = (who) => { const m = men[who].p.meta, h = m.joints.Head[1]; return { eyes: m.face.eyeY - h, brow: m.face.browY - h, chin: m.face.chinY - h, front: m.face.frontZ - m.joints.Head[2] }; };
/** What a close-up can look at. `who` is a player's id. */
const SPOTS = {
  boots: (w) => up(half(K.bone(w, "LeftToeBase"), K.bone(w, "RightToeBase"), 0.5), 0.03), leftboot: (w) => up(half(K.bone(w, "LeftFoot"), K.bone(w, "LeftToeBase"), 0.7), 0.01), rightboot: (w) => up(half(K.bone(w, "RightFoot"), K.bone(w, "RightToeBase"), 0.7), 0.01),
  laces: (w) => up(half(K.bone(w, "RightFoot"), K.bone(w, "RightToeBase"), 0.62), 0.035), leftlaces: (w) => up(half(K.bone(w, "LeftFoot"), K.bone(w, "LeftToeBase"), 0.62), 0.035),
  legs: (w) => half(K.bone(w, "LeftLeg"), K.bone(w, "RightLeg"), 0.5), hands: (w) => half(K.bone(w, "LeftHand"), K.bone(w, "RightHand"), 0.5), lefthand: (w) => K.bone(w, "LeftHand"), righthand: (w) => K.bone(w, "RightHand"),
  chest: (w) => half(K.bone(w, "Hips"), K.bone(w, "neck"), 0.78), back: (w) => half(K.bone(w, "Hips"), K.bone(w, "neck"), 0.72), body: (w) => half(K.bone(w, "Hips"), K.bone(w, "neck"), 0.2), face: (w) => { const f = faceOf(w); return onHead(w, (f.brow + f.chin) / 2 + 0.035, 0.08); }, eyes: (w) => onHead(w, faceOf(w).eyes, 0.1),
};
function spotNow(shot, c) {
  const who = c.of ?? Object.keys(shot.players ?? {})[0], turn = shot.players?.[who] ? men[who].turn : 0;
  if (c.close === "ball") return { p: ball.position.clone(), turn }; if (c.close === "boot") { const b = shot.bootNow?.[c.boot ?? 0]; if (!b) throw new Error("this shot has no `boots` to look at"); return { p: up(b.position.clone(), 0.045), turn: b.rotation.y }; }
  if (!SPOTS[c.close]) throw new Error(`camera close: "${c.close}" is not one of ${Object.keys(SPOTS).join(", ")}, ball, boot`); return { p: SPOTS[c.close](who), turn };
}
/** `hold`: the camera stays where the spot was when the shot began, so a foot can move through the picture. */
function heldSpot(shot, c, st, t) {
  const key = c.close + (c.of ?? "") + (c.boot ?? ""), was = (shot.held ??= {}); if (was[key]) return was[key]; const go = (T1, S1) => { for (const [id, tr] of Object.entries(shot.players ?? {})) poseMan(men[id], tr, T1); poseBall(shot, T1); poseBoots(shot, S1); };
  const at = c.hold === true ? 0 : c.hold; go(actionTime(shot, at), at); was[key] = spotNow(shot, c); go(t, st); return was[key];
}
const smooth = (t, s) => Math.sin(t * 7.3 + s) * 0.5 + Math.sin(t * 13.1 + s * 2.1) * 0.3 + Math.sin(t * 23.7 + s * 3.7) * 0.2;
function poseCamera(shot, screenT, t) {
  const k = clamp(screenT / shot.seconds); let c = shot.camera ?? {}; if (typeof c === "function") c = c(k, t, K);
  const e = (EASE[c.ease ?? "inout"])(k), at = (a, b) => (b ? mix3(a, b, e) : a);
  let pos = at(c.from ?? [0, 1.6, 60], c.to), look = c.look ?? [0, 1.2, 52];
  if (c.close) {
    // round a spot: `angle` in degrees from the front of the player, `away` metres off, `height` metres above the spot
    const s = c.hold !== undefined && c.hold !== false ? heldSpot(shot, c, screenT, t) : spotNow(shot, c), v = (n, d) => mix(c[n] ?? d, c[n + "To"] ?? c[n] ?? d, e), a = s.turn + v("angle", 30) * rad, r = v("away", 0.9), h = v("height", 0.1), aim = c.aim ?? [0, 0, 0];
    look = [s.p.x + aim[0], s.p.y + aim[1], s.p.z + aim[2]]; pos = [look[0] + Math.sin(a) * r, Math.max(0.035, look[1] + h), look[2] + Math.cos(a) * r];
  } else look = typeof look === "string" ? whereIs(look).toArray() : at(look, c.lookTo);
  if (c.follow && !c.close) {
    const f = c.follow === "ball" ? [ball.position.x, ball.position.z] : posAt(shot.players[c.follow], t), tr = shot.players[c.follow], turn = c.turnWith && tr ? turnAt(tr, t) : 0;
    const go = (v) => { const w = place(f[0], f[1], turn, v); return w; };
    pos = go(pos); if (typeof c.look !== "string") look = go(look);
  }
  if (c.shake) for (let i = 0; i < 3; i++) pos[i] += smooth(screenT, i * 5) * c.shake * 0.06;
  camera.position.set(...pos); camera.up.set(0, 1, 0); camera.lookAt(...look); camera.userData.look = V(look);
  if (c.roll || c.rollTo !== undefined) camera.rotateZ(mix(c.roll ?? 0, c.rollTo ?? c.roll ?? 0, e) * rad);
  if (c.shake) camera.rotateZ(smooth(screenT, 40) * c.shake * 0.006);
  camera.fov = 2 * Math.atan(12 / mix(c.lens ?? 35, c.lensTo ?? c.lens ?? 35, e)) / rad; camera.updateProjectionMatrix();
}

// ── light, place and the boot on its own ──
const looks = new Map(), sets = new Map(); let setKey = "";
const nameOf = (place) => (typeof place === "object" ? place.name : place);
const placeOf = (shot) => shot.place ?? film.place ?? "stadium";
function lookOf(shot) {
  const l = shot.look ?? (nameOf(placeOf(shot)) === "tunnel" ? "tunnel" : film.look ?? "day"), key = JSON.stringify(l); if (looks.has(key)) return looks.get(key);
  const lk = typeof l === "string" ? { base: l } : l, base = K.LOOKS[lk.base ?? "day"]; if (!base) throw new Error(`no look called "${lk.base}". There are: ${Object.keys(K.LOOKS).join(", ")}`);
  const def = { ...base, ...lk, id: key, sky: { ...base.sky, ...lk.sky }, sun: { ...base.sun, ...lk.sun }, hemi: { ...base.hemi, ...lk.hemi }, fog: { ...base.fog, ...lk.fog }, post: { ...base.post, ...lk.post }, weather: { ...base.weather, ...lk.weather } }; looks.set(key, def); return def;
}
/** Put this shot's light and place on. Each is made once and kept. */
function stage(shot) {
  const def = lookOf(shot), key = JSON.stringify(placeOf(shot)) + def.id; if (kit.def !== def) { kit.apply(def); if (def.floodLight !== undefined) for (const f of light.floods) f.intensity = def.floodLight; }
  if (key === setKey) return; if (!sets.has(key)) { const b = places.build(kit, placeOf(shot), film.boards); sets.set(key, b); scene.add(b.group); }
  for (const [k, b] of sets) b.group.visible = k === key; set = sets.get(key); setKey = key;
}
const val = (v, t, d) => (v === undefined ? d : Array.isArray(v) && Array.isArray(v[0]) ? along(v, t) : v), one = (v, t) => { const q = val(v, t, 0); return Array.isArray(q) ? q[0] : q; };
function poseBoots(shot, st) { (shot.bootNow ?? []).forEach((b, i) => { const d = shot.boots[i]; b.position.set(...val(d.at, st, [0, 0, 52])); b.rotation.set(one(d.tilt, st) * rad, (one(d.turn, st) + (d.spin ?? 0) * st) * rad, one(d.roll, st) * rad, "YXZ"); b.updateMatrixWorld(true); }); }

// ── one moment ──
function shotAt(time) { let s = film.shots[0]; for (const q of film.shots) if (time >= q.start - 1e-9) s = q; return s; }
const actionTime = (shot, st) => (shot.time ? shot.time(st) : st * (shot.speed ?? 1) + (shot.begin ?? 0));
const breathing = (shot, t) => Object.entries(shot.players ?? {}).filter(([, tr]) => tr.breath).map(([id, tr]) => { const h = K.bone(id, "Head"), f = K.bone(id, "headfront").sub(h), q0 = faceOf(id), m = onHead(id, q0.chin + 0.05, q0.front), o = posAt(tr, t); f.y = 0; f.normalize(); const b = typeof tr.breath === "object" ? tr.breath : { every: tr.breath === true ? 2.4 : tr.breath }; return { mouth: m.toArray(), forward: f.toArray(), every: b.every ?? 2.4, amount: b.amount ?? 1, back: (age) => { const q = posAt(tr, t - age); return [q[0] - o[0], q[1] - o[1]]; } }; });
function draw(time, W = out.width, H = out.height) {
  time = clamp(time, 0, film.seconds - 1e-4);
  const shot = shotAt(time), st = time - shot.start, t = actionTime(shot, st), who = Object.entries(shot.players ?? {});
  stage(shot); const def = kit.def; for (const m of Object.values(men)) m.p.root.visible = !!shot.players?.[m.id]; for (const s of film.shots) for (const b of s.bootNow ?? []) b.visible = s === shot;
  shotNow = shot; nowT = t; for (const [id, tr] of who) poseMan(men[id], tr, t);
  poseBall(shot, t); poseBoots(shot, st); poseCamera(shot, st, t);
  for (const [id, tr] of who) faceMan(men[id], tr, t);
  const f = camera.getWorldDirection(new T.Vector3()), look = camera.userData.look, focus = who[0] ? men[who[0][0]].p.root.position : camera.position.clone().addScaledVector(f, 12);
  kit.update(time - lastT, camera, focus); set.update(Math.max(0, time - lastT), time); lastT = time;
  // shadows as sharp as the picture is close
  const far = camera.position.distanceTo(look), box = far < 4 ? 2.4 : far < 13 ? 9 : 38, sun = light.sun, sc = sun.shadow.camera;
  if (box < 38) { const d = V(def.sunDir).normalize(); sun.target.position.copy(look); sun.position.copy(look).addScaledVector(d, 120); } if (sc.right !== box) { sc.left = sc.bottom = -box; sc.right = sc.top = box; sc.updateProjectionMatrix(); sun.shadow.normalBias = box < 38 ? 0.004 : 0.02; }
  const flash = (shot.lightning ?? []).reduce((v, [at, k = 1]) => Math.max(v, st < at ? 0 : k * Math.exp(-5 * (st - at)) * (0.65 + 0.35 * Math.cos(46 * (st - at)))), 0); light.sky.material.uniforms.flash.value = flash; light.hemi.intensity = def.hemi.intensity * (1 + 2.6 * flash);
  if (!K.checking) {
    const w = { rain: 0, mist: 0, ...def.weather, ...film.weather, ...shot.weather }, at = (p, t0) => (p === "ball" ? ballAt(shot, t0) : typeof p === "string" ? (([x, z]) => [x, 0.03, z])(posAt(shot.players[p], t0)) : p);
    places.pose({ def, shot, camera, look, t, place: set.name, ball: shot.ball ? ball.position.toArray() : null, hit: netHit(shot, t), rate: Math.abs(actionTime(shot, st + 0.01) - t) / 0.01, rainAmt: clamp(w.rain), mistAmt: clamp(w.mist), breath: breathing(shot, t), height: H,
      spray: (shot.spray ?? []).map(([t0, p, o = {}]) => ({ t0, at: at(p, t0), to: o.to ?? 0, power: o.power ?? 1, water: o.water ?? (w.rain || def.dew ? 1 : 0), grass: o.grass ?? 0.7 })) });
  }
  const api = { THREE: T, scene, camera, players: Object.fromEntries(Object.entries(men).map(([k, m]) => [k, m.p])), ball, stadium: set.stadium, kit, shot, shotTime: st, actionTime: t, KIB: K };
  film.onFrame?.(time, api); shot.onFrame?.(st, api); if (K.checking) return;
  kit.render(scene, camera); g2.clearRect(0, 0, W, H); g2.drawImage(renderer.domElement, 0, 0, W, H);
  g2.save(); shot.overlay?.(g2, st, W, H, shot); g2.restore();
  g2.save(); film.overlay?.(g2, time, W, H); g2.restore();
}
K.draw = draw; K.camera = () => camera;

// ── set up ──
async function setup() {
  film = window.FILM; if (!film) throw new Error("my-film.js did not set window.FILM");
  let at = 0; for (const s of film.shots) { s.start = at; at += s.seconds; } film.seconds = at;
  // a wrong name says so at once, with the right ones
  const known = (what, v, list) => { if (v !== undefined && !list.includes(v)) throw new Error(`${what} "${v}" is not one of: ${list.join(", ")}`); }, songs = Object.keys(KIB_FILES).filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4)), sum = film.shots.map((s) => s.seconds).find((v) => !(v > 0)); if (sum !== undefined) throw new Error("every shot needs `seconds`, more than 0");
  for (const [, name] of film.sounds ?? []) known("sound", name, songs);
  for (const [id, d] of Object.entries(film.cast ?? {})) { known(id + ": head", d.head, ["h1", "h2", "h3", "h4", "h5", "h6", "h7", "h8", "h9", "m1", "m2", "m3"]); known(id + ": build", d.build, ["slim", "strong", "tall"]); }
  film.shots.forEach((s, i) => { known(`shot ${i + 1}: place`, nameOf(placeOf(s)), ["stadium", "tunnel", "training"]); for (const id of Object.keys(s.players ?? {})) known(`shot ${i + 1}: player`, id, Object.keys(film.cast ?? {}));
    for (const [id, tr] of Object.entries(s.players ?? {})) for (const m of Array.isArray(tr.mood) ? tr.mood.map((q) => q[1]) : [tr.mood]) if (typeof m === "string") known(`shot ${i + 1}: ${id}'s mood`, m, "neutral smile grin proud determined tense sad angry shocked joy roar effort eyes-closed".split(" ")); });
  const small = +new URLSearchParams(location.search).get("height"), full = film.size ?? [1920, 1080], [W, H] = small ? [Math.round(full[0] * small / full[1] / 2) * 2, small] : full;
  out = document.getElementById("screen"); out.width = W; out.height = H; g2 = out.getContext("2d", { willReadFrequently: String(film.overlay).includes("getImageData") || !!film.readsPixels });
  renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }); renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  scene = new T.Scene(); camera = new T.PerspectiveCamera(40, W / H, 0.05, 700);
  window.KIB_BOARDS = film.boards; kit = L.createStyleKit(T, renderer, scene, "high", lookOf(film.shots[0]));
  const lamps = scene.getObjectByName("style-kit").children, dirs = lamps.filter((o) => o.isDirectionalLight); light = { sky: lamps.find((o) => o.isMesh), hemi: lamps.find((o) => o.isHemisphereLight), sun: dirs.find((o) => o.castShadow), floods: dirs.filter((o) => !o.castShadow).slice(0, 2) };
  places = KIBPLACES(T, L, K); scene.add(...places.all); await places.loadBoot();
  for (const s of film.shots) { stage(s); if (s.boots) { s.bootNow = s.boots.map((d) => K.makeBoot(kit, { ...film.boot, ...d })); scene.add(...s.bootNow); } }
  ball = L.makeRealBall(T, BALL_R); ball.castShadow = true; scene.add(ball);
  const loader = L.makeLoader(), cast = film.cast ?? {}, heads = [...new Set(Object.values(cast).map((d) => d.head ?? "h1"))];
  const [bodies, own] = await Promise.all([L.loadPeople3d(loader, "player", "new", heads, "new"), L.loadPeople3d(loader, "anims", "new")]); clipsFile = await L.loadAnims3d(loader, "football");
  let n = 1;
  for (const [id, d] of Object.entries(cast)) {
    const p = L.makePerson3d(T, L.SkeletonUtils, bodies, own, { who: id, toonHead: d.head ?? "h1", toonBody: { slim: "c1", strong: "c2", tall: "c3" }[d.build ?? "slim"], suit: (d.head ?? "").startsWith("m"), castShadow: true });
    L.addClips(T, p, clipsFile); dress(p, d); scene.add(p.root); p.root.visible = false;
    if (!(d.head ?? "").startsWith("m") && d.laces !== false) { const b = typeof d.boots === "object" ? d.boots : { upper: d.boots }, up = new T.Color(b.upper ?? "#f4f4f4"), pale = up.r * 0.3 + up.g * 0.59 + up.b * 0.11 > 0.55; places.laceMan(p, b.laces ?? (pale ? "#14161c" : "#f4f4f4"), b.tongue ?? "#" + up.clone().lerp(new T.Color("#101014"), 0.45).getHexString()); }
    men[id] = { id, p, face: L.addToonFace(T, p), seed: n++, turn: 0, k: p.hipsRest.y / (clipsFile.scene.userData.hipsY || p.hipsRest.y) };
  }
  kit.stylePeople(Object.values(men).map((m) => m.p)); K.players = men; K.film = film;
  for (const s of film.shots) for (const [id, tr] of Object.entries(s.players ?? {})) for (const [, clip] of tr.clips ?? []) info(men[id], clip);
  await film.setup?.({ THREE: T, scene, camera, players: Object.fromEntries(Object.entries(men).map(([k, m]) => [k, m.p])), ball, stadium: set.stadium, kit, KIB: K });
}

// ── the check: do bodies pass into each other, or the ball into a body? ──
const LIMBS = [["Hips", "neck", 0.13], ["Head", "head_end", 0.09], ["LeftArm", "LeftForeArm", 0.045], ["LeftForeArm", "LeftHand", 0.04], ["RightArm", "RightForeArm", 0.045], ["RightForeArm", "RightHand", 0.04], ["LeftUpLeg", "LeftLeg", 0.07], ["LeftLeg", "LeftFoot", 0.05], ["LeftFoot", "LeftToeBase", 0.04], ["RightUpLeg", "RightLeg", 0.07], ["RightLeg", "RightFoot", 0.05], ["RightFoot", "RightToeBase", 0.04]];
function segGap(p1, q1, p2, q2) {
  const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2), a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r), c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b;
  let s = den > 1e-9 ? clamp((b * f - c * e) / den) : 0, t = e > 1e-9 ? (b * s + f) / e : 0; if (t < 0) { t = 0; s = clamp(-c / a); } else if (t > 1) { t = 1; s = clamp((b - c) / a); }
  return p1.clone().addScaledVector(d1, s).distanceTo(p2.clone().addScaledVector(d2, t));
}
K.check = async (each = 1 / 10, tell = () => {}) => {
  const bad = {}, note = (what, time, cm) => { const q = (bad[what] ??= { from: time, to: time, cm: 0 }); q.to = time; q.cm = Math.max(q.cm, cm); };
  K.checking = true;
  try {
    for (let time = 0; time < film.seconds; time += each) {
      draw(time); const on = Object.values(men).filter((m) => m.p.root.visible), n = film.shots.indexOf(shotNow) + 1;
      const segs = on.map((m) => LIMBS.map(([a, b, r]) => [K.bone(m.id, a), K.bone(m.id, b), r, a]));
      for (let i = 0; i < on.length; i++) {
        for (let j = i + 1; j < on.length; j++) { let deep = 0; for (const A of segs[i]) for (const B of segs[j]) deep = Math.max(deep, A[2] + B[2] - segGap(A[0], A[1], B[0], B[1])); if (deep > 0.01) note(`shot ${n}: ${on[i].id} is inside ${on[j].id}`, time, deep * 100); }
        if (ball.visible) { let deep = 0; for (const A of segs[i]) deep = Math.max(deep, A[2] + BALL_R - segGap(A[0], A[1], ball.position, ball.position.clone().add(new T.Vector3(0, 1e-4, 0)))); if (deep > 0.05) note(`shot ${n}: the ball is inside ${on[i].id}`, time, deep * 100); }
        for (const [x, z, r, what] of set.solid) { let deep = 0; for (const A of segs[i]) for (const e of [A[0], A[1]]) if (e.y < 2.4) deep = Math.max(deep, r + A[2] - Math.hypot(e.x - x, e.z - z)); if (deep > 0.03) note(`shot ${n}: ${on[i].id} is inside ${what}`, time, deep * 100); }
        if (set.name === "tunnel") { const u = K.TUNNEL; let deep = 0; for (const A of segs[i]) for (const e of [A[0], A[1]]) if (e.x < u.mouth) deep = Math.max(deep, Math.abs(e.z - u.z) + A[2] - u.half); if (deep > 0.03) note(`shot ${n}: ${on[i].id} is inside the tunnel wall`, time, deep * 100); }
        for (const A of segs[i]) if (Math.min(A[0].y, A[1].y) < -0.04) note(`shot ${n}: ${on[i].id} is under the grass`, time, -Math.min(A[0].y, A[1].y) * 100);
      }
      if (set.name === "tunnel") { const u = K.TUNNEL, c = camera.position; if (c.x < u.mouth && (Math.abs(c.z - u.z) > u.half - 0.03 || c.y > u.height - 0.03 || c.x < u.end + 0.03)) note(`shot ${n}: the camera is inside the tunnel wall`, time, 0); }
      tell(time / film.seconds); if (Math.round(time * 10) % 10 === 0) await new Promise((r) => setTimeout(r));
    }
  } finally { K.checking = false; }
  return Object.entries(bad).map(([w, q]) => `${w}, film time ${q.from.toFixed(1)} to ${q.to.toFixed(1)} s, up to ${q.cm.toFixed(0)} cm`);
};

// ── sound ──
let mixed = null;
K.mixSound = () => mixSound();
async function mixSound() {
  if (mixed) return mixed;
  const sr = 48000, ac = new OfflineAudioContext(2, Math.ceil(film.seconds * sr), sr), bus = ac.createDynamicsCompressor(); bus.threshold.value = -6; bus.ratio.value = 12; bus.connect(ac.destination);
  const got = {}; for (const [, name] of film.sounds ?? []) got[name] ??= await ac.decodeAudioData(L.fileBytes(name + ".mp3"));
  for (const [t, name, o = {}] of film.sounds ?? []) {
    const s = ac.createBufferSource(), v = ac.createGain(), len = o.for ?? got[name].duration / (o.rate ?? 1), g = o.gain ?? 1;
    s.buffer = got[name]; s.playbackRate.value = o.rate ?? 1; s.loop = !!o.for; let end = s; if (o.muffle) { const f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.muffle; end = end.connect(f); } if (o.pan) { const q = ac.createStereoPanner(); q.pan.value = o.pan; end = end.connect(q); } end.connect(v).connect(bus);
    v.gain.setValueAtTime(o.fadeIn ? 0 : g, t); if (o.fadeIn) v.gain.linearRampToValueAtTime(g, t + o.fadeIn); if (o.fadeOut) { v.gain.setValueAtTime(g, Math.max(t, t + len - o.fadeOut)); v.gain.linearRampToValueAtTime(0, t + len); }
    s.start(t, o.from ?? 0); s.stop(t + len);
  }
  await film.sound?.(ac, bus); return (mixed = await ac.startRendering());
}

// ── save as mp4 ──
async function save(tell) {
  const fps = film.fps ?? 30, W = out.width, H = out.height, sound = await mixSound(), n = Math.round(film.seconds * fps);
  const pick = async (E, list) => { for (const c of list) { try { if ((await E.isConfigSupported(c)).supported) return c; } catch { /* next */ } } throw new Error("This browser cannot save video. Use a new Google Chrome."); };
  const vc = await pick(VideoEncoder, ["avc1.640028", "avc1.4d0028", "avc1.42002a", "vp09.00.40.08"].map((codec) => ({ codec, width: W, height: H, bitrate: 14e6, framerate: fps })));
  const au = await pick(AudioEncoder, ["mp4a.40.2", "opus"].map((codec) => ({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 })));
  const mux = new L.Muxer({ target: new L.ArrayBufferTarget(), fastStart: "in-memory", video: { codec: vc.codec.startsWith("avc") ? "avc" : "vp9", width: W, height: H, frameRate: fps }, audio: { codec: au.codec === "opus" ? "opus" : "aac", sampleRate: 48000, numberOfChannels: 2 } });
  let fail = null; const ve = new VideoEncoder({ output: (c, m) => mux.addVideoChunk(c, m), error: (e) => (fail = e) }), ae = new AudioEncoder({ output: (c, m) => mux.addAudioChunk(c, m), error: (e) => (fail = e) });
  ve.configure(vc); ae.configure(au);
  const l = sound.getChannelData(0), r = sound.getChannelData(1);
  for (let i = 0; i < l.length; i += 4800) { const m = Math.min(4800, l.length - i), d = new Float32Array(m * 2); d.set(l.subarray(i, i + m)); d.set(r.subarray(i, i + m), m); const a = new AudioData({ format: "f32-planar", sampleRate: 48000, numberOfFrames: m, numberOfChannels: 2, timestamp: i / 48000 * 1e6, data: d }); ae.encode(a); a.close(); }
  for (let i = 0; i < n; i++) {
    if (fail) throw fail; draw(i / fps); const f = new VideoFrame(out, { timestamp: i / fps * 1e6, duration: 1e6 / fps }); ve.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close();
    while (ve.encodeQueueSize > 4) await new Promise((q) => setTimeout(q, 2)); if (i % 5 === 0) { tell(i / n); await new Promise((q) => setTimeout(q)); }
  }
  await ve.flush(); await ae.flush(); mux.finalize(); if (fail) throw fail;
  return new Blob([mux.target.buffer], { type: "video/mp4" });
}

// ── the page ──
window.addEventListener("DOMContentLoaded", async () => {
  // a half-open frame keeps the page "loading" until the pictures are ready, so a command-line screenshot waits for them
  let hold = null; if (/[?&](t|sheet|check)\b/.test(location.search)) { hold = document.createElement("iframe"); hold.style.display = "none"; document.body.append(hold); hold.contentDocument.open(); hold.contentDocument.write("."); }
  const done = (t) => { document.title = t; hold?.contentDocument.close(); };
  const $ = (id) => document.getElementById(id), q = new URLSearchParams(location.search), say = (s) => ($("say").textContent = s);
  window.addEventListener("unhandledrejection", (e) => say("Something broke: " + (e.reason?.message ?? e.reason)));
  try {
    await setup();
    if (q.has("t")) { document.body.className = "still"; draw(+q.get("t")); done("READY"); return; }
    if (q.has("sheet")) {
      document.body.className = "sheet"; const n = +(q.get("n") || 12), a = +(q.get("from") || 0), b = +(q.get("to") || film.seconds), c = $("sheet"), cols = Math.min(4, n), w = Math.floor(1920 / cols), h = Math.round(w * out.height / out.width), g = c.getContext("2d"); c.width = w * cols; c.height = h * Math.ceil(n / cols);
      for (let i = 0; i < n; i++) { const t = mix(a, b, (i + 0.5) / n), x = i % cols * w, y = Math.floor(i / cols) * h; draw(t); g.drawImage(out, x, y, w, h); g.fillStyle = "#000"; g.fillRect(x, y, 66, 24); g.fillStyle = "#fff"; g.font = "16px Arial"; g.fillText(t.toFixed(2) + " s", x + 6, y + 18); }
      done("READY"); return;
    }
    if (q.has("check")) { const r = await K.check(+(q.get("each") || 0.1)); document.body.className = "words"; say(r.length ? "PROBLEMS:\n" + r.join("\n") : "CHECK PASSED: no bodies inside each other, no ball inside a body."); done("READY"); return; }
    let playing = false, t = 0, last = 0, src = null, ac = null;
    const bar = $("bar"); bar.max = film.seconds; draw(0); say(`${film.title ?? "My film"}, ${film.seconds.toFixed(1)} seconds`); done("READY");
    const stop = () => { playing = false; src?.stop(); src = null; $("play").textContent = "Play"; };
    const step = (now) => { if (!playing) return; t += (now - last) / 1000; last = now; if (t >= film.seconds) { t = 0; stop(); } draw(t); bar.value = t; $("time").textContent = t.toFixed(1); requestAnimationFrame(step); };
    $("play").onclick = async () => { if (playing) return stop(); const s = await mixSound(); ac ??= new AudioContext(); src = ac.createBufferSource(); src.buffer = s; src.connect(ac.destination); src.start(0, t); playing = true; last = performance.now(); $("play").textContent = "Stop"; requestAnimationFrame(step); };
    bar.oninput = () => { stop(); t = +bar.value; draw(t); $("time").textContent = t.toFixed(1); };
    $("check").onclick = async () => { stop(); say("Checking…"); const r = await K.check(0.1, (k) => say(`Checking… ${Math.round(k * 100)}%`)); say(r.length ? "Problems: " + r.join(" · ") : "Check passed: no bodies inside each other."); draw(t); };
    $("save").onclick = async () => { stop(); $("save").disabled = true; const t0 = performance.now(); try { const b = await save((k) => say(`Making the film… ${Math.round(k * 100)}%. Keep this tab open.`)); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = (film.file ?? "my-advert") + ".mp4"; a.click(); say(`Done in ${Math.round((performance.now() - t0) / 1000)} s. ${a.download} is in your Downloads folder (${(b.size / 1e6).toFixed(1)} MB).`); } catch (e) { say("Could not make the film: " + e.message); } $("save").disabled = false; draw(t); };
  } catch (e) { console.error(e); document.body.className = "words"; say("Something broke: " + e.message); done("BROKEN"); }
});
})();
