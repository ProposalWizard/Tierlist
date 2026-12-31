/** What the phone remembers: your stars, where you were, and whether you want sound. */
import { dayOf, type Gift, giftDue, giftsOn, type Gifted, type LookId } from "../../lib/toss/gifts";
import { SECRETS } from "../../lib/toss/secrets";
import { paidFor, shell } from "./shell";
import { ALL_OPEN, EVERY_LEVEL, GATE, LEVELS, WORLDS, worldOf } from "../../lib/toss/worlds";
export type Three = [boolean, boolean, boolean];
export interface Save extends Gifted { v: 1; /** the balls you own, and the one you play with */ balls: LookId[]; ball: LookId; /** helps you hold (lib/toss/gifts.ts) */ line: number; magnet: number; /** days skipped while testing */ ahead: number; stars: Record<string, Three>; /** levels whose three dares have been read out */ met: string[]; at: string; muted: boolean; /** the hidden things you have hit (lib/toss/secrets.ts) */ found: string[]; kicks: number; pulled: boolean }
const KEY = "mind-the-window:v1";
const fresh = (): Save => ({ v: 1, stars: {}, met: [], at: "", muted: false, found: [], kicks: 0, pulled: false, balls: ["classic"], ball: "classic", line: 0, magnet: 0, ahead: 0, last: "", taken: 0 });
export const today = (s: Save) => dayOf(new Date(), s.ahead);
export function loadSave(): Save { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Save | null; return s && s.v === 1 ? { ...fresh(), ...s } : fresh(); } catch { return fresh(); } }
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
/** A level opens once the one before it has been done; a world opens with a few stars from the one before. */
export function isOpen(s: Save, i: number): boolean {
  const l = LEVELS[i]; if (!l) return false; const w = worldOf(l); if (!paidFor(w)) return false; if (EVERY_LEVEL || i === 0 || starsOf(s, l.id).some(Boolean) || s.met?.includes(l.id)) return true; /* been there before: it stays open when the order changes */ const first = WORLDS[w].levels[0] === l;
  if (WORLDS[w].secret && first) return ALL_OPEN || nearly(s) >= 1;
  if (ALL_OPEN && w > 0 && !WORLDS[w].secret) return true; return first ? starsIn(s, w - 1) >= GATE : starsOf(s, LEVELS[i - 1].id).some(Boolean);
}
