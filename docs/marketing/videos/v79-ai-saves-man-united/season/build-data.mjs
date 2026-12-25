// Facts in, two files out: data/league.json (clubs, table, the 220 real games left) and data/united.json (squad, targets).
//   node build-data.mjs      reads the downloads in .recordings/v79-ai-saves-man-united/src (git-ignored) + the project's FC 27 table
// Run once, on 25 Dec 2026. The two files it wrote are the frozen ones; the engine reads only those.
import fs from "fs"; import path from "path";
const here = path.dirname(new URL(import.meta.url).pathname), SRC = "/home/user/Tierlist/.recordings/v79-ai-saves-man-united/src";
const J = f => JSON.parse(fs.readFileSync(f, "utf8"));
const boot = J(`${SRC}/fpl-bootstrap.json`), fixtures = J(`${SRC}/fpl-fixtures.json`), fc = J(`${SRC}/sofifa-2027.json`);

// ---- names: official feed name -> [our short name, FC 27 club names, colours for the film]
export const CLUBS = {
  Arsenal: ["Arsenal", ["Arsenal"], "#EF0107", "#FFFFFF"], "Aston Villa": ["Aston Villa", ["Aston Villa"], "#7A1237", "#95BFE5"], Bournemouth: ["Bournemouth", ["AFC Bournemouth"], "#DA291C", "#111111"],
  Brentford: ["Brentford", ["Brentford"], "#E30613", "#FFFFFF"], Brighton: ["Brighton", ["Brighton & Hove Albion"], "#0057B8", "#FFFFFF"], Chelsea: ["Chelsea", ["Chelsea"], "#034694", "#FFFFFF"],
  "Coventry City": ["Coventry", ["Coventry City"], "#59CBE8", "#FFFFFF"], "Crystal Palace": ["Crystal Palace", ["Crystal Palace"], "#1B458F", "#C4122E"], Everton: ["Everton", ["Everton"], "#003399", "#FFFFFF"],
  Fulham: ["Fulham", ["Fulham FC", "Fulham"], "#FFFFFF", "#111111"], "Hull City": ["Hull", ["Hull City"], "#F5A12D", "#111111"], "Ipswich Town": ["Ipswich", ["Ipswich Town"], "#0044A9", "#FFFFFF"],
  Leeds: ["Leeds", ["Leeds United"], "#FFFFFF", "#1D428A"], Liverpool: ["Liverpool", ["Liverpool"], "#C8102E", "#FFFFFF"], "Man City": ["Man City", ["Manchester City"], "#6CABDD", "#FFFFFF"],
  "Man Utd": ["Man United", ["Manchester United"], "#DA291C", "#FBE122"], Newcastle: ["Newcastle", ["Newcastle United"], "#111111", "#FFFFFF"], "Nott'm Forest": ["Forest", ["Nottingham Forest"], "#DD0000", "#FFFFFF"],
  Spurs: ["Spurs", ["Tottenham Hotspur"], "#FFFFFF", "#132257"], Sunderland: ["Sunderland", ["Sunderland"], "#EB172B", "#FFFFFF"],
};
const teamName = Object.fromEntries(boot.teams.map(t => [t.id, t.name])), S = n => CLUBS[n][0];

// ---- match a player in the official feed to his FC 27 card (raw overall: the video game's own number, never our edited one)
const norm = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[øØ]/g, "o").replace(/[ıİ]/g, "i").replace(/[łŁ]/g, "l").replace(/[đĐð]/g, "d").replace(/ß/g, "ss").replace(/æ/gi, "ae").toLowerCase().replace(/[^a-z\s-]/g, " ").replace(/-/g, " ").split(/\s+/).filter(Boolean);
const ageOf = d => d ? Math.floor((new Date("2026-09-01") - new Date(d)) / 31557600000) : null;
function find(e, pool) {
  const n = new Set([...norm(e.first_name), ...norm(e.second_name), ...norm(e.known_name), ...norm(e.web_name)]), a = ageOf(e.birth_date);
  let best = null, bs = 0;
  for (const r of pool) {
    const rn = norm(r.name); let s = 0;
    for (const w of rn) if (n.has(w)) s += w.length >= 3 ? 2 : 0.5;
    if (!s) continue;
    if (n.has(rn[rn.length - 1])) s += 1.5;
    if (rn.every(w => w.length === 1 ? [...n].some(x => x[0] === w) : n.has(w))) s += 2;
    if (a != null && r.age != null) s -= Math.min(3, Math.abs(a - r.age)) * 0.8;
    if (s > bs) { bs = s; best = r; }
  }
  return bs >= 2.6 ? { r: best, s: bs } : null;
}
const clubs = {}, unmatched = [];
for (const t of boot.teams) {
  const pool = fc.filter(r => CLUBS[t.name][1].includes(r.club));
  const squad = boot.elements.filter(e => e.team === t.id && e.status !== "u").sort((x, y) => y.starts - x.starts || y.minutes - x.minutes).map(e => {
    let m = find(e, pool); if (!m) { m = find(e, fc); if (m && m.s < 4.5) m = null; }
    return { name: e.web_name, type: e.element_type, starts: e.starts, minutes: e.minutes, status: e.status, news: e.news, fc: m?.r.name, ovr: m?.r.overall ?? null, r: m?.r };
  });
  const xi = [squad.find(p => p.type === 1), ...squad.filter(p => p.type !== 1).slice(0, 10)];
  for (const p of xi) if (!p.ovr) unmatched.push(`${S(t.name)}: ${p.name}`);
  const known = xi.filter(p => p.ovr);
  clubs[S(t.name)] = { c1: CLUBS[t.name][2], c2: CLUBS[t.name][3], squadRating: +(known.reduce((s, p) => s + p.ovr, 0) / known.length).toFixed(2), usual: xi.map(p => ({ name: p.name, t: p.type, starts: p.starts, ovr: p.ovr })), _squad: squad };
}
// ---- the real table after 16 games, rebuilt from the 160 results, and the 220 games left
const blank = () => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }), table = Object.fromEntries(Object.keys(clubs).map(c => [c, blank()]));
const played = [], left = [];
for (const f of fixtures.slice().sort((a, b) => a.event - b.event || (a.kickoff_time < b.kickoff_time ? -1 : a.kickoff_time > b.kickoff_time ? 1 : a.id - b.id))) {
  const h = S(teamName[f.team_h]), a = S(teamName[f.team_a]);
  if (f.finished) {
    played.push([h, a, f.team_h_score, f.team_a_score, f.event]);
    for (const [c, x, y] of [[h, f.team_h_score, f.team_a_score], [a, f.team_a_score, f.team_h_score]]) { const r = table[c]; r.p++; r.gf += x; r.ga += y; r[x > y ? "w" : x === y ? "d" : "l"]++; r.pts += x > y ? 3 : x === y ? 1 : 0; }
  } else left.push({ round: f.event, home: h, away: a, at: f.kickoff_time });
}
const count = {}; for (const x of [...played.map(p => p.slice(0, 2)), ...left.map(f => [f.home, f.away])]) { const k = x.join(" v "); count[k] = (count[k] || 0) + 1; }
if (Object.keys(count).length !== 380 || Object.values(count).some(v => v !== 1)) throw new Error("the fixtures are not one full double round robin");
if (Object.values(table).some(r => r.p !== 16)) throw new Error("somebody has not played 16 games");

// ---- United: the first-team players with a rating of 65 or more. Return dates: official where there is one, ours where nobody knows.
const BACK = { "Yoro": ["2027-01-16", 1], "Ugarte": ["2027-02-28", 1], "Šeško": ["2027-01-24", 1], "Baleba": ["2027-02-01", 0], "Martinez": ["2026-12-30", 1], "De Ligt": ["2026-12-27", 1] };
const value = (ovr, age) => Math.max(0.05, 90e-6 * Math.max(1, ovr - 55) ** 3.95 * (age <= 22 ? 1 + (22 - age) * 0.08 : age <= 29 ? 1 : Math.max(0.15, 1 - (age - 29) * 0.09)));   // lib/star/marketValue.ts, no club tilt, no potential, £m
const round1 = v => v >= 10 ? Math.round(v) : Math.round(v * 2) / 2;
const united = clubs["Man United"]._squad.filter(p => p.ovr >= 65).map(p => ({
  name: p.fc, feed: p.name, pos: (p.r.positions || "").split(",").map(s => s.trim()).filter(Boolean), ovr: p.ovr, age: p.r.age, starts: p.starts, value: round1(value(p.ovr, p.r.age)),
  back: BACK[p.name]?.[0] || null, backIsOurs: !!BACK[p.name]?.[1], news: p.news || "",
}));
const TARGETS = J(`${here}/data/targets-pick.json`);
const targets = TARGETS.map(t => {
  const r = fc.filter(x => x.name === t.name && x.club === t.club); if (r.length !== 1) throw new Error("target not found once: " + t.name + " / " + t.club + " " + r.length);
  return { name: t.show || r[0].name, club: t.clubShow || r[0].club, pos: r[0].positions.split(",").map(s => s.trim()), ovr: r[0].overall, age: r[0].age, value: round1(value(r[0].overall, r[0].age)) };
});
for (const c of Object.values(clubs)) delete c._squad;
fs.writeFileSync(`${here}/data/league.json`, JSON.stringify({ fetched: "2026-12-25T04:37Z", source: "official Premier League fantasy feed (fixtures, results, minutes, injuries); FC 27 overall ratings from the project's own table", clubs, table, played, left }, null, 0).replace(/("clubs":|"table":|"played":|"left":)/g, "\n$1") + "\n");
fs.writeFileSync(`${here}/data/united.json`, JSON.stringify({ squad: united, targets }, null, 1) + "\n");
console.log("no FC 27 rating found for:", unmatched.join(", ") || "nobody");
console.log(Object.entries(clubs).map(([k, c]) => `${k} ${c.squadRating}`).join(" | "));
console.log("United:", united.map(p => `${p.name} ${p.pos} ${p.ovr} ${p.age} £${p.value}m${p.back ? " back " + p.back : ""}`).join("\n        "));
console.log("targets:", targets.map(p => `${p.name} (${p.club}) ${p.pos} ${p.ovr} ${p.age} £${p.value}m`).join("\n         "));
