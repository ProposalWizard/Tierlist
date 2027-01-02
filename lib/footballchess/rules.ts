/**
 * Football Chess: the rules, and nothing else. No picture, no clock, no luck.
 *
 * A board 7 wide and 9 long with a goal, three squares wide, at each end. One ball, always at a man's feet.
 * Each man has his own lines. On your turn you pick one man and one square on his lines:
 *   an empty square   he runs there, and takes the ball along if he has it
 *   a rival           he takes him: that man is off until the next goal, and if he had the ball it is yours
 *   a team-mate       (man on the ball only) he passes, and you go again; two passes a turn at most
 *   the goal          (man on the ball only) he shoots, and it is in
 * Any man in the line stops a run, a pass or a shot. Only the trickster goes over heads.
 * First to two goals. After a goal everybody is back on: the ball to whoever let it in, the first move to the scorers.
 * No goal for eight turns each: both keepers go off. Then, every four turns each, the stoppers, wingers, playmakers and tricksters.
 *
 * A game is its list of moves (small whole numbers), so it can be saved, undone or sent to a friend.
 */
export const W = 7, H = 9, SQ = W * H, GOAL = 100, TO_WIN = 2, PASSES = 2;
/** how far a man runs when he has the ball: one step at a time */
export const RULE = { carry: 1, wait: true };
export type Side = 0 | 1;
export type Kind = 1 | 2 | 3 | 4 | 5 | 6;
export const KEEPER = 1, STOPPER = 2, WINGER = 3, PLAYMAKER = 4, TRICKSTER = 5, STRIKER = 6;
export const NAMES = ["", "Keeper", "Stopper", "Winger", "Playmaker", "Trickster", "Striker"] as const;
/** the goal mouth, in columns */
export const MOUTH = [2, 3, 4];
/** turns (both sides counted) after a kick-off at which a kind of man goes off, keepers first */
export const OFF: [number, Kind][] = [[16, KEEPER], [24, STOPPER], [32, WINGER], [40, PLAYMAKER], [48, TRICKSTER]];

const S: [number, number][] = [[0, 1], [0, -1], [1, 0], [-1, 0]], D: [number, number][] = [[1, 1], [-1, 1], [1, -1], [-1, -1]], L: [number, number][] = [[1, 2], [-1, 2], [1, -2], [-1, -2], [2, 1], [-2, 1], [2, -1], [-2, -1]];
/** his lines, how many squares he runs along them, and how far the ball goes along them (99: until it meets somebody) */
export const LINES: Record<Kind, { dirs: [number, number][]; run: number; kick: number }> = {
  1: { dirs: [...S, ...D], run: 1, kick: 99 }, 2: { dirs: [...S, ...D], run: 1, kick: 99 }, 3: { dirs: S, run: 99, kick: 99 }, 4: { dirs: D, run: 99, kick: 99 }, 5: { dirs: L, run: 1, kick: 1 }, 6: { dirs: [...S, ...D], run: 99, kick: 99 },
};

export const at = (x: number, y: number) => y * W + x, xOf = (s: number) => s % W, yOf = (s: number) => Math.floor(s / W);
export const man = (side: Side, k: Kind) => side * 8 + k, kindOf = (m: number) => (m & 7) as Kind, sideOf = (m: number) => (m >> 3) as Side;
/** a move is one number: from, then to (a square, or 100 + the column of the goal) */
export const move = (from: number, to: number) => from * 128 + to, from = (m: number) => m >> 7, to = (m: number) => m & 127;

/** [man][square]: his lines from there, each a list of squares in order. KICKS go on into the other side's goal; SHOTS are only those that do. */
export const RAYS: number[][][][] = [], KICKS: number[][][][] = [], SHOTS: number[][][][] = [];
export function layLines() {
  for (const side of [0, 1] as Side[]) for (const k of [1, 2, 3, 4, 5, 6] as Kind[]) for (const kick of [false, true]) {
    const all = Array.from({ length: SQ }, (_, s) => LINES[k].dirs.map(([a, b]) => {
      const dx = side ? -a : a, dy = side ? -b : b, ray: number[] = []; let x = xOf(s), y = yOf(s);
      for (let i = 0; i < (kick ? LINES[k].kick : LINES[k].run); i++) { x += dx; y += dy; if (x >= 0 && x < W && y >= 0 && y < H) { ray.push(at(x, y)); continue; } if (kick && y === (side ? -1 : H) && MOUTH.includes(x)) ray.push(GOAL + x); break; }
      return ray;
    }).filter((r) => r.length));
    (kick ? KICKS : RAYS)[man(side, k)] = all; if (kick) SHOTS[man(side, k)] = all.map((rs) => rs.filter((r) => r[r.length - 1] >= GOAL));
  }
}
layLines();

/** Where everybody can stand for a kick-off, seen from below; the other side is the same turned round. And who has the ball. They come round in turn, so no opening can be learnt by heart. Picked from thousands by playing them out: no goal is on at the start, and neither side is better off. */
export const KICKOFFS: { men: [Kind, number, number][]; ball: Kind }[] = [
  { men: [[1, 3, 0], [2, 3, 2], [3, 0, 2], [4, 4, 2], [5, 1, 2], [6, 5, 2]], ball: 4 },
  { men: [[1, 3, 0], [2, 2, 2], [3, 0, 1], [4, 5, 1], [5, 4, 3], [6, 6, 3]], ball: 2 },
  { men: [[1, 3, 0], [2, 2, 2], [3, 1, 3], [4, 5, 3], [5, 0, 1], [6, 6, 3]], ball: 3 },
  { men: [[1, 3, 0], [2, 3, 1], [3, 0, 2], [4, 6, 2], [5, 2, 3], [6, 1, 3]], ball: 6 },
  { men: [[1, 3, 0], [2, 3, 2], [3, 0, 1], [4, 6, 2], [5, 6, 3], [6, 1, 2]], ball: 3 },
  { men: [[1, 3, 0], [2, 3, 1], [3, 2, 3], [4, 3, 3], [5, 6, 1], [6, 5, 2]], ball: 4 },
];

export interface Pos { men: Int8Array; ball: number; turn: Side; /** passes made this turn */ passed: number; /** turns since the kick-off */ clock: number; /** how many kinds of men have gone off */ gone: number }
export interface Game extends Pos { score: [number, number]; first: Side; /** which line-up it began with */ deal: number; /** every move so far, all goals through */ moves: number[]; over: boolean }

/** Everybody back on. `side` moves first; the other side has the ball. */
export function kickOff(p: Pos, side: Side, deal = 0) {
  const { men, ball } = KICKOFFS[deal % KICKOFFS.length]; p.men.fill(0); for (const [k, x, y] of men) { p.men[at(x, y)] = man(0, k); p.men[at(W - 1 - x, H - 1 - y)] = man(1, k); }
  p.turn = side; p.passed = 0; p.clock = 0; p.gone = 0; p.ball = p.men.indexOf(man((1 - side) as Side, ball));
}
export function newGame(first: Side = 0, deal = 0): Game { const g: Game = { men: new Int8Array(SQ), ball: 0, turn: first, passed: 0, clock: 0, gone: 0, score: [0, 0], first, deal, moves: [], over: false }; kickOff(g, first, deal); return g; }

/** every square this man could go to or play to, were it his turn; `ball` = he may play it */
export function targets(p: Pos, s: number): number[] {
  const m = p.men[s], out: number[] = []; if (!m) return out; const side = m >> 3;
  const far = s === p.ball ? RULE.carry : 99;
  for (const ray of RAYS[m][s]) for (let i = 0; i < ray.length && i < far; i++) { const t = ray[i], o = p.men[t]; if (!o || o >> 3 !== side) out.push(t); if (o) break; }
  if (s === p.ball) for (const ray of KICKS[m][s]) for (const t of ray) { if (t >= GOAL) { out.push(t); break; } const o = p.men[t]; if (!o) continue; if (o >> 3 === side && p.passed < PASSES) out.push(t); break; }
  return out;
}
export function legal(p: Pos): number[] { const out: number[] = []; for (let s = 0; s < SQ; s++) if (p.men[s] && p.men[s] >> 3 === p.turn) for (const t of targets(p, s)) out.push(move(s, t)); return out; }

export type What = "run" | "pass" | "take" | "goal";
export const what = (men: Int8Array, m: number): What => (to(m) >= GOAL ? "goal" : !men[to(m)] ? "run" : sideOf(men[to(m)]) === sideOf(men[from(m)]) ? "pass" : "take");

/** Who goes off now, before `turn` plays (0: nobody). They wait until the ball is with the side that has just played, so nobody walks straight up to an empty goal. */
export const goesOff = (p: Pick<Pos, "men" | "ball" | "clock" | "gone">, turn: number): Kind | 0 => (p.gone < OFF.length && p.clock >= OFF[p.gone][0] && (!RULE.wait || p.men[p.ball] >> 3 !== turn) ? OFF[p.gone][1] : 0);
/** Takes a kind of man off, both sides. A ball he had goes to his nearest team-mate. Returns the squares they left. */
export function takeOff(p: Pick<Pos, "men" | "ball" | "gone">, k: Kind): number[] {
  const gone: number[] = []; p.gone++;
  for (let s = 0; s < SQ; s++) { const m = p.men[s]; if (!m || (m & 7) !== k) continue; let near = -1, far = 99;
    for (let t = 0; t < SQ; t++) if (t !== s && p.men[t] && p.men[t] >> 3 === m >> 3) { const d = Math.max(Math.abs((t % W) - (s % W)), Math.abs(yOf(t) - yOf(s))); if (d < far) { far = d; near = t; } }
    if (near < 0) continue; // the last man stays on
    p.men[s] = 0; gone.push(s); if (p.ball === s) p.ball = near; }
  return gone;
}

export interface Happened { what: What; from: number; to: number; man: number; hit: number; /** he had the ball with him, or won it */ ball: boolean; /** squares men left because the clock took them off */ off: number[]; offKind: Kind | 0; score: [number, number]; over: boolean }
/** Plays one move, which must be legal, and says what happened. */
export function play(g: Game, m: number): Happened {
  const f = from(m), t = to(m), w = what(g.men, m), me = g.men[f], hit = w === "goal" ? 0 : g.men[t], out: Happened = { what: w, from: f, to: t, man: me, hit, ball: g.ball === f || g.ball === t, off: [], offKind: 0, score: [g.score[0], g.score[1]], over: false };
  g.moves.push(m);
  if (w === "goal") { g.score[g.turn]++; out.score = [g.score[0], g.score[1]]; if (g.score[g.turn] >= TO_WIN) g.over = out.over = true; else kickOff(g, g.turn, g.deal + g.score[0] + g.score[1]); return out; }
  if (w === "pass") { g.ball = t; g.passed++; return out; }
  g.men[f] = 0; g.men[t] = me; if (g.ball === f) g.ball = t; endTurn(g, out); return out;
}
function endTurn(g: Game, out?: Happened) {
  g.passed = 0; g.clock++; g.turn = (1 - g.turn) as Side; const k = goesOff(g, g.turn); if (k) { const gone = takeOff(g, k); if (out) { out.off = gone; out.offKind = k; } }
  if (g.clock >= 90) { kickOff(g, g.turn, g.deal + g.score[0] + g.score[1]); return; } // nobody can score: start again
  if (!legal(g).length && g.clock < 90) endTurn(g, out); // he cannot move at all: the other side goes on
}
/** The same game again from its moves. A move that is not allowed ends it there. */
export function replay(first: Side, deal: number, moves: number[]): Game { const g = newGame(first, deal); for (const m of moves) { if (g.over || !legal(g).includes(m)) break; play(g, m); } return g; }
export const copy = (g: Game): Game => ({ ...g, men: g.men.slice(), score: [g.score[0], g.score[1]], moves: g.moves.slice() });
