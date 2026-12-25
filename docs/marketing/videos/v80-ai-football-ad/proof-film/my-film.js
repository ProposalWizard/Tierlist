/*
 * OURS. NOT AN ENTRY. This is our own example of what the kit can do, made by the Claude that built the kit.
 * Never show it as Claude's advert or as ChatGPT's. It says so on every picture.
 *
 * HALFTURN, 30 seconds. The idea: a striker with his back to goal and every bad day behind him. Half a turn, and it is all behind him in the other sense.
 * The world is grey except the boots. The turn lets the colour out. He misses at 3 s and scores at 22 s from the same camera.
 */
(() => {
const PINK = "#ff1f6b", TURN = 14.3;                       // when the colour comes out
const FONT = '"Arial Black", Impact, "Helvetica Neue", Arial, sans-serif';
const me = { head: "h7", build: "strong", skin: "#a86a3d", hair: "#15100c", number: 9, boots: PINK };
const them = { kit: { shirt: "#f2c230", trim: "#1a1a1a", shorts: "#1a1a1a", socks: "#f2c230" }, boots: "#f4f4f4" };
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// half a turn round the defender, ball at his feet, then straight at goal
const SPIN = [[0, 0, 20], [0.3, 0.35, 20.35], [0.65, 1.15, 20.25], [1, 1.7, 19.45], [1.35, 1.85, 18.2], [1.8, 1.75, 16]];

const shots = [
  // 1. his face, eyes shut. The man marking him is over his shoulder
  { seconds: 3, speed: 0.7, players: { nine: { at: [0, 20], turn: 0, clips: [[0, "idle_relaxed"]], mood: [[0, "eyes-closed"], [1.55, "tense"]] }, four: { at: [0.62, 18.5], turn: -8, clips: [[0, "ready_shuffle"]], mood: "angry", look: "nine" } },
    camera: { from: [-0.42, 1.62, 21.75], to: [-0.3, 1.63, 21.35], look: [0.12, 1.6, 20], lens: 58, ease: "linear" } },
  // 2. a bad day: over the bar
  { seconds: 1.9, speed: 0.85, players: { past: { at: [-0.8, 6.6], turn: 180, clips: [[0, "shot_r", { from: 0.2 }], [0.95, "dejected", { blend: 0.35, from: 0.4 }]], mood: [[0, "effort"], [1, "sad"]] } },
    ball: [[0, { meet: ["past", "shot_r"] }], [0.22, { meet: ["past", "shot_r"] }, "fly"], [0.98, [0.15, 2.95, -0.2], "straight"], [1.7, [0.5, 5.4, -8]]],
    camera: { from: [1.5, 0.45, -2.9], to: [1.35, 0.5, -2.7], look: [-0.15, 1.55, 6], lens: 24, shake: 0.4 } },
  // 3. a bad day: hands on head
  { seconds: 1.5, begin: 1.5, players: { past: { at: [-0.6, 13], turn: 20, clips: [[0, "frustrated"]], mood: "sad" } },
    camera: { from: [0.5, 1.35, 16.2], to: [0.42, 1.4, 15.8], look: [-0.55, 1.42, 13], lens: 50, ease: "linear" } },
  // 4. a bad day: the long walk off
  { seconds: 1.6, players: { past: { path: [[0, -4, 45], [4, -4, 41.2]], clips: [[0, "slump_walk"]], mood: "sad" } },
    camera: { from: [-3.2, 0.3, 48.4], to: [-3.2, 0.34, 48.2], look: [-3.9, 0.95, 42], lens: 32, ease: "linear" } },
  // 5. now. The ball comes in, and everything is behind him
  { seconds: 2.4, players: { nine: { at: [0, 20], turn: 0, clips: [[0, "ready_shuffle"]], mood: "determined", look: "ball" }, four: { at: [0.35, 18.65], turn: 0, clips: [[0, "ready_shuffle", { from: 0.4 }]], mood: "angry", look: "ball" }, five: { at: [-5.2, 14.5], turn: 15, clips: [[0, "ready_shuffle", { from: 0.7 }]], look: "ball" }, keeper: { at: [0, 1.2], turn: 0, clips: [[0, "ready_shuffle"]] } },
    ball: [[0, [0.5, 0.11, 36], "straight"], [3.2, [0, 0.11, 20.6]]],
    camera: { from: [1.3, 0.95, 30.5], to: [0.95, 0.7, 26.5], look: [0, 1.1, 19], lens: 48 } },
  // 6. down with the ball, all the way to the boots
  { seconds: 1.7, players: { nine: { at: [0, 20], turn: 0, clips: [[0, "ready_shuffle"], [1.35, "first_touch", { from: 0.12, blend: 0.25 }]], mood: "determined", look: "ball" }, four: { at: [0.35, 18.65], turn: 0, clips: [[0, "ready_shuffle", { from: 0.4 }]], mood: "angry", look: "ball" } },
    ball: [[0, [0.25, 0.11, 28.5], "straight"], [1.72, [0, 0.11, 20.8]]],
    camera: { follow: "ball", from: [0.42, 0.22, 1.35], to: [0.55, 0.24, 1.0], look: [-0.12, 0.3, -1.6], lens: 24, shake: 0.5 } },
  // 7. the touch
  { seconds: 1.6, speed: 0.22, begin: 0.36, players: { nine: { at: [0, 20], turn: 0, clips: [[0, "first_touch", { time: (t) => (t < 0.48 ? t : 0.48 + 0.045 * (1 - Math.exp((0.48 - t) * 22))) }]], mood: "determined" }, four: { at: [0.35, 18.65], turn: 0, clips: [[0, "ready_shuffle"]] } },
    ball: [[0, [0, 0.11, 21.6], "straight"], [0.48, [0, 0.11, 20.8], "straight"], [0.62, [0, 0.11, 20.84], "straight"], [0.8, [0.05, 0.11, 20.8]]],
    camera: { from: [1.35, 0.2, 21.05], to: [1.1, 0.17, 20.95], look: [0, 0.22, 20.5], lens: 42, ease: "linear" } },
  // 8. THE HALF TURN. The camera goes round with him and the colour comes out of the boots
  { seconds: 4, time: (s) => (s < 0.7 ? s * 0.3 : s < 2.9 ? 0.21 + (s - 0.7) * 0.36 : 1.002 + (s - 2.9) * 0.72), players: { nine: { path: SPIN, clips: [[0, "dribble_run"]], mood: [[0, "effort"], [0.9, "determined"]] }, four: { at: [0.1, 18.7], turn: [[0, 0], [0.7, 20], [1.3, 75], [1.8, 120]], clips: [[0, "ready_shuffle"], [0.55, "shuffle_l", { blend: 0.3, rate: 0.8 }]], mood: [[0, "angry"], [0.8, "shocked"]], look: "ball" }, keeper: { at: [0, 1.2], turn: 0, clips: [[0, "ready_shuffle"]] } },
    ball: [[0, "nine"]],
    camera: (k, t) => { const a = (-28 + 208 * smooth(0.02, 0.86, k)) * Math.PI / 180, r = 3.9 - 0.5 * Math.sin(Math.PI * k), p = KIB.along(SPIN, t); return { from: [p[0] + Math.sin(a) * r, 0.62 + 0.5 * k, p[1] + Math.cos(a) * r], look: [p[0] * 0.9, 0.95, p[1] - 0.2], lens: 27, roll: 7 * Math.sin(Math.PI * k) }; } },
  // 9. the goal, at last, in front of him
  { seconds: 1.7, players: { nine: { path: [[0, 1.75, 23], [1.7, 0.9, 12.6]], clips: [[0, "sprint"]], mood: "determined" }, five: { path: [[0, -5, 15.5], [1.7, -1.9, 11.2]], clips: [[0, "run"]], look: "ball" }, keeper: { path: [[0, 0, 1], [1.7, 0.3, 2.6]], turn: 0, clips: [[0, "ready_shuffle"]] } },
    ball: [[0, "nine"]], camera: { follow: "nine", from: [-1.1, 0.75, 3.9], to: [-0.8, 0.9, 3.1], look: [0.1, 1.05, -4], lens: 24, shake: 1.3 } },
  // 10. the strike, boot first
  { seconds: 2, time: (s) => (s < 0.5 ? s * 0.62 : s < 1.5 ? 0.31 + (s - 0.5) * 0.14 : 0.45 + (s - 1.5) * 0.7), players: { nine: { at: [0.9, 12], turn: 180, clips: [[0, "shot_r"]], mood: "effort" } },
    ball: [[0, { meet: ["nine", "shot_r"] }], [0.42, { meet: ["nine", "shot_r"] }, "straight"], [0.95, [-2.9, 1.95, 0]]],
    camera: { from: [3.05, 0.28, 10.4], to: [2.75, 0.24, 10.55], look: [0.95, 0.5, 11.55], lens: 40, shake: 0.5 } },
  // 11. the same camera as the miss
  { seconds: 1.8, speed: 0.6, begin: 0.42, players: { nine: { at: [-0.8, 6.6], turn: 180, clips: [[0, "shot_r"]], mood: "effort" }, keeper: { at: [0.75, 1.5], turn: 0, clips: [[0, "ready_shuffle"], [0.5, "dive_right_low", { from: 0.08, blend: 0.12 }]], mood: "effort" } },
    ball: [[0, { meet: ["nine", "shot_r"] }], [0.42, { meet: ["nine", "shot_r"] }, "straight"], [0.85, [-1.75, 1.95, 0], "straight"], [0.98, [-2.0, 1.8, -1.55], "fly"], [1.5, [-1.85, 0.11, -1.25]]],
    camera: { from: [1.5, 0.45, -2.9], to: [1.3, 0.55, -2.7], look: [-0.35, 1.45, 6], lens: 24, shake: 0.8 } },
  // 12. arms out, goal behind him
  { seconds: 3, speed: 0.75, players: { nine: { path: [[0, 0.6, 10.5], [1.1, 1.2, 14.6], [1.6, 1.3, 15.4]], clips: [[0, "celebrate_safe"], [1.15, "celebrate_statue", { blend: 0.3, from: 0.15 }]], mood: [[0, "joy"], [1.6, "proud"]] }, keeper: { at: [-1.8, 1.6], turn: 180, clips: [[0, "dejected"]], mood: "sad" }, five: { at: [-3, 9], turn: 120, clips: [[0, "frustrated"]], mood: "sad" } },
    ball: [[0, [-1.85, 0.11, -1.25]]], camera: { from: [0.7, 0.42, 16.6], to: [1.0, 0.45, 19.0], look: [0.95, 1.25, 13.5], lookTo: [1.1, 1.2, 14], lens: 30, ease: "out" } },
  // 13. the boots, the line, the name
  { seconds: 3.8, players: { nine: { at: [0, 30], turn: 28, clips: [[0, "idle_relaxed"]] } }, ball: [[0, [0.62, 0.11, 30.35]]],
    camera: { from: [0.35, 0.2, 32.0], to: [0.3, 0.19, 31.7], look: [0.25, 0.62, 30], lens: 32, ease: "linear" } },
];

/** Grey everywhere but the boots, and colour inside a circle of `r` pixels round x, y. */
function grey(g, w, h, x, y, r) {
  const im = g.getImageData(0, 0, w, h), d = im.data, soft = h * 0.05;
  for (let i = 0, py = 0; py < h; py++) for (let px = 0; px < w; px++, i += 4) {
    const R = d[i], G = d[i + 1], B = d[i + 2]; let k = 0;
    if (r > 0) { const q = Math.hypot(px - x, py - y); k = q < r ? 1 : q > r + soft ? 0 : 1 - (q - r) / soft; }
    if (R > 60 && B > G * 1.18 && R > B * 1.12 && R > G * 1.7) k = 1;                      // the boots: pink, which no skin or sky is
    if (k < 1) { const l = Math.min(255, (R * 0.32 + G * 0.56 + B * 0.12) * 1.06), m = 1 - k; d[i] = R * k + l * m; d[i + 1] = G * k + l * m; d[i + 2] = B * k + l * 1.03 * m; }
  }
  g.putImageData(im, 0, 0);
}

window.FILM = {
  title: "Our example of the kit. Not an entry", file: "proof-film-NOT-AN-ENTRY", look: { base: "night", crowd: ["#e9edf5", "#2456ff", "#c9d2e6", "#f2c230", "#1a2140", "#7fa6ff"], post: { sat: 1.12 } },
  readsPixels: true,
  boards: { colour: "#0f1220", ink: "#ffffff", words: ["HALFTURN"] },
  cast: {
    nine: { ...me, kit: { shirt: "#2456ff", trim: "#ffffff", shorts: "#ffffff", socks: "#2456ff" } },
    past: { ...me, kit: { shirt: "#23262d", trim: "#8d929c", shorts: "#23262d", socks: "#23262d" } },
    four: { ...them, head: "h3", build: "tall", skin: "#e0ac69", number: 4 },
    five: { ...them, head: "h2", build: "tall", skin: "#8d5524", number: 5 },
    keeper: { head: "h8", build: "tall", skin: "#d9a066", number: 1, kit: { shirt: "#20c37a", trim: "#0e2a1e", shorts: "#20c37a", socks: "#20c37a" }, gloves: "#ffffff" },
  },
  shots,
  overlay(g, t, w, h) {
    const T8 = shots[7].start, x = w / 2, turn = t - (T8 + 0.55);
    if (turn < 1.6) {                                       // the colour starts at his feet
      let px = x, py = h * 0.8; if (turn > 0) { const v = KIB.bone("nine", "RightFoot").project(KIB.camera()); px = (v.x + 1) / 2 * w; py = (1 - v.y) / 2 * h; }
      grey(g, w, h, px, py, turn > 0 ? Math.pow(turn / 1.6, 2.2) * w * 1.25 : 0);
    }
    for (const s of [shots[1], shots[2], shots[3], shots[4]]) { const q = t - s.start; if (q >= 0 && q < 0.14) { g.fillStyle = `rgba(255,255,255,${0.75 * (1 - q / 0.14)})`; g.fillRect(0, 0, w, h); } }
    if (t < 0.7) { g.fillStyle = `rgba(0,0,0,${1 - t / 0.7})`; g.fillRect(0, 0, w, h); }
    const e = t - shots[12].start; if (e < 0) return;
    const dark = g.createLinearGradient(0, h * 0.3, 0, h * 0.72), a = smooth(0, 0.35, e); dark.addColorStop(0, `rgba(6,8,18,${0.93 * a})`); dark.addColorStop(1, "rgba(6,8,18,0)"); g.fillStyle = dark; g.fillRect(0, 0, w, h);
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff";
    // the name comes in upside down and makes half a turn
    const k = smooth(1.35, 1.85, e), up = smooth(1.35, 1.85, e);
    g.save(); g.globalAlpha = smooth(0.15, 0.4, e) * (1 - smooth(1.15, 1.35, e)); g.font = `900 ${h * 0.085}px ${FONT}`; g.fillText("It's all behind you.", x, h * 0.3); g.restore();
    if (e > 1.35) { g.save(); g.globalAlpha = smooth(1.35, 1.5, e); g.translate(x, h * 0.3); g.rotate(Math.PI * (1 - k)); g.font = `900 ${h * 0.17}px ${FONT}`; g.fillText("HALFTURN", 0, 0); g.restore();
      g.globalAlpha = smooth(2.0, 2.3, e); g.font = `700 ${h * 0.042}px ${FONT}`; g.fillText("It's all behind you.", x, h * 0.435); g.globalAlpha = 1; }
  },
  sounds: [
    [0.5, "sound-heartbeat", { gain: 0.95 }], [1.75, "sound-heartbeat", { gain: 0.95 }],
    [3.0, "sound-whoosh", { gain: 0.5 }], [3.22, "sound-kick-hard", { gain: 0.8 }], [3.9, "sound-crowd-ooh", { gain: 0.8 }], [4.9, "sound-whoosh", { gain: 0.4 }], [6.4, "sound-whoosh", { gain: 0.4 }],
    [8.0, "sound-hit", { gain: 0.7 }], [9.3, "sound-heartbeat", { gain: 0.9 }], [10.5, "sound-heartbeat", { gain: 1, rate: 1.1 }], [11.4, "sound-heartbeat", { gain: 1, rate: 1.2 }],
    [12.75, "sound-kick-soft", { gain: 0.9 }], [13.6, "sound-whoosh", { gain: 0.8, rate: 0.6 }], [TURN - 0.05, "sound-hit", { gain: 1 }],
    [TURN, "music-drift-150", { for: 15.4, gain: 0.75, fadeOut: 0.9 }],
    [20.64, "sound-kick-hard", { gain: 1 }], [22.33, "sound-net", { gain: 1 }], [22.35, "sound-crowd-roar", { gain: 1 }], [26.2, "sound-hit", { gain: 0.8 }], [27.55, "sound-whoosh", { gain: 0.9 }], [28.0, "sound-hit", { gain: 1 }],
  ],
  // the crowd is under water until he turns
  async sound(ac, out) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = await ac.decodeAudioData(KIBLIB.fileBytes("sound-crowd-loop.mp3")); s.loop = true;
    f.type = "lowpass"; f.frequency.setValueAtTime(260, 0); f.frequency.setValueAtTime(260, TURN); f.frequency.exponentialRampToValueAtTime(14000, TURN + 1.2);
    v.gain.setValueAtTime(0, 0); v.gain.linearRampToValueAtTime(0.9, 0.8); v.gain.setValueAtTime(0.9, TURN); v.gain.linearRampToValueAtTime(0.45, TURN + 1.2); v.gain.setValueAtTime(0.45, 28); v.gain.linearRampToValueAtTime(0, 30);
    s.connect(f).connect(v).connect(out); s.start(0); s.stop(30);
  },
};
// the label goes on last, so nothing in the film can cover it
const picture = window.FILM.overlay;
window.FILM.overlay = (g, t, w, h) => {
  g.save(); picture(g, t, w, h); g.restore();
  g.font = `700 ${h * 0.028}px ${FONT}`; g.textAlign = "left"; g.textBaseline = "top"; g.fillStyle = "rgba(0,0,0,.65)"; g.fillRect(0, 0, w * 0.335, h * 0.05); g.fillStyle = "#fff"; g.fillText("OUR EXAMPLE OF THE KIT. NOT AN ENTRY.", h * 0.012, h * 0.012);
};
})();
