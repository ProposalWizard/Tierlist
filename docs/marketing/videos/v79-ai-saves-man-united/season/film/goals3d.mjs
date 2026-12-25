// The goals that matter, filmed in our own 3D stadium (the shared match3d tools of ucl-imperialism, nothing in them changed).
//   node goals3d.mjs <report.json> [--max=20] [--w=1280 --h=720] [--tier=high|medium] [--look=<folder>: eight frames of each goal, no film] [--plan] [--small] [--only=id,id]
// Who scored, when, and in which save comes from the report. How the ball went in is ours: the season only knows the minute and the man.
// Plain figures: no badges, no real faces. United always wear red, so the other side changes when the shirts are too close.
import fs from "fs"; import path from "path"; import os from "os"; import { spawn } from "child_process"; import crypto from "crypto"; import { open, frameAt } from "./stadium.mjs"; import { cutOf, openingCut, beatsOf, HAPPY } from "./cuts.mjs"; import { cutRule, GOALS_MAX } from "./cutrule.mjs";
import { clear, hidden, caught, AIR, HIDE } from "./keeper.mjs";
const HERE = path.dirname(new URL(import.meta.url).pathname), SEASON = path.join(HERE, ".."), REC = "/home/user/Tierlist/.recordings/v79-ai-saves-man-united";
// our own copy of the shared 3D tools, taken on 25 December, so that nobody's change to them can move a goal while this film is being made
const MINE = "/home/user/Tierlist/.recordings/v79-ai-saves-man-united/tools3d/match3d", M3D = fs.existsSync(`${MINE}/director.mjs`) ? MINE : "/home/user/Tierlist/docs/marketing/videos/ucl-imperialism/match3d", J = f => JSON.parse(fs.readFileSync(f, "utf8"));
const flag = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const ME = "Man United", FPS = 30;

// ---- which goals: cut-rule.txt. The same luck in all three saves means a goal that only one save got is the plan showing: those come first.
const ptsOf = (a, b) => a > b ? 3 : a === b ? 1 : 0, KEYS = ["a", "b", "n"], idOf = x => `g${String(x.game + 1).padStart(2, "0")}-${x.side}-${x.m}${x.us ? "" : "-against"}`;
/** The game after which the AI that finished higher in this season was ahead for good */
export function turningPoint(R) {
  const f = k => R.shown[k].points * 100 + R.shown[k].gd, hi = f("a") >= f("b") ? "a" : "b", lo = hi === "a" ? "b" : "a", d = i => i < 0 ? 0 : R.shown[hi].games[i].pts - R.shown[lo].games[i].pts; let turn = -1; R.games.forEach((_, i) => { if (d(i) > 0 && d(i - 1) <= 0) turn = i; }); return turn;
}
/** Every goal of the three seasons with how much it mattered: the points it was worth, whether the other saves had it too, how late it came */
export function allGoals(R) {
  const all = [], turn = turningPoint(R); for (const k of KEYS) R.shown[k].games.forEach((g, gi) => { let us = 0, them = 0;
    g.goals.forEach((q, qi) => { q.us ? us++ : them++; const without = KEYS.filter(o => o !== k && !R.shown[o].games[gi].goals.some(p => p.m === q.m && p.us === q.us)).length;
      const worth = Math.abs(ptsOf(g.us, g.them) - ptsOf(g.us - (q.us ? 1 : 0), g.them - (q.us ? 0 : 1))), signing = k !== "n" && R.sides.find(s => s.key === k).plan.buy.some(b => b.name === q.who);
      const v = worth * 1.7 + (without && worth ? 1 + without : 0) + (q.m >= 75 && worth ? 1.2 : 0) + (q.us ? .9 : 0) + (signing ? 1.2 : 0) + (gi === 21 ? 2.4 : 0) + (gi === 0 ? 1.4 : 0) + (gi === turn && worth ? 2 : 0) + (gi >= 17 && worth ? .7 : 0) - (k === "n" ? 1.5 : 0);
      all.push({ side: k, game: gi, goal: qi, m: q.m, us: q.us, who: q.who, v, worth, at: [us, them], without }); }); });
  return all.sort((x, y) => y.v - x.v || x.game - y.game || x.m - y.m);
}
/** The goals that fill the screen. Who gets how many is rule 4 of cut-rule.txt */
export function pickGoals(R, max = GOALS_MAX) {
  const all = allGoals(R), first = all.slice().sort((x, y) => x.game - y.game || x.m - y.m || y.v - x.v)[0], { full, parts } = cutRule(R), last = R.games.length - 1, out = [], same = (x, o) => o.game === x.game && o.m === x.m && o.us === x.us, take = x => { if (x && out.length < max && !out.some(o => same(x, o))) out.push(x); }, of = i => all.filter(x => x.game === i).filter((x, n, l) => l.findIndex(o => same(x, o)) === n);
  const L = all.filter(x => x.game === last); for (const k of KEYS) take(L.find(x => x.side === k)); L.forEach(x => { if (out.length < 4) take(x); }); take(first); take(of(0)[0]); for (const p of parts) if (p.card?.length === 1 && [1, 2].includes(p.card[0])) take(of(p.card[0]).find(x => x.worth)); const split = [...full].filter(i => i && i !== last).map(i => of(i).filter(x => x.worth)); split.forEach(l => take(l[0]));
  for (const p of parts) if (p.card?.length > 1 && !p.card.includes(first?.game)) take(all.find(x => p.card.includes(x.game) && x.worth === 2)); for (const n of [1, 2]) split.map(l => l[n]).filter(Boolean).sort((x, y) => y.v - x.v).forEach(take);
  const list = out.map((x, n) => ({ ...x, id: idOf(x), rank: n })), open = list.filter(x => x.game === last).sort((x, y) => (y.us - x.us) || y.v - x.v || x.rank - y.rank)[0]; if (open) open.opening = true; return list.sort((x, y) => x.game - y.game || x.m - y.m);
}
/** The next ones down are shown from above, from the same moves: rule 5 */
export function smallGoals(R, filmed) {
  const { full } = cutRule(R), out = []; for (const x of allGoals(R)) { if (!x.worth || !full.has(x.game) || filmed.some(o => o.game === x.game && o.m === x.m && o.us === x.us) || out.filter(o => o.game === x.game).length >= 2 || out.some(o => o.game === x.game && o.m === x.m && o.us === x.us)) continue; out.push({ ...x, id: idOf(x) }); } return out.sort((x, y) => x.game - y.game || x.m - y.m);
}

// ---- the shirts: well-known club colours (the same table as the Premier League war film), no badges
const W = "#f2f4f7", K = "#17181a", kit = (shirt, trim, o = {}) => ({ shirt, trim, shorts: o.shorts ?? shirt, socks: o.socks ?? shirt, pattern: o.stripes ? { kind: "stripes", colour: o.stripes } : null });
const KIT = { Arsenal: [kit("#ef0107", W, { shorts: W }), kit("#f2c230", "#1b2a4a", { shorts: "#1b2a4a" })], Bournemouth: [kit("#da291c", K, { stripes: K, shorts: K }), kit(W, K)], Brentford: [kit("#e30613", W, { stripes: W, shorts: K }), kit("#0b1f3a", W)], Brighton: [kit("#0057b8", W, { stripes: W, shorts: "#0057b8" }), kit("#ffd100", "#0057b8")],
  Chelsea: [kit("#034694", W), kit(W, "#034694")], Coventry: [kit("#59cbe8", W), kit(K, "#59cbe8")], "Crystal Palace": [kit("#1b458f", "#c4122e", { stripes: "#c4122e", shorts: "#1b458f" }), kit("#f7e01c", "#1b458f")], Everton: [kit("#003399", W, { shorts: W }), kit("#f7b500", "#003399")], Fulham: [kit(W, K, { shorts: K }), kit(K, W)], Hull: [kit("#f5a12d", K, { stripes: K, shorts: K }), kit(W, "#f5a12d")],
  Ipswich: [kit("#0044a9", W, { shorts: W }), kit(W, "#0044a9")], Leeds: [kit(W, "#1d428a"), kit("#ffcd00", "#1d428a")], Liverpool: [kit("#c8102e", W), kit(W, "#c8102e")], "Man City": [kit("#6cabdd", W, { shorts: W }), kit(K, "#6cabdd")], [ME]: [kit("#da291c", W, { shorts: W, socks: K }), kit(W, "#da291c")], Newcastle: [kit(K, W, { stripes: W, shorts: K }), kit("#3e7cb1", W)],
  Forest: [kit("#dd0000", W, { shorts: W }), kit(W, "#dd0000")], Sunderland: [kit("#eb172b", W, { stripes: W, shorts: K }), kit(K, "#eb172b")], Spurs: [kit(W, "#132257", { shorts: "#132257" }), kit("#132257", W)], "Aston Villa": [kit("#670e36", "#95bfe5", { shorts: W }), kit("#95bfe5", "#670e36")] };
/** The two keepers: colours that are on none of the boards round the pitch, and on no shirt in this league. United's keeper is always the mint one */
const MINT = "#22c55e", PINK = "#ff4fb8";
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), far = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, dark = h => "#" + rgb(h).map(v => Math.round(v * 0.72).toString(16).padStart(2, "0")).join("");
export const oppKit = club => far(KIT[ME][0].shirt, KIT[club][0].shirt) >= 170 ? KIT[club][0] : KIT[club][1];

// ---- how it went in, from where the scorer plays (our choice, the same every time for the same goal)
const HOW = { ST: [["placed", "cutback"], ["header", "cross"], ["tap_in", "low_cross"], ["power", "lay_off"], ["volley", "cross"], ["placed", "through"]], WING: [["finesse", "cut_inside"], ["power", "cut_inside"], ["placed", "through"], ["tap_in", "low_cross"]], AM: [["long_shot", "lay_off"], ["placed", "cutback"], ["finesse", "cut_inside"], ["half_volley", "lay_off"]], MID: [["long_shot", "lay_off"], ["power", "cutback"], ["half_volley", "lay_off"]], DEF: [["header", "cross"], ["diving_header", "cross"]] };
const group = s => /^ST/.test(s) ? "ST" : /^(LW|RW|LM|RM)/.test(s) ? "WING" : /^AM/.test(s) ? "AM" : /^(CM|DM)/.test(s) ? "MID" : "DEF";
const oppSlots = u => { const n = { 1: ["GK"], 2: ["LB", "CB1", "CB2", "RB", "CB3"], 3: ["CM1", "LM", "RM", "CM2", "AM", "DM"], 4: ["ST", "LW", "RW"] }, c = { 1: 0, 2: 0, 3: 0, 4: 0 }; return u.map(p => ({ name: p.name, slot: n[p.t][c[p.t]++] || "CM" })); };
const early = g => [1, 2].includes(g.game) ? 1 : 0;
export function specs(R, goals) {
  const L = J(path.join(SEASON, "data/league.json")), used = {}, how = [], order = goals.map((_, i) => i).sort((a, b) => early(goals[a]) - early(goals[b]) || a - b);   // games 2 and 3 last, so they never change how the others are filmed
  const one = i => { const g = goals[i]; const G = R.shown[g.side].games[g.game], q = G.goals[g.goal], side = R.sides.find(s => s.key === g.side), team = { ...G.start }; if (q.m > 60) for (const x of G.subs) team[x.slot] = x.on;
    const mine = Object.entries(team).map(([slot, name]) => ({ name, slot })), opp = oppSlots(L.clubs[G.opp].usual), xiA = q.us ? mine : opp, xiD = q.us ? opp : mine, slot = xiA.find(p => p.name === q.who)?.slot || "ST";
    const list = HOW[group(slot)], h = parseInt(crypto.createHash("sha1").update(`${g.game}|${q.m}|${q.who}`).digest("hex").slice(0, 8), 16), n = list.length, beside = [how[i - 1]?.[0], how[i + 1]?.[0]], w = list.map((w, m) => [w, beside.includes(w[0]) ? 1 : 0, used[w[0]] || 0, (m - h % n + n) % n]).sort((p, q) => p[1] - q[1] || p[2] - q[2] || p[3] - q[3])[0][0]; how[i] = w; used[w[0]] = (used[w[0]] || 0) + 1;   // never the same finish twice in a row
    return { ...g, turn: order.indexOf(i) + 2, date: G.date, formation: { [ME]: side.plan.formation, [G.opp]: "4-2-3-1" }, opp: G.opp, home: G.home, spec: { id: g.id, seed: `v79|${g.id}|${q.who}`, att: q.us ? ME : G.opp, def: q.us ? G.opp : ME, type: "goal", finish: w[0], buildUp: w[1], name: q.who, minute: q.m, xiAtt: xiA, xiDef: xiD, passes: 2, small: false } }; }, out = []; for (const i of order) out[i] = one(i); return out;
}

const sh = (cmd, args, env) => new Promise((res, rej) => { const p = spawn("nice", ["-n", "10", cmd, ...args], { stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, ...env } }); let out = ""; p.stdout.on("data", d => { out += d; }); p.stderr.on("data", d => { out += d; }); p.on("close", c => c ? rej(new Error(`${cmd} ${c}\n${out.slice(-800)}`)) : res(out)); });
const LOOK = { night: "eq=gamma=1.22:saturation=1.04", golden: "eq=gamma=1.08", day: "eq=gamma=1.0" };
/** Winter games under the lights, spring in the evening sun, May in daylight. Only a look: the report knows the date, not the weather */
const todOf = iso => { const m = +iso.slice(5, 7); return m === 12 || m <= 2 ? "night" : m === 5 ? "day" : "golden"; };
/** Our own copy of the 3D page only (the game's files are untouched): the photo of the sky burns out to white in the gap between the
 *  stands (and shows blurred trees at night), so it is painted: by day pale blue at the roofs and deeper above, at night plain dark blue, and the daylight is a little lower.
 *  Night and evening games were too dark to follow on a phone: more light from above, and less shade in the corners of the picture. */
export const LIGHT = { night: { exposure: 1.65, env: .44, fill: .9, shade: .16, sky: .24, lift: [.02, .026, .042] }, golden: { exposure: .96, env: 1, fill: .95, shade: .22, sky: 1.35, lift: [.012, .006, 0], crowd: .3 } };
export const SKY = { night: { low: [.008, .014, .036], top: [.002, .0045, .014] }, day: { low: [.42, .62, .86], top: [.16, .36, .7], exposure: .82 }, golden: { low: [.4, .17, .06], top: [.13, .17, .34] } };
export function painted(js, sky = SKY, light = JSON.parse(process.env.V79_LIGHT || "null") || LIGHT) {
  const v = q => `vec3(${q.map(x => x.toFixed(3)).join(", ")})`, put = (a, b) => { if (js.split(a).length !== 2) return console.log("the 3D page has changed, left as it is:", a.slice(0, 50)); js = js.replace(a, () => b); };
  // the short names in the page change each time it is built, so these are found by their shape: the one piece like it, or it says so
  const swap = (what, re, f) => { const m = [...js.matchAll(re)]; if (m.length !== 1) return console.log("the 3D page has changed, left as it is:", what); js = js.replace(m[0][0], () => f(...m[0])); };
  put("rgb * scale * gain : below;", `rgb * scale * gain : below;\n  if (v < 1.0) { bool night = gain < 0.5; bool gold = gain > 1.2; float up = pow(clamp(d.y, 0.0, 1.0), 0.6); c = night ? mix(${v(sky.night.low)}, ${v(sky.night.top)}, up) : gold ? mix(${v(sky.golden.low)}, ${v(sky.golden.top)}, up) : mix(${v(sky.day.low)}, ${v(sky.day.top)}, up); }`);
  put("floods:!1,exposure:1,contrast:1.08", `floods:!1,exposure:${sky.day.exposure},contrast:1.08`);
  // the numbers of one kind of light sit in one block of the page: only that block is changed
  for (const [name, from] of [["night", "night:{sunDir:[-.3,.86"], ["golden", "golden:{sunDir:[-.74,.34"]]) { const i = js.indexOf(from), j = js.indexOf("vignette:", i), e = js.indexOf("}", j), l = light[name]; if (i < 0 || js.indexOf(from, i + 9) > 0 || j < 0) { console.log("the 3D page has changed, left as it is:", name); continue; } const old = js.slice(i, e), now = old.replace(/exposure:[\d.]+/, `exposure:${l.exposure}`).replace(/env:[\d.]+/, `env:${l.env}`).replace(/intensity:[\d.]+\}/, `intensity:${l.fill}}`).replace(/vignette:[\d.]+/, `vignette:${l.shade}`).replace(/,sky:[\d.]+/, `,sky:${l.sky}`).replace(/lift:\[[^\]]*\]/, `lift:[${l.lift}]`); js = js.slice(0, i) + now + js.slice(e); }
  // the picture on the advertising boards lay 1 mm in front of the board itself: far away the two flickered through each other. Now 4 cm
  swap("the boards", /(\w+)\.translate\(0,0,\.091\)/g, (_, a) => `${a}.translate(0,0,.13)`);
  // in the evening sun the stands were so pale that the white posts and the white ball were lost in front of them: only the crowd is taken down
  swap("the crowd 1", /(\w+)\?\.setNight\((\w+)\.floods\),(\w+)\?\.setNight\(\2\.floods\)(?=.{0,80}?\?\.setTod\((\w+)\))/g, (_, a, g, b, tod) => `${a}?.setNight(${g}.floods,${tod}),${b}?.setNight(${g}.floods,${tod})`);
  swap("the crowd 2", /setNight\((\w+)\)\{(\w+)=\1,(\w+)\.color/g, (_, on, kept, m) => `setNight(${on},whenNow){window.crowdDim=whenNow==="golden"?${light.golden.crowd}:1,${kept}=${on},${m}.color`);
  swap("the crowd 3", /uLit\.value=\((\w+)\?\.42:1\)\*(?=\(\w+\.uVivid)/g, (_, on) => `uLit.value=(${on}?.42:window.crowdDim)*`);
  swap("the crowd 4", /uLit\.value=\((\w+)\?\.42:1\)\*(?!\(\w+\.uVivid)/g, (_, on) => `uLit.value=(${on}?.42:window.crowdDim||1)*`);
  return js;
}
const sha = list => { const h = crypto.createHash("sha1"); for (const q of list) h.update(q).update("|"); return h.digest("hex"); };
/** The game's own models and pictures (the stadium, the men) as they are now: a goal filmed with other ones is filmed again */
const modelSha = {}, modelsNow = list => Object.fromEntries(list.map(p => { const f = `/home/user/Tierlist/public${p}`; if (!fs.existsSync(f)) return [p, "gone"]; const s = fs.statSync(f), k = `${p}|${s.size}|${s.mtimeMs}`; return [p, modelSha[k] ||= sha([fs.readFileSync(f)]).slice(0, 10)]; }));
/** The shared tools read who plays where and the shirts from here */
export async function tools() {
  const DATA = process.env.V79_DATA || `${REC}/match3d-data`; fs.mkdirSync(DATA, { recursive: true }); fs.writeFileSync(`${DATA}/likeness.json`, "{}"); fs.writeFileSync(`${DATA}/squads.json`, "{}"); if (!fs.existsSync(`${DATA}/managers.json`)) fs.writeFileSync(`${DATA}/managers.json`, "{}");
  fs.writeFileSync(`${DATA}/kits.mjs`, `export const clubs = []; export const kits = ${JSON.stringify(Object.fromEntries(Object.entries(KIT).map(([c, [x, y]]) => [c, { home: x, away: y, gk: { shirt: "#16a34a", shorts: "#16a34a" } }])))};\n`);
  process.env.IMP_DIVE ??= "1"; /* the keeper dives the way the ball goes (25 Dec: the shared moves had his left and right swapped) */ process.env.IMP_DATA = DATA; process.env.IMP_KITS = `${DATA}/kits.mjs`; const WWW = process.env.V79_WWW || `${REC}/moves-www`; if (!fs.existsSync(`${WWW}/moves.js`)) await sh("node", ["/home/user/Tierlist/docs/marketing/videos/ucl-imperialism/match3d/moves/build-page.mjs"], { MOVES_WWW: `${WWW}/` }); const PAGE = `${path.dirname(MINE)}/page-plain.js`; if (!process.env.V79_WWW && fs.existsSync(PAGE)) whole(`${WWW}/plain.js`, fs.readFileSync(PAGE)); else if (!fs.existsSync(`${WWW}/plain.js`)) fs.copyFileSync(`${WWW}/moves.js`, `${WWW}/plain.js`);   /* the page as it was when this film was made: the shared one goes on changing */ const page = painted(fs.readFileSync(`${WWW}/plain.js`, "utf8")); if (fs.readFileSync(`${WWW}/moves.js`, "utf8") !== page) whole(`${WWW}/moves.js`, page);
  const { makeMoment, trackOf } = await import(`${M3D}/moves/generate.mjs`), { shotsFor } = await import(`${M3D}/director.mjs`), { jointsAt, toWorld, J, clipdb } = await import(`${M3D}/moves/lib.mjs`); clipdb();
  // two fingerprints: how a goal is drawn (the page with our light, crowd and boards in it), and how the men move (the tools, the clips, our own camera and keeper rules)
  const text = f => fs.readFileSync(f), drawn = sha([page, text(`${HERE}/stadium.mjs`)]), moved = sha([...["director.mjs", "kits.mjs", "moves/generate.mjs", "moves/lib.mjs", "moves/check.mjs"].map(f => text(`${M3D}/${f}`)), JSON.stringify(clipdb()), ...["goals3d", "cuts", "keeper", "stadium"].map(f => text(`${HERE}/${f}.mjs`)), text(`${SEASON}/data/league.json`)]);
  return { drawn, moved, DATA, WWW, makeMoment, trackOf, shotsFor, jointsAt, toWorld, J };
}
/** Nobody is ever under the grass: in some moves (a keeper getting up) a shin or a hand dips below it, so the whole man is raised by that much */
export function stand(f, jointsAt) {
  const SKIN = .055, low = c => Math.min(...jointsAt(c.clip, c.clipT).map(p => p[2])); return { ...f, men: f.men.map(m => { const a = low(m), z = m.blend ? a + (low(m.blend) - a) * Math.max(0, Math.min(1, m.blend.w)) : a, up = SKIN - z - (m.rz ?? 0); return up > .02 ? { ...m, rz: +((m.rz ?? 0) + up - .02).toFixed(4) } : m; }) };
}
/** Only the men this camera can see are drawn (a man off the picture costs as much as one on it) */
export function seen(f, cam, aspect = 16 / 9) {
  const [px, py, pz] = cam.pos, d = [cam.at[0] - px, cam.at[1] - py, cam.at[2] - pz], L = Math.hypot(...d) || 1, z = d.map(q => q / L), hl = Math.hypot(z[0], z[2]) || 1, r = [-z[2] / hl, 0, z[0] / hl], u = [r[1] * z[2] - r[2] * z[1], r[2] * z[0] - r[0] * z[2], r[0] * z[1] - r[1] * z[0]], ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * aspect;
  return { ...f, men: f.men.filter(m => [0, 1, 1.9].some(h => { const v = [m.x - 34 - px, h + (m.rz ?? 0) - py, m.y - pz], q = w => v[0] * w[0] + v[1] * w[1] + v[2] * w[2], far = q(z); return far > -.5 && Math.abs(q(r)) < Math.max(0, far) * tx + 1.6 && Math.abs(q(u)) < Math.max(0, far) * ty + 1.4; })) };
}
/** One goal as a track: every man and the ball over time, in the right shirts. Tries a few versions until the scorer has a celebration worth watching */
export function trackFor(j, T) {
  fs.writeFileSync(`${T.DATA}/managers.json`, JSON.stringify(Object.fromEntries(Object.entries(j.formation).map(([c, f]) => [c, { coach: "", formation: f }]))));
  let tr = null; for (let v = 0; v < 6; v++) { const q = T.trackOf(T.makeMoment({ ...j.spec, seed: v ? `${j.spec.seed}|${v}` : j.spec.seed }), FPS); tr ||= q; if (!j.us || HAPPY.includes(beatsOf(q).party?.style)) { tr = q; break; } }
  const mine = KIT[ME][0], theirs = oppKit(j.opp), gk = c => ({ shirt: c, trim: "#111111", shorts: c, socks: c, pattern: null }), gkMe = gk(MINT), gkOpp = gk(PINK), by = j.us ? { att: mine, def: theirs } : { att: theirs, def: mine }, gks = j.us ? { att: gkMe, def: gkOpp } : { att: gkOpp, def: gkMe };
  tr.kits = { ...tr.kits, att: by.att, def: by.def, gk: gks.def, gkAtt: gks.att, gkDef: gks.def }; const man = tr.men.find(m => m.team === "ref"), whistle = man?.kit && [man.kit.shirt, "#23262e", "#ffd400"].find(c => [PINK, MINT, mine.shirt, theirs.shirt].every(q => far(q, c) > 130)); if (whistle) man.kit = { ...man.kit, shirt: whistle }; for (const m of tr.men) if (m.team === "att" || m.team === "def") m.kit = m.keeper ? gks[m.team] : by[m.team];
  tr.crowd = dark(j.home ? mine.shirt : KIT[j.opp][0].shirt); tr.crowdAway = dark(j.home ? theirs.shirt : mine.shirt); tr.nameTag = false; tr.tod = todOf(j.date); return tr;
}
/** Two or three parts work side by side: nobody may ever read half a file */
const whole = (file, s) => { fs.writeFileSync(`${file}.${process.pid}`, s); fs.renameSync(`${file}.${process.pid}`, file); };
/** The small goals: where everybody is, thirty times a second, for the view from above. No filming */
export async function above(jobs, file) {
  const T = await tools(), key = crypto.createHash("sha1").update(JSON.stringify([jobs.map(j => [j.spec, j.formation]), T.moved])).digest("hex"), old = fs.existsSync(file) ? J(file) : {}; if (old.key === key) return old.goals; const goals = {};
  for (const j of jobs) { const tr = trackFor(j, T), { strike, goal } = beatsOf(tr), s = strike?.t ?? goal.t - .7, t0 = Math.max(0, s - 1.7), t1 = goal.t + .75, n = Math.round((t1 - t0) * FPS), f2 = v => +v.toFixed(2), F = Array.from({ length: n }, (_, i) => frameAt(tr, t0 + i / FPS));
    goals[j.id] = { id: j.id, small: true, frames: n, secs: n / FPS, strike: s - t0, line: goal.t - t0, scorer: tr.men.find(m => m.name === j.who && (m.team === "att"))?.id || goal.who, passes: passesOf(tr, t0, t1), men: tr.men.filter(m => m.team === "att" || m.team === "def").map(m => ({ id: m.id, shirt: m.kit.shirt, trim: m.kit.trim, stripes: m.kit.pattern?.colour || null, no: m.number ?? null, gk: !!m.keeper })), at: F.map(f => { const by = Object.fromEntries(f.men.map(m => [m.id, m])); return tr.men.filter(m => m.team === "att" || m.team === "def").map(m => by[m.id] ? [f2(by[m.id].x), f2(by[m.id].y)] : null); }), ball: F.map(f => [f2(f.ball.x), f2(f.ball.y), f2(f.ball.z || 0)]) }; }
  fs.mkdirSync(path.dirname(file), { recursive: true }); whole(file, JSON.stringify({ key, goals })); return goals;
}
/** Last day: while one save plays its last 15 minutes, that match from above. Moves that end in a save or on the post: a goal is only ever shown when the season has one. No filming */
export async function plays(R, file) {
  const g = R.games[21], T = await tools(), key = crypto.createHash("sha1").update(JSON.stringify([R.games[21], R.sides.map(s => [s.key, s.plan.formation]), T.moved])).digest("hex"), old = fs.existsSync(file) ? J(file) : {}; if (old.key === key) return old.plays; const L = J(path.join(SEASON, "data/league.json")), out = {}, f2 = v => +v.toFixed(2);
  const MOVES = [["us", "save", "full_stretch", "through_ball"], ["them", "save", "low_dive", "one_two"], ["us", "woodwork", "post", "cutback"], ["them", "save", "full_stretch", "cutback"], ["us", "save", "low_dive", "one_two"]];
  for (const s of R.sides) { const G = R.shown[s.key].games[21], team = { ...G.start }; for (const x of G.subs) team[x.slot] = x.on; const mine = Object.entries(team).map(([slot, name]) => ({ name, slot })), opp = oppSlots(L.clubs[G.opp].usual); out[s.key] = [];
    for (const [i, [who, type, finish, buildUp]] of MOVES.entries()) { const us = who === "us", xiAtt = us ? mine : opp, j = { us, opp: G.opp, home: G.home, date: g.date, formation: { [ME]: s.plan.formation, [G.opp]: "4-2-3-1" } }; fs.writeFileSync(`${T.DATA}/managers.json`, JSON.stringify(Object.fromEntries(Object.entries(j.formation).map(([c, f]) => [c, { coach: "", formation: f }]))));
      let tr, F, t0, n, shot, ok = false; for (let v = 0; v < 8 && !ok; v++) { tr = T.trackOf(T.makeMoment({ id: `play-${s.key}-${i}`, seed: `v79|last day|${s.key}|${i}|${v}`, att: us ? ME : G.opp, def: us ? G.opp : ME, type, finish, buildUp, minute: 80, xiAtt, xiDef: us ? opp : mine, passes: 3, small: false }), FPS); shot = tr.beats.find(b => b.kind === "shot")?.t ?? tr.dur - 5; t0 = Math.max(0, shot - 2.9); n = Math.round((shot + 1.15 - t0) * FPS); F = Array.from({ length: n }, (_, q) => frameAt(tr, t0 + q / FPS)); ok = !tr.beats.some(b => b.kind === "goal") && F.every(f => f.ball.y > .15); }   // seen from above a ball over the bar would look like a goal
      if (!ok) continue; const kitOf = m => (m.team === "att") === us ? KIT[ME][0] : oppKit(G.opp), men = tr.men.filter(m => m.team === "att" || m.team === "def");
      out[s.key].push({ id: `play-${s.key}-${i}`, frames: n, secs: n / FPS, shot: f2(shot - t0), line: 999, scorer: null, passes: passesOf(tr, t0, shot), men: men.map(m => ({ id: m.id, shirt: m.keeper ? ((m.team === "att") === us ? MINT : PINK) : kitOf(m).shirt, trim: kitOf(m).trim, stripes: m.keeper ? null : kitOf(m).pattern?.colour || null, gk: !!m.keeper })), at: F.map(f => { const by = Object.fromEntries(f.men.map(m => [m.id, m])); return men.map(m => by[m.id] ? [f2(by[m.id].x), f2(by[m.id].y)] : null); }), ball: F.map(f => [f2(f.ball.x), f2(f.ball.y), f2(f.ball.z || 0)]) }); } }
  fs.mkdirSync(path.dirname(file), { recursive: true }); whole(file, JSON.stringify({ key, plays: out })); return out;
}
/** The goal, how it is filmed, and the keeper with clear air round him. If he still covers the ball from its own camera, or has to be moved a long way for it, or
 *  the ball in the net lies on top of him so that it looks like a save, the other cameras are tried */
export function settle(j, T) {
  const BACK = ["behind", "behindGoal"]; let best = null; for (const [turn, not] of j.id === "open" || j.turn == null ? [[j.turn, []]] : [[j.turn, []], [j.turn + 1, []], [j.turn + 2, []], [j.turn, BACK], [j.turn + 1, BACK]]) {
    const cutIt = q => (j.id === "open" ? openingCut : cutOf)(q, j.us, T.shotsFor, j.id, FPS, turn, not); let tr = trackFor(j, T), cut = cutIt(tr); const air = clear(tr, cut.frames, T); if (air.fix) { tr = air.tr; cut = cutIt(tr); air.hide = hidden(tr, cut.frames, T); }
    const bad = 10 * Math.max(0, air.hide - HIDE) + (air.gap < AIR ? 200 : 0) + Math.max(0, (air.fix?.cost || 0) - 1.4) + Math.max(0, caught(tr, cut.frames.filter((f, i) => i / FPS < cut.cut), T) - 3); if (!best || bad < best.bad) best = { tr, cut, air, bad }; if (!bad) break; } return best;
}
const passesOf = (tr, a, b) => [...new Set(tr.beats.filter(q => ["pass", "cross"].includes(q.kind) && q.t > a + .02 && q.t < b).map(q => +(q.t - a).toFixed(2)))];
export async function film(jobs, outDir, { w = 1280, h = 720, tier = "high", log = console.log, look = null, keep = false, done = () => {} } = {}) {
  fs.mkdirSync(outDir, { recursive: true }); try { os.setPriority(10); } catch {} const T = await tools(), info = {}; let stadium = null;
  for (const j of jobs) {
    // the name of a clip holds everything the picture is made from: the goal, where every man, the ball and the camera are in every picture, the shirts, the light and
    // the page itself. Change any of it and the goal gets a new name, so it is filmed again from its first picture. Nothing half done is kept: the pictures go straight
    // into one .part.mp4 file that is started afresh each time and only gets its real name when the last picture is in.
    const had = keep && fs.readdirSync(outDir).filter(f => f.startsWith(j.id + "-") && /-[0-9a-f]{10}\.json$/.test(f)).map(f => `${outDir}/${f}`).find(f => fs.existsSync(f.replace(".json", ".mp4"))); if (had) { info[j.id] = J(had); done(info[j.id]); log(`${j.id} ready`); continue; }
    const T0 = Date.now(), { tr, cut, air } = settle(j, T);
    const frames = cut.frames.map(f => { const trail = []; for (let q = 1; q <= 9; q++) { const tt = f.t - q * 0.025; if (tt < 0) break; const b = frameAt(tr, tt).ball; trail.push([+b.x.toFixed(3), +b.y.toFixed(3), +b.z.toFixed(3)]); } return { ...seen(stand(frameAt(tr, f.t), T.jointsAt), f.cam), cam3: f.cam, trail, tag: null }; });
    const { frames: _, ...shirts } = tr, key = sha([JSON.stringify([j.spec, j.formation, j.date, w, h, tier, FPS, LOOK[tr.tod], cut.cut, cut.strike, cut.line]), JSON.stringify(shirts), JSON.stringify(frames), T.drawn]).slice(0, 10), mp4 = `${outDir}/${j.id}-${key}.mp4`, meta = mp4.replace(".mp4", ".json");
    if (!look && fs.existsSync(mp4) && fs.existsSync(meta)) { const r = J(meta), now = modelsNow(Object.keys(r.models || {})), other = Object.keys(now).filter(p => now[p] !== r.models[p]); if (r.models && !other.length) { info[j.id] = r; done(r); log(`${j.id} ready`); continue; } log(`${j.id} is filmed again: ${other.join(", ") || "it does not say which models it was filmed with"} changed`); }
    stadium ||= await open(T.WWW, w, h); const page = await stadium.load(tr, frames, { log, tier }), models = modelsNow(stadium.read()), T1 = Date.now(), n0 = Math.min(frames.length - 1, Math.round(cut.cut * FPS));
    if (look) { const at = [Math.round(.15 * FPS), Math.round((cut.strike - .4) * FPS), Math.round(cut.strike * FPS), Math.round((cut.strike + cut.line) / 2 * FPS), Math.round((cut.line + .12) * FPS), n0 + 2, n0 + Math.round((frames.length - 1 - n0) * .5), frames.length - 1]; await page.shot(Math.max(0, at[0]), .85); for (const [k, i] of at.entries()) fs.writeFileSync(`${look}/${j.id}-${k}.jpg`, await page.shot(Math.max(0, Math.min(frames.length - 1, i)), .85)); log(`${j.id} ${j.spec.finish} | ${cut.shots} | ${cut.react} | ${(frames.length / FPS).toFixed(1)} s, reaction ${((frames.length - n0) / FPS).toFixed(1)} s | ${((Date.now() - T1) / 8000).toFixed(1)} s a frame`); await page.close(); continue; }
    const tmp = mp4.replace(".mp4", ".part.mp4"), ff = spawn("nice", ["-n", "10", "ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-vf", LOOK[tr.tod], "-c:v", "libx264", "-preset", "veryfast", "-crf", "22", "-pix_fmt", "yuv420p", tmp], { stdio: ["pipe", "ignore", "inherit"] }), ended = new Promise((r, x) => ff.on("close", c => c ? x(new Error(`ffmpeg ${c}`)) : r()));
    // the page needs one picture to settle after every cut (the stand is black in the very first one), so that picture is drawn twice and the first is thrown away
    const jump = i => !i || Math.hypot(...[0, 1, 2].map(q => frames[i].cam3.pos[q] - frames[i - 1].cam3.pos[q])) > 1.2, STEP = 8; for (let i = 0; i < frames.length; i += STEP) { const ask = Array.from({ length: Math.min(STEP, frames.length - i) }, (_, q) => i + q).flatMap(q => jump(q) ? [-q - 1, q] : [q]), got = await page.shots(ask.map(q => q < 0 ? -q - 1 : q)); for (const [n, b] of got.entries()) if (ask[n] >= 0 && !ff.stdin.write(b)) await new Promise(r => ff.stdin.once("drain", r)); if (i % 40 === 32) log(`  ${j.id} ${i + STEP}/${frames.length} ${((Date.now() - T1) / 1000 / (i + STEP)).toFixed(1)} s a frame`); }
    ff.stdin.end(); await ended; await page.close(); fs.renameSync(tmp, mp4); for (const f of fs.readdirSync(outDir)) if (f.startsWith(j.id + "-") && !f.includes(key) && /\.(mp4|json)$/.test(f)) fs.rmSync(`${outDir}/${f}`);
    const r = { id: j.id, file: mp4, frames: frames.length, secs: frames.length / FPS, strike: cut.strike, line: cut.line, cut: cut.cut, react: cut.react, passes: passesOf(tr, cut.frames[0].t, cut.frames[n0 - 1].t), finish: j.spec.finish, look: tr.tod, air: air.gap, onTop: air.hide, before: air.was, ...(air.fix ? { dive: air.fix } : {}), took: Math.round((Date.now() - T0) / 1000), models }; whole(meta, JSON.stringify(r)); info[j.id] = r; done(r);
    log(`${j.id} ${j.spec.name} ${j.spec.finish}, ${cut.shots}, ends on ${cut.react}: ${r.frames} frames in ${r.took} s, keeper ${r.air} m from the ball${air.fix ? ` (was ${air.was.gap})` : ""}`);
  }
  if (stadium) await stadium.close(); return info;
}
if (process.argv[1] && path.resolve(process.argv[1]) === path.join(HERE, "goals3d.mjs")) {
  const file = process.argv[2], R = J(file), only = flag("only", "").split(",").filter(Boolean), max = +flag("max", String(GOALS_MAX)), out = path.join(path.dirname(file), "goals"), picked = pickGoals(R, max), jobs = specs(R, picked), small = specs(R, smallGoals(R, picked)), first = jobs.find(j => j.opening), films = [...(first ? [{ ...first, id: "open", rank: -1 }] : []), ...jobs].sort((x, y) => x.rank - y.rank);   // filmed in the order they matter, the shot of the opening first
  const line = j => `${j.id.padEnd(18)} ${R.sides.find(s => s.key === j.side).name}: game ${j.game + 1} ${j.opp} ${j.home ? "H" : "A"} ${j.m}' ${j.who} ${j.us ? "" : "(against) "}${j.at.join("-")} · ${j.spec.finish} after ${j.spec.buildUp} · worth ${j.worth} · weight ${j.v.toFixed(1)}`;
  console.log(`turning point: game ${turningPoint(R) + 1}\nFILMED`); jobs.forEach(j => console.log(" ", line(j))); console.log("FROM ABOVE"); small.forEach(j => console.log(" ", line(j)));
  if (!process.argv.includes("--plan")) { const t0 = Date.now(); if (!flag("look", "")) { await above(small, `${out}/small.json`); await plays(R, `${out}/plays.json`); console.log(`from above: ${small.length} goals, ${((Date.now() - t0) / 1000).toFixed(0)} s`); }
    const [nth, of] = flag("part", "0/1").split("/").map(Number), todo = films.filter((j, i) => (!only.length || only.includes(j.id)) && i % of === nth), keep = new Set(films.map(j => j.id)), old = fs.existsSync(`${out}/goals.json`) ? J(`${out}/goals.json`) : {}, all = Object.fromEntries(Object.entries(old).filter(([k, v]) => keep.has(k) && fs.existsSync(v.file)));
    if (!process.argv.includes("--small")) { await film(todo, out, { w: +flag("w", "1280"), h: +flag("h", "720"), tier: flag("tier", "high"), look: flag("look", "") || null, keep: process.argv.includes("--keep-old") && !only.length, done: r => { all[r.id] = r; const now = fs.existsSync(`${out}/goals.json`) ? J(`${out}/goals.json`) : {}; for (const [k, v] of Object.entries(now)) if (keep.has(k) && !all[k] && fs.existsSync(v.file)) all[k] = v; fs.writeFileSync(`${out}/goals.json`, JSON.stringify(all, null, 1)); } }); for (const f of fs.readdirSync(out)) if (/^(g\d\d-|open-).*\.(mp4|json)$/.test(f) && !keep.has(f.replace(/-[0-9a-f]{10}(\.part)?\.(mp4|json)$/, ""))) fs.rmSync(`${out}/${f}`); console.log(`goals done in ${((Date.now() - t0) / 1000).toFixed(0)} s`); } }
}
