/**
 * PRO CAREER: THE CAREER (26 Dec 2026). One player from 17 to retirement.
 * A season is seven league matches in a table of eight, and a cup of three
 * rounds. Clubs go up and down, managers drop you, clubs buy you or let you go,
 * and every winter somebody wins the Golden Ball. All sums, no pictures: the
 * matches you play are sim.ts, everybody else's are worked out here. The other
 * results are fixed by the season's seed, so trying again never changes them.
 */
import { clamp, type Skills } from "./base";
import { COL, DIVISIONS, NEMESIS, TOWNS, ENDS, WAYS } from "./career";
import { CLUBS, KINDS, type Kind } from "./clubs";
import type { Rival } from "./teams";
import type { Tale } from "./story";

// ─────────── the world ───────────
export interface Team { id: string; name: string; shirt: string; trim: string; shorts: string; kind: Kind; way: number }
const kinds: Kind[] = ["finish", "create", "guard"];
/** Fifty-six made-up clubs, eight in each of seven divisions to begin with. */
export const TEAMS: Record<string, Team> = {};
const START: string[][] = DIVISIONS.map((_, t) => {
  const own = CLUBS.filter((c) => c.tier === t).map((c, i): Team => ({ id: c.id, name: c.name, shirt: c.shirt, trim: c.trim, shorts: c.shorts, kind: c.kind, way: (t + i * 2) % WAYS.length }));
  for (let i = 0; i < 5; i++) { const n = t * 5 + i, c = COL[(n * 3 + t) % COL.length]; own.push({ id: `t-${n}`, name: `${TOWNS[(n * 5 + 2) % TOWNS.length]} ${ENDS[(n * 3 + (n / 24 | 0) * 5) % ENDS.length]}`, shirt: c[0], trim: c[1], shorts: c[2], kind: kinds[n % 3], way: (n * 5 + 1) % WAYS.length }); }
  for (const c of own) TEAMS[c.id] = c; return own.map((c) => c.id);
});
export interface Nation { id: string; name: string; shirt: string; trim: string; shorts: string }
const n = (id: string, name: string, shirt: string, trim: string, shorts: string): Nation => ({ id, name, shirt, trim, shorts });
export const NATIONS: Nation[] = [n("eng", "England", "#f3f5f8", "#1d3b78", "#1d3b78"), n("sco", "Scotland", "#16305c", "#ffffff", "#ffffff"), n("wal", "Wales", "#c0262f", "#ffffff", "#c0262f"), n("irl", "Ireland", "#169b62", "#ffffff", "#ffffff"), n("fra", "France", "#1f3a8a", "#ffffff", "#ffffff"), n("esp", "Spain", "#c1121f", "#f4c430", "#1b2a5a"), n("ger", "Germany", "#f6f6f6", "#111111", "#111111"), n("ita", "Italy", "#1c5fbf", "#ffffff", "#ffffff"), n("por", "Portugal", "#a8172b", "#0b6b3a", "#0b6b3a"), n("ned", "Netherlands", "#f36c21", "#ffffff", "#111111"), n("bra", "Brazil", "#f7d417", "#0b8a43", "#1f4fbf"), n("arg", "Argentina", "#8ecbf0", "#ffffff", "#111111"), n("nga", "Nigeria", "#0b8a43", "#ffffff", "#ffffff"), n("gha", "Ghana", "#ffffff", "#111111", "#ffffff"), n("jam", "Jamaica", "#f4d01f", "#111111", "#111111"), n("jpn", "Japan", "#1b2f7a", "#ffffff", "#1b2f7a"), n("usa", "USA", "#ffffff", "#c1121f", "#1d3b78"), n("mar", "Morocco", "#b3142b", "#0b6b3a", "#0b6b3a")];
export const nationOf = (id: string) => NATIONS.find((q) => q.id === id) ?? NATIONS[0];

const mix = (...v: (number | string)[]) => { let h = 2166136261; for (const c of v.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
/** Goals in a match nobody plays: k of them, from how strong each side is. */
function goals(mean: number, r: number) { let p = Math.exp(-mean), k = 0, s = p; while (r > s && k < 9) { k++; p *= mean / k; s += p; } return k; }

// ─────────── a career ───────────
export interface Line { id: string; p: number; w: number; d: number; l: number; f: number; a: number }
export type Score = [string, number, number, string];
export interface Tally { apps: number; goals: number; assists: number; rat: number; best: number; league: number }
export interface Honours { league: number; up: number; cup: number; boot: number; ball: number; nations: number }
export interface Year { year: number; age: number; club: string; tier: number; place: number; apps: number; goals: number; assists: number; avg: number; won: string[] }
export type Outcome = "champions" | "promoted" | "safe" | "relegated";
export interface Vote { name: string; pts: number; me: boolean }
export interface Review { place: number; outcome: Outcome; tier: number; to: number; won: string[]; avg: number; target: { team: string; teamOk: boolean; me: string; meOk: boolean }; released: boolean; vote: Vote[]; rank: number; offers: string[]; stay: boolean; boot: [string, number][] }
export interface Career {
  v: 1; seed: number; name: string; nation: string; age: number; year: number; club: string; stay: number;
  world: string[][]; pow: Record<string, number>; slot: number; table: Line[]; last: Score[]; lastName: string;
  cup: { foes: string[]; round: number; out: string; won: boolean }; nat: { foes: string[]; round: number; out: string; won: boolean } | null;
  me: Tally; trust: number; phase: "season" | "summer" | "nations" | "done"; review: Review | null; news: string[]; years: Year[]; hon: Honours; tot: Tally; rank: number;
  /** The people in it, and what you've said to them (story.ts). Not there in careers from before it. */ tale?: Tale;
}
export interface Legend { name: string; nation: string; seasons: number; goals: number; apps: number; assists: number; hon: Honours; top: number; pts: number; club: string }
const tally = (): Tally => ({ apps: 0, goals: 0, assists: 0, rat: 0, best: 0, league: 0 }), line = (id: string): Line => ({ id, p: 0, w: 0, d: 0, l: 0, f: 0, a: 0 });
export const ROUNDS = 7, OLD = 35, MAY_STOP = 30, CUP_NAME = ["Quarter-final", "Semi-final", "Final"], BENCH = 25;
/** The order of a season: league rounds, with the cup in between and its final last. */
export const CAL: { cup: boolean; n: number }[] = [["l", 0], ["l", 1], ["c", 0], ["l", 2], ["l", 3], ["c", 1], ["l", 4], ["l", 5], ["l", 6], ["c", 2]].map(([k, i]) => ({ cup: k === "c", n: i as number }));

export const tierOf = (c: Career, id = c.club) => c.world.findIndex((t) => t.includes(id));
export const points = (l: Line) => l.w * 3 + l.d;
export const sorted = (t: Line[]) => [...t].sort((a, b) => points(b) - points(a) || (b.f - b.a) - (a.f - a.a) || b.f - a.f || a.id.localeCompare(b.id));
export const placeOf = (c: Career, id = c.club) => sorted(c.table).findIndex((l) => l.id === id) + 1;
export const average = (t: Tally) => (t.apps ? t.rat / t.apps : 0);
/** How hard they are to play against, on the match's own scale (see leagueFoe). */
export const levelAt = (tier: number, pow: number) => clamp(0.88 + tier * 0.165 + pow * 0.06, 0.8, 2.1);

/** Who meets whom in a round: everybody once in seven rounds. */
export function round(ids: string[], r: number): [string, string][] {
  const N = ids.length, rest = ids.slice(1), at = (i: number) => rest[(i + r) % (N - 1)], o: [string, string][] = [[ids[0], at(0)]];
  for (let i = 1; i < N / 2; i++) o.push([at(i), at(N - 1 - i)]); return o.map(([a, b], i) => ((r + i) % 2 ? [b, a] : [a, b]));
}
const order = (c: Career) => { const ids = [...c.world[tierOf(c)]]; return ids.sort((a, b) => mix(c.seed, c.year, a) - mix(c.seed, c.year, b)); };
const foeIn = (c: Career, r: number) => { const m = round(order(c), r).find((q) => q.includes(c.club))!; return { id: m[0] === c.club ? m[1] : m[0], home: m[0] === c.club }; };

/** Where Vance plays this season: always somewhere in your division. */
export const vanceAt = (c: Career) => { const l = c.world[tierOf(c)].filter((q) => q !== c.club); return l[Math.floor(mix(c.seed, c.year, "vance") * l.length)]; };

export function begin(o: { seed: number; name: string; nation: string; club: string }): Career {
  const pow: Record<string, number> = {}; for (const t of START) for (const id of t) pow[id] = mix(o.seed, "p", id) * 2 - 1; pow[o.club] = -0.2;
  const c: Career = { v: 1, seed: o.seed, name: o.name, nation: o.nation, age: 17, year: 1, club: o.club, stay: 0, world: START.map((t) => [...t]), pow, slot: 0, table: [], last: [], lastName: "", cup: { foes: [], round: 0, out: "", won: false }, nat: null, me: tally(), trust: 55, phase: "season", review: null, news: [], years: [], hon: { league: 0, up: 0, cup: 0, boot: 0, ball: 0, nations: 0 }, tot: tally(), rank: 4000 };
  return open(c);
}
/** A new season: clean table, a cup draw, everyone at nought. */
function open(c: Career): Career {
  const t = tierOf(c), near = (k: number, not: string[]) => { const l = c.world[Math.min(6, k)].filter((q) => q !== c.club && !not.includes(q)); return l[Math.floor(mix(c.seed, c.year, "cup", k, not.length) * l.length)]; }, a = near(t, []), b = near(t + 1, [a]), d = near(t + 2, [a, b]);
  return { ...c, slot: 0, table: c.world[t].map(line), last: [], lastName: "", cup: { foes: [a, b, d], round: 0, out: "", won: false }, nat: null, me: tally(), phase: "season", review: null, news: [`Season ${c.year} begins. ${TEAMS[c.club].name} are in ${DIVISIONS[t].name}.`] };
}

// ─────────── the next match ───────────
export interface Fixture { kind: "league" | "cup" | "nations"; n: number; title: string; foe: Rival; home: boolean; knock: boolean; vance: boolean; /** On the bench: you come on at 60 minutes with the score like this. */ bench: [number, number] | null; stakes: string }
const kitOf = (q: { shirt: string; trim: string; shorts: string }) => ({ shirt: q.shirt, trim: q.trim, shorts: q.shorts, socks: q.shirt }), short = (s: string) => s.replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase();
function rival(c: Career, id: string, tier: number, vance: boolean): Rival {
  const q = TEAMS[id], w = WAYS[q.way], h = mix(c.seed, c.year, id, "sky"), wet = mix(c.year, id, "rain") < 0.15;
  return { id, name: q.name, short: short(q.name), level: levelAt(tier, c.pow[id] ?? 0), line: vance ? `${NEMESIS} is playing for them, and he's marking you.` : w.line, way: vance ? { ...w.way, shadow: true } : w.way, kit: kitOf(q), lean: KINDS[q.kind].lean, tod: h < 0.34 ? "day" : h < 0.67 ? "golden" : "night", rain: wet ? 0.7 : 0 };
}
export function nextUp(c: Career): Fixture | null {
  if (c.phase === "nations" && c.nat) {
    const q = nationOf(c.nat.foes[c.nat.round]), k = c.nat.round; return { kind: "nations", n: k, title: `Nations Cup ${CUP_NAME[k].toLowerCase()}`, home: true, knock: true, vance: false, bench: null, stakes: k === 2 ? "Win and you are champions of the world." : "Lose and you go home.", foe: { id: q.id, name: q.name, short: short(q.name), level: 1.3 + k * 0.13, line: "Everyone at home is watching.", way: WAYS[(k * 2 + c.year) % WAYS.length].way, kit: kitOf(q), lean: {}, tod: k === 2 ? "night" : "golden", rain: 0 } };
  }
  if (c.phase !== "season") return null; const s = CAL[c.slot]; if (!s) return null; const t = tierOf(c);
  if (s.cup) { const id = c.cup.foes[s.n], up = tierOf(c, id), again = c.trust < BENCH ? " The manager is giving you this one: play well and you're back in the team." : ""; return { kind: "cup", n: s.n, title: `Cup ${CUP_NAME[s.n].toLowerCase()}`, foe: rival(c, id, up, false), home: s.n !== 1, knock: true, vance: false, bench: null, stakes: (s.n === 2 ? "Win and the cup is yours." : `Win and you're in the ${CUP_NAME[s.n + 1].toLowerCase()}.${up > t ? ` They're ${up - t === 1 ? "a division" : "two divisions"} above you.` : ""}`) + again }; }
  const f = foeIn(c, s.n), v = vanceAt(c) === f.id, foe = rival(c, f.id, t, v), out = c.trust < BENCH; let bench: [number, number] | null = null;
  if (out) { const [a, b] = chances(c, c.club, f.id); bench = [goals(a * 0.62, mix(c.seed, c.year, s.n, "ba")), goals(b * 0.62, mix(c.seed, c.year, s.n, "bb"))]; }
  return { kind: "league", n: s.n, title: `League match ${s.n + 1} of ${ROUNDS}`, foe, home: f.home, knock: false, vance: v, bench, stakes: stakes(c, s.n) };
}
/** What this match is worth, in one line. */
function stakes(c: Career, r: number): string {
  const t = sorted(c.table), at = placeOf(c), left = ROUNDS - r, mine = points(t[at - 1]), top = tierOf(c) === 6; if (r < 3) return "";
  const need = points(t[at <= 2 ? 2 : 1]), drop = points(t[at >= 7 ? 5 : 6]);
  if (at === 1 && mine - points(t[1]) >= left * 3) return "You've already won the league."; if (left === 1 && at <= 2) return at === 1 ? "Win and you are champions." : top ? "The title is still on." : "Win and you go up.";
  if (left === 1 && at === 3 && need - mine <= 3 && !top) return "Win, and hope, and you could still go up."; if (at >= 7 && drop - mine <= left * 3) return left === 1 ? "You must win to have a chance of staying up." : "You're in the bottom two. Those two go down.";
  if (at === 6 && mine - points(t[6]) <= 3) return "Just above the drop. Don't lose."; return at <= 2 ? top ? "You're in the title race." : "You're in a promotion place." : need - mine <= left * 3 ? `${need - mine === 1 ? "1 point" : `${need - mine} points`} off ${top ? "second" : "promotion"}.` : "";
}
function chances(c: Career, a: string, b: string): [number, number] { const d = clamp(((c.pow[a] ?? 0) - (c.pow[b] ?? 0)) * 0.32, -0.8, 0.8); return [1.35 * Math.exp(d), 1.35 * Math.exp(-d)]; }

// ─────────── one match later ───────────
export interface Played { score: [number, number]; /** Who went through, when it ended level. */ pens?: 0 | 1; goals: number; assists: number; rating: number; /** You weren't in it. */ rested?: boolean }
export interface After { career: Career; headline: string; lines: string[]; trust: number; over: boolean }
/** The match without you: resting, or walking off before the end. From a score and how much is left. */
export function without(c: Career, f: Fixture, from: [number, number] = [0, 0], left = 1): Played {
  const own = f.kind === "nations" ? 0 : c.pow[c.club] ?? 0, d = clamp((levelAt(f.kind === "nations" ? 4 : tierOf(c), own) - f.foe.level) * 2.6 - 0.12, -1, 1), k = `${f.kind}${f.n}`;
  const score: [number, number] = [from[0] + goals(1.3 * Math.exp(d) * left, mix(c.seed, c.year, k, "ra", from[0])), from[1] + goals(1.3 * Math.exp(-d) * left, mix(c.seed, c.year, k, "rb", from[1]))];
  return { score, pens: f.knock && score[0] === score[1] ? (mix(c.seed, c.year, k, "rp") < 0.5 ? 0 : 1) : undefined, goals: 0, assists: 0, rating: 0, rested: true };
}
const add = (t: Tally, p: Played, league: boolean): Tally => (p.rested ? t : { apps: t.apps + 1, goals: t.goals + p.goals, assists: t.assists + p.assists, rat: t.rat + p.rating, best: Math.max(t.best, p.rating), league: t.league + (league ? p.goals : 0) });
const put = (l: Line, f: number, a: number): Line => ({ ...l, p: l.p + 1, w: l.w + (f > a ? 1 : 0), d: l.d + (f === a ? 1 : 0), l: l.l + (f < a ? 1 : 0), f: l.f + f, a: l.a + a });
const ord = (k: number) => `${k}${k % 100 > 10 && k % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][k % 10] ?? "th"}`; export { ord as nth };

export function after(c0: Career, p: Played): After {
  const f = nextUp(c0); if (!f) return { career: c0, headline: "", lines: [], trust: 0, over: false };
  const res = p.score[0] > p.score[1] ? 1 : p.score[0] < p.score[1] ? -1 : 0, through = res > 0 || res === 0 && p.pens === 0, us = f.kind === "nations" ? nationOf(c0.nation).name : TEAMS[c0.club].name, lines: string[] = []; let headline = "", c: Career = { ...c0, me: f.kind === "nations" ? c0.me : add(c0.me, p, f.kind === "league"), tot: add(c0.tot, p, f.kind === "league") };
  if (f.kind !== "nations") c.trust = Math.round(clamp(c.trust + (p.rested ? -4 : clamp((p.rating - 6.5) * 6, -11, 9) + res * 2.5 + (f.bench ? 7 : 0)), 0, 100));
  if (f.kind === "nations") {
    const nat = { ...c.nat! }; if (through) nat.round++; else nat.out = f.foe.name; if (nat.round > 2) { nat.won = true; c.hon = { ...c.hon, nations: c.hon.nations + 1 }; } c.nat = nat; headline = nat.won ? `${us} win the Nations Cup!` : through ? `${us} are in the ${CUP_NAME[nat.round].toLowerCase()}` : `${us} are out`;
    if (nat.won || nat.out) { c.phase = "summer"; c.news = [headline, ...c.news].slice(0, 6); if (nat.won && c.years.length) { const y = c.years[c.years.length - 1]; c.years = [...c.years.slice(0, -1), { ...y, won: [...y.won, "Nations Cup"] }]; } return { career: c, headline, lines, trust: 0, over: true }; } return { career: c, headline, lines, trust: 0, over: false };
  }
  if (f.kind === "cup") {
    const cup = { ...c.cup }; if (through) cup.round++; else cup.out = f.foe.name; if (cup.round > 2) { cup.won = true; c.hon = { ...c.hon, cup: c.hon.cup + 1 }; } c.cup = cup;
    headline = cup.won ? `${us} win the cup!` : through ? `Into the cup ${CUP_NAME[cup.round].toLowerCase()}` : `Out of the cup in the ${CUP_NAME[f.n].toLowerCase()}`; c.last = [f.home ? [us, p.score[0], p.score[1], f.foe.name] : [f.foe.name, p.score[1], p.score[0], us]]; c.lastName = f.title;
  } else {
    const was = placeOf(c), rows = new Map(c.table.map((l) => [l.id, l])), last: Score[] = [];
    for (const [h, a] of round(order(c), f.n)) { const mine = h === c.club || a === c.club, [x, y] = chances(c, h, a), hg = mine ? p.score[h === c.club ? 0 : 1] : goals(x * 1.08, mix(c.seed, c.year, f.n, h)), ag = mine ? p.score[a === c.club ? 0 : 1] : goals(y * 0.92, mix(c.seed, c.year, f.n, a)); rows.set(h, put(rows.get(h)!, hg, ag)); rows.set(a, put(rows.get(a)!, ag, hg)); last.push([TEAMS[h].name, hg, ag, TEAMS[a].name]); }
    c.table = c.table.map((l) => rows.get(l.id)!); c.last = last; c.lastName = f.title; const at = placeOf(c); headline = at === 1 && was !== 1 ? `${us} go top` : at <= 2 && was > 2 ? `Up to ${ord(at)}` : at >= 7 && was < 7 ? `Down to ${ord(at)}` : `${us} are ${ord(at)}`;
  }
  const t = c.trust - c0.trust; if (c.trust < BENCH && c0.trust >= BENCH) lines.push("The manager has dropped you. You start on the bench until you win him round."); if (c.trust >= BENCH && c0.trust < BENCH) lines.push("You're back in the team.");
  c.news = [headline, ...c.news].slice(0, 6); c.slot++; while (CAL[c.slot]?.cup && c.cup.out) c.slot++;
  const over = c.slot >= CAL.length; if (over) c = finish(c); return { career: c, headline, lines, trust: t, over };
}

// ─────────── the end of a season ───────────
const STARS = [NEMESIS, "Teo Alvarado", "Kwame Asante", "Luca Ferretti", "Jonas Lindholm", "Rafa Couto", "Yusuf Demir-Kaya", "Isak Nyberg"], WEIGHT = [0.1, 0.17, 0.27, 0.41, 0.58, 0.79, 1];
/** What the year was worth to the people who vote. */
export const worth = (tier: number, t: Tally, cups: number) => (t.goals * 3 + t.assists * 2.2 + Math.max(0, average(t) - 6) * 13 + cups * 13) * WEIGHT[tier];
/** The race for the league's top scorer: you, and four others. */
export function boot(c: Career): [string, number][] {
  const r = Math.max(...c.table.map((l) => l.p)), t = c.world[tierOf(c)].filter((q) => q !== c.club), o = [0, 1, 2, 3].map((i): [string, number] => { const all = 5 + mix(c.seed, c.year, "boot", i) * 5.5; let g = 0; for (let k = 0; k < r; k++) g += goals(all / ROUNDS, mix(c.seed, c.year, "bg", i, k)); return [`${SUR[Math.floor(mix(c.seed, c.year, "bn", i) * SUR.length / 4) + i * 4]} (${TEAMS[t[i]].name})`, g]; });
  return [...o, [c.name, c.me.league] as [string, number]].sort((a, b) => b[1] - a[1] || (a[0] === c.name ? -1 : 1));
}
const SUR = ["Barlow", "Mensah", "Kovac", "Doyle", "Ferreira", "Holt", "Sanogo", "Whitlock", "Aydin", "Pires", "Lund", "Okoro", "Vaughan", "Ricci", "Boateng", "Strand"];
/** What the club wants from you this season. */
export function target(c: Career): { place: number; team: string; parts: number; me: string } {
  const t = tierOf(c), rank = [...c.world[t]].sort((a, b) => (c.pow[b] ?? 0) - (c.pow[a] ?? 0)).indexOf(c.club) + 1, place = rank <= 3 ? 3 : rank <= 6 ? 5 : 6, k = TEAMS[c.club].kind, parts = (k === "guard" ? 6 : 9); return { place, team: place === 6 && t > 0 ? "Stay up" : `Finish ${ord(place)} or better`, parts, me: `Score or set up ${parts}` };
}
function finish(c0: Career): Career {
  const c = { ...c0, hon: { ...c0.hon } }, t = tierOf(c), T = sorted(c.table), place = placeOf(c), g = target(c), avg = average(c.me), won: string[] = [], race = boot(c);
  if (place === 1) { won.push(t === 6 ? "World league title" : `${DIVISIONS[t].name} title`); c.hon.league++; } if (c.cup.won) won.push("The cup"); if (race[0][0] === c.name && c.me.league > 0) { won.push("Top scorer"); c.hon.boot++; }
  const outcome: Outcome = place === 1 ? "champions" : place === 2 && t < 6 ? "promoted" : place >= 7 && t > 0 ? "relegated" : "safe"; if (place <= 2 && t < 6) c.hon.up++;
  // everybody else's division: the strong go up, the weak go down; then clubs settle into their new level
  const world = c.world.map((q) => [...q]), rankOf = (k: number) => (k === t ? T.map((l) => l.id) : [...c.world[k]].sort((a, b) => (c.pow[b] + mix(c.seed, c.year, b, "end") * 1.4) - (c.pow[a] + mix(c.seed, c.year, a, "end") * 1.4))), all = c.world.map((_, k) => rankOf(k)), pow = { ...c.pow };
  for (let k = 0; k < 6; k++) { const up = all[k].slice(0, 2), down = all[k + 1].slice(-2); world[k] = [...world[k].filter((q) => !up.includes(q)), ...down]; world[k + 1] = [...world[k + 1].filter((q) => !down.includes(q)), ...up]; for (const q of up) pow[q] -= 1.1; for (const q of down) pow[q] += 1.1; }
  for (const q of Object.keys(pow)) pow[q] = clamp(pow[q] * 0.72 + (mix(c.seed, c.year, q, "drift") - 0.5) * 0.9, -1.2, 1.2); c.world = world; c.pow = pow;
  // the Golden Ball: the whole world's vote. The best of the rest have good years and bad years
  const mine = worth(t, c.me, (place === 1 ? 1 : 0) + (c.cup.won ? 1 : 0)), others = STARS.map((q, i): Vote => ({ name: q, me: false, pts: Math.round(66 + mix(c.seed, c.year, "vote", i) * 36 + (i === 0 ? 4 : 0)) })).sort((a, b) => b.pts - a.pts), low = others[others.length - 1].pts, ahead = others.filter((q) => q.pts >= mine).length;
  const rank = mine > low ? ahead + 1 : Math.max(9, Math.round(9 + Math.pow((low - mine) / low, 2.4) * 3600)); c.rank = rank; const vote = [...others, { name: c.name, pts: Math.round(mine), me: true }].sort((a, b) => b.pts - a.pts || (a.me ? -1 : 1)).slice(0, 5); if (rank === 1) { won.unshift("The Golden Ball"); c.hon.ball++; }
  const teamOk = place <= g.place, meOk = c.me.goals + c.me.assists >= g.parts, released = !teamOk && !meOk && c.trust < 45, to = tierOf(c);
  // who wants you: form decides how far up they come from
  const jump = c.me.apps >= 5 && (avg >= 7 && (meOk || teamOk) || race[0][0] === c.name) ? 1 : 0, at = clamp(released ? Math.max(0, to - 1) : Math.max(to, Math.min(6, t + jump)), 0, 6), pool = [...c.world[at]].filter((q) => q !== c.club).sort((a, b) => mix(c.seed, c.year, a, "offer") - mix(c.seed, c.year, b, "offer")), offers: string[] = [];
  for (const k of kinds) { const q = pool.find((x) => TEAMS[x].kind === k && !offers.includes(x)); if (q) offers.push(q); }
  c.review = { place, outcome, tier: t, to, won, avg, target: { team: g.team, teamOk, me: g.me, meOk }, released, vote, rank, offers: offers.slice(0, released ? 2 : 3), stay: !released, boot: race.slice(0, 3) };
  c.years = [...c.years, { year: c.year, age: c.age, club: c.club, tier: t, place, apps: c.me.apps, goals: c.me.goals, assists: c.me.assists, avg, won }];
  // every other summer: the Nations Cup, if you're good enough to be picked
  if (c.year % 2 === 0 && rank <= 400) { const f = NATIONS.filter((q) => q.id !== c.nation).sort((a, b) => mix(c.seed, c.year, a.id, "nat") - mix(c.seed, c.year, b.id, "nat")); c.nat = { foes: [f[0].id, f[1].id, f[2].id], round: 0, out: "", won: false }; c.phase = "nations"; } else c.phase = "summer";
  return c;
}
/** Sign for a club, or stay, and start the next season. */
export function signFor(c: Career, id: string): Career {
  const r = c.review; if (c.phase !== "summer" || !r || !(r.stay && id === c.club) && !r.offers.includes(id) || c.age >= OLD) return c;
  return open({ ...c, year: c.year + 1, age: c.age + 1, club: id, stay: id === c.club ? c.stay + 1 : 0, trust: id === c.club ? Math.round(clamp(c.trust * 0.5 + 28, 35, 80)) : 55 });
}
/** What he's worth, in pounds. Only a number to be proud of: there is nothing to spend. */
export function price(c: Career): number { const t = tierOf(c), f = average(c.me.apps ? c.me : c.tot) || 6.5, a = c.age < 24 ? 1.2 : c.age < 29 ? 1 : c.age < 32 ? 0.6 : 0.25; return Math.round(0.03 * Math.pow(4.1, t) * Math.pow(1.7, f - 6.5) * a * 100) * 10000; }
export const money = (v: number) => (v >= 1e6 ? `£${(v / 1e6).toFixed(v < 1e7 ? 1 : 0)}m` : `£${Math.round(v / 1000)}k`);
/** Your club's men around you: better in better clubs, and when they know you. */
export function mates(c: Career, f: Fixture): Partial<Skills> {
  const nat = f.kind === "nations", all = (nat ? 1.5 : tierOf(c) * 0.8 - 2.5 + (c.pow[c.club] ?? 0) * 1.2 + Math.min(3, c.stay) * 1), lean = nat ? {} as Partial<Skills> : KINDS[TEAMS[c.club].kind].lean, o: Partial<Skills> = {};
  for (const k of ["pace", "power", "tech", "pass", "shoot", "drib", "def", "phys", "head", "keep"] as const) o[k] = all + (lean[k] ?? 0); return o;
}
/** Past thirty the legs go, a little each year. */
export const worn = (sk: Skills, age: number): Skills => { const d = Math.max(0, age - 30); return d ? { ...sk, pace: sk.pace - d * 1.6, phys: sk.phys - d * 0.8 } : sk; };

// ─────────── the end of it all ───────────
export function legend(c: Career): Legend { const h = c.hon, top = Math.max(...c.years.map((y) => y.tier), tierOf(c)); return { name: c.name, nation: c.nation, seasons: c.years.length, goals: c.tot.goals, apps: c.tot.apps, assists: c.tot.assists, hon: h, top, club: c.club, pts: Math.round(h.ball * 260 + h.nations * 180 + c.years.reduce((a, y) => a + y.won.filter((w) => w.endsWith("title")).length * (20 + y.tier * 22) + (y.won.includes("The cup") ? 15 + y.tier * 12 : 0), 0) + h.boot * 25 + c.tot.goals * 1.2 + top * 30) }; }
const RANKS: [number, string, string][] = [[2200, "The greatest there has ever been", "They'll build statues of you."], [1400, "A true great", "Children wear your name on their backs."], [850, "A world star", "Everyone knew your name."], [450, "A club legend", "They still sing your song."], [200, "A proper pro", "A career to be proud of."], [0, "A local hero", "They remember you down at the park."]];
export const verdict = (l: Legend) => { const r = RANKS.find((q) => l.pts >= q[0])!; return { title: r[1], line: r[2] }; };
export const retire = (c: Career): Career => ({ ...c, phase: "done" });
