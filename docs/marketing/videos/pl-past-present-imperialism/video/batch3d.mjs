// Render EVERY 3D slot of the PL Past & Present plan. Adapted from ucl-imperialism/video/batch3d.mjs (same steps:
// spec -> track -> kits -> director's shots -> film -> clip -> strike still -> frames deleted); what differs:
// the war and plan come through ./config.mjs, the kits are ../data/kits.mjs, the 3D page is our own copy (--www),
// and --part=i/n splits the job list so two copies can run side by side (never more than 2 processes in all).
//   node batch3d.mjs <seed> [--jobs=1] [--part=0/2] [--only=regex] [--plan]
//   PL_LOCKED=1 node batch3d.mjs 0 ...     the locked war, written under SPOILER-locked (never open it)
import fs from "fs";
import path from "path";
import { spawn, execFileSync } from "child_process";
const HERE = path.dirname(new URL(import.meta.url).pathname);
process.env.IMP_DATA = path.join(HERE, "../data");
process.env.IMP_KITS = path.join(HERE, "../data/kits.mjs");
const CFG = (await import("./config.mjs")).default;
const { practiceWar } = await import("../../ucl-imperialism/video/war.mjs");
const { buildPlan } = await import("../../ucl-imperialism/video/plan.mjs");
const { makeMoment, trackOf, specFromMoment } = await import("../../ucl-imperialism/match3d/moves/generate.mjs");
const { shotsFor } = await import("../../ucl-imperialism/match3d/director.mjs");
const { kits: KITS_PL } = await import("../data/kits.mjs");
const OUT = path.join(CFG.out, "3d");
const FILM = path.join(HERE, "../../ucl-imperialism/match3d/moves/film-moves.mjs");
const WWW = "/home/user/Tierlist/.recordings/pl-past-present/moves-www";
const flag = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const seed = +process.argv[2] || 5000;   // locked mode ignores it (config.mjs)
const JOBS = Math.min(2, +flag("jobs", "1"));
const [PART, PARTS] = flag("part", "0/1").split("/").map(Number);      // other builders share the machine: never more than 2
const only = flag("only", "") ? new RegExp(flag("only", "")) : null;
const FPS = 30;
for (const d of ["tracks2", "work", "clips3d", "strikes", "logs2"]) fs.mkdirSync(`${OUT}/${d}`, { recursive: true });

const { run, clubs } = practiceWar(seed);
const plan = CFG.patchPlan(buildPlan(seed));
const realKit = (key, which) => KITS_PL[key][which];
const dark = h => "#" + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * 0.45).toString(16).padStart(2, "0")).join("");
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
  tr.crowdAway = dark(dark(away.shirt));   // the away end: the visitors, darker still
  return { home: homeKey, away: awayKey };
}

// the jobs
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
  jobs.push({ id, slot: sg.id, key: sl.key, part: 0, parts: 1, dur: sg.dur, replay: sl.replay, ev, spec: specFromMoment(ev, m, clubs, { id }) });
}
fs.writeFileSync(`${OUT}/jobs.json`, JSON.stringify(jobs.map(({ ev, ...j }) => j), null, 1));
console.log(`${jobs.length} jobs for ${segs.length} slots, ${segs.reduce((a, s) => a + s.dur, 0).toFixed(0)} s on screen`);
if (process.argv.includes("--plan")) process.exit(0);
if (PARTS > 1) console.log(`part ${PART} of ${PARTS}`);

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
  const beats = [...tr.beats].sort((a, b) => a.t - b.t);
  const strike = beats.find(b => ["shot", "header"].includes(b.kind)) ?? beats.find(b => ["contact", "foul", "tackle"].includes(b.kind)) ?? beats[0];
  const card = beats.find(b => b.kind === "card");
  const idx = (frames, t) => { let k = frames.findIndex(f => f.t >= t); return k < 0 ? frames.length - 1 : k; };
  const liveDur = j.replay ? j.dur * 0.55 : j.dur;
  const n = Math.round(liveDur * FPS), L = live.frames.length;
  const k = idx(live.frames, strike.t);
  let pre = j.spec.type === "red" ? 1.2 * FPS : j.spec.type === "shootout" ? Math.min(n - 1.4 * FPS, 1.8 * FPS) : Math.round(n * 0.55);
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
  for (const w of W) await sh("node", [FILM, tf, dir, "--w=960", "--h=540", `--fps=${FPS}`, `--segs=${w.segs}`, `--seed=${w.seed}`, `--www=${WWW}`, `--from=${w.from}`, `--to=${w.to}`], log);
  const frames = fs.readdirSync(dir).filter(f => f.endsWith(".jpg")).sort();
  if (!frames.length) throw new Error("no frames");
  const sk = `f${String(W[0].strike).padStart(4, "0")}.jpg`;
  const strikeF = frames.includes(sk) ? sk : frames[Math.floor(frames.length / 2)];
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${dir}/${strikeF}`, "-vf", "scale=480:270", `${OUT}/strikes/${j.id}.jpg`]);
  fs.writeFileSync(`${dir}/list.txt`, frames.map(f => `file '${f}'\nduration ${1 / FPS}`).join("\n") + `\nfile '${frames.at(-1)}'\n`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${dir}/list.txt`, "-vf", `fps=${FPS},scale=1280:720:flags=lanczos,setsar=1`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", mp4]);
  fs.rmSync(dir, { recursive: true, force: true });           // frames gone as soon as the clip is encoded
  fs.appendFileSync(`${OUT}/clips3d/done${PARTS > 1 ? "-" + PART : ""}.jsonl`, JSON.stringify({ id: j.id, key: j.key, slot: j.slot, part: j.part, parts: j.parts, frames: frames.length, dur: j.dur, ...dressed, strike: strikeF, windows: W, missing: tr.meta?.missingLikeness?.length ?? null }) + "\n");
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
