/**
 * Rated games: who sat down, what each phone says happened, and when a result counts. No database here: the site gives a `Store`,
 * and the tests give one kept in memory. Only matches from Find a match are rated. Nothing bought, earned or unlocked may ever change
 * a rated game: it is always these twelve men, this board and lib/footballchess/rules.ts.
 *
 * When it counts:
 *   a phone says its own player lost       at once
 *   a phone says its own player won        once the other agrees, or after ten minutes of silence if a real game was played
 *   both say they won                      it does not count
 */
import { legal, newGame, play, type Game, type Side } from "./rules";
import { fresh, settle, type Standing } from "./elo";

export interface Match { id: string; seed: number; /** who sits on each side */ seats: [string | null, string | null]; /** who each phone says won, and when it first said so */ says: [Side | null, Side | null]; saidAt: number | null; moves: number[]; done: boolean; winner: Side | null; before: [number, number] | null; after: [number, number] | null }
export interface Store {
  standing(user: string): Promise<Standing | null>; match(id: string): Promise<Match | null>;
  /** makes the match if it is not there yet */ open(id: string, seed: number): Promise<void>;
  /** sits down if the seat is free */ take(id: string, side: Side, user: string): Promise<void>;
  /** keeps what this phone says, once */ say(id: string, side: Side, winner: Side, moves: number[], now: number): Promise<void>;
  /** rated games these two have finished since then */ met(a: string, b: string, since: number): Promise<number>;
  /** closes the match and writes both numbers in one go; false if either number has changed meanwhile. No winner: it does not count */
  close(m: Match, winner: Side | null, before: [number, number], after: [number, number]): Promise<boolean>;
}
export type Answer =
  | { on: false } | { on: true; signedIn: false }
  | { on: true; signedIn: true; me: Standing; /** the one across the board, once he has sat down too */ him?: { rating: number } | null; /** what this match did to you */ match?: "open" | "waiting" | "counted" | "void" | "friendly"; before?: number; after?: number };
/** what the game is given to talk to the site with. Each answers null when the site cannot be reached */
export interface Desk { mine(): Promise<Answer | null>; sit(id: string, seed: number, side: Side): Promise<Answer | null>; report(id: string, winner: Side, moves: number[]): Promise<Answer | null>; look(id: string): Promise<Answer | null>; signIn(): void }

export const SILENCE = 10 * 60_000, DAY = 86_400_000, /** the same two can play this many rated games a day, so a pair cannot pump a number up */ PAIR = 6, /** a game this short proves nothing by itself */ SHORT = 4;
export const idOf = (code: string, round: number, seed: number) => `${code}-${round}-${seed}`, goodId = (v: unknown): v is string => typeof v === "string" && /^[A-Z]{5}-\d{1,6}-\d{1,10}$/.test(v);
/** who begins, and the line-up, from the number both phones were given */
export const dealOf = (seed: number): { first: Side; deal: number } => ({ first: (seed & 1) as Side, deal: seed % 600 });
/** plays a list of moves by the rules; null if any of them is not allowed */
export function replay(seed: number, moves: number[]): Game | null { const { first, deal } = dealOf(seed), g = newGame(first, deal); for (const m of moves) { if (g.over || !legal(g).includes(m)) return null; play(g, m); } return g; }

const sideOf = (m: Match, user: string): Side | -1 => (m.seats[0] === user ? 0 : m.seats[1] === user ? 1 : -1);
/** undefined: too soon to say. null: it does not count */
export function verdict(m: Match, now: number): Side | null | undefined {
  const [a, b] = m.says; if (a === 1 && b === 0) return null; if (a === 1) return 1; if (b === 0) return 0; if (a === 0 && b === 1) return null;
  const only = a ?? b; if (only === null || m.saidAt === null || now - m.saidAt < SILENCE) return undefined; return m.moves.length >= SHORT ? only : null;
}
export class RatedDesk {
  constructor(private s: Store, private now: () => number = Date.now) {}
  async mine(user: string): Promise<Answer> { return { on: true, signedIn: true, me: (await this.s.standing(user)) ?? fresh() }; }
  async sit(user: string, id: string, seed: number, side: Side): Promise<Answer> {
    if (!goodId(id) || !id.endsWith(`-${seed}`)) return { ...(await this.mine(user)), match: "friendly" } as Answer; await this.s.open(id, seed); let m = await this.s.match(id); if (!m) return { ...(await this.mine(user)), match: "friendly" } as Answer;
    if (sideOf(m, user) < 0) { if (m.seats[side] === null && !m.done) await this.s.take(id, side, user); m = (await this.s.match(id))!; } return this.tell(m, user);
  }
  async report(user: string, id: string, winner: Side, moves: number[]): Promise<Answer> {
    const m = goodId(id) ? await this.s.match(id) : null, me = m ? sideOf(m, user) : -1; if (!m || me < 0) return { ...(await this.mine(user)), match: "friendly" } as Answer;
    const g = replay(m.seed, moves); if (!m.done && m.seats[0] && m.seats[1] && m.says[me as Side] === null) { // somebody who says he won must show a real game, and not one the other man won
      const real = g !== null && !(g.over && (g.score[0] > g.score[1] ? 0 : 1) !== winner); if (real || winner !== me) await this.s.say(id, me as Side, winner, real ? moves : [], this.now());
    }
    return this.look(user, id);
  }
  /** how the match stands; closes it if it can be closed now */
  async look(user: string, id: string): Promise<Answer> {
    for (let i = 0; i < 4; i++) {
      const m = goodId(id) ? await this.s.match(id) : null; if (!m || sideOf(m, user) < 0) return { ...(await this.mine(user)), match: "friendly" } as Answer; let v = m.done ? undefined : verdict(m, this.now()); if (v === undefined) return this.tell(m, user);
      const [a, b] = m.seats as [string, string]; if (v !== null && (await this.s.met(a, b, this.now() - DAY)) >= PAIR) v = null; const x = (await this.s.standing(a)) ?? fresh(), y = (await this.s.standing(b)) ?? fresh(), was: [number, number] = [x.rating, y.rating]; await this.s.close(m, v, was, v === null ? was : settle(x, y, v));
    }
    return { ...(await this.mine(user)), match: "waiting" } as Answer;
  }
  private async tell(m: Match, user: string): Promise<Answer> {
    const me = sideOf(m, user), mine = (await this.s.standing(user)) ?? fresh(); if (me < 0) return { on: true, signedIn: true, me: mine, match: "friendly" }; const [a, b] = m.seats, his = m.seats[(1 - me) as Side];
    if (m.done) return { on: true, signedIn: true, me: mine, ...(m.winner === null ? { him: null, match: "void" as const } : { him: { rating: m.after![(1 - me) as Side] }, match: "counted" as const, before: m.before![me as Side], after: m.after![me as Side] }) };
    if (!his) return { on: true, signedIn: true, me: mine, him: null, match: "open" }; if ((await this.s.met(a!, b!, this.now() - DAY)) >= PAIR) return { on: true, signedIn: true, me: mine, him: null, match: "friendly" };
    return { on: true, signedIn: true, me: mine, him: { rating: ((await this.s.standing(his)) ?? fresh()).rating }, match: m.says[me as Side] === null ? "open" : "waiting" };
  }
}
/** The store the tests use. */
export class Memory implements Store {
  people = new Map<string, Standing>(); matches = new Map<string, Match & { at: number }>(); constructor(private now: () => number = Date.now) {}
  async standing(u: string) { const s = this.people.get(u); return s ? { ...s } : null; } async match(id: string) { const m = this.matches.get(id); return m ? structuredClone(m) : null; }
  async open(id: string, seed: number) { if (!this.matches.has(id)) this.matches.set(id, { id, seed, seats: [null, null], says: [null, null], saidAt: null, moves: [], done: false, winner: null, before: null, after: null, at: 0 }); }
  async take(id: string, side: Side, u: string) { const m = this.matches.get(id)!; if (!m.seats.includes(u)) m.seats[side] ??= u; }
  async say(id: string, side: Side, w: Side, moves: number[], now: number) { const m = this.matches.get(id)!; if (m.says[side] !== null) return; m.says[side] = w; m.saidAt ??= now; if (moves.length > m.moves.length) m.moves = moves.slice(); }
  async met(a: string, b: string, since: number) { return Array.from(this.matches.values()).filter((m) => m.done && m.winner !== null && m.at > since && m.seats.includes(a) && m.seats.includes(b)).length; }
  async close(q: Match, w: Side | null, before: [number, number], after: [number, number]) {
    const m = this.matches.get(q.id)!; if (m.done) return true; const who = m.seats as [string, string]; if (who.some((u, i) => (this.people.get(u) ?? fresh()).rating !== before[i])) return false; m.done = true; m.winner = w; m.at = this.now(); m.before = before; m.after = after;
    if (w !== null) who.forEach((u, i) => { const s = this.people.get(u) ?? fresh(); this.people.set(u, { rating: after[i], games: s.games + 1, won: s.won + (w === i ? 1 : 0) }); }); return true;
  }
}
