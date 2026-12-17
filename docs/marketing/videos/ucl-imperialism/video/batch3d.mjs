// Render EVERY 3D slot of the practice war's plan (PRACTICE WAR ONLY, seed >= 5000 - war.mjs refuses anything else).
//   node batch3d.mjs <seed> [--jobs=2] [--only=regex] [--plan]      --plan writes the job list and stops
// For each slot3d segment: a move spec (specFromMoment), a track (makeMoment + trackOf at 30 fps), the real kits
// (the war's defender is at home and wears home; the visitor wears home unless the shirts clash, then away), a dark
// home crowd, then the director's live shots (and replay1 for last/final slots), filmed at 960x540 30 fps, cut to
// the slot's length around the key moment, encoded to clips3d/<id>.mp4 (1280x720 30 fps), strike frame kept as a
// small jpg, frames deleted. A shootout slot becomes 1-5 kicks (<id>-k1..), the last one the winning kick.
// Resumes: a job whose mp4 exists is skipped.
import fs from "fs";
import path from "path";
import { spawn, execFileSync } from "child_process";
import { practiceWar } from "./war.mjs";
import { buildPlan } from "./plan.mjs";
import { makeMoment, trackOf, specFromMoment } from "../match3d/moves/generate.mjs";
import { KITS } from "../match3d/kits.mjs";
import { shotsFor } from "../match3d/director.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = "/home/user/Tierlist/.recordings/ucl-imperialism/video/3d";
const FILM = path.join(HERE, "../match3d/moves/film-moves.mjs");
const flag = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const seed = +process.argv[2];
const JOBS = Math.min(2, +flag("jobs", "2"));      // other builders share the machine: never more than 2
const only = flag("only", "") ? new RegExp(flag("only", "")) : null;
const FPS = 30;
for (const d of ["tracks2", "work", "clips3d", "strikes", "logs2"]) fs.mkdirSync(`${OUT}/${d}`, { recursive: true });

const { run, clubs } = practiceWar(seed);
const plan = buildPlan(seed);
const REAL = JSON.parse(fs.readFileSync(path.join(HERE, "kits-real.json"), "utf8"));
// gaps in the game's club sheet (no shirt colour given): the clubs' well-known colours (REASONED, not from a sheet)
const FALLBACK = { Liverpool: ["#C8102E", "#F2F4F7"], "Man City": ["#6CABDD", "#17181A"], Arsenal: ["#EF0107", "#F2F4F7"],
  "Aston Villa": ["#670E36", "#95BFE5"], "Man United": ["#DA291C", "#F2F4F7"], "Slovan Bratislava": ["#58B2E8", "#F2F4F7"],
  LASK: ["#17181A", "#F2F4F7"], Viking: ["#0057A8", "#F2F4F7"], Sabah: ["#0A5EA8", "#F2F4F7"] };
function realKit(key, which) {
  const r = REAL[key]?.[which];
  let shirt = r?.shirtHex, trim = r?.trimHex, words = (r?.pattern || "").toLowerCase();
  if (!shirt) { const f = FALLBACK[key]; const c = Object.values(clubs).find(c => c.key === key); shirt = f ? f[which === "home" ? 0 : 1] : (which === "home" ? c?.c1 : c?.c2) ?? "#cccccc"; trim = trim ?? (which === "home" ? f?.[1] : f?.[0]) ?? "#17181a"; }
  trim = trim ?? "#17181a";
  const pattern = /stripes/.test(words) ? { kind: "stripes", colour: trim } : /stripe|band|sash/.test(words) ? { kind: "band", colour: trim } : null;
  return { shirt, trim, shorts: /white shorts/.test(words) ? "#f2f4f7" : shirt, socks: shirt, pattern };
}
const dark = h => "#" + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.72).toString(16).padStart(2, "0")).join("");
const slug = s => String(s ?? "").normalize("NFD").replace(/[^A-Za-z0-9]+/g, "").slice(0, 14);

// stricter than KITS.clash (90): red v claret (Arsenal v Villa, 144 apart) was SEEN to be hard to tell apart on wide shots
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const clash = (a, b) => { const p = rgb(a.shirt), q = rgb(b.shirt); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 170; };
function dress(tr, ev, spec) {
  const homeKey = clubs[ev.def].key, awayKey = clubs[ev.att].key;
  const home = realKit(homeKey, "home"), awayH = realKit(awayKey, "home");
  const awayA = realKit(awayKey, "away"), far = k => { const p = rgb(home.shirt), q = rgb(k.shirt); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  let away = !clash(home, awayH) ? awayH : far(awayA) >= far(awayH) ? awayA : awayH;
  if (far(away) < 110) away = { ...away, shirt: "#f2f4f7", shorts: "#f2f4f7", socks: "#f2f4f7", pattern: null };   // both too close (PSG v Barcelona): a plain white change kit (REASONED, not their real third)
  const bySide = { att: spec.att === homeKey ? home : away, def: spec.def === homeKey ? home : away };
  tr.kits = { ...tr.kits, att: bySide.att, def: bySide.def };
  for (const m of tr.men) if ((m.team === "att" || m.team === "def") && !m.keeper) m.kit = bySide[m.team];
  // keepers: a colour far from both outfield shirts and from each other (no keeper kits in the club sheet)
  const GK = ["#16a34a", "#7c3aed", "#111111", "#ffe81a", "#ff6a00", "#00b5d8", "#e5007e", "#9ca3af"];
  const dist = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  const gkFor = (avoid, salt) => GK.map((c, i) => [Math.min(...avoid.map(a => dist(a, c))) + ((salt + i) % 3) * 8, c]).sort((x, y) => y[0] - x[0])[0][1];
  const salt = [...homeKey + awayKey].reduce((a, ch) => a + ch.charCodeAt(0), 0);
  const gkH = gkFor([home.shirt, away.shirt], salt), gkA = gkFor([home.shirt, away.shirt, gkH], salt + 1);
  const gkKit = c => ({ shirt: c, trim: "#111111", shorts: c, socks: c, pattern: null });
  const gkBySide = { att: spec.att === homeKey ? gkKit(gkH) : gkKit(gkA), def: spec.def === homeKey ? gkKit(gkH) : gkKit(gkA) };
  tr.kits = { ...tr.kits, gkAtt: gkBySide.att, gkDef: gkBySide.def };
  for (const m of tr.men) if (m.keeper && (m.team === "att" || m.team === "def")) m.kit = gkBySide[m.team];
  tr.crowd = dark(clubs[ev.def].c1);
  tr.crowdAway = dark(away.shirt);   // the away end: the visitors. 0.72, not 0.45: at 0.45 the night stands read as empty (SEEN, first frames)
  return { home: homeKey, away: awayKey };
}

// the jobs
// VAR / injury / yellow (moments.mjs incidents) -> the generator's own types: var, injury, yellow (17 Dec 2026).
// var: the goal it checks (same finish), and the decision is always "goal" (the engine never rules one out).
// yellow: like a red, the booked man is the "def" side's villain. injury: the generator picks the victim by position.
const REASON = { offside: "Possible offside", handball: "Possible handball", foul_in_build_up: "Possible foul in the build-up", penalty_review: "Possible handball" };
function incidentMoment(ev, m) {
  if (m.type === "var_check") { const goal = ev.moments.find(x => x.type === "goal" && x.min === m.min && x.name === m.name) || {};
    return { ...goal, type: "var", finish: goal.finish, side: m.side, name: m.name, min: m.min }; }
  if (m.type === "yellow_bad_tackle") return { ...m, type: "red" };   // sides as a red; the type goes back to yellow below
  return { ...m, type: m.kind3d, name: undefined, side: m.side };
}
function incidentSpec(ev, m, spec) {
  if (m.type === "var_check") return { ...spec, type: "var", decision: "goal", reason: REASON[m.check] || "Possible offside" };
  if (m.type === "yellow_bad_tackle") return { ...spec, type: "yellow", finish: undefined };
  if (m.type === "injury") return { ...spec, type: "injury", finish: undefined };
  return spec;
}
const jobs = [];
const segs = plan.segments.filter(s => s.kind === "slot3d");
for (const sg of segs) {
  const sl = sg.slot3d, g = sg.game, ev = run.events.find(e => e.turn === g);
  if (sl.type === "shootout") {
    const n = Math.max(1, Math.min(5, Math.round(sg.dur / 4.5)));
    const win = ev.winner, lose = win === ev.att ? ev.def : ev.att;
    const per = sg.dur / n;
    for (let i = 0; i < n; i++) {
      const last = i === n - 1, kicker = last ? win : (n - 1 - i) % 2 ? lose : win;   // ends: loser's miss, then the winner's kick
      const saved = !last && i === n - 2 && kicker === lose;
      const fake = { ...ev, att: kicker, def: kicker === ev.att ? ev.def : ev.att, xiAtt: kicker === ev.att ? ev.xiAtt : ev.xiDef, xiDef: kicker === ev.att ? ev.xiDef : ev.xiAtt };
      const m = { type: "shootout", side: "att", min: 120, passes: 0, saved };
      const id = `g${g}-shootout-k${i + 1}`;
      jobs.push({ id, slot: sg.id, key: sl.key, part: i, parts: n, dur: per, replay: false, ev, spec: { ...specFromMoment(fake, m, clubs, { id, seed: `practice|${g}|pk|${i}` }), saved }, kickClub: clubs[kicker].key });
    }
    continue;
  }
  const m = ev.moments.find(x => `${g}|${x.type}|${x.min}|${x.name}` === sl.key);
  const id = `g${g}-${sl.type}-${sl.min}-${slug(sl.name?.split(" ").at(-1))}`;
  jobs.push({ id, slot: sg.id, key: sl.key, part: 0, parts: 1, dur: sg.dur, replay: sl.replay, ev, spec: incidentSpec(ev, m, specFromMoment(ev, m.kind3d ? incidentMoment(ev, m) : m, clubs, { id })) });
}
fs.writeFileSync(`${OUT}/jobs.json`, JSON.stringify(jobs.map(({ ev, ...j }) => j), null, 1));
console.log(`${jobs.length} jobs for ${segs.length} slots, ${segs.reduce((a, s) => a + s.dur, 0).toFixed(0)} s on screen`);
if (process.argv.includes("--plan")) process.exit(0);

const sh = (cmd, args, log) => new Promise((res, rej) => {
  const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
  p.stdout.on("data", d => fs.appendFileSync(log, d)); p.stderr.on("data", d => fs.appendFileSync(log, d));
  p.on("close", c => c ? rej(new Error(`${cmd} exit ${c}`)) : res());
});

// window around the key moment, in live-segment frame indices; replay slots also get a replay1 window
// the net camera may END a clip at most about 1 in 8 slots, and never twice running in one game (coordinator, from the
// first 15 clips: it ended 4 of 15). Other director seeds are tried first; else the window slides on past it.
const NET = { used: 0, seen: 0, lastGame: {} };
function windowsFor(tr, j, seed) {
  const film = shotsFor(tr, { fps: FPS, seed });
  const live = film.segments.find(s => s.name === "live"), rep = film.segments.find(s => s.name === "replay1");
  const vc = film.segments.find(s => s.name === "var_check"), vr = film.segments.find(s => s.name === "var_review");
  if (j.spec.type === "var" && vc && vr) {   // VAR: the ref's hand to his ear, the run to the monitor, the review, the signal (the director's own VAR shots)
    const n = Math.round(j.dur * FPS), Lc = vc.frames.length, f0 = Lc + Math.max(0, Math.min(60, vr.frames.length - n));   // 2 s into the review: the ref at the monitor, then the signal
    const out = [{ segs: "var_check,var_review", from: f0, to: Math.min(Lc + vr.frames.length, f0 + n), strike: Lc }];
    return { out, endType: "var", live: vc, L: Lc, typeAt: () => "var", k: Lc };
  }
  const beats = [...tr.beats].sort((a, b) => a.t - b.t);
  const strike = j.spec.type === "var" ? beats.find(b => b.kind === "var_review") ?? beats[0] : beats.find(b => ["shot", "header"].includes(b.kind)) ?? beats.find(b => ["contact", "foul", "tackle"].includes(b.kind)) ?? beats[0];
  const card = beats.find(b => b.kind === "card");
  const idx = (frames, t) => { let k = frames.findIndex(f => f.t >= t); return k < 0 ? frames.length - 1 : k; };
  const liveDur = j.replay ? j.dur * 0.55 : j.dur;
  const n = Math.round(liveDur * FPS), L = live.frames.length;
  const k = idx(live.frames, strike.t);
  let pre = j.spec.type === "red" || j.spec.type === "var" ? 1.2 * FPS : j.spec.type === "shootout" ? Math.min(n - 1.4 * FPS, 1.8 * FPS) : Math.round(n * 0.55);
  let from = Math.max(0, Math.round(k - pre)), to = Math.min(L, from + n);
  if (card) to = Math.min(L, Math.max(to, idx(live.frames, card.t) + FPS));
  from = Math.max(0, Math.min(from, to - n));
  const typeAt = i => live.shots[live.frames[Math.max(0, Math.min(L - 1, i))].shot]?.type;
  const out = [{ segs: "live", from, to, strike: k }];
  if (j.replay && rep) {
    const rn = Math.round((j.dur - liveDur) * FPS), rk = idx(rep.frames, strike.t);
    const rf = Math.max(0, Math.min(rep.frames.length - rn, rk - Math.round(rn * 0.5)));
    out.push({ segs: "live,replay1", from: L + rf, to: L + Math.min(rep.frames.length, rf + rn) });
  }
  return { out, endType: typeAt(to - 1), live, L, typeAt, k };
}
function windows(tr, j) {
  const game = +j.id.match(/^g(\d+)/)[1];
  const allowed = () => NET.lastGame[game] !== true && (NET.used + 1) / (NET.seen + 1) <= 1 / 8;
  let pick = null;
  for (const sd of [j.id, `${j.id}|b`, `${j.id}|c`, `${j.id}|d`]) { const w = windowsFor(tr, j, sd); w.seed = sd; if (!pick) pick = w; if (w.endType !== "netcam") { pick = w; break; } }
  if (pick.endType === "netcam" && !allowed()) {   // slide on to the next shot, keeping the strike in
    const W0 = pick.out[0]; let e = W0.to - 1; while (e < pick.L - 1 && pick.typeAt(e) === "netcam") e++;
    const shift = Math.min(e + 12 - W0.to, W0.strike - W0.from - 9);
    if (shift > 0 && W0.to + shift <= pick.L) { W0.from += shift; W0.to += shift; pick.endType = pick.typeAt(W0.to - 1); }
  }
  NET.seen++; const net = pick.endType === "netcam"; if (net) NET.used++; NET.lastGame[game] = net;
  pick.out.forEach(w => w.seed = pick.seed); pick.out[0].endType = pick.endType;
  return pick.out;
}

async function doJob(j) {
  const mp4 = `${OUT}/clips3d/${j.id}.mp4`;
  if (fs.existsSync(mp4)) return "skip";
  const log = `${OUT}/logs2/${j.id}.txt`; fs.writeFileSync(log, "");
  const M = makeMoment(j.spec), tr = trackOf(M, FPS);
  const dressed = dress(tr, j.ev, j.spec);
  const tf = `${OUT}/tracks2/${j.id}.json`; fs.writeFileSync(tf, JSON.stringify(tr));
  const W = windows(tr, j);
  const dir = `${OUT}/work/${j.id}`; fs.mkdirSync(dir, { recursive: true });
  for (const w of W) await sh("node", [FILM, tf, dir, "--w=960", "--h=540", `--fps=${FPS}`, `--segs=${w.segs}`, `--seed=${w.seed}`, `--from=${w.from}`, `--to=${w.to}`], log);
  const frames = fs.readdirSync(dir).filter(f => f.endsWith(".jpg")).sort();
  if (!frames.length) throw new Error("no frames");
  const sk = `f${String(W[0].strike).padStart(4, "0")}.jpg`;
  const strikeF = frames.includes(sk) ? sk : frames[Math.floor(frames.length / 2)];
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${dir}/${strikeF}`, "-vf", "scale=480:270", `${OUT}/strikes/${j.id}.jpg`]);
  fs.writeFileSync(`${dir}/list.txt`, frames.map(f => `file '${f}'\nduration ${1 / FPS}`).join("\n") + `\nfile '${frames.at(-1)}'\n`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${dir}/list.txt`, "-vf", `fps=${FPS},scale=1280:720:flags=lanczos,setsar=1`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", mp4]);
  fs.rmSync(dir, { recursive: true, force: true });           // frames gone as soon as the clip is encoded
  fs.appendFileSync(`${OUT}/clips3d/done.jsonl`, JSON.stringify({ id: j.id, key: j.key, slot: j.slot, part: j.part, parts: j.parts, frames: frames.length, dur: j.dur, ...dressed, strike: strikeF, windows: W, missing: tr.meta?.missingLikeness?.length ?? null }) + "\n");
  return `${frames.length} frames`;
}

// the ones Harry will judge first: every non-goal moment, shootouts, the replayed last games, each finish once; repeats last
const seenFinish = new Set();
const pri = j => { if (j.spec.type !== "goal" || j.replay) return 0; const f = j.spec.finish; if (!seenFinish.has(f)) { seenFinish.add(f); return 0; } return 1; };
const todo = jobs.map(j => [pri(j), j]).sort((a, b) => a[0] - b[0]).map(x => x[1]).filter(j => !only || only.test(j.id));
let next = 0, done = 0; const T0 = Date.now();
async function worker() {
  while (next < todo.length) {
    const j = todo[next++];
    try { const r = await doJob(j); done++; console.log(`[${done}/${todo.length}] ${j.id} ${r} ${((Date.now() - T0) / 60000).toFixed(1)} min`); }
    catch (e) { console.log(`FAIL ${j.id} ${String(e).slice(0, 200)}`); fs.appendFileSync(`${OUT}/clips3d/fail.txt`, `${j.id} ${e}\n`); }
  }
}
await Promise.all(Array.from({ length: JOBS }, worker));
console.log(`ALL DONE in ${((Date.now() - T0) / 60000).toFixed(0)} min`);
