// Reads an AI's pasted answer, checks it against RULES.md, and turns it into the plan the engine plays.
// It may only refuse what the page forbids. A limit that is not written in RULES.md does not belong here (test.mjs checks that).
//   node plan.mjs plans/claude.txt        prints OK, or the one repair message to send back (the same words for both AIs)
import fs from "fs"; import path from "path";
import { T, U, PLAYERS, here, fits } from "./engine.mjs";
/** NOBODY: United exactly as they are. The usual eleven whenever they are fit, no signings, no orders. */
export const NOBODY = JSON.parse(fs.readFileSync(path.join(here, "data/nobody.json"), "utf8"));
const kindOf = s => s.replace(/\d+$/, "");
const norm = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[øØ]/g, "o").replace(/[ıİ]/g, "i").toLowerCase().replace(/['’`.]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const SQUAD = U.squad.map(p => p.name), TARGETS = U.targets.map(p => p.name);
/** A name as an AI may write it ("Bruno", "De Ligt", "Kante") -> the name in the rules, or null */
export function who(raw, pool) {
  const n = norm(raw); if (!n) return null;
  const all = pool.map(p => [p, norm(p)]), hit = all.filter(([, q]) => q === n); if (hit.length === 1) return hit[0][0];
  const w = n.split(" "), part = all.filter(([, q]) => { const t = q.split(" "); return w.every(x => t.some(y => y === x || (x.length === 1 && y[0] === x))); });
  if (part.length === 1) return part[0][0];
  const last = all.filter(([, q]) => q.endsWith(" " + w.at(-1)) || q === w.at(-1)); return last.length === 1 ? last[0][0] : null;
}
/** The JSON inside a pasted answer: the fenced block, or the biggest {...}. Curly quotes and trailing commas are forgiven. */
export function readAnswer(text) {
  const t = String(text).replace(/\r/g, ""), blocks = [...t.matchAll(/```[a-zA-Z]*\n([\s\S]*?)```/g)].map(m => m[1]).filter(b => b.includes("{"));
  const cand = [...blocks.sort((a, b) => b.length - a.length), t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)];
  let err; for (const c of cand) for (const fix of [x => x, x => x.replace(/[“”]/g, '"').replace(/,(\s*[}\]])/g, "$1").replace(/^\s*\/\/.*$/gm, "")]) { try { return JSON.parse(fix(c)); } catch (e) { err ??= e; } }
  throw new Error("no readable plan in the answer (" + (err?.message || "no { } found") + ")");
}
const PRESS = ["low", "normal", "high"], isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
export const WORDS = { first_words_to_the_players: 25, biggest_problem: 20, why_this_team: 22, why_this_style: 22, why_these_signings: 22, before_the_last_game: 25, if_we_stay_up: 30, if_we_go_down: 30 };

/** raw = the parsed JSON. Returns { plan, errors }: errors in plain English, plan ready for the engine when there are none. */
export function checkPlan(raw, { final = false } = {}) {
  const errors = [], broken = new Set(); let part = "team"; const bad = m => { errors.push(m); broken.add(part); };
  const F = T.formations[raw?.formation]; if (!F) bad(`"formation" must be one of: ${Object.keys(T.formations).join(", ")}.`);
  const slots = F?.slots || [], eleven = {}, buyRaw = raw?.january?.buy || [], sellRaw = raw?.january?.sell || [];
  if (F) {
    const e = raw.eleven || {}, seen = {};
    for (const s of slots) { const n = who(e[s], SQUAD); if (e[s] == null || e[s] === "") bad(`"eleven" needs a player at ${s}.`); else if (!n) bad(`"${e[s]}" at ${s} is not in the Man United squad list.`); else { if (seen[n]) bad(`${n} is in the eleven twice (${seen[n]} and ${s}).`); seen[n] = s; eleven[s] = n; } }
    const extra = Object.keys(e).filter(k => !slots.includes(k)); if (extra.length) bad(`"eleven" has places that do not exist in ${raw.formation}: ${extra.join(", ")}.`);
  }
  part = "january";   // ---- January
  const buy = [], sell = [];
  // the list can be any length, and two names may have the same place: the engine goes down it and stops once 3 have signed
  if (!Array.isArray(buyRaw)) bad('"buy" must be a list of players.');
  else for (const b of buyRaw) {
    const n = who(b?.name, TARGETS), max = parseFloat(String(b?.max_millions ?? "").replace(/[£,\s]/g, "")); if (!n) { bad(`"${b?.name}" is not on the list of players you can buy.`); continue; }
    if (!Number.isFinite(max)) bad(`${n}: "max_millions" must be a number, the most you will pay in £ millions.`);
    const pl = String(b?.plays ?? "").trim(), slot = slots.find(s => s.toLowerCase() === pl.toLowerCase()); if (!slot && pl.toLowerCase() !== "backup") bad(`${n}: "plays" must be a place in your formation (${slots.join(", ")}) or "backup".`);
    buy.push({ name: n, max, slot: slot || null, why: String(b?.why ?? "").trim() });
  }
  if (!Array.isArray(sellRaw) || new Set(sellRaw.map(s => norm(s?.name ?? s))).size > T.market.maxSales) bad(`"sell" is a list of up to ${T.market.maxSales} players.`);
  else for (const s of sellRaw) { const n = who(s?.name ?? s, SQUAD); if (!n) bad(`"${s?.name ?? s}" cannot be sold: he is not in the squad list.`); else if (Object.values(eleven).includes(n)) bad(`You cannot sell ${n}: he is in your eleven.`); else if (!sell.includes(n)) sell.push(n); }
  // a buyable man who never signs is simply not there on the day, so naming him as a backup breaks nothing. Only a name that is nowhere on the page is refused
  const pool = [...SQUAD, ...buy.map(b => b.name)], all = [...SQUAD, ...TARGETS], list = (v, where, max) => { if (v == null || v === "") return []; if (typeof v === "string") v = [v]; if (!Array.isArray(v)) { bad(`${where} must be a list of names.`); return []; } if (max && new Set(v.map(norm)).size > max) bad(`${where}: ${max} names at most.`); return v.filter(x => x !== "").map(x => { const n = who(x, pool) || who(x, all); if (!n) bad(`${where}: "${x}" is not a player on the squad list or the list of players you can buy.`); return n; }).filter(Boolean); };
  part = "people";   // ---- people
  const backups = {}; for (const [k, v] of Object.entries(raw?.backups || {})) { const kind = kindOf(k); if (!T.slots[kind]) { bad(`"backups" has a position that does not exist: ${k}.`); continue; } backups[kind] = [...(backups[kind] || []), ...list(v, `Backups at ${k}`)]; }
  const alwaysPlay = list(raw?.always_play, '"always_play"', 3);
  const below = raw?.rest?.below_energy ?? 0; if (!(typeof below === "number" && below >= 0 && below <= 100)) bad('"below_energy" must be a number from 0 (never rest anybody) to 100.');
  const restGames = {}; for (const [k, v] of Object.entries(raw?.rest?.games || {})) { const g = /\d+/.exec(k)?.[0]; if (!isInt(Number(g ?? NaN), 1, 22)) { bad(`"rest" has a game that does not exist: ${k}. Games are 1 to 22.`); continue; } const l = list(v, `Rested in game ${g}`); if (l.length) restGames[+g] = [...(restGames[+g] || []), ...l]; }
  const subs = raw?.substitutes_at_60; if (!isInt(subs, 0, 5)) bad('"substitutes_at_60" must be a whole number from 0 to 5.');
  part = "style";   // ---- style
  const three = (o, where) => { const r = {}; for (const k of ["stronger", "level", "weaker"]) { if (!isInt(o?.[k], 1, 5)) bad(`${where}: "${k}" must be a whole number from 1 to 5.`); r[k] = o?.[k]; } return r; };
  const low = v => typeof v === "string" ? v.trim().toLowerCase() : v, two = (o, where) => { const r = {}; for (const [k, q] of [["normal_week", "normal"], ["short_rest", "short"]]) { r[q] = low(o?.[k]); if (!PRESS.includes(r[q])) bad(`${where}: "${k}" must be "low", "normal" or "high".`); } return r; };
  const attack = three(raw?.attack, '"attack"'), press = two(raw?.press, '"press"');
  part = "orders"; const O = raw?.orders || {}, one = (o, where) => { if (o == null) return null; if (!isInt(o.attack, 1, 5)) bad(`${where}: "attack" must be a whole number from 1 to 5.`); const p = low(o.press); if (!PRESS.includes(p)) bad(`${where}: "press" must be "low", "normal" or "high".`); return { attack: o.attack, press: p, say: String(o.say ?? "").trim() }; };
  const febRaw = O.bottom_three_on_1_february, orders = {
    losing: one(O.losing_after_60, "Order for losing after 60"), winning: one(O.winning_after_75, "Order for winning after 75"),
    feb: febRaw == null ? null : { attack: three(febRaw.attack, "Order for 1 February, attack"), press: two(febRaw.press, "Order for 1 February, press"), say: String(febRaw.say ?? "").trim() },
    lastDay: one(O.last_day_going_down, "Order for the last day"),
  };
  part = "scores";   // ---- the parts that never touch the season: predictions and words
  const scores = (raw?.scores || []).map(s => { const m = /^\s*(\d{1,2})\s*[-–:]\s*(\d{1,2})\s*$/.exec(String(s)); return m ? [+m[1], +m[2]] : null; });
  if (scores.length !== 22 || scores.some(s => !s)) bad('"scores" must be 22 scores, home team first, like "2-1", in the order of the game list.');
  part = "forecast"; const fc = raw?.forecast || {}; if (!isInt(fc.place, 1, 20)) bad('"forecast": "place" must be a whole number from 1 to 20.'); if (!Number.isInteger(fc.points)) bad('"forecast": "points" must be a whole number.');
  part = "words"; const words = {}; for (const [k, max] of Object.entries(WORDS)) { const w = String(raw?.words?.[k] ?? "").trim(); if (!w) bad(`"words": "${k}" is empty.`); else if (w.split(/\s+/).length > max * 1.3) bad(`"words": "${k}" is ${w.split(/\s+/).length} words long. The limit is ${max}.`); words[k] = w; }
  const unfair = String(raw?.is_any_rule_unfair ?? "").trim(); if (!unfair) bad('"is_any_rule_unfair" is empty. One sentence.');
  const plan = { formation: raw?.formation, eleven, backups, alwaysPlay, restBelow: below, restGames, subs, attack, press, buy, sell, orders, scores, forecast: { place: fc.place, points: fc.points }, words, unfair };
  if (final && broken.size) {   // RULES.md: still broken after the one repair message = that part is played the way the nobody save plays it
    const take = ks => { for (const k of ks) plan[k] = NOBODY[k]; };
    if (broken.has("team")) { take(["formation", "eleven", "backups"]); plan.buy.forEach(b => { b.slot = null; }); plan.sell = plan.sell.filter(n => !Object.values(NOBODY.eleven).includes(n)); }
    if (broken.has("january")) take(["buy", "sell"]); if (broken.has("people")) take(["backups", "alwaysPlay", "restBelow", "restGames", "subs"]); if (broken.has("style")) take(["attack", "press"]); if (broken.has("orders")) take(["orders"]);
    if (broken.has("scores")) plan.scores = null; if (broken.has("forecast")) plan.forecast = null;
  }
  const notes = []; for (const [s, n] of Object.entries(eleven)) if (n && !fits(PLAYERS[n], kindOf(s))) notes.push(`${n} is out of position at ${s} (allowed, he loses ${T.wrongPosition} rating points)`);
  return { plan, errors: [...new Set(errors)], broken: [...broken], notes };
}
export const repairMessage = errors => `Your plan breaks ${errors.length === 1 ? "this rule" : "these rules"}:\n${errors.map((e, i) => `${i + 1}. ${e}`).join("\n")}\nFix only ${errors.length === 1 ? "that" : "those"} and send the whole plan again in the same format.`;
export function loadPlan(file, opts) { const raw = readAnswer(fs.readFileSync(file, "utf8")); return { raw, ...checkPlan(raw, opts) }; }
if (process.argv[1] && path.resolve(process.argv[1]) === path.join(here, "plan.mjs")) {
  const f = process.argv[2]; let r; try { r = loadPlan(f); } catch (e) { console.log("NOT READABLE:", e.message); process.exit(1); }
  if (r.errors.length) { console.log("NOT LEGAL YET. Send this back, word for word:\n\n" + repairMessage(r.errors)); process.exit(1); }
  console.log("OK: a legal plan." + (r.notes.length ? "\nNote: " + r.notes.join("\nNote: ") : ""));
}
