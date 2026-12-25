// The goals that matter, filmed in our own 3D stadium (the shared match3d tools of ucl-imperialism, nothing in them changed).
//   node goals3d.mjs <report.json> [--max=8] [--w=1280 --h=720] [--look=<folder>: four frames of each ending, no film] [--plan] [--only=id]
// Who scored, when, and in which save comes from the report. How the ball went in is ours: the season only knows the minute and the man.
// Plain figures: no badges, no real faces. United always wear red, so the other side changes when the shirts are too close.
import fs from "fs"; import path from "path"; import os from "os"; import { spawn } from "child_process"; import crypto from "crypto"; import { open, frameAt } from "./stadium.mjs"; import { cutOf, beatsOf, HAPPY } from "./cuts.mjs";
const HERE = path.dirname(new URL(import.meta.url).pathname), SEASON = path.join(HERE, ".."), REC = "/home/user/Tierlist/.recordings/v79-ai-saves-man-united";
const M3D = "/home/user/Tierlist/docs/marketing/videos/ucl-imperialism/match3d", J = f => JSON.parse(fs.readFileSync(f, "utf8"));
const flag = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const ME = "Man United", FPS = 30;

// ---- which goals. Same luck in all three saves, so a goal that only one side got is the plan showing: those come first.
const ptsOf = (a, b) => a > b ? 3 : a === b ? 1 : 0;
export function pickGoals(R, max = 8) {
  const all = [];
  for (const k of ["a", "b"]) R.shown[k].games.forEach((g, gi) => { let us = 0, them = 0;
    g.goals.forEach((q, qi) => { q.us ? us++ : them++; const same = (x, p) => p.m === q.m && p.us === q.us, only = !R.shown[k === "a" ? "b" : "a"].games[gi].goals.some(p => same(q, p)), notNobody = !R.shown.n.games[gi].goals.some(p => same(q, p));
      // what this goal was worth at the final whistle: the points with it, less the points without it
      const worth = Math.abs(ptsOf(g.us, g.them) - ptsOf(g.us - (q.us ? 1 : 0), g.them - (q.us ? 0 : 1))), signing = R.sides.find(s => s.key === k).plan.buy.some(b => b.name === q.who), late = q.m >= 75;
      let v = worth * 1.7 + (only && worth ? 2 : 0) + (notNobody && worth ? 1 : 0) + (late && worth ? 1.2 : 0) + (q.us ? 0.9 : 0) + (signing ? 1.2 : 0) + (gi === 21 ? 2.4 : 0) + (gi === 0 ? 1.4 : 0) + (gi >= 17 && worth ? 0.7 : 0);
      all.push({ side: k, game: gi, goal: qi, m: q.m, us: q.us, who: q.who, v, worth, at: [us, them], only, notNobody, signing }); }); });
  all.sort((x, y) => y.v - x.v || x.game - y.game || x.m - y.m);
  const out = [], per = {}, sides = { a: 0, b: 0 }, men = {}; let against = 0;
  const take = (x) => { if (out.length >= max || (per[x.game] || 0) >= (x.game === 21 ? 3 : 1) || (men[x.who] || 0) >= 3 || (!x.us && against >= Math.max(2, Math.floor(max / 4))) || out.some(o => o.game === x.game && o.m === x.m && o.us === x.us) || sides[x.side] >= Math.ceil(max * 0.6)) return; out.push(x); per[x.game] = (per[x.game] || 0) + 1; men[x.who] = (men[x.who] || 0) + 1; sides[x.side]++; if (!x.us) against++; };
  all.forEach(take); return out.sort((x, y) => x.game - y.game || x.m - y.m).map(x => ({ ...x, id: `g${String(x.game + 1).padStart(2, "0")}-${x.side}-${x.m}${x.us ? "" : "-against"}` }));
}

// ---- the shirts: well-known club colours (the same table as the Premier League war film), no badges
const W = "#f2f4f7", K = "#17181a", kit = (shirt, trim, o = {}) => ({ shirt, trim, shorts: o.shorts ?? shirt, socks: o.socks ?? shirt, pattern: o.stripes ? { kind: "stripes", colour: o.stripes } : null });
const KIT = { Arsenal: [kit("#ef0107", W, { shorts: W }), kit("#f2c230", "#1b2a4a", { shorts: "#1b2a4a" })], Bournemouth: [kit("#da291c", K, { stripes: K, shorts: K }), kit(W, K)], Brentford: [kit("#e30613", W, { stripes: W, shorts: K }), kit("#0b1f3a", W)], Brighton: [kit("#0057b8", W, { stripes: W, shorts: "#0057b8" }), kit("#ffd100", "#0057b8")],
  Chelsea: [kit("#034694", W), kit(W, "#034694")], Coventry: [kit("#59cbe8", W), kit(K, "#59cbe8")], "Crystal Palace": [kit("#1b458f", "#c4122e", { stripes: "#c4122e", shorts: "#1b458f" }), kit("#f7e01c", "#1b458f")], Everton: [kit("#003399", W, { shorts: W }), kit("#f7b500", "#003399")], Fulham: [kit(W, K, { shorts: K }), kit(K, W)], Hull: [kit("#f5a12d", K, { stripes: K, shorts: K }), kit(W, "#f5a12d")],
  Ipswich: [kit("#0044a9", W, { shorts: W }), kit(W, "#0044a9")], Leeds: [kit(W, "#1d428a"), kit("#ffcd00", "#1d428a")], Liverpool: [kit("#c8102e", W), kit(W, "#c8102e")], "Man City": [kit("#6cabdd", W, { shorts: W }), kit(K, "#6cabdd")], [ME]: [kit("#da291c", W, { shorts: W, socks: K }), kit(W, "#da291c")], Newcastle: [kit(K, W, { stripes: W, shorts: K }), kit("#3e7cb1", W)],
  Forest: [kit("#dd0000", W, { shorts: W }), kit(W, "#dd0000")], Sunderland: [kit("#eb172b", W, { stripes: W, shorts: K }), kit(K, "#eb172b")], Spurs: [kit(W, "#132257", { shorts: "#132257" }), kit("#132257", W)], "Aston Villa": [kit("#670e36", "#95bfe5", { shorts: W }), kit("#95bfe5", "#670e36")] };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), far = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, dark = h => "#" + rgb(h).map(v => Math.round(v * 0.72).toString(16).padStart(2, "0")).join("");
export const oppKit = club => far(KIT[ME][0].shirt, KIT[club][0].shirt) >= 170 ? KIT[club][0] : KIT[club][1];

// ---- how it went in, from where the scorer plays (our choice, the same every time for the same goal)
const HOW = { ST: [["placed", "cutback"], ["header", "cross"], ["tap_in", "low_cross"], ["power", "lay_off"], ["volley", "cross"], ["placed", "through"]], WING: [["finesse", "cut_inside"], ["power", "cut_inside"], ["placed", "through"], ["tap_in", "low_cross"]], AM: [["long_shot", "lay_off"], ["placed", "cutback"], ["finesse", "cut_inside"], ["half_volley", "lay_off"]], MID: [["long_shot", "lay_off"], ["power", "cutback"], ["half_volley", "lay_off"]], DEF: [["header", "cross"], ["diving_header", "cross"]] };
const group = s => /^ST/.test(s) ? "ST" : /^(LW|RW|LM|RM)/.test(s) ? "WING" : /^AM/.test(s) ? "AM" : /^(CM|DM)/.test(s) ? "MID" : "DEF";
const oppSlots = u => { const n = { 1: ["GK"], 2: ["LB", "CB1", "CB2", "RB", "CB3"], 3: ["CM1", "LM", "RM", "CM2", "AM", "DM"], 4: ["ST", "LW", "RW"] }, c = { 1: 0, 2: 0, 3: 0, 4: 0 }; return u.map(p => ({ name: p.name, slot: n[p.t][c[p.t]++] || "CM" })); };
export function specs(R, goals) {
  const L = J(path.join(SEASON, "data/league.json")), used = {};
  return goals.map(g => { const G = R.shown[g.side].games[g.game], q = G.goals[g.goal], side = R.sides.find(s => s.key === g.side), team = { ...G.start }; if (q.m > 60) for (const x of G.subs) team[x.slot] = x.on;
    const mine = Object.entries(team).map(([slot, name]) => ({ name, slot })), opp = oppSlots(L.clubs[G.opp].usual), xiA = q.us ? mine : opp, xiD = q.us ? opp : mine, slot = xiA.find(p => p.name === q.who)?.slot || "ST";
    const list = HOW[group(slot)], h = parseInt(crypto.createHash("sha1").update(`${g.game}|${q.m}|${q.who}`).digest("hex").slice(0, 8), 16); let how = list[h % list.length]; for (let i = 0; i < list.length && (used[how[0]] || 0) > Math.min(...list.map(x => used[x[0]] || 0)); i++) how = list[(h + i) % list.length]; used[how[0]] = (used[how[0]] || 0) + 1;
    return { ...g, date: G.date, formation: { [ME]: side.plan.formation, [G.opp]: "4-2-3-1" }, opp: G.opp, home: G.home, spec: { id: g.id, seed: `v79|${g.id}|${q.who}`, att: q.us ? ME : G.opp, def: q.us ? G.opp : ME, type: "goal", finish: how[0], buildUp: how[1], name: q.who, minute: q.m, xiAtt: xiA, xiDef: xiD, passes: 2, small: false } }; });
}

const sh = (cmd, args, env) => new Promise((res, rej) => { const p = spawn("nice", ["-n", "10", cmd, ...args], { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ...env } }); let out = ""; p.stdout.on("data", d => { out += d; }); p.stderr.on("data", d => { out += d; }); p.on("close", c => c ? rej(new Error(`${cmd} ${c}\n${out.slice(-800)}`)) : res(out)); });
const LOOK = { night: "eq=gamma=1.22:saturation=1.04", golden: "eq=gamma=1.08", day: "eq=gamma=1.0" };
/** Winter games under the lights, spring in the evening sun, May in daylight. Only a look: the report knows the date, not the weather */
const todOf = iso => { const m = +iso.slice(5, 7); return m === 12 || m <= 2 ? "night" : m === 5 ? "day" : "golden"; };
/** Our own copy of the 3D page only (the game's files are untouched): the photo of the sky burns out to white in the gap between the
 *  stands, so by day it is painted, pale blue at the roofs and deeper above, and the daylight is a little lower. */
export const SKY = { day: { low: [.42, .62, .86], top: [.16, .36, .7], exposure: .82 }, golden: { low: [.86, .62, .42], top: [.3, .42, .62], exposure: .94 } };
export function painted(js, sky = SKY) {
  const v = q => `vec3(${q.map(x => x.toFixed(3)).join(", ")})`, put = (a, b) => { if (js.split(a).length !== 2) return console.log("the 3D page has changed, left as it is:", a.slice(0, 50)); js = js.replace(a, () => b); };
  put("rgb * scale * gain : below;", `rgb * scale * gain : below;\n  if (v < 1.0 && gain > 0.5) { bool gold = gain > 1.2; float up = pow(clamp(d.y, 0.0, 1.0), 0.6); c = gold ? mix(${v(sky.golden.low)}, ${v(sky.golden.top)}, up) : mix(${v(sky.day.low)}, ${v(sky.day.top)}, up); }`);
  put("floods:!1,exposure:1,contrast:1.08", `floods:!1,exposure:${sky.day.exposure},contrast:1.08`); put("floods:!1,exposure:1,contrast:1.1,", `floods:!1,exposure:${sky.golden.exposure},contrast:1.1,`); return js;
}
/** The shared tools read who plays where and the shirts from here */
export async function tools() {
  const DATA = `${REC}/match3d-data`; fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(`${DATA}/likeness.json`, "{}"); fs.writeFileSync(`${DATA}/squads.json`, "{}"); if (!fs.existsSync(`${DATA}/managers.json`)) fs.writeFileSync(`${DATA}/managers.json`, "{}");
  fs.writeFileSync(`${DATA}/kits.mjs`, `export const clubs = []; export const kits = ${JSON.stringify(Object.fromEntries(Object.entries(KIT).map(([c, [x, y]]) => [c, { home: x, away: y, gk: { shirt: "#16a34a", shorts: "#16a34a" } }])))};\n`);
  process.env.IMP_DATA = DATA; process.env.IMP_KITS = `${DATA}/kits.mjs`; const WWW = `${REC}/moves-www`; if (!fs.existsSync(`${WWW}/moves.js`)) await sh("node", [`${M3D}/moves/build-page.mjs`], { MOVES_WWW: `${WWW}/` }); if (!fs.existsSync(`${WWW}/plain.js`)) fs.copyFileSync(`${WWW}/moves.js`, `${WWW}/plain.js`); fs.writeFileSync(`${WWW}/moves.js`, painted(fs.readFileSync(`${WWW}/plain.js`, "utf8")));
  const { makeMoment, trackOf } = await import(`${M3D}/moves/generate.mjs`), { shotsFor } = await import(`${M3D}/director.mjs`), { jointsAt } = await import(`${M3D}/moves/lib.mjs`); return { DATA, makeMoment, trackOf, shotsFor, jointsAt };
}
/** Nobody is ever under the grass: in some moves (a keeper getting up) a shin or a hand dips below it, so the whole man is raised by that much */
export function stand(f, jointsAt) {
  const SKIN = .055, low = c => Math.min(...jointsAt(c.clip, c.clipT).map(p => p[2])); return { ...f, men: f.men.map(m => { const a = low(m), z = m.blend ? a + (low(m.blend) - a) * Math.max(0, Math.min(1, m.blend.w)) : a, up = SKIN - z - (m.rz ?? 0); return up > .02 ? { ...m, rz: +((m.rz ?? 0) + up - .02).toFixed(4) } : m; }) };
}
/** One goal as a track: every man and the ball over time, in the right shirts. Tries a few versions until the scorer has a celebration worth watching */
export function trackFor(j, T) {
  fs.writeFileSync(`${T.DATA}/managers.json`, JSON.stringify(Object.fromEntries(Object.entries(j.formation).map(([c, f]) => [c, { coach: "", formation: f }]))));
  let tr = null; for (let v = 0; v < 6; v++) { const q = T.trackOf(T.makeMoment({ ...j.spec, seed: v ? `${j.spec.seed}|${v}` : j.spec.seed }), FPS); tr ||= q; if (!j.us || HAPPY.includes(beatsOf(q).party?.style)) { tr = q; break; } }
  const mine = KIT[ME][0], theirs = oppKit(j.opp), gk = c => ({ shirt: c, trim: "#111111", shorts: c, socks: c, pattern: null }), gkMe = gk("#22c55e"), gkOpp = gk(far(theirs.shirt, "#ff9f1c") > 160 ? "#ff9f1c" : "#a855f7"), by = j.us ? { att: mine, def: theirs } : { att: theirs, def: mine }, gks = j.us ? { att: gkMe, def: gkOpp } : { att: gkOpp, def: gkMe };
  tr.kits = { ...tr.kits, att: by.att, def: by.def, gk: gks.def, gkAtt: gks.att, gkDef: gks.def }; for (const m of tr.men) if (m.team === "att" || m.team === "def") m.kit = m.keeper ? gks[m.team] : by[m.team];
  tr.crowd = dark(j.home ? mine.shirt : KIT[j.opp][0].shirt); tr.crowdAway = dark(j.home ? theirs.shirt : mine.shirt); tr.nameTag = false; tr.tod = todOf(j.date); return tr;
}
export async function film(jobs, outDir, { w = 1280, h = 720, log = console.log, look = null } = {}) {
  fs.mkdirSync(outDir, { recursive: true }); try { os.setPriority(10); } catch {} const T = await tools(), info = {}; let stadium = null;
  for (const j of jobs) {
    const key = crypto.createHash("sha1").update(JSON.stringify([j.spec, j.formation, j.date, w, h, 8])).digest("hex").slice(0, 10), mp4 = `${outDir}/${j.id}-${key}.mp4`, meta = mp4.replace(".mp4", ".json");
    if (!look && fs.existsSync(mp4) && fs.existsSync(meta)) { info[j.id] = J(meta); log(`${j.id} ready`); continue; }
    const T0 = Date.now(), tr = trackFor(j, T), cut = cutOf(tr, j.us, T.shotsFor, j.id, FPS), frames = cut.frames.map(f => { const trail = []; for (let q = 1; q <= 9; q++) { const tt = f.t - q * 0.025; if (tt < 0) break; const b = frameAt(tr, tt).ball; trail.push([+b.x.toFixed(3), +b.y.toFixed(3), +b.z.toFixed(3)]); } return { ...stand(frameAt(tr, f.t), T.jointsAt), cam3: f.cam, trail, tag: null }; });
    stadium ||= await open(`${REC}/moves-www`, w, h); const page = await stadium.load(tr, frames, { log }), T1 = Date.now(), n0 = Math.round(cut.cut * FPS);
    if (look) { for (const u of [.05, .4, .75, 1]) { const i = Math.min(frames.length - 1, n0 + Math.round((frames.length - 1 - n0) * u)); fs.writeFileSync(`${look}/${j.id}-${u}.jpg`, await page.shot(i, .85)); } log(`${j.id} ${j.spec.finish} | ${cut.shots} | ${cut.react} | ${(frames.length / FPS).toFixed(1)} s, reaction ${((frames.length - n0) / FPS).toFixed(1)} s | ${((Date.now() - T1) / 4000).toFixed(1)} s a frame`); await page.close(); continue; }
    const tmp = mp4.replace(".mp4", ".part.mp4"), ff = spawn("nice", ["-n", "10", "ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-vf", LOOK[tr.tod], "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", tmp], { stdio: ["pipe", "ignore", "inherit"] }), done = new Promise((r, x) => ff.on("close", c => c ? x(new Error(`ffmpeg ${c}`)) : r()));
    const STEP = 8; for (let i = 0; i < frames.length; i += STEP) { for (const b of await page.shots(Array.from({ length: Math.min(STEP, frames.length - i) }, (_, q) => i + q))) if (!ff.stdin.write(b)) await new Promise(r => ff.stdin.once("drain", r)); if (i % 40 === 32) log(`  ${j.id} ${i + STEP}/${frames.length} ${((Date.now() - T1) / 1000 / (i + STEP)).toFixed(1)} s a frame`); }
    ff.stdin.end(); await done; await page.close(); fs.renameSync(tmp, mp4); for (const f of fs.readdirSync(outDir)) if (f.startsWith(j.id + "-") && !f.includes(key) && /\.(mp4|json)$/.test(f)) fs.rmSync(`${outDir}/${f}`);
    const r = { id: j.id, file: mp4, frames: frames.length, secs: frames.length / FPS, strike: cut.strike, line: cut.line, cut: cut.cut, react: cut.react, finish: j.spec.finish, look: tr.tod, took: Math.round((Date.now() - T0) / 1000) }; fs.writeFileSync(meta, JSON.stringify(r)); info[j.id] = r;
    log(`${j.id} ${j.spec.name} ${j.spec.finish}, ends on ${cut.react}: ${r.frames} frames in ${r.took} s`);
  }
  if (stadium) await stadium.close(); return info;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.join(HERE, "goals3d.mjs")) {
  const file = process.argv[2], R = J(file), only = flag("only", ""), jobs = specs(R, pickGoals(R, +flag("max", "8"))).filter(j => !only || j.id === only);
  for (const j of jobs) console.log(j.id, `${R.sides.find(s => s.key === j.side).name}: game ${j.game + 1} ${j.opp} ${j.home ? "H" : "A"} ${j.m}' ${j.who} ${j.us ? "" : "(against) "}${j.at.join("-")} · ${j.spec.finish} after ${j.spec.buildUp} · worth ${j.worth} pts${j.only ? ", only in this save" : ""} · weight ${j.v.toFixed(1)}`);
  if (!process.argv.includes("--plan")) { const out = path.join(path.dirname(file), "goals"), look = flag("look", ""), info = await film(jobs, out, { w: +flag("w", "1280"), h: +flag("h", "720"), look: look || null }); if (!look) fs.writeFileSync(path.join(out, "goals.json"), JSON.stringify(info, null, 1)); }
}
