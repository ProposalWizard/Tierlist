/** THE CLIMB: one number for how good you are, the leagues it takes you through, the prizes along the road, and somebody your own size to raid. The sums are Football Chess's own (lib/footballchess/elo.ts). */
import { after, chanceOf } from "../footballchess/elo";
import { MAP, THINGS } from "./data";
import { FOES } from "./foes";
import type { Base, Placed } from "./raid";
export const BEGIN = 200;
export interface League { name: string; at: number; /** who comes to watch */ folk: string; /** the colour of the grass there, and how dark the evening is */ turf: [number, number, number]; night: number }
export const LEAGUES: League[] = [
  { name: "Sunday League", at: 0, folk: "Two dads and a dog", turf: [0.93, 0.86, 0.7], night: 0 }, { name: "County League", at: 300, folk: "Nans with flasks", turf: [1.06, 1.0, 0.78], night: 0 }, { name: "Regional League", at: 500, folk: "A brass band", turf: [1, 1, 1], night: 0 }, { name: "Third Division", at: 700, folk: "The away end", turf: [0.9, 1.0, 0.9], night: 0 },
  { name: "Second Division", at: 920, folk: "A man from the radio", turf: [0.84, 0.99, 0.98], night: 0.12 }, { name: "First Division", at: 1160, folk: "Cameras", turf: [0.8, 0.97, 0.9], night: 0.3 }, { name: "Top Division", at: 1420, folk: "The whole town", turf: [0.76, 0.98, 0.84], night: 0.45 }, { name: "The Crown League", at: 1700, folk: "Everybody", turf: [0.74, 0.96, 1.0], night: 0.6 },
];
export const league = (r: number) => LEAGUES.reduce((n, l, i) => (r >= l.at ? i : n), 0);
/** how far through your league, 0 to 1 */
export const along = (r: number) => { const l = league(r), a = LEAGUES[l].at, b = LEAGUES[l + 1]?.at; return b ? (r - a) / (b - a) : 1; };
/** PRIZES on the road: one about every hundred points, a big one at each league's gate. A full coach fills every seat you have. */
export interface Stop { at: number; cash: number; talent: number; squad?: true; gate?: number }
export const ROAD: Stop[] = (() => { const out: Stop[] = []; LEAGUES.forEach((l, i) => { const end = LEAGUES[i + 1]?.at ?? 2000, n = i === 0 ? 1 : 2; if (i) out.push({ at: l.at, cash: 300 * i, talent: 260 * i, gate: i }); for (let k = 1; k <= n; k++) { const at = Math.round((l.at + ((end - l.at) * k) / (n + 1)) / 10) * 10 + (i === 0 ? 100 : 0); out.push(k % 2 ? { at, cash: i % 2 ? 0 : 250 + 180 * i, talent: i % 2 ? 250 + 170 * i : 0 } : { at, cash: 0, talent: 0, squad: true }); } }); return out.sort((a, b) => a.at - b.at); })();
const SHARE = [1, 0.5, 0.8, 1];
/** what a raid does to your number: no star is a defeat, three stars the whole of a win */
export const raidWorth = (me: number, games: number, his: number, stars: number) => { const d = after({ rating: me, games, won: 0 }, his, stars > 0) - me, n = Math.round(d * SHARE[stars]); return stars ? Math.max(1, n) : Math.max(-me, Math.min(-1, n)); };
/** and a raid on you: kept out is a win. With nobody at the bench it counts for half */
export const heldWorth = (me: number, games: number, his: number, stars: number, you: boolean) => { const d = (after({ rating: me, games, won: 0 }, his, stars < 2) - me) * (you ? 1 : 0.5) * (stars === 1 || stars === 2 ? 0.6 : 1), n = Math.round(d); return stars < 2 ? Math.max(1, n) : Math.max(-me, Math.min(-1, n)); };
export const chance = chanceOf;
// ── the season: four weeks, then part of the way down again
export const SEASON = 28 * 86_400_000, FIRST_DAY = Date.UTC(2026, 11, 28), seasonOf = (now: number) => Math.floor((now - FIRST_DAY) / SEASON), seasonEnd = (now: number) => FIRST_DAY + (seasonOf(now) + 1) * SEASON;
/** where a new season puts you: nothing up to 300 is touched, and you keep seven tenths of the rest */
export const softly = (r: number) => (r <= 300 ? r : Math.round(300 + (r - 300) * 0.7));
// ── somebody your own size
const WHERE = ["Nettlewick", "Gristle Lane", "Bogshaw", "Puddlecote", "Mithering", "Clagg Bridge", "Wuthercote", "Drizzling", "Snodley", "Dribbleham", "Scruffham", "Moaning", "Crustley", "Ankleford", "Slagcote", "Thrumsby", "Grumbleton", "Pieminster", "Offsidely", "Muckle End", "Hoofham", "Toepunt", "Turnstyle", "Sodden", "Bovril Road", "Nutmeg Green"], WHAT = ["Town", "Rovers", "Albion", "United", "Swifts", "Old Boys", "Harriers", "Athletic", "Wanderers", "Colliery", "Dynamos", "Casuals"];
/** how good each of the six hand-made rivals is */
export const RATED = [150, 300, 480, 720, 980, 1300];
const roll = (s: number) => () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
export interface Near extends Base { rating: number; /** the rival it is built from */ like: number; /** a real player's ground */ real?: string }
/** A made-up club: one of the six grounds turned round and mirrored, a little better or worse, under its own name. The same seed and rating always give the same club. */
export function made(seed: number, rating: number): Near {
  const R = roll(seed); for (let i = 0; i < 4; i++) R(); let like = 0; RATED.forEach((r, i) => { if (rating >= r - 60) like = i; }); if (like > 0 && R() < 0.25) like--;
  const f = FOES[like], up = Math.max(0, Math.min(1, (rating - RATED[like]) / ((RATED[like + 1] ?? RATED[like] + 320) - RATED[like]))), down = Math.max(0, Math.min(0.6, (RATED[like] - rating) / 200)), t = Math.floor(R() * 8), home = f.things.find((q) => q.kind === "stadium")!.level;
  const things: Placed[] = f.things.map((q) => { const s = THINGS[q.kind].size; let x = q.x, y = q.y; if (t & 1) x = MAP - s - x; if (t & 2) y = MAP - s - y; if (t & 4) [x, y] = [y, x]; const top = Math.min(THINGS[q.kind].hp.length, home + 1), a = R(), level = q.kind === "stadium" ? q.level : a < up * 0.8 ? Math.min(top, q.level + 1) : a > 1 - down ? Math.max(1, q.level - 1) : q.level; return { ...q, x, y, level }; });
  const rich = (k: "cash" | "talent") => { const a = f[k], b = FOES[like + 1]?.[k] ?? a * 1.3; return Math.round(((a + (b - a) * up) * (0.24 + R() * 0.12)) / 10) * 10; };
  return { name: `${WHERE[Math.floor(R() * WHERE.length)]} ${WHAT[Math.floor(R() * WHAT.length)]}`, seed: (seed % 97) + 1, things, cash: rich("cash"), talent: rich("talent"), rating, like };
}
/** a number near yours for the next one you meet: a few below, a few above, nobody below the bottom */
export const about = (me: number, seed: number) => { const R = roll(seed); R(); R(); return Math.max(100, Math.round(me + (R() - 0.45) * 130)); };
export const someone = (me: number, seed: number) => made(seed, about(me, seed));
