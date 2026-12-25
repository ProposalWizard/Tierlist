// Render EVERY 3D slot of the practice war's plan (PRACTICE WAR ONLY, seed >= 5000 - war.mjs refuses anything else).
//   node batch3d.mjs <seed> [--jobs=2] [--only=regex] [--plan]      --plan writes the job list and stops
// For each slot3d segment: a move spec (specFromMoment), a track (makeMoment + trackOf at 30 fps), the real kits
// (the war's defender is at home and wears home; the visitor wears home unless the shirts clash, then away), a dark
// home crowd, then the director's live shots (and replay1 for last/final slots), filmed at 960x540 30 fps, cut to
// the slot's length around the key moment, encoded to clips3d/<id>.mp4 (1280x720 30 fps), strike frame kept as a
// small jpg, frames deleted. A shootout slot becomes 1-5 kicks (<id>-k1..), the last one the winning kick.
// Resumes: a job whose mp4 exists is skipped.
// The uneven plan (uneven.mjs, 25 Dec 2026) says what film each slot wants: how long after the ball is in, how many
// replays, how many kicks, one long piece from early in the move, a spell of open play. The director then plans that very
// window (director.mjs, track.cut), so nothing is sliced off afterwards, and each clip is checked by numbers before it is
// filmed: right length, the ball in the net, in the picture and clear of the facecam. --games=early|late (before, or from,
// the first game with six sides left) and --looks (wait for a scorer, passer or keeper who has no entry in likeness.json yet)
import crypto from "node:crypto";
import fs from "fs";
import path from "path";
import { spawn, execFileSync } from "child_process";
import { practiceWar } from "./war.mjs";
import { buildPlan, dir3d } from "./plan.mjs";
import { makeMoment, trackOf, specFromMoment } from "../match3d/moves/generate.mjs";
import { KITS } from "../match3d/kits.mjs";
import { shotsFor, project } from "../match3d/director.mjs";
import { clearKeeper, effort, outside, AIR, HIDE } from "../match3d/keeper-air.mjs";
import { jointsAt, toWorld, J as JOINT } from "../match3d/moves/lib.mjs";
import { checkClip } from "./flicker.mjs";

const HERE = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join("/home/user/Tierlist/.recordings/ucl-imperialism/video", dir3d());
const FILM = path.join(HERE, "../match3d/moves/film-moves.mjs");
const flag = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const seed = +process.argv[2];
const JOBS = Math.min(2, +flag("jobs", "2"));      // other builders share the machine: never more than 2
const only = flag("only", "") ? new RegExp(flag("only", "")) : null;
const FPS = 30;
const PAGE = [];   // extra words for film-moves.mjs (another war's own copy of the 3D page: --www=)
const WORK = process.env.IMP_WORK || `${OUT}/work`;   // raw pictures, about 60 MB a clip and deleted at once: IMP_WORK=/dev/shm/... keeps them off a full disk
for (const d of ["tracks2", "clips3d", "strikes", "logs2"]) fs.mkdirSync(`${OUT}/${d}`, { recursive: true });
fs.mkdirSync(WORK, { recursive: true });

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
const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, unlin = v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
// IMP_PALE=1: two pale shirts clash too, however different their colour (sky blue v white was SEEN to melt together in the sun)
const bright = h => { const [r, g, b] = rgb(h).map(v => lin(v / 255)), y = 0.2126 * r + 0.7152 * g + 0.0722 * b; return 116 * Math.cbrt(Math.max(y, 0.008856)) - 16; };
const melt = (a, b) => process.env.IMP_PALE === "1" && bright(a.shirt) > 62 && bright(b.shirt) > 62 ? 60 : 0;
// IMP_CLOTH=day:0.42: a pale shirt is painted that much darker in that light, a dark one not at all, the ones between in between. The
// sun is so strong that a white shirt came out one flat white and sky blue nearly so (SEEN); painted darker, both keep their folds and
// their own colour. The same paint on a dark shirt was wrong: Chelsea's blue came out navy, 20,38,104 for a real 3,70,148 (MEASURED)
const CLOTH = Object.fromEntries((process.env.IMP_CLOTH || "").split(",").filter(Boolean).map(x => x.split(":")));
const paint = (hex, k) => { const c = rgb(hex).map(v => lin(v / 255)), y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], pale = Math.max(0, Math.min(1, (y - 0.12) / 0.26)); return "#" + c.map(v => Math.round(255 * unlin(v * (1 + (k - 1) * pale))).toString(16).padStart(2, "0")).join(""); };
const cloth = (kit, k) => k ? JSON.parse(JSON.stringify(kit), (_, v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? paint(v, k) : v) : kit;
function dress(tr, ev, spec) {
  const homeKey = clubs[ev.def].key, awayKey = clubs[ev.att].key;
  const home = realKit(homeKey, "home"), awayH = realKit(awayKey, "home");
  const awayA = realKit(awayKey, "away"), far = k => { const p = rgb(home.shirt), q = rgb(k.shirt); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - melt(home, k); };
  let away = !clash(home, awayH) && !melt(home, awayH) ? awayH : far(awayA) >= far(awayH) ? awayA : awayH;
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
  // IMP_REF=1: the referee in black unless a team or the keeper at this end is; then yellow, then light blue (he stood in black beside a keeper
  // in black). The other keeper is 100 m away and does not count: with him the referee ended up in pink
  const refMan = tr.men.find(m => m.team === "ref");
  if (process.env.IMP_REF === "1" && refMan?.kit) {
    const worn = [home.shirt, away.shirt, gkBySide.def.shirt], apart = c => Math.min(...worn.map(w => dist(w, c))), C = ["#141414", "#f2d21b", "#2aa7d8", "#e05ad6", "#3ad15a"];
    refMan.kit = { ...refMan.kit, shirt: C.find(c => apart(c) >= 120) ?? [...C].sort((a, b) => apart(b) - apart(a))[0] }; tr.kits = { ...tr.kits, ref: refMan.kit };
  }
  tr.crowd = dark(clubs[ev.def].c1);
  tr.crowdAway = dark(away.shirt);   // the away end: the visitors. 0.72, not 0.45: at 0.45 the night stands read as empty (SEEN, first frames)
  // the light: the page's own (night) unless IMP_TOD says otherwise. "day,night:3" = an afternoon for every game, the last three in the evening
  const [most, end] = (process.env.IMP_TOD || "").split(","), [late, from] = (end || "").split(":");
  if (most) tr.tod = late && ev.turn > plan.run.events.length - +from ? late : most;
  const k = +CLOTH[tr.tod]; if (k) { tr.kits = cloth(tr.kits, k); for (const m of tr.men) if (m.kit) m.kit = cloth(m.kit, k); }
  return { home: homeKey, away: awayKey, ...(most && { tod: tr.tod }) };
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
const MOVES = ["goal", "ownGoal", "save", "woodwork", "offTheLine", "openGoalMiss", "spell"];   // these get the new cut; a card, an injury or VAR keep their own scenes
for (const sg of segs) {
  const sl = sg.slot3d, g = sg.game, ev = run.events.find(e => e.turn === g);
  if (sl.kicks) {   // the end of a shootout: the last kick wins it, the one before is the loser's, saved
    const n = sl.kicks, win = ev.winner, lose = win === ev.att ? ev.def : ev.att, per = sg.dur / n;
    for (let i = 0; i < n; i++) {
      const last = i === n - 1, kicker = last ? win : (n - 1 - i) % 2 ? lose : win, saved = !last && i === n - 2 && kicker === lose;
      const fake = { ...ev, att: kicker, def: kicker === ev.att ? ev.def : ev.att, xiAtt: kicker === ev.att ? ev.xiAtt : ev.xiDef, xiDef: kicker === ev.att ? ev.xiDef : ev.xiAtt };
      const id = `g${g}-shootout-k${i + 1}`, seed = `war|${g}|pk|${i}`;
      jobs.push({ id, slot: sg.id, key: sl.key, part: i, parts: n, dur: per, replay: false, ev, cut: { dur: per, tail: Math.max(1.5, per - 2.7), reps: 0, rep: 0 }, spec: { ...specFromMoment(fake, { type: "shootout", side: "att", min: 120, passes: 0, saved }, clubs, { id, seed }), saved }, kickClub: clubs[kicker].key });
    }
    continue;
  }
  if (sl.tail != null && MOVES.includes(sl.type)) {
    const [key, nth] = sl.key.split("#"), m = sl.type === "spell" ? { type: "goal", finish: "placed", buildUp: "through_ball", side: sl.side, min: sl.min, name: undefined }   // a move that is cut away from before its shot
      : ev.moments.filter(x => `${g}|${x.type}|${x.min}|${x.name}` === key)[(nth || 1) - 1];
    const id = `g${g}-${sl.type}-${sl.min}-${slug(sl.name?.split(" ").at(-1))}${nth ? `-${nth}` : ""}`, reps = sl.reps || 0, rep = sl.rep || 0;
    jobs.push({ id, slot: sg.id, key: sl.key, part: 0, parts: 1, dur: sg.dur, replay: reps > 0, ev, cut: { dur: +(sg.dur - reps * rep).toFixed(3), tail: sl.tail, reps, rep, ...(sl.type === "spell" && { spell: true }), ...(sl.type === "ownGoal" && { own: true }) },
      spec: { ...specFromMoment(ev, m, clubs, { id, seed: `war|${g}|${sl.min}${nth ? `|${nth}` : ""}${sl.type === "spell" ? "|spell" : ""}` }) } });
    continue;
  }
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
// Of every three penalties of a shootout that go in, he guesses right on one and is beaten all the same (25 Dec 2026: the wrong way every time
// looks odd when several come in a row). Which one: by the war's own seed. If the ball has no room past him there, he goes the other way after all (bestMove)
if (process.env.IMP_DIVE === "1") { const K = jobs.filter(j => j.cut && j.spec.type === "shootout" && !j.spec.saved), of = j => crypto.createHash("sha256").update(`${seed}|${j.id}|guess`).digest("hex"); for (let i = 0; i < K.length; i += 3) K.slice(i, i + 3).sort((a, b) => (of(a) < of(b) ? -1 : 1))[0].spec.guess = true; }
fs.writeFileSync(`${OUT}/jobs.json`, JSON.stringify(jobs.map(({ ev, ...j }) => j), null, 1));
console.log(`${jobs.length} jobs for ${segs.length} slots, ${segs.reduce((a, s) => a + s.dur, 0).toFixed(0)} s on screen`);
const framesOf = j => (j.cut ? Math.round(j.cut.dur * FPS) + Math.round((j.cut.reps * j.cut.rep * FPS) / 2) : Math.round(j.dur * FPS));   // a replay is drawn at every second frame
if (plan.uneven) { const T = plan.uneven.tail, n = f => { const x = jobs.filter(f); return `${x.length} clips, ${x.reduce((a, j) => a + framesOf(j), 0)} frames`; }; console.log(`before six are left: ${n(j => j.ev.turn < T)} | from six left: ${n(j => j.ev.turn >= T)}`); }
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
    const n = Math.round(j.dur * FPS), Lc = vc.frames.length, f0 = Lc + Math.max(0, Math.min(process.env.IMP_FOUL === "1" ? 90 : 60, vr.frames.length - n));   // 2 s into the review: the ref at the monitor, then the signal
    const out = [{ segs: "var_check,var_review", from: f0, to: Math.min(Lc + vr.frames.length, f0 + n), strike: Lc }];
    return { out, endType: "var", live: vc, L: Lc, typeAt: () => "var", k: Lc };
  }
  const beats = [...tr.beats].sort((a, b) => a.t - b.t);
  const strike = j.spec.type === "var" ? beats.find(b => b.kind === "var_review") ?? beats[0] : beats.find(b => ["shot", "header"].includes(b.kind)) ?? beats.find(b => ["contact", "foul", "tackle"].includes(b.kind)) ?? beats[0];
  const CF = process.env.IMP_FOUL === "1", card = (CF && beats.find(b => b.kind === "card" && b.colour === "red")) || beats.find(b => b.kind === "card");
  const idx = (frames, t) => { let k = frames.findIndex(f => f.t >= t); return k < 0 ? frames.length - 1 : k; };
  const liveDur = j.replay ? j.dur * 0.55 : j.dur;
  const n = Math.round(liveDur * FPS), L = live.frames.length;
  const k = idx(live.frames, strike.t);
  let pre = j.spec.type === "red" || j.spec.type === "var" ? 1.2 * FPS : j.spec.type === "shootout" ? Math.min(n - 1.4 * FPS, 1.8 * FPS) : Math.round(n * 0.55);
  let from = Math.max(0, Math.round(k - pre)), to = Math.min(L, from + n);
  if (card) to = CF ? Math.min(L, idx(live.frames, card.t) + Math.round(1.05 * FPS)) : Math.min(L, Math.max(to, idx(live.frames, card.t) + FPS));   // the card, and a second to see it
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

// ---- the new cut: the move is worked out until it is long enough for its window, and three versions of it are tried; the one
// with no body passing into another, the ball never hidden and always in the picture is filmed
const endOf = beats => { const b = [...beats].sort((x, y) => x.t - y.t), shot = b.find(x => ["shot", "header"].includes(x.kind)); return { shot, end: b.find(x => x.kind === "goal") || b.find(x => ["save", "miss"].includes(x.kind) && x.t >= (shot?.t ?? 0)) }; };
function judge(tr, film, j) {
  const F = film.segments[0].frames, { shot, end } = endOf(tr.beats), c = j.cut, want = Math.round(c.dur * FPS), ball = t => tr.frames[Math.max(0, Math.min(tr.frames.length - 1, Math.round(t * FPS)))].ball;
  const inPicture = f => { const b = ball(f.t), q = project(f.cam, [b.x - 34, b.z, b.y]); return !!q && q.X > 0.02 && q.X < 0.98 && q.Y > 0.02 && q.Y < 0.98 && !(q.X > 0.69 && q.Y > 0.63); };   // the facecam box: x 0.70-1, y 0.64-0.96
  if (c.spell) { const seen = F.filter(inPicture).length / F.length; return { frames: F.length, want, strike: null, goal: null, after: null, seen: +seen.toFixed(2), ok: Math.abs(F.length - want) <= 1 && seen > 0.9 && F.at(-1).t < shot.t }; }
  const after = +(F.at(-1).t - end.t).toFixed(2), late = F.filter(f => f.t >= end.t && f.t < end.t + 0.75), seen = late.filter(inPicture).length / Math.max(1, late.length), b = ball(F.at(-1).t), goal = end.kind === "goal";
  const isIn = !goal || (b.y < 0 && Math.abs(b.x - 34) < 3.8 && b.z < 2.6);
  return { frames: F.length, want, strike: +(shot.t - F[0].t).toFixed(3), goal: +(end.t - F[0].t).toFixed(3), kind: end.kind, after, seen: +seen.toFixed(2), isIn, ok: Math.abs(F.length - want) <= 1 && after >= 0.7 && isIn && (!goal || seen > 0.9) };
}
function bestMove(j) {
  const { dur, tail, spell } = j.cut, need = spell ? dur + 0.5 : dur - tail - 0.3, open = spell || j.spec.passes > 0; let best = null;   // a spell names no number of passes: it stayed at three and came out half as long as its place (25 Dec 2026)
  for (let k = 0; k < 3; k++) {
    let pass = Math.max(j.spec.passes ?? 3, need <= 3 ? 2 : need <= 5 ? 3 : need <= 6.5 ? 4 : need <= 8 ? 5 : need <= 11 ? 7 : 9), M, spec, was = 0;
    for (;;) { spec = open ? { ...j.spec, passes: pass, long: 9, seed: j.spec.seed + (k ? `|${k}` : "") } : { ...j.spec, seed: j.spec.seed + (k ? `|${k}` : "") }; M = makeMoment(spec);
      const { shot, end } = endOf(M.beats), pre = (spell ? shot.t - 0.35 : end.t) - M.t0; if (!open || pre >= (spell ? dur : dur - tail) || pass >= 9 || (was && pre <= was)) break; was = pre; pass++; }   // a penalty or a free kick is as long as it is: more passes change nothing
    let tr = trackOf(M, FPS), air = {}; tr.cut = j.cut; let film; const cutIt = x => shotsFor(x, { fps: FPS, seed: j.id });
    // IMP_AIR=1: on a goal there is clear air between the ball and the keeper, in 3D and on the screen (keeper-air.mjs changes his dive, never the ball)
    if (process.env.IMP_AIR === "1" && !spell) ({ tr, film, ...air } = clearKeeper(tr, cutIt, { jointsAt, toWorld, J: JOINT })); else film = cutIt(tr);
    const q = judge(tr, film, j); if (air.was) Object.assign(q, { air: air.gap, hide: air.hide, was: air.was, dive: air.fix ?? null, clear: air.gap >= AIR && air.hide <= HIDE });
    const bad = (q.ok ? 0 : 50) + (q.clear === false ? 2 + Math.min(6, air.hide) : 0) + (1 - q.seen) * 20 + (M.overlaps?.length || 0) * 3 + (M.ballHits?.length || 0) + k * 0.5;
    if (!best || bad < best.bad) best = { bad: +bad.toFixed(2), tr, film, q, spec, over: M.overlaps?.length || 0, hits: M.ballHits?.length || 0 };
    if (bad < 1) break;
  }
  return j.spec.guess && best.q.clear === false ? bestMove({ ...j, spec: { ...j.spec, guess: false } }) : best;
}
const unknown = tr => { const { shot, end } = endOf(tr.beats), last = tr.beats.filter(b => ["pass", "cross"].includes(b.kind) && b.t < (shot?.t ?? 0)).sort((a, b) => a.t - b.t).at(-1), ids = new Set([shot?.who, end?.who, last?.who, tr.meta?.scorer, tr.meta?.keeper].filter(Boolean));
  return tr.men.filter(m => ["att", "def"].includes(m.team) && (ids.has(m.id) || m.keeper && m.team === "def") && !m.look?.likeness).length; };
const EVERY = process.env.PL_LOCKED === "1" ? 1 : +flag("every", "1");   // --every=10: a clip of the right length in a tenth of the pictures, to try the cut out (practice wars only)
// A film that stopped half way goes on from the pictures it has, but only if they were drawn with the same everything: the men, the
// paint, the light, the cameras and the page. 25 Dec 2026: 21 pictures from before a change of the paint stayed in a folder, the next run
// drew the 21 between them, and every second picture had another blue. Only in a war of its own config (the first war's folders are not ours to empty)
const sha = x => crypto.createHash("sha256").update(x).digest("hex");
let pageSum = null; const thePage = () => pageSum ??= sha([FILM, path.join(path.dirname(FILM), "../director.mjs"), ...PAGE.filter(x => x.startsWith("--www=")).map(x => x.slice(6) + "/moves.js")].map(f => sha(fs.readFileSync(f))).join());
function sameOrEmpty(dir, tr, film, how) {
  if (!process.env.IMP_CFG) return; const stamp = sha([thePage(), JSON.stringify(tr), JSON.stringify(film), how].join()), f = `${dir}/drawn-with.txt`;
  if (fs.existsSync(f) && fs.readFileSync(f, "utf8") === stamp) {   // the picture it was writing when the machine went down has no end: draw it again
    for (const x of fs.readdirSync(dir)) if (/^f\d+\.jpg$/.test(x)) { const b = fs.readFileSync(`${dir}/${x}`); if (b.length < 100 || b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9) fs.rmSync(`${dir}/${x}`); }
    return; }
  for (const x of fs.readdirSync(dir)) if (/^f\d+\.jpg$/.test(x)) fs.rmSync(`${dir}/${x}`);
  fs.writeFileSync(f, stamp);
}
// the pictures of a clip in a row, one file for every frame of the film (a held picture is the same file again), for ffmpeg to read at 30 a second.
// Until 25 Dec 2026 this was a list with a time for each picture: ffmpeg rounds those to 25 a second, so in every clip one picture in six was
// shown twice and another one was lost, a small stutter all the way through (MEASURED on a practice goal)
function inRow(dir, files, holds) {
  const row = `${dir}/row`; fs.rmSync(row, { recursive: true, force: true }); fs.mkdirSync(row); let n = 0;
  files.forEach((f, i) => { for (let k = 0; k < holds[i]; k++) fs.linkSync(`${dir}/${f}`, `${row}/${String(n++).padStart(5, "0")}.jpg`); });
  return ["-framerate", String(FPS), "-i", `${row}/%05d.jpg`];
}
// the pictures that are unlike the one before and the one after while those two are alike (one, or two together)
function outOfRow(dir) {
  const fs1 = fs.readdirSync(dir).filter(f => /^f\d+\.jpg$/.test(f)).sort(), N = 32 * 18 * 3, b = execFileSync("ffmpeg", ["-v", "error", ...inRow(dir, fs1, fs1.map(() => 1)), "-vf", "scale=32:18:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], { maxBuffer: 1 << 28 });
  const d = (x, y) => { let s = 0; for (let i = 0; i < N; i++) s += Math.abs(b[x * N + i] - b[y * N + i]); return s / N; }, bad = new Set();
  for (let i = 1; i + 1 < fs1.length; i++) for (const w of [1, 2]) { if (i + w >= fs1.length) continue; const inn = Math.min(d(i, i - 1), d(i + w - 1, i + w)); if (inn > 1.5 && inn > 1.8 * d(i - 1, i + w)) for (let k = 0; k < w; k++) bad.add(fs1[i + k]); }
  return [...bad];
}
async function doCut(j, mp4) {
  const twice = `${OUT}/flicker/${j.id}.json`; if (fs.existsSync(twice) && JSON.parse(fs.readFileSync(twice, "utf8")).times >= 2) return "COLOURS JUMP twice: waits for a look";
  const log = `${OUT}/logs2/${j.id}.txt`; fs.writeFileSync(log, "");
  const { tr, film, q, spec, over, hits } = j.best || bestMove(j); j.best = null;
  if (process.argv.includes("--looks") && unknown(tr)) return "waits for a look";
  const dressed = dress(tr, j.ev, spec), tf = `${OUT}/tracks2/${j.id}.json`; fs.writeFileSync(tf, JSON.stringify(tr));
  const LOOK = +flag("look", "0");   // --look=7: every 7th picture into look/<id>, to look at; no clip is made (practice wars only)
  if (LOOK && process.env.PL_LOCKED !== "1") { const near = process.argv.includes("--dive") && q.goal != null, d = `${OUT}/${near ? "look-dive" : "look"}/${j.id}`, win = near ? [`--from=${Math.max(0, Math.round(q.strike * FPS) - 3)}`, `--to=${Math.round(q.goal * FPS) + 11}`] : [];   // --dive: only from the kick to the ball in the net
    fs.mkdirSync(d, { recursive: true }); sameOrEmpty(d, tr, film, "look"); await sh("node", [FILM, tf, d, "--w=960", "--h=540", `--fps=${FPS}`, "--segs=all", `--seed=${j.id}`, `--every=${LOOK}`, ...win, ...PAGE], log); fs.renameSync(tf, `${d}/track.json`); return `looked: ${JSON.stringify(q)} overlaps ${over} ball hits ${hits}`; }
  const dir = `${WORK}/${j.id}`; fs.mkdirSync(dir, { recursive: true });
  sameOrEmpty(dir, tr, film, `${EVERY}`);
  const film1 = () => sh("node", [FILM, tf, dir, "--w=960", "--h=540", `--fps=${FPS}`, "--segs=all", `--seed=${j.id}`, "--slow-every=2", ...(EVERY > 1 ? [`--every=${EVERY}`] : []), ...PAGE], log), filming = film1();
  const nx = todo.slice(next).find(x => x.cut && !x.best && !fs.existsSync(`${OUT}/clips3d/${x.id}.mp4`)); if (nx) nx.best = bestMove(nx);   // the next move is worked out while this one is filmed (it took 40 s a clip)
  await filming; let odd = 0;
  // a picture that falls out of the row is drawn again (a stand that comes into view while the camera turns is dark for exactly one picture: 3 of
  // 116 clips, 25 Dec 2026). On its own it starts a new run of the page, and the first picture of a run is drawn twice (IMP_WARM)
  if (EVERY === 1 && process.env.IMP_WARM === "1") for (let k = 0; k < 2; k++) { const out = outOfRow(dir); if (!out.length) break; odd += out.length; for (const f of out) fs.rmSync(`${dir}/${f}`); await film1(); }
  // still odd after two redraws: the picture before it takes its place for 1/30 s (2 of 116 clips, 25 Dec 2026)
  if (odd) for (const f of outOfRow(dir)) { const all = fs.readdirSync(dir).filter(x => /^f\d+\.jpg$/.test(x)).sort(), i = all.indexOf(f); if (i > 0) fs.copyFileSync(`${dir}/${all[i - 1]}`, `${dir}/${f}`); }
  const total = film.segments.reduce((a, s) => a + s.frames.length, 0), files = fs.readdirSync(dir).filter(f => /^f\d+\.jpg$/.test(f)).sort(), no = f => +f.slice(1, -4), drawn = framesOf(j);
  if (EVERY === 1 && Math.abs(files.length - drawn) > 2 + film.segments.length) throw new Error(`${files.length} pictures, wanted ${drawn}`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${dir}/${files[q.strike != null ? Math.min(files.length - 1, Math.round(q.strike * FPS)) : files.length >> 1]}`, "-vf", "scale=480:270", `${OUT}/strikes/${j.id}.jpg`]);
  // each picture stands until the next one: one frame at full speed, two in a slow replay
  const seq = inRow(dir, files, files.map((f, i) => (i + 1 < files.length ? no(files[i + 1]) : Math.max(total, no(f) + 1)) - no(f)));
  const part = mp4.replace(/\.mp4$/, ".part.mp4");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...seq, "-vf", "scale=1280:720:flags=lanczos,setsar=1", "-frames:v", String(total),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-threads", "2", part]);
  // every finished clip: does each shirt keep its colour from picture to picture? One that does not is not a clip: it is filmed once more
  // from nothing, and after a second time it waits for somebody to look (its name in flicker/, the clip beside it)
  const steady = EVERY === 1 ? await checkClip(part, film, tr, new Set(files.map(no))) : null;
  // Filmed twice from nothing by one page, and the same one or two pictures jump again: that is the light of the scene on a man or two, not two paints. It stays, marked "kept"
  if (steady && !steady.ok && fs.existsSync(twice)) { const o = JSON.parse(fs.readFileSync(twice, "utf8")); steady.kept = steady.jumps <= 2 && !steady.swaps && o.jumps === steady.jumps && o.first?.[0] === steady.first?.[0]; }
  if (steady && !steady.ok && !steady.kept) { const F = `${OUT}/flicker`, b = `${F}/${j.id}`; fs.mkdirSync(F, { recursive: true }); const n = fs.existsSync(`${b}.json`) ? JSON.parse(fs.readFileSync(`${b}.json`, "utf8")).times + 1 : 1;
    fs.writeFileSync(`${b}.json`, JSON.stringify({ times: n, ...steady })); fs.renameSync(part, `${b}.mp4`); fs.renameSync(tf, `${b}.track.json`); fs.rmSync(dir, { recursive: true, force: true }); throw new Error(`COLOURS JUMP (${n}): ${JSON.stringify(steady)}`); }
  fs.renameSync(part, mp4);
  fs.rmSync(dir, { recursive: true, force: true }); fs.rmSync(tf, { force: true });
  const live = film.segments[0].frames.length, W = { segs: "live", from: 0, to: live, strike: Math.round((q.strike ?? 0) * FPS), seed: j.id };
  fs.appendFileSync(`${OUT}/clips3d/done.jsonl`, JSON.stringify({ id: j.id, key: j.key, slot: j.slot, part: j.part, parts: j.parts, frames: total, dur: j.dur, ...dressed, windows: [W], live: +(live / FPS).toFixed(3), goal: q.kind === "goal" ? q.goal : null, end: q.goal, cut: j.cut, check: { ...q, over, hits, ...(odd && { redrawn: odd }), ...(steady && { steady }) }, passes: spec.passes, seed: spec.seed, unknown: unknown(tr) }) + "\n");
  return `${files.length} pictures${q.ok ? "" : " CHECK FAILED"}`;
}

async function doJob(j) {
  const mp4 = `${OUT}/clips3d/${j.id}.mp4`;
  if (fs.existsSync(mp4)) return "skip";
  if (j.cut) return doCut(j, mp4);
  const log = `${OUT}/logs2/${j.id}.txt`; fs.writeFileSync(log, "");
  const M = makeMoment(j.spec), tr = trackOf(M, FPS);
  const dressed = dress(tr, j.ev, j.spec);
  const tf = `${OUT}/tracks2/${j.id}.json`; fs.writeFileSync(tf, JSON.stringify(tr));
  const W = windows(tr, j);
  const dir = `${WORK}/${j.id}`; fs.mkdirSync(dir, { recursive: true });
  sameOrEmpty(dir, tr, W, "whole");   // a card, a save, a VAR check: no pictures of an older page or plan either (25 Dec 2026: a stopped red card clip kept 58)
  for (const w of W) await sh("node", [FILM, tf, dir, "--w=960", "--h=540", `--fps=${FPS}`, `--segs=${w.segs}`, `--seed=${w.seed}`, `--from=${w.from}`, `--to=${w.to}`, ...PAGE], log);
  const frames = fs.readdirSync(dir).filter(f => f.endsWith(".jpg")).sort();
  if (!frames.length) throw new Error("no frames");
  const sk = `f${String(W[0].strike).padStart(4, "0")}.jpg`;
  const strikeF = frames.includes(sk) ? sk : frames[Math.floor(frames.length / 2)];
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${dir}/${strikeF}`, "-vf", "scale=480:270", `${OUT}/strikes/${j.id}.jpg`]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...inRow(dir, frames, frames.map(() => 1)), "-vf", "scale=1280:720:flags=lanczos,setsar=1",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", mp4]);
  fs.rmSync(dir, { recursive: true, force: true });           // frames gone as soon as the clip is encoded
  fs.appendFileSync(`${OUT}/clips3d/done.jsonl`, JSON.stringify({ id: j.id, key: j.key, slot: j.slot, part: j.part, parts: j.parts, frames: frames.length, dur: j.dur, ...dressed, strike: strikeF, windows: W, missing: tr.meta?.missingLikeness?.length ?? null }) + "\n");
  return `${frames.length} frames`;
}

// the ones Harry will judge first: every non-goal moment, shootouts, the replayed last games, each finish once; repeats last
const seenFinish = new Set();
const pri = j => { if (j.spec.type !== "goal" || j.replay) return 0; const f = j.spec.finish; if (!seenFinish.has(f)) { seenFinish.add(f); return 0; } return 1; };
const when = flag("games", ""), inTime = j => !when || !plan.uneven || (when === "early") === j.ev.turn < plan.uneven.tail;   // the uneven plan: in the order of the film
const todo = jobs.map(j => [plan.uneven ? 0 : pri(j), j]).sort((a, b) => a[0] - b[0]).map(x => x[1]).filter(j => (!only || only.test(j.id)) && inTime(j));
// --dives: no picture is made. Every goal is worked out as it will be filmed, and the keeper is counted: the air, the pictures with the ball
// over him, the way he dives, and whether he leaves his goal before the kick. Written to dives.json
if (process.argv.includes("--dives")) {
  const L = [], K = { jointsAt, toWorld, J: JOINT }; for (const j of todo.filter(j => j.cut && !j.cut.spell)) { const b = bestMove(j); if (!b.tr.beats.some(x => x.kind === "goal")) continue; L.push({ id: j.id, guess: b.spec.guess ?? null, finish: b.spec.finish, type: b.spec.type, ...effort(b.tr, K), out: outside(b.tr, K), air: b.q.air, hide: b.q.hide, was: b.q.was, fix: b.q.dive, clear: b.q.clear, bad: b.bad }); fs.writeFileSync(`${OUT}/dives.json`, JSON.stringify(L, null, 1)); }
  const n = f => L.filter(f).length; console.log(`${L.length} goals | clear air and nothing hidden ${n(x => x.clear)} | dive changed ${n(x => x.fix)} | dives the ball's way ${n(x => x.way === 1)}, straight at it ${n(x => x.way === 0)}, the other way ${n(x => x.way === -1)} | past a post before the kick ${n(x => x.out.before > .05)}`); process.exit(0);
}
// --steady: the colour check of flicker.mjs once more over every finished clip (after the check itself changed). Prints counts only; numbers per clip go to steady.json
if (process.argv.includes("--steady") || process.argv.includes("--shots")) {   // --shots: no picture is read, only the length of every camera shot is counted
  const byId = Object.fromEntries(jobs.map(j => [j.id, j])), all = fs.readFileSync(`${OUT}/clips3d/done.jsonl`, "utf8").trim().split("\n").map(l => JSON.parse(l)), R = [];
  for (const d of all) { const f = `${OUT}/clips3d/${d.id}.mp4`, j = byId[d.id]; if (!j || !d.cut || !fs.existsSync(f)) continue;
    const spec = { ...j.spec, passes: d.passes, seed: d.seed, ...((d.cut?.spell || j.spec.passes > 0) && { long: 9 }) }, cutIt = x => shotsFor(x, { fps: FPS, seed: d.id }); let tr = trackOf(makeMoment(spec), FPS), film; tr.cut = d.cut;
    if (d.check?.air != null) ({ tr, film } = clearKeeper(tr, cutIt, { jointsAt, toWorld, J: JOINT })); else film = cutIt(tr); dress(tr, j.ev, spec);
    if (process.argv.includes("--shots")) { const runs = []; for (const sg of film.segments) { let was = null, eye = null; for (const fr of sg.frames) { const c = fr.cam.pos, leap = eye && Math.hypot(c[0] - eye[0], c[1] - eye[1], c[2] - eye[2]) > 3; eye = c; if (fr.shot === was && !leap) runs.at(-1).n++; else runs.push({ shot: fr.shot, seg: sg.name, n: 1 }); was = fr.shot; } }
      R.push({ id: d.id, ok: runs.every(x => x.n >= 12), short: runs.filter(x => x.n < 12), shots: runs.length }); fs.writeFileSync(`${OUT}/shots.json`, JSON.stringify(R)); continue; }
    const set = new Set(); let at = 0; for (const sg of film.segments) sg.frames.forEach((_, i) => { if (!sg.name.startsWith("replay") || i % 2 === 0) set.add(at); at++; }); const r = await checkClip(f, film, tr, set); R.push({ id: d.id, ...r }); fs.writeFileSync(`${OUT}/steady.json`, JSON.stringify(R)); }
  if (process.argv.includes("--shots")) { console.log(`${R.length} clips, ${R.reduce((a, r) => a + r.shots, 0)} shots | clips with a shot under 12 pictures ${R.filter(r => !r.ok).length}, under 4 ${R.filter(r => r.short.some(x => x.n < 4)).length}`); process.exit(0); }
  const top = k => Math.max(0, ...R.map(r => r[k])); console.log(`${R.length} clips | colours jump ${R.filter(r => !r.ok).length} | biggest: attack ${top("attack")}, defence ${top("defence")}, keeper ${top("keeper")}`); process.exit(0);
}
// --faces=40: the clips filmed before the page was built last, where a fair man's face, turned to the camera, is more than 40 pixels high at 1080p,
// are thrown away and wait to be filmed again (25 Dec 2026: fair men had no eyes). --faces=0 only counts. Prints counts; the names go to faces.json
if (flag("faces", "") !== "") {
  const over = +flag("faces", "0"), www = PAGE.find(x => x.startsWith("--www="))?.slice(6), built = fs.statSync(`${www}/moves.js`).mtimeMs, D = `${OUT}/clips3d/done.jsonl`, all = fs.readFileSync(D, "utf8").trim().split("\n").map(l => JSON.parse(l));
  const byId = Object.fromEntries(jobs.map(j => [j.id, j])), FAIR = /blond|ginger|red|bleach|platinum|white|grey/, R = [];
  for (const d of all) { const f = `${OUT}/clips3d/${d.id}.mp4`, j = byId[d.id]; if (!j || !fs.existsSync(f) || fs.statSync(f).mtimeMs > built) continue;
    const spec = d.cut ? { ...j.spec, passes: d.passes, seed: d.seed, ...((d.cut?.spell || j.spec.passes > 0) && { long: 9 }) } : j.spec, tr = trackOf(makeMoment(spec), FPS); if (d.cut) tr.cut = d.cut; dress(tr, j.ev, spec);
    const list = w => shotsFor(tr, { fps: FPS, seed: w.seed }).segments.filter(x => w.segs === "all" || w.segs.split(",").includes(x.name)).flatMap(x => x.frames).slice(w.from, w.to), L = d.cut ? list({ segs: "all", seed: d.id, from: 0 }) : d.windows.flatMap(list);
    const fair = new Set(tr.men.filter(m => { const k = m.look?.likeness; return k && (FAIR.test(k.hairColour ?? "") || (/^(fair|porcelain|pale)$/.test(k.skinTone) && /light|fair/.test(k.hairColour ?? ""))); }).map(m => m.id)); let big = 0;
    for (const fr of L) { const F = tr.frames[Math.max(0, Math.min(tr.frames.length - 1, Math.round(fr.t * FPS)))];
      for (const m of F.men) { if (!fair.has(m.id)) continue; const js = jointsAt(m.clip, m.clipT), P = n => { const q = js[JOINT[n]], o = toWorld(q, m.facing, !!m.mirror); return [(m.rx ?? m.x) + o.x - 34, q[2] + (m.rz ?? 0), (m.ry ?? m.y) + o.y]; };
        const h = P("Head"), b = P("Spine02"), l = P("LeftArm"), r = P("RightArm"), u = h.map((v, i) => v - b[i]), s = l.map((v, i) => v - r[i]), g = m.mirror ? 1 : -1, n = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]].map(v => v * g), c = fr.cam.pos.map((v, i) => v - h[i]);
        const q = project(fr.cam, h); if (!q || q.X < 0 || q.X > 1 || q.Y < 0 || q.Y > 1 || (n[0] * c[0] + n[1] * c[1] + n[2] * c[2]) / Math.hypot(...n) / Math.hypot(...c) < 0.2) continue;   // his face is seen up to about 78 degrees from the front
        big = Math.max(big, 0.22 * 540 / q.z / Math.tan(fr.cam.fov * Math.PI / 360)); } }
    R.push({ id: d.id, goal: d.check?.kind === "goal", fair: fair.size, big: Math.round(big) }); }
  const again = R.filter(x => over && x.big > over), n = f => R.filter(f).length; fs.writeFileSync(`${OUT}/faces.json`, JSON.stringify(R));
  console.log(`clips from before the page ${R.length}, with a fair man ${n(x => x.fair)} | his face at most 20 px high ${n(x => x.fair && x.big <= 20)}, 21 to 40 ${n(x => x.big > 20 && x.big <= 40)}, 41 to 80 ${n(x => x.big > 40 && x.big <= 80)}, over 80 ${n(x => x.big > 80)} | to film again ${again.length}`);
  if (again.length) { const out = new Set(again.map(x => x.id)); for (const id of out) fs.rmSync(`${OUT}/clips3d/${id}.mp4`); const now = fs.readFileSync(D, "utf8").trim().split("\n").filter(l => !out.has(JSON.parse(l).id)); fs.writeFileSync(D + ".new", now.join("\n") + "\n"); fs.renameSync(D + ".new", D); }
  process.exit(0);
}
let next = 0, done = 0, full = false; const T0 = Date.now();
// between two clips: a file called PAUSE in the 3d folder holds every browser; a file called BROWSERS with a number in it says how many work
// (2: the third waits). On a machine busier than IMP_LOADMAX the third and later ones wait too. IMP_LEAVE=700: nothing new starts with less
// than 700 MB free
const nap = ms => new Promise(r => setTimeout(r, ms)), has = f => fs.existsSync(`${OUT}/${f}`), busy = +process.env.IMP_LOADMAX || 0;
const most = () => { try { return Math.max(1, +fs.readFileSync(`${OUT}/BROWSERS`, "utf8") || 1); } catch { return JOBS; } };
async function worker(_, w) {
  while (next < todo.length) {
    while (next < todo.length && (has("PAUSE") || w >= most() || (w > 1 && busy && +fs.readFileSync("/proc/loadavg", "utf8").split(" ")[0] > busy))) await nap(20000);
    const d = process.env.IMP_LEAVE ? fs.statfsSync(OUT) : null; if (d && d.bavail * d.bsize / 1048576 < +process.env.IMP_LEAVE) { full = true; break; }
    if (next >= todo.length) break;
    const j = todo[next++];
    try { const r = await doJob(j); done++; console.log(`[${done}/${todo.length}] ${j.id} ${r} ${((Date.now() - T0) / 60000).toFixed(1)} min`); }
    catch (e) { console.log(`FAIL ${j.id} ${String(e).slice(0, 200)}`); fs.appendFileSync(`${OUT}/clips3d/fail.txt`, `${j.id} ${e}\n`); }
  }
}
await Promise.all(Array.from({ length: JOBS }, worker));
if (full) { console.log("STOPPED: too little free disk"); process.exit(3); }
console.log(`ALL DONE in ${((Date.now() - T0) / 60000).toFixed(0)} min`);
