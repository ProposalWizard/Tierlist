// Build the 40 squads from the sofifa cache (data/fetch.mjs) + the estimated legends (legends.mjs).
//   node build-squads.mjs  ->  squads.json, managers.json (both read by ../war.mjs)
// Present: the club's FC 27 rows (top 26). Past: each player's best rating at the club in FIFA 07 - FC 26,
// minus anyone in ANY present squad (one man, one side), each legend kept by the club where he peaked;
// plus the pre-2006 legends (est: true). 22 a side: the best 2 keepers and the best 20 outfield men.
import fs from "fs"; import path from "path";
import { CLUBS, SIDES } from "./clubs.mjs";
import { LEGENDS, POS_PATCH } from "./legends.mjs";
const here = path.dirname(new URL(import.meta.url).pathname);
const rows = JSON.parse(fs.readFileSync("/home/user/Tierlist/.recordings/pl-past-present/sofifa-rows.json"));
const clubOf = n => CLUBS.find(c => c.sofifa.includes(n))?.key;
const posOf = r => String(r.positions || POS_PATCH[r.name] || "").split(",").map(s => s.trim().toUpperCase()).filter(Boolean);
// a player's positions: this row's, else his latest row that has them
const lastPos = {}; for (const r of rows) { const p = posOf(r); if (p.length) lastPos[r.sofifa_id] = p; }
const pos = r => { const p = posOf(r); return p.length ? p : lastPos[r.sofifa_id] || ["CM"]; };
const tag = n => { const s = n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(" "); return s.length > 1 ? s[0][0] + " " + s.slice(1).join(" ") : s[0]; };
const nowIds = new Set(), nowTags = new Set(), out = {}, managers = {};
for (const c of CLUBS) {
  const mine = rows.filter(r => r.fifa_year === 2027 && clubOf(r.club) === c.key).sort((a, b) => b.overall - a.overall).slice(0, 26);
  mine.forEach(r => { nowIds.add(r.sofifa_id); nowTags.add(tag(r.name)); });
  out[`${c.short} Present`] = { era: "now", club: c.key, players: mine.map(r => ({ name: r.name, pos: pos(r), ovr: r.overall, age: r.age, nat: r.nationality, yr: 2027 })) };
}
const moved = new Set(Object.values(LEGENDS).flat().filter(l => l[3]).map(l => l[3]));
// best row per player per club, then each player kept only at the club where he peaked
const best = new Map();
for (const r of rows) { const k = clubOf(r.club); if (!k || r.fifa_year > 2026 || nowIds.has(r.sofifa_id) || nowTags.has(tag(r.name)) || moved.has(r.name)) continue;
  const id = r.sofifa_id, cur = best.get(id); if (!cur || r.overall > cur.overall || (r.overall === cur.overall && r.fifa_year > cur.fifa_year)) best.set(id, { ...r, ck: k }); }
for (const c of CLUBS) {
  const leg = (LEGENDS[c.key] || []).map(([name, p, ovr]) => ({ name, pos: p.split(","), ovr, yr: null, est: true }));
  const legTags = new Set(leg.map(l => tag(l.name)));
  const data = [...best.values()].filter(r => r.ck === c.key && !legTags.has(tag(r.name))).map(r => ({ name: r.name, pos: pos(r), ovr: r.overall, age: r.age, nat: r.nationality, yr: r.fifa_year }));
  const all = [...leg, ...data].sort((a, b) => b.ovr - a.ovr || (a.est ? -1 : 1));
  const gk = all.filter(p => p.pos[0] === "GK").slice(0, 2), of = all.filter(p => p.pos[0] !== "GK").slice(0, 20);
  out[`${c.short} Past`] = { era: "past", club: c.key, players: [...gk, ...of].sort((a, b) => b.ovr - a.ovr) };
}
for (const s of SIDES) managers[s.key] = { coach: s.coach, formation: s.formation, standing: s.standing, era: s.era,
  why: s.era === "now" ? "Current manager (lib/star/data/clubProfileData.ts, researched Oct 2026; Man United from ucl-imperialism managers.json, Dec 2026)." : "The club's iconic manager (Claude's pick)." };
fs.writeFileSync(path.join(here, "squads.json"), JSON.stringify(out, null, 1));
fs.writeFileSync(path.join(here, "managers.json"), JSON.stringify(managers, null, 1));
const avg11 = k => { const p = out[k].players.slice().sort((a, b) => b.ovr - a.ovr).slice(0, 11); return (p.reduce((s, x) => s + x.ovr, 0) / 11).toFixed(1); };
console.log(SIDES.map(s => `${s.key} ${out[s.key].players.length}p top11 ${avg11(s.key)} est ${out[s.key].players.filter(p => p.est).length}`).join("\n"));
