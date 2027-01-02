/** What the phone remembers: your stars, where you were, and whether you want sound. */
import { dayOf, type Gift, giftDue, giftsOn, type Gifted, type LookId } from "../../lib/toss/gifts";
import EASE from "../../lib/toss/ease.json";
import { SECRETS } from "../../lib/toss/secrets";
import type { Level } from "../../lib/toss/types";
import { paidFor, shell } from "./shell";
import { ALL_OPEN, EVERY_LEVEL, LEVELS, OLD_GATE, WORLDS, worldOf } from "../../lib/toss/worlds";
export type Three = [boolean, boolean, boolean];
export interface Save extends Gifted { v: 1; /** the balls you own, and the one you play with */ balls: LookId[]; ball: LookId; /** helps you hold (lib/toss/gifts.ts) */ line: number; magnet: number; /** days skipped while testing */ ahead: number; stars: Record<string, Three>; /** levels whose three dares have been read out */ met: string[]; at: string; muted: boolean; /** the hidden things you have hit (lib/toss/secrets.ts) */ found: string[]; kicks: number; pulled: boolean; /** last levels whose lock you have watched open: once each */ opened?: string[]; /** the map has been shown round */ toured?: boolean; /** been above the clouds, where the doors to the worlds are */ hall?: boolean; /** worlds that are open, whatever the rules say now */ worlds: string[]; /** how many worlds there were on the way when this was last played */ way: number }
const KEY = "mind-the-window:v1";
const WAY = WORLDS.filter((w) => !w.secret && w.levels.length).length;
const fresh = (): Save => ({ v: 1, stars: {}, met: [], at: "", muted: false, found: [], kicks: 0, pulled: false, balls: ["classic"], ball: "classic", line: 0, magnet: 0, ahead: 0, last: "", taken: 0, worlds: [], way: WAY });
export const today = (s: Save) => dayOf(new Date(), s.ahead);
export function loadSave(): Save { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Save | null; return s && s.v === 1 ? grown(kept({ ...fresh(), ...s }, !s.worlds), s.way ?? FIRST_WAY) : fresh(); } catch { return fresh(); } }
/** Before phones wrote down how many worlds there were, there were four. */
const FIRST_WAY = 4, NEW = (id: string, had: number) => WORLDS.filter((w) => !w.secret).findIndex((w) => w.id === id) >= had;
/** A save from before the last levels were locked: a world that eight stars had opened stays open. */
const kept = (s: Save, old: boolean): Save => (old ? { ...s, worlds: WORLDS.filter((w, i) => i > 0 && !w.secret && starsIn(s, i - 1) >= OLD_GATE).map((w) => w.id).concat(SECRETS.every((x) => NEW(x.world, FIRST_WAY) || s.found.includes(x.id)) && NUMBERED.every((l) => NEW(l.set, FIRST_WAY) || (l.finale && l.id !== "r08") || starsOf(s, l.id).every(Boolean)) ? WORLDS.filter((w) => w.secret).map((w) => w.id) : []) } : s); // the first three last levels were not there yet when the secret world was won
/** A save from when the way was shorter (`had` worlds long): whoever had already opened the secret world by then keeps it. */
const grown = (s: Save, had: number): Save => { const moon = WORLDS.filter((w) => w.secret).map((w) => w.id), won = had < WAY && SECRETS.every((x) => NEW(x.world, had) || s.found.includes(x.id)) && NUMBERED.every((l) => NEW(l.set, had) || starsOf(s, l.id).every(Boolean)); return { ...s, way: WAY, worlds: won ? s.worlds.concat(moon.filter((m) => !s.worlds.includes(m))) : s.worlds }; };
export function keep(s: Save) { try { const t = JSON.stringify(s); shell()?.keep(t); localStorage.setItem(KEY, t); } catch { /* private window: this visit only */ } }
export const starsOf = (s: Save, id: string): Three => s.stars[id] ?? [false, false, false];
export const starsIn = (s: Save, w: number) => WORLDS[w].levels.reduce((n, l) => n + starsOf(s, l.id).filter(Boolean).length, 0);
/** Levels done: at least one star in them. */
export const doneIn = (s: Save) => LEVELS.reduce((n, l) => n + (starsOf(s, l.id).some(Boolean) ? 1 : 0), 0);
export const gifts = (s: Save) => giftsOn(s, doneIn(s));
export const due = (s: Save) => giftDue(s, today(s), doneIn(s));
/** Put a gift away. */
export const take = (s: Save, g: Gift): Save => ({ ...s, line: s.line + g.line, magnet: s.magnet + g.magnet, balls: g.ball && !s.balls.includes(g.ball) ? [...s.balls, g.ball] : s.balls, last: today(s), taken: s.taken + 1 });
/** Stars on the numbered way (not the secret world's own). */
export const NUMBERED = WORLDS.flatMap((w) => (w.secret ? [] : w.levels));
export const starsAll = (s: Save) => NUMBERED.reduce((n, l) => n + starsOf(s, l.id).filter(Boolean).length, 0);
/** How near the secret world is, 0..1: every star and every hidden thing. */
export const nearly = (s: Save) => (starsAll(s) + s.found.length * 3) / (NUMBERED.length * 3 + SECRETS.length * 3);
/** The secret world is there to be seen. Until then it is a shape in the dark, on the website too. */
export const secretOpen = (s: Save) => nearly(s) >= 1 || WORLDS.some((w) => w.secret && (s.worlds.includes(w.id) || w.levels.some((l) => starsOf(s, l.id).some(Boolean))));
/** What it still wants. */
export const leftFor = (s: Save) => ({ stars: NUMBERED.length * 3 - starsAll(s), hidden: Math.max(0, SECRETS.length - s.found.length) });
/** Stars in a world without its last level's own, and how full that makes its lock, 0..1. */
export const towards = (s: Save, w: number) => Math.min(1, WORLDS[w].levels.reduce((n, l) => n + (l.finale ? 0 : starsOf(s, l.id).filter(Boolean).length), 0) / (WORLDS[w].lock ?? 1));
/** How many more stars its lock wants. */
export const wanted = (s: Save, w: number) => Math.max(0, (WORLDS[w].lock ?? 1) - WORLDS[w].levels.reduce((n, l) => n + (l.finale ? 0 : starsOf(s, l.id).filter(Boolean).length), 0));
/** The level of this world where a star you have not got is the least trouble (lib/toss/ease.json, written by the robot). */
export function easiest(s: Save, w: number): number {
  let best = -1, k = -1; for (const l of WORLDS[w].levels as Level[]) if (!l.finale) starsOf(s, l.id).forEach((on, j) => { const e = (EASE as unknown as Record<string, number[]>)[l.id]?.[j] ?? 0; if (!on && e > k) { k = e; best = LEVELS.indexOf(l); } }); return best;
}
/** Your next level is the big one, and it is still locked. */
export const locked = (s: Save, i: number) => { const l = LEVELS[i]; return !!l?.finale && paidFor(worldOf(l)) && !isOpen(s, i); };
/** Been there: a star in it, or stood in it. */
const been = (s: Save, l: Level) => starsOf(s, l.id).some(Boolean) || !!s.met?.includes(l.id);
/** A level opens once the one before it has been done, the last one of a place with enough stars from there, and the next place when that last one has been landed. What was open once stays open, and so does everything before the furthest you have been: a shut level never stands behind an open one. */
export function isOpen(s: Save, i: number): boolean {
  const l = LEVELS[i]; if (!l) return false; const w = worldOf(l), W = WORLDS[w]; if (!paidFor(w)) return false; if (EVERY_LEVEL || i === 0 || been(s, l)) return true; const first = W.levels[0] === l, done = (j: number) => starsOf(s, LEVELS[j].id).some(Boolean);
  if (l.finale) return towards(s, w) >= 1;
  if (W.levels.slice(W.levels.indexOf(l) + 1).some((x) => been(s, x) || (x.finale && towards(s, w) >= 1))) return true;
  if (W.secret && first) return secretOpen(s);
  return (ALL_OPEN && w > 0 && !W.secret) || (first && s.worlds.includes(W.id)) || done(i - 1);
}
