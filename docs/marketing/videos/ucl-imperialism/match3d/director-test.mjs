// Test bench for director.mjs, until the 22-man move generator (match3d/moves/) lands.
//   node director-test.mjs plan <out-dir> [--fps=15] [--w=960 --h=540] [--only=long,g4,card]
//      -> <out>/film-<moment>.json (the shot list) and <out>/takes/<moment>-<segment>.json (one per segment, for film.mjs)
//   node director-test.mjs reel <out-dir> [--fps=15]
//      -> <out>/reel.mp4 (every segment, the shot name burnt in, top-left) and <out>/sheet.jpg (one labelled still per shot)
// Moments: "long" = a fake 22-man move (three passes, a long shot into the top corner, the run to the corner flag);
// "card" = a fake 22-man foul and red card (the referee is a man in black); "g4" = an existing make-tracks take
// (the header, ../../../../../.recordings/ucl-imperialism/match-test/takes/g4-main.json), read through its engine frames.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { shotsFor, takeFor } from "./director.mjs";

const [cmd, outArg] = process.argv.slice(2);
const flag = (k, d) => { const a = process.argv.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const out = path.resolve(outArg ?? "/home/user/Tierlist/.recordings/ucl-imperialism/director-test");
const FPS = +flag("fps", "15");
const W = +flag("w", "960"), H = +flag("h", "540");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

// ── a fake 22-man track ───────────────────────────────────────────────────────────────────────────────────────
// Men either follow keyframes (the ones in the move) or hold a formation spot that slides with the ball.
function along(keys, t) { // keys [[t,x,y],...]: eased between keys
  if (t <= keys[0][0]) return { x: keys[0][1], y: keys[0][2] };
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [ta, xa, ya] = keys[i - 1], [tb, xb, yb] = keys[i]; const k = ease((t - ta) / (tb - ta || 1)); return { x: xa + (xb - xa) * k, y: ya + (yb - ya) * k }; }
  const l = keys[keys.length - 1]; return { x: l[1], y: l[2] };
}
function fakeTrack({ id, dur, us, them, extra = [], ballAt, beats, keeperDive, meta }) {
  const frames = [];
  for (let i = 0; i <= Math.round(dur * 30); i++) {
    const t = i / 30, b = ballAt(t);
    const men = [];
    const slide = (spot, k, team) => ({ x: spot[0] + (b.x - 34) * k, y: spot[1] + (team === "us" ? -1 : 1) * 0 + (b.y - 40) * k * 0.4 });
    for (const [team, list] of [["us", us], ["them", them]]) for (const m of list) {
      let p = m.keys ? along(m.keys, t) : slide(m.spot, m.role === "keeper" ? (m.id === meta.keeper ? 0.06 : 0) : 0.3, team);
      if (m.id === meta.keeper) p = { x: clamp(34 + (b.x - 34) * 0.12, 31, 37), y: m.spot[1] };
      const man = { id: m.id, team, role: m.role, name: m.name, x: p.x, y: p.y, z: 0 };
      if (m.id === meta.keeper && keeperDive) Object.assign(man, keeperDive(t));
      men.push(man);
    }
    for (const m of extra) { const p = along(m.keys, t); men.push({ id: m.id, team: "ref", role: "ref", x: p.x, y: p.y, z: 0 }); }
    frames.push({ t, men, ball: b });
  }
  return { frames, beats, meta };
}
const US = (keys) => [
  { id: "u1", role: "keeper", spot: [34, 98] },
  { id: "u2", spot: [10, 66] }, { id: "u3", spot: [26, 70] }, { id: "u4", spot: [42, 70] }, { id: "u5", spot: [58, 66] },
  { id: "u6", spot: [14, 46] }, { id: "u7", spot: [28, 50], ...keys.u7 }, { id: "u8", spot: [40, 50], ...keys.u8 }, { id: "u9", spot: [55, 45], ...keys.u9 },
  { id: "u10", spot: [27, 27], ...keys.u10 }, { id: "u11", spot: [42, 25], ...keys.u11 },
];
const THEM = (keys) => [
  { id: "t1", role: "keeper", spot: [34, 2.2] },
  { id: "t2", spot: [12, 15] }, { id: "t3", spot: [27, 12.5] }, { id: "t4", spot: [41, 12.5], ...keys.t4 }, { id: "t5", spot: [56, 15] },
  { id: "t6", spot: [16, 27] }, { id: "t7", spot: [29, 25], ...keys.t7 }, { id: "t8", spot: [40, 25] }, { id: "t9", spot: [52, 27] },
  { id: "t10", spot: [30, 44] }, { id: "t11", spot: [40, 45] },
];

function longShot() {
  // u8 → u9 (wide right), u9 carries and cuts it back to u7 at 32 m, one touch, a curling shot into the top corner
  const pA = [40, 50], pB = [56, 41], pB2 = [53.5, 36.5], pC = [36.8, 32.5], strike = [36.4, 31.6];
  const T = { p1: 0.5, a1: 1.55, p2: 2.5, a2: 3.55, touch: 3.6, shot: 4.15 };
  const flight = 1.15, goalT = T.shot + flight, corner = [31.0, 0, 2.15];
  const ballAt = (t) => {
    const g = (a, b, k) => ({ x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: 0.11 });
    if (t < T.p1) return g([pA[0] - 0.5, pA[1] - 0.6], pA, 0);
    if (t < T.a1) return g(pA, pB, 1 - (1 - (t - T.p1) / (T.a1 - T.p1)) ** 1.4);
    if (t < T.p2) { const k = (t - T.a1) / (T.p2 - T.a1); return g([pB[0] - 0.6, pB[1] - 0.5], [pB2[0] - 0.6, pB2[1] - 0.6], ease(k)); }
    if (t < T.a2) return g([pB2[0] - 0.6, pB2[1] - 0.6], pC, 1 - (1 - (t - T.p2) / (T.a2 - T.p2)) ** 1.4);
    if (t < T.shot) return g(pC, strike, ease((t - T.a2) / (T.shot - T.a2)));
    if (t < goalT) { const u = (t - T.shot) / flight; const x = strike[0] + (corner[0] - strike[0]) * u + Math.sin(Math.PI * u) * 2.6, y = strike[1] * (1 - u), z = 0.11 + (corner[2] - 0.11) * u + 4 * 2.4 * u * (1 - u); return { x, y, z }; }
    const k = clamp((t - goalT) / 0.5, 0, 1); return { x: corner[0] - 0.3 * k, y: -1.7 * ease(k), z: Math.max(0.11, corner[2] * (1 - k) ** 2) };
  };
  const keys = {
    u8: { keys: [[0, 40.5, 50.6], [0.5, 40.3, 50.4], [2.0, 41, 44], [4.0, 42, 36], [5.6, 43, 33], [9.5, 56, 13]] },
    u9: { keys: [[0, 57, 44], [1.5, 56.5, 41.6], [2.5, 54.1, 37.1], [3.6, 52, 34], [5.6, 51, 29], [9.5, 60, 11.5]] },
    u7: { name: "the shooter", keys: [[0, 30, 46], [2.5, 33, 38], [3.5, 36.6, 33.2], [4.15, 36.9, 32.2], [4.6, 37.6, 31.0], [5.5, 41, 28], [9.5, 61.5, 9.5]] },
    u10: { keys: [[0, 27, 28], [4.0, 30, 22], [5.6, 33, 20], [9.5, 58.5, 12.5]] },
    u11: { keys: [[0, 43, 27], [4.0, 42, 20], [5.6, 44, 18], [9.5, 62, 13.5]] },
    t7: { keys: [[0, 30, 26], [3.6, 33.5, 27.5], [4.3, 35.2, 28.8], [9.5, 35, 24]] },
    t4: { keys: [[0, 41, 13], [4.0, 39.5, 14], [9.5, 37, 9]] },
  };
  const beats = [
    { t: T.p1, kind: "pass", who: "u8", to: "u9" }, { t: T.p2, kind: "pass", who: "u9", to: "u7" }, { t: T.touch, kind: "touch", who: "u7" },
    { t: T.shot, kind: "shot", who: "u7", finish: "long", mode: "curl" }, { t: goalT, kind: "goal", who: "u7" }, { t: goalT + 0.6, kind: "celebration", who: "u7" },
  ];
  const keeperDive = (t) => { const k = clamp((t - (goalT - 0.55)) / 0.45, 0, 1); return { dive: -1.5 * k, lunge: k, dir: -1, saveKind: k > 0 ? "high" : null }; };
  return fakeTrack({ id: "long", dur: 9.5, us: US(keys), them: THEM(keys), ballAt, beats, keeperDive, meta: { id: "long-shot", keeper: "t1", attTeam: "us", goalY: 0, big: true, scorer: "u7" } });
}

function redCard() {
  // u10 runs at the back line with the ball; t4 comes across and takes him out from the side; the referee runs in
  const T = { foul: 2.2, card: 3.8 };
  const run = [[0, 30, 34], [T.foul, 35, 22.5], [T.foul + 0.5, 35.6, 21.6], [6.5, 35.8, 21.4]];
  const ballAt = (t) => { if (t < T.foul) { const p = along(run, t); return { x: p.x + 0.5, y: p.y - 0.7, z: 0.11 }; } const k = clamp((t - T.foul) / 1.2, 0, 1); return { x: 35.5 + 4 * (1 - (1 - k) ** 2), y: 21.8 - 2.5 * (1 - (1 - k) ** 2), z: 0.11 }; };
  const keys = {
    u10: { name: "the fouled man", keys: run },
    t4: { name: "the offender", keys: [[0, 41, 15], [1.4, 39.5, 19], [T.foul, 36.2, 22.2], [T.foul + 0.6, 35.6, 23.2], [T.card - 0.3, 34.2, 24.6], [6.5, 33.6, 25.4]] },
    u11: { keys: [[0, 42, 28], [3, 39, 25], [6.5, 37.5, 24]] },
    t7: { keys: [[0, 30, 26], [3, 33, 25], [6.5, 33.5, 26.5]] },
  };
  const extra = [{ id: "ref", keys: [[0, 24, 46], [T.foul, 28, 33], [T.card - 0.4, 32.4, 26.4], [6.5, 32.2, 26.2]] }];
  const beats = [{ t: 0.2, kind: "touch", who: "u10" }, { t: T.foul, kind: "contact", who: "t4", to: "u10" }, { t: T.card, kind: "card", who: "t4", ref: "ref", colour: "red" }];
  return fakeTrack({ id: "card", dur: 6.5, us: US(keys), them: THEM(keys), extra, ballAt, beats, meta: { id: "red-card", keeper: "t1", attTeam: "us", goalY: 0, big: true, ref: "ref" } });
}

// an existing make-tracks take, read through its own engine frames
function fromTake(file) {
  const tk = JSON.parse(fs.readFileSync(file, "utf8"));
  const beats = [];
  const seen = new Set();
  for (const fr of tk.frames) for (const g of fr.frame.figures) if (g.act && !seen.has(g.sid + g.act.start)) {
    seen.add(g.sid + g.act.start);
    const t = g.act.start - 1000 + (g.act.kind === "touch" ? 0.12 : 0.32);
    beats.push(g.act.kind === "shot" ? { t, kind: "shot", who: g.sid, finish: g.act.mode === "header" ? "header" : tk.goal.kind } : { t, kind: g.act.kind, who: g.sid });
  }
  beats.push({ t: tk.goalT, kind: "goal", who: beats.find((b) => b.kind === "shot")?.who });
  const frames = tk.frames.map((fr) => ({
    t: fr.clipT, engine: fr.frame, ball: fr.frame.ball,
    men: [...fr.frame.figures.map((g) => ({ id: g.sid, team: g.team, x: g.x, y: g.y })), { id: "gk", team: "them", role: "keeper", x: fr.frame.keeper.x, y: fr.frame.keeper.y }],
  }));
  return { track: { frames, beats, meta: { id: `g${tk.goal.n}`, keeper: "gk", goalY: 0, big: true, scorer: beats.find((b) => b.kind === "shot")?.who } }, kits: tk.kits };
}

const KITS_FAKE = { atk: { shirt: "#f4f4f4", shorts: "#f4f4f4" }, def: { shirt: "#d71920", shorts: "#141414" }, gk: { shirt: "#7c3aed", shorts: "#7c3aed" }, gk2: { shirt: "#16a34a", shorts: "#16a34a" }, ref: { shirt: "#111111", shorts: "#111111" } };

if (cmd === "plan") {
  fs.mkdirSync(`${out}/takes`, { recursive: true });
  const only = flag("only", "long,g4,card").split(",");
  const moments = [];
  if (only.includes("long")) moments.push({ name: "long", track: longShot(), kits: KITS_FAKE, seed: flag("seed-long", "a") });
  if (only.includes("card")) moments.push({ name: "card", track: redCard(), kits: KITS_FAKE, seed: flag("seed-card", "a") });
  if (only.includes("g4")) { const { track, kits } = fromTake("/home/user/Tierlist/.recordings/ucl-imperialism/match-test/takes/g4-main.json"); moments.push({ name: "g4", track, kits: { ...kits, ref: KITS_FAKE.ref }, seed: flag("seed-g4", "a") }); }
  for (const m of moments) {
    const film = shotsFor(m.track, { fps: FPS, seed: m.seed });
    fs.writeFileSync(`${out}/film-${m.name}.json`, JSON.stringify({ ...film, segments: film.segments.map((s) => ({ ...s, frames: undefined, n: s.frames.length })) }, null, 1));
    for (const s of film.segments) {
      const tk = takeFor(m.track, film, s.name, m.kits, { W, H });
      fs.writeFileSync(`${out}/takes/${m.name}-${s.name}.json`, JSON.stringify(tk));
      console.log(`${m.name}-${s.name}: ${tk.n} frames @${FPS} (${s.speed}x) ` + s.shots.map((x) => `${x.type}[${x.f0}-${x.f1}]@${x.safe.where}${x.safe.clear ? "" : "*"}`).join(" | "));
    }
  }
}

if (cmd === "reel") {
  // one mp4: every segment in order, its shot's name in the corner; then a sheet with one labelled still per shot
  const takes = fs.readdirSync(`${out}/takes`).filter((f) => f.endsWith(".json")).sort((a, b) => { const o = (n) => ["long", "g4", "card"].indexOf(n.split("-")[0]) * 10 + (n.includes("live") ? 0 : +n.match(/replay(\d)/)?.[1] || 5); return o(a) - o(b); });
  const ff = (args) => execFileSync("ffmpeg", ["-loglevel", "error", "-y", ...args], { stdio: "inherit" });
  const font = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf";
  fs.mkdirSync(`${out}/seg`, { recursive: true });
  const segs = [], stills = [];
  for (const f of takes) {
    const name = f.replace(".json", ""), tk = JSON.parse(fs.readFileSync(`${out}/takes/${f}`, "utf8")), dir = `${out}/frames/${name}`;
    const have = fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => /^f\d+\.jpg$/.test(x)).length : 0;
    if (have < tk.n) { console.log(`${name}: ${have}/${tk.n} frames, skipped`); continue; }
    const esc = (s) => s.replace(/[:']/g, " ");
    const draws = tk.shots.map((s) => `drawtext=fontfile=${font}:text='${esc(`${name.split("-")[0]} · ${s.label}`)}':x=18:y=16:fontsize=${Math.round(H / 26)}:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=8:enable='between(n,${s.f0},${s.f1 - 1})'`);
    // the caption-safe box, drawn as a thin outline so it can be checked by eye
    const boxes = tk.shots.map((s) => `drawbox=x=${Math.round(s.safe.x * W)}:y=${Math.round(s.safe.y * H)}:w=${Math.round(s.safe.w * W)}:h=${Math.round(s.safe.h * H)}:color=${s.safe.clear ? "lime" : "orange"}@0.7:t=2:enable='between(n,${s.f0},${s.f1 - 1})'`);
    const seg = `${out}/seg/${name}.mp4`;
    ff(["-framerate", String(FPS), "-i", `${dir}/f%04d.jpg`, "-vf", [...boxes, ...draws, "format=yuv420p"].join(","), "-c:v", "libx264", "-crf", "20", "-r", String(FPS), seg]);
    segs.push(seg);
    for (const [k, s] of tk.shots.entries()) {
      const i = Math.min(tk.n - 1, Math.round(s.f0 + (s.f1 - s.f0) * 0.55));
      const st = `${out}/seg/still-${name}-${k}.jpg`;
      ff(["-i", `${dir}/f${String(i).padStart(4, "0")}.jpg`, "-vf", `scale=480:-1,drawtext=fontfile=${font}:text='${esc(`${name} ${k + 1}. ${s.label}`)}':x=8:y=8:fontsize=17:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=5`, "-q:v", "3", st]);
      stills.push(st);
    }
  }
  fs.writeFileSync(`${out}/seg/list.txt`, segs.map((s) => `file '${s}'`).join("\n"));
  ff(["-f", "concat", "-safe", "0", "-i", `${out}/seg/list.txt`, "-c", "copy", `${out}/reel.mp4`]);
  const cols = 4, rows = Math.ceil(stills.length / cols);
  const ins = stills.flatMap((s) => ["-i", s]);
  const pads = stills.length < cols * rows ? `,pad=iw:ih` : "";
  ff([...ins, "-filter_complex", `${stills.map((_, i) => `[${i}]`).join("")}xstack=inputs=${stills.length}:layout=${stills.map((_, i) => `${(i % cols) ? Array.from({ length: i % cols }, () => "w0").join("+") : "0"}_${Math.floor(i / cols) ? Array.from({ length: Math.floor(i / cols) }, () => "h0").join("+") : "0"}`).join("|")}:fill=black${pads}`, "-q:v", "3", `${out}/sheet.jpg`]);
  console.log(`${out}/reel.mp4, ${out}/sheet.jpg (${stills.length} shots)`);
}
