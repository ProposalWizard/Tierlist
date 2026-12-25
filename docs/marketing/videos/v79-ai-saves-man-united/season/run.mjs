// Plays the plans and writes the one report file the film reads.
//   node run.mjs            the real thing: needs plans/claude.txt and plans/chatgpt.txt, both legal. Seasons 1 to 10,000.
//   node run.mjs --final    the same, after the one repair message has been used: a part that is still broken is played the nobody way
//   node run.mjs --test     two plain test plans on development seasons, so the real seasons stay unseen
// -> .recordings/v79-ai-saves-man-united/season/<real|test>/report.json + after-prompt.txt (the filled-in kit/AFTER-PROMPT.md)
import fs from "fs"; import path from "path"; import crypto from "crypto";
import { T, L, CAL, TEAMS, GAMES, ROUNDS, PLAYERS, here, makeDice, playSeason, mulberry32, hash, START_ORDER, fits } from "./engine.mjs";
import { NOBODY, loadPlan, repairMessage } from "./plan.mjs";
const TEST = process.argv.includes("--test"), FINAL = process.argv.includes("--final"), kindOf = s => s.replace(/\d+$/, "");
const OUT = `/home/user/Tierlist/.recordings/v79-ai-saves-man-united/season/${TEST ? "test" : "real"}`, N = TEST ? +(process.argv.find(a => a.startsWith("--n="))?.slice(4) || 10000) : 10000, FROM = TEST ? 9100001 : 1;   // --n= is for a quick look at the test plans only
export const FROZEN = ["RULES.md", "message.txt", "tuning.json", "calibration.json", "data/league.json", "data/united.json", "data/nobody.json", "engine.mjs", "seed.txt"], sha = f => crypto.createHash("sha256").update(fs.readFileSync(path.join(here, f))).digest("hex");
const SIDES = TEST ? [{ key: "a", name: "TEST PLAN 1", file: "plans/test-1.txt", color: "#8B7CF6" }, { key: "b", name: "TEST PLAN 2", file: "plans/test-2.txt", color: "#E0B341" }]
  : [{ key: "a", name: "CLAUDE", file: "plans/claude.txt", color: "#D97757" }, { key: "b", name: "CHATGPT", file: "plans/chatgpt.txt", color: "#10A37F" }];
/** The season the film shows: the first one, counting from season 1, in which the nobody save goes down. */
export function shownSeason(from) { for (let s = from; ; s++) if (!playSeason(makeDice(s), NOBODY).stayed) return s; }

if (process.argv.includes("--freeze")) {   // used once, before any plan existed
  const s = shownSeason(1); fs.writeFileSync(path.join(here, "seed.txt"), `${s}\nThe season the film shows, for all three saves. The rule: the first season, counting from season 1, in which the nobody save goes down.\nFound on 25 December 2026, before either AI had been asked for a plan. The winner is decided by seasons 1 to 10,000, not by this one.\nWhile the season was being built every test used seasons from 9,000,001 up. Seasons 1 to ${s} were first run to find this number, with the nobody save only.\n`);
  fs.writeFileSync(path.join(here, "frozen.txt"), FROZEN.map(f => `${sha(f)}  ${f}`).join("\n") + "\n"); console.log(`season ${s} is the one we show. frozen.txt written.`); process.exit(0);
}
// frozen.txt: one line per file. A change after the freeze is written under the first list with its reason, and the newest line for a file counts. The answers are in it too, so nobody can edit them
if (!TEST) { const last = {}; for (const l of fs.readFileSync(path.join(here, "frozen.txt"), "utf8").split("\n")) { const m = /^([0-9a-f]{64}) {2}(\S+)$/.exec(l); if (m) last[m[2]] = m[1]; } const diff = [...new Set([...FROZEN, ...Object.keys(last)])].filter(f => !fs.existsSync(path.join(here, f)) || sha(f) !== last[f]); if (diff.length) { console.log("STOP: these files are not the ones in frozen.txt, so the season would not be the one the AIs were told about:\n" + diff.join("\n")); process.exit(1); } }
let stop = false;
for (const s of SIDES) { const f = path.join(here, s.file); if (!fs.existsSync(f)) { console.log(`MISSING: ${s.file}. Paste the whole reply into it.`); stop = true; continue; }
  try { const r = loadPlan(f, { final: FINAL }); s.plan = r.plan; s.notes = r.notes; s.broken = FINAL ? r.broken : []; if (r.errors.length && !FINAL) { console.log(`${s.name}: not legal yet. Send this back, word for word:\n\n${repairMessage(r.errors)}\n`); stop = true; } } catch (e) { console.log(`${s.name}: ${e.message}`); stop = true; } }
if (stop) process.exit(1);
SIDES.push({ key: "n", name: "NOBODY", color: "#9AA3AF", plan: NOBODY });
const SHOWN = shownSeason(FROM); if (!TEST && SHOWN !== parseInt(fs.readFileSync(path.join(here, "seed.txt"), "utf8"))) { console.log("STOP: seed.txt does not match the rule."); process.exit(1); }

// ---- names for the goals: luck again, and the same luck in all three saves
const pickBy = (u, list) => { const t = list.reduce((s, x) => s + x[1], 0); let a = u * t; for (const [n, w] of list) { a -= w; if (a <= 0) return n; } return list.at(-1)[0]; };
function addScorers(log, seed) {
  for (const g of log.games) for (const q of g.goals) { const R = mulberry32(hash(`${seed}|who|${g.n}|${q.m}|${q.us}`));
    if (q.us) { const team = { ...g.start }; if (q.m > T.orders.subMinute) for (const x of g.subs) team[x.slot] = x.on;
      const w = Object.entries(team).map(([s, n]) => [n, T.slots[kindOf(s)].goal * Math.max(1, PLAYERS[n].at[kindOf(s)] - 60) ** 1.3]); q.who = pickBy(R(), w); q.slot = Object.keys(team).find(s => team[s] === q.who); const rest = w.filter(([n]) => n !== q.who).map(([n, v]) => [n, v + 6]); q.help = R() < 0.72 ? pickBy(R(), rest) : null; }
    else { const w = L.clubs[g.opp].usual.filter(p => p.t > 1).map(p => [p.name, [0, 0, 0.6, 2.6, 6][p.t] * Math.max(1, (p.ovr || 72) - 60) ** 1.1]); q.who = pickBy(R(), w); q.help = null; } }
  return log;
}
// ---- the shown season
const dice = makeDice(SHOWN), shown = {}, sign = v => v > 0 ? 1 : v < 0 ? -1 : 0;
for (const s of SIDES) { const r = playSeason(dice, s.plan, { log: true }); shown[s.key] = { place: r.place, points: r.points, gd: r.gd, gf: r.gf, stayed: r.stayed, final: r.final, market: r.log.market, notes: r.log.notes, games: addScorers(r.log, SHOWN).games };
  if (s.plan.scores) shown[s.key].games.forEach((g, i) => { const [h, a] = s.plan.scores[i], [x, y] = g.home ? [g.us, g.them] : [g.them, g.us]; g.said = [h, a]; g.right = sign(h - a) === sign(x - y); g.exact = h === x && a === y; }); }
const rounds = ROUNDS.map((r, i) => ({ round: r.round, others: dice.res[i].others.map((o, k) => ({ home: r.others[k].home, away: r.others[k].away, hs: o.hs, as: o.as, goals: o.goals })) }));

// ---- 10,000 seasons, one at a time. The three saves, and each plan again with one choice taken out (the nobody save's version goes in)
const slotFor = (plan, eleven) => plan.buy.map(b => { if (!b.slot || eleven[b.slot] !== undefined) return b; const k = Object.keys(eleven).find(s => fits(PLAYERS[b.name], kindOf(s)) && !plan.buy.some(q => q.slot === s)); return { ...b, slot: k || null }; });
const CHOICES = { team: ["The team", p => ({ ...p, formation: NOBODY.formation, eleven: NOBODY.eleven, backups: NOBODY.backups, buy: slotFor(p, NOBODY.eleven) })], style: ["Attack and press", p => ({ ...p, attack: NOBODY.attack, press: NOBODY.press })],
  rest: ["Rest and substitutes", p => ({ ...p, alwaysPlay: NOBODY.alwaysPlay, restBelow: 0, restGames: {}, subs: NOBODY.subs })], january: ["January", p => ({ ...p, buy: [], sell: [] })], orders: ["The orders", p => ({ ...p, orders: {} })] };
const jobs = [...SIDES.map(s => ({ side: s.key, plan: s.plan })), ...SIDES.slice(0, 2).flatMap(s => Object.entries(CHOICES).map(([k, [label, f]]) => ({ side: s.key, out: k, label, plan: f(s.plan) })))];
for (const j of jobs) { j.place = new Uint8Array(N); j.pts = new Uint8Array(N); j.stay = 0; j.sum = 0; }
for (let i = 0; i < N; i++) { const d = makeDice(FROM + i); for (const j of jobs) { const r = playSeason(d, j.plan); j.place[i] = r.place; j.pts[i] = r.points; j.sum += r.points; j.stay += r.stayed; } }
const res = Object.fromEntries(jobs.filter(j => !j.out).map(j => [j.side, j])), thousand = {};
for (const s of SIDES) { const m = res[s.key], hist = Array(20).fill(0); m.place.forEach(p => hist[p - 1]++); let best = 0, worst = 0; const v = i => m.pts[i] - m.place[i] / 100; for (let i = 1; i < N; i++) { if (v(i) > v(best)) best = i; if (v(i) < v(worst)) worst = i; }
  const p = m.stay / N; thousand[s.key] = { stay: m.stay, pct: +(100 * p).toFixed(1), margin: +(196 * Math.sqrt(p * (1 - p) / N)).toFixed(1), points: +(m.sum / N).toFixed(1), best: { season: FROM + best, place: m.place[best], points: m.pts[best] }, worst: { season: FROM + worst, place: m.place[worst], points: m.pts[worst] }, places: hist, each: Array.from(m.place, q => q <= 17 ? 1 : 0).join("") }; }
const versus = (x, y) => { let b = 0, c = 0; for (let i = 0; i < N; i++) { const p = res[x].place[i] <= 17, q = res[y].place[i] <= 17; if (p && !q) b++; if (q && !p) c++; } const gap = b - c, margin = 1.96 * Math.sqrt(Math.max(0, b + c - gap * gap / N)); return { onlyFirst: b, onlySecond: c, gap, margin: +margin.toFixed(1), clear: Math.abs(gap) > margin }; };
const ab = versus("a", "b"), verdict = { ...ab, winner: ab.clear ? (ab.gap > 0 ? "a" : "b") : null, aOverNobody: versus("a", "n"), bOverNobody: versus("b", "n") };
const choices = {}; for (const s of SIDES.slice(0, 2)) choices[s.key] = jobs.filter(j => j.out && j.side === s.key).map(j => ({ key: j.out, label: j.label, without: j.stay, worth: res[s.key].stay - j.stay, points: +((res[s.key].sum - j.sum) / N).toFixed(2) })).sort((a, b) => b.worth - a.worth);

const report = { test: TEST, made: new Date().toISOString(), seasons: N, seeds: { shown: SHOWN, from: FROM, to: FROM + N - 1 }, opta: { date: "20 December", down: 41.3, stay: 58.7 },
  sides: SIDES.map(s => ({ key: s.key, name: s.name, color: s.color, plan: s.plan, notes: s.notes || [], broken: s.broken || [] })), start: START_ORDER.map(i => ({ team: TEAMS[i], ...L.table[TEAMS[i]] })), games: GAMES.map((g, i) => ({ ...g, cls: CAL.games[i].cls })), teams: TEAMS, clubs: Object.fromEntries(TEAMS.map(t => [t, { c1: L.clubs[t].c1, c2: L.clubs[t].c2 }])), shown, rounds, thousand, verdict, choices };
fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/report.json`, JSON.stringify(report));

// ---- the message for afterwards: the same words to both, their own numbers filled in
const after = fs.readFileSync(path.join(here, "../kit/AFTER-PROMPT.md"), "utf8").match(/~~~~~text\n([\s\S]*?)~~~~~/)[1], num = v => v.toLocaleString("en-GB");
const months = [["2026-12", "December"], ["2027-01", "January"], ["2027-02", "February"], ["2027-03", "March"], ["2027-04", "April"], ["2027-05", "May"]];
const fill = (s, o) => { const r = shown[s.key], t = thousand[s.key], m = months.map(([k, n]) => { const g = r.games.filter(q => q.date.startsWith(k)); return `${n} ${g.reduce((a, q) => a + (q.us > q.them ? 3 : q.us === q.them ? 1 : 0), 0)} from ${g.length} games`; }).join(", ");
  return after.replace("[TABLE]", r.final.map(([i, p, gd], k) => `${k + 1}. ${TEAMS[i]} ${p} (${gd > 0 ? "+" : ""}${gd})`).join("\n")).replace("[MONTHS]", m).replace("[YOURS]", num(t.stay)).replace("[THEIRS]", num(thousand[o.key].stay)).replace("[NOBODY]", num(thousand.n.stay)).replace("[POINTS]", t.points).replace("[CHOICES]", choices[s.key].map(c => `${c.label.toLowerCase()} ${c.worth > 0 ? "+" : ""}${num(c.worth)}`).join(", ")); };
fs.writeFileSync(`${OUT}/after-prompt.txt`, SIDES.slice(0, 2).map((s, i) => `===== PASTE TO ${s.name}, in the same chat as its plan =====\n\n${fill(s, SIDES[1 - i])}`).join("\n\n"));
if (!process.argv.includes("--quiet")) {
  console.log(`season ${SHOWN}: ${SIDES.map(s => `${s.name} ${shown[s.key].place}th, ${shown[s.key].points} pts`).join(" | ")}`);
  console.log(`10,000 seasons: ${SIDES.map(s => `${s.name} up in ${num(thousand[s.key].stay)} (${thousand[s.key].pct}% +/- ${thousand[s.key].margin})`).join(" | ")}`); console.log("verdict:", JSON.stringify(verdict)); for (const k in choices) console.log(k, choices[k].map(c => `${c.label} ${c.worth >= 0 ? "+" : ""}${c.worth}`).join(", ")); console.log("->", `${OUT}/report.json`);
}
