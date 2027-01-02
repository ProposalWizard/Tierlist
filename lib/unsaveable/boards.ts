/**
 * UNSAVEABLE: "Play on". Nine divisions of boards, each harder than the last.
 *
 * public/unsaveable/ladder.txt (tools/unsaveable/ladder.mts) lists them in
 * order. Most are six questions, like a daily match. The classics are our own
 * tic-tac-toe boards, with their own wording and, square by square, everybody
 * who counts (classics.json, tools/unsaveable/classics.py).
 */
import { addCondition, type Player } from "./data";
import { newGame, type Fixed, type Game } from "./game";
import type { Keeper } from "./grids";
import type { Save } from "./save";

const keeper = (id: string, name: string, knows: number): Keeper => ({ id, name, knows });
const PUB = keeper("pub", "Pub keeper", 1), PRO = keeper("pro", "Pro keeper", 2), TOP = keeper("top", "Top keeper", 3), BEST = keeper("best", "World's best", 4);
export const DIVISIONS: { name: string; keeper: Keeper }[] = [
  { name: "Sunday League", keeper: PUB }, { name: "Non-League", keeper: PUB }, { name: "League Two", keeper: PRO },
  { name: "League One", keeper: PRO }, { name: "Championship", keeper: PRO }, { name: "Premier League", keeper: TOP },
  { name: "Champions League", keeper: TOP }, { name: "World class", keeper: BEST }, { name: "Golden Ball", keeper: BEST },
];

export interface Board { id: string; div: number; /** its place in the division, from 1 */ at: number; grid: string[]; fixed: Fixed[] | null }
interface Classics { heads: [string, string, string, string][]; boards: { title: string; grid: string[]; sq: Fixed[] }[] }

export function parseLadder(text: string, classics: Classics): Board[] {
  for (const h of classics.heads) addCondition(...h);
  const seen = DIVISIONS.map(() => 0);
  return text.trim().split("\n").map((line) => {
    const [d, ...rest] = line.split(" "), div = Number(d), c = rest[0][0] === "*" ? classics.boards[Number(rest[0].slice(1))] : null;
    return { id: c ? `ttt-${c.title.replace(/\W+/g, "-").toLowerCase()}` : rest.join("."), div, at: ++seen[div], grid: c ? c.grid : rest, fixed: c ? c.sq : null };
  });
}
export const boardGame = (players: Player[], b: Board): Game => newGame(players, b.grid, DIVISIONS[b.div].keeper, null, { ladder: true, fixed: b.fixed });

/** Win the match for one star, seven goals for two, all nine for three. */
export const STARS = [5, 7, 9];
export const starsFor = (goals: number) => STARS.filter((n) => goals >= n).length;
export const starsOf = (s: Save, b: Board) => s.ladder[b.id]?.[0] ?? 0;
/** Two in five of a division's stars open the next one. The game shows a bar, never the number. */
const OPENS = 0.4;
export function division(boards: Board[], s: Save, div: number) {
  const mine = boards.filter((b) => b.div === div), stars = mine.reduce((n, b) => n + starsOf(s, b), 0);
  return { boards: mine, stars, most: mine.length * 3, part: Math.min(1, stars / Math.ceil(mine.length * 3 * OPENS)) };
}
/** Division 0 is always open. The rest open in order. */
export function topDivision(boards: Board[], s: Save): number {
  let d = 0;
  while (d + 1 < DIVISIONS.length && division(boards, s, d).part >= 1) d++;
  return d;
}
/** Three boards ahead are open, so one hard board never stops you. */
export function openBoards(boards: Board[], s: Save, div: number): Set<string> {
  const { boards: mine } = division(boards, s, div), out = new Set<string>();
  if (div > topDivision(boards, s)) return out;
  let ahead = 0;
  for (const b of mine) if (starsOf(s, b) || ahead++ < 3) out.add(b.id);
  return out;
}
/** The board to play now: the first one not won yet, from here on, then anywhere. */
export function nextBoard(boards: Board[], s: Save, after?: Board): Board | null {
  const top = topDivision(boards, s), open = (b: Board) => b.div <= top && !starsOf(s, b) && b.id !== after?.id;
  const from = after ? boards.indexOf(after) + 1 : 0, ready = (b: Board) => open(b) && openBoards(boards, s, b.div).has(b.id);
  if (after && after.div < top) { const up = boards.find((b) => b.div === top && ready(b)); if (up) return up; }
  return boards.slice(from).find(ready) ?? boards.find((b) => b.div === top && ready(b)) ?? boards.find(ready) ?? null;
}
