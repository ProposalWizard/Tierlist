// THE LINE UNDER EACH NAME on the match card (25 Dec 2026, from the breakdown of Pazjor's PL video: he always has
// something to say about the two sides; ours had a badge and a number of lands). The first time a side plays it shows
// line 1, the second time line 2, after that what it has done in this war so far ("Beaten 3 sides, 9 goals").
//   data: { "<club key>": { "past": ["...", "..."], "present": ["...", "..."] } }   or, for a war with one side a club, { "<club key>": ["...", "..."] }
// No file, or no lines for a side: that side shows nothing and the card is the one from before.
import fs from "fs";
const low = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const text = x => (typeof x === "string" ? x : x?.text ?? x?.line ?? x?.fact ?? "").trim().replace(/&/g, "&amp;").replace(/</g, "&lt;");
export function loadFacts(file) {
  if (!file || !fs.existsSync(file)) return null;
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { console.error("facts file not readable, cards stay without lines:", e.message); return null; }
}
export function factsOf(facts, c) {   // the two lines of one side (its club by any of its names)
  if (!facts) return null;
  const era = c.era === "now" ? "present" : c.era, names = [c.clubKey, c.clubShort, c.key, c.short].filter(Boolean).map(n => low(n).replace(/ (past|present)$/, ""));
  const keys = Object.keys(facts), k = keys.find(k => names.includes(low(k))) ?? keys.find(k => names.some(n => n.length > 3 && (low(k).includes(n) || n.includes(low(k)))));
  const v = k == null ? null : facts[k], list = Array.isArray(v) ? v : era ? v?.[era] ?? (era === "present" ? v?.now : null) : null;
  const l = (list || []).map(text).filter(Boolean); return l.length ? l : null;
}
// one { att, def } per game
export function cardLines(run, clubs, facts, unit = "club") {
  const own = clubs.map(c => factsOf(facts, c)), seen = clubs.map(() => 0), won = clubs.map(() => 0), goals = clubs.map(() => 0), s = n => (n === 1 ? "" : "s");
  const line = id => (own[id] ? own[id][seen[id]] ?? (won[id] ? `Beaten ${won[id]} ${unit}${s(won[id])}, ${goals[id]} goal${s(goals[id])}` : null) : null);
  return run.events.map(ev => { const r = { att: line(ev.att), def: line(ev.def) };
    seen[ev.att]++; seen[ev.def]++; goals[ev.att] += ev.score[0]; goals[ev.def] += ev.score[1]; won[ev.winner]++; return r; });
}
export const readTime = lines => { const w = lines.filter(Boolean).join(" ").split(/\s+/).filter(Boolean).length; return w ? 0.9 + w / 4 : 0; };   // seconds to read them: the lines come in over 0.9 s, then four words a second
