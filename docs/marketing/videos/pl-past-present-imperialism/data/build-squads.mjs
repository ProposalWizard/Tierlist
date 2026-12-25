// Build the 40 squads from the sofifa cache (data/fetch.mjs) + the hand-picked past sides (past-xi.mjs).
//   node build-squads.mjs  ->  squads.json, managers.json (both read by ../war.mjs)
// Present: the club's FC 27 rows (top 26). Past: 22 hand-picked men a side (past-xi.mjs), his best rating at that club
// in FIFA 07 - FC 26, or an estimated peak (est: true). One man, one side, and nobody who is in a squad today.
import fs from "fs"; import path from "path";
import { CLUBS, SIDES } from "./clubs.mjs";
import { POS_PATCH, NOT_THERE, NAME_FIX } from "./legends.mjs";
import { PAST_XI } from "./past-xi.mjs";
const here = path.dirname(new URL(import.meta.url).pathname);
const rows = JSON.parse(fs.readFileSync("/home/user/Tierlist/.recordings/pl-past-present/sofifa-rows.json"));
const clubOf = n => CLUBS.find(c => c.sofifa.includes(n))?.key;
const posOf = r => String(r.positions || POS_PATCH[r.name] || "").split(",").map(s => s.trim().toUpperCase()).filter(Boolean);
// a player's positions: this row's, else his latest row that has them
const lastPos = {}; for (const r of rows) { const p = posOf(r); if (p.length) lastPos[r.sofifa_id] = p; }
const noPos = new Set();
const pos = r => { const p = posOf(r); if (p.length) return p; if (!lastPos[r.sofifa_id]) noPos.add(`${NAME_FIX[r.name] || r.name}|${r.fifa_year}`); return lastPos[r.sofifa_id] || ["CM"]; };
const tag = n => { const s = n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(" "); return s.length > 1 ? s[0][0] + " " + s.slice(1).join(" ") : s[0]; };
const nowIds = new Set(), nowTags = new Set(), out = {}, managers = {};
for (const c of CLUBS) {
  const mine = rows.filter(r => r.fifa_year === 2027 && !NOT_THERE.has(r.name) && clubOf(r.club) === c.key).sort((a, b) => b.overall - a.overall).slice(0, 26);
  mine.forEach(r => { nowIds.add(r.sofifa_id); nowTags.add(tag(r.name)); });
  out[`${c.short} Present`] = { era: "now", club: c.key, players: mine.map(r => ({ name: NAME_FIX[r.name] || r.name, pos: pos(r), ovr: r.overall, age: r.age, nat: r.nationality, yr: 2027 })) };
}
// PAST: the hand-picked sides (data/past-xi.mjs). A man with no rating there takes his best FIFA rating at that club.
const oops = [], seen = new Map();
for (const c of CLUBS) {
  const plan = PAST_XI[c.key], mine = rows.filter(r => clubOf(r.club) === c.key && r.fifa_year <= 2026);
  const players = plan.men.map(([name, p, ovr]) => {
    const r = mine.filter(x => x.name === name).sort((a, b) => b.overall - a.overall || b.fifa_year - a.fifa_year)[0];
    if (!r && !ovr) oops.push(`${c.short}: no FIFA row and no rating for ${name}`);
    if (seen.has(name)) oops.push(`${name} is in two past sides: ${seen.get(name)} and ${c.short}`); seen.set(name, c.short);
    if (r && nowIds.has(r.sofifa_id)) oops.push(`${name} (${c.short} Past) is in a squad today`);
    return { name, pos: p ? p.split(",") : r ? pos(r) : ["CM"], ovr: ovr || r?.overall || 0, ...(r ? { age: r.age, nat: r.nationality } : {}), yr: ovr ? null : r?.fifa_year ?? null, ...(ovr ? { est: true } : {}) };
  });
  if (players.length !== 22 || players.filter(p => p.pos[0] === "GK").length !== 2) oops.push(`${c.short} Past: ${players.length} men, ${players.filter(p => p.pos[0] === "GK").length} keepers`);
  out[`${c.short} Past`] = { era: "past", club: c.key, players: players.sort((a, b) => b.ovr - a.ovr) };
}
if (oops.length) { console.error("PAST SIDES:\n  " + oops.join("\n  ")); process.exitCode = 1; }
for (const s of SIDES) managers[s.key] = { coach: s.coach, formation: s.formation, standing: s.standing, era: s.era, ...(s.era === "past" && PAST_XI[s.club].bench ? { picks: { bench: PAST_XI[s.club].bench } } : {}),
  why: s.era === "now" ? "Current manager (lib/star/data/clubProfileData.ts, researched Oct 2026; Man United from ucl-imperialism managers.json, Dec 2026)." : "The club's iconic manager (Claude's pick)." };
fs.writeFileSync(path.join(here, "squads.json"), JSON.stringify(out, null, 1));
fs.writeFileSync(path.join(here, "managers.json"), JSON.stringify(managers, null, 1));
const avg11 = k => { const p = out[k].players.slice().sort((a, b) => b.ovr - a.ovr).slice(0, 11); return (p.reduce((s, x) => s + x.ovr, 0) / 11).toFixed(1); };
console.log(SIDES.map(s => `${s.key} ${out[s.key].players.length}p top11 ${avg11(s.key)} est ${out[s.key].players.filter(p => p.est).length}`).join("\n"));
// nobody may stand in midfield just because the source has no position for him
const lost = Object.entries(out).flatMap(([side, s]) => s.players.filter(p => !p.est && noPos.has(`${p.name}|${p.yr}`)).map(p => `${p.name} (${side})`));
if (lost.length) { console.error("NO POSITION, add them to POS_PATCH:", lost.join(", ")); process.exitCode = 1; }
