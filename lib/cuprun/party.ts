/**
 * THE PARTY CUP: two to four people play the same cup with the same cards (no screen, no line).
 *
 * Five rounds. Everybody meets the same side with the same deal and plays every attack; the best total takes the round.
 * The bottom of the table goes out until two are left, and the last round between them decides it.
 * Everything a player does is one short entry in his own list. Anyone who has the lists has the whole cup, and a move the
 * rules do not allow is passed over, so nobody can send in a score he did not play.
 */
import { MANAGER } from "./managers";
import * as R from "./run";
export const TIES = 5, PLAY_S = 100, SHOP_S = 50, SAB = { kick: { name: "Kick a card", line: "He holds one card fewer next match" }, hush: { name: "Gag his man", line: "One of his people says nothing next match" } } as const;
export type Sab = keyof typeof SAB;
export type Act = ["attack", number[]] | ["swap", number[]] | ["buy", number] | ["pack", number] | ["take", number] | ["talk", number[]] | ["skip"] | ["sell", number] | ["seat", number, number] | ["roll"] | ["club"] | ["sab", Sab, number] | ["ready"] | ["auto"] | ["left"];
/** tie, 0 = match or 1 = window, and what was done */
export type Entry = [number, 0 | 1, Act];
export interface Seat { run: R.Run; /** this round's attacks, one after another */ attacks: { score: number; name: string }[]; points: number; rounds: number[]; best: number; done: boolean; out: boolean; outAt: number; left: boolean; used: boolean; /** waiting for him in the next match, and who sent it */ due: { by: number; what: Sab }[]; at: number }
export interface Cup { tie: number; phase: 0 | 1 | 2; seats: Seat[]; winner: number; /** who won each round */ took: number[] }

const spot = (tie: number) => ({ round: tie + 1, match: tie === 0 ? 0 : 2 });
export const scoreOf = (s: Seat) => s.run.m.score;
export const alive = (c: Cup) => c.seats.map((_, i) => i).filter((i) => !c.seats[i].out);
export function newCup(seed: string, n: number): Cup {
  const c: Cup = { tie: 0, phase: 0, winner: -1, took: [], seats: Array.from({ length: n }, () => ({ run: { ...R.newRun(seed, "first", R.POOL_PARTY), party: true }, attacks: [], points: 0, rounds: [], best: 0, done: false, out: false, outAt: -1, left: false, used: false, due: [], at: 0 })) }; c.seats.forEach((s) => kick(c, s)); return c;
}
function kick(c: Cup, s: Seat) { const sab = s.due.length ? { kick: s.due.some((d) => d.what === "kick"), hush: s.due.some((d) => d.what === "hush") } : undefined; s.run = R.kickOff({ ...s.run, ...spot(c.tie), shop: undefined, open: undefined, sab }); s.attacks = []; s.done = false; }
/** Who goes out after this round: one a round, as late as it can be, so the last two play the final. */
const cut = (c: Cup) => { const n = alive(c).length, left = TIES - 1 - (c.tie + 1); return n > 2 && n - 2 > left; };
/** Best total first. A dead heat goes to the bigger single attack, then to the earlier seat. */
export const order = (c: Cup) => alive(c).sort((a, b) => scoreOf(c.seats[b]) - scoreOf(c.seats[a]) || c.seats[b].run.m.best - c.seats[a].run.m.best || a - b);
export const table = (c: Cup) => c.seats.map((_, i) => i).sort((a, b) => (c.winner === b ? 1 : 0) - (c.winner === a ? 1 : 0) || Number(c.seats[a].out) - Number(c.seats[b].out) || c.seats[b].outAt - c.seats[a].outAt || c.seats[b].points - c.seats[a].points || c.seats[b].best - c.seats[a].best || a - b);
function gate(c: Cup) {
  for (let again = true; again; ) {
    again = false; const on = alive(c); if (c.phase === 2) return; if (on.length === 1 && c.seats.length > 1) { c.winner = on[0]; c.phase = 2; return; } if (!on.length || on.some((i) => !c.seats[i].done)) return;
    if (c.phase === 0) {
      const o = order(c); c.took.push(o[0]); o.forEach((i, k) => { const s = c.seats[i]; s.points += o.length - 1 - k; s.rounds[c.tie] = scoreOf(s); s.best = Math.max(s.best, s.run.m.best); });
      if (c.tie === TIES - 1) { c.winner = o[0]; for (const i of o.slice(1)) { c.seats[i].out = true; c.seats[i].outAt = c.tie; } c.phase = 2; return; }
      if (cut(c)) { const last = [...on].sort((a, b) => c.seats[a].points - c.seats[b].points || scoreOf(c.seats[a]) - scoreOf(c.seats[b]) || b - a)[0]; c.seats[last].out = true; c.seats[last].outAt = c.tie; }
      c.phase = 1; for (const i of alive(c)) { const s = c.seats[i], r = structuredClone(s.run); r.pay!.total += 3 + (i === o[0] ? 4 : 0); s.run = R.toShop(r); s.done = false; s.due = []; } again = true;
    } else { c.tie++; c.phase = 0; for (const i of alive(c)) { kick(c, c.seats[i]); c.seats[i].due = []; } }
  }
}
const ints = (v: unknown): v is number[] => Array.isArray(v) && v.length <= 8 && v.every((x) => Number.isInteger(x)), int = (v: unknown): v is number => Number.isInteger(v);
/** What a seat's run becomes after a move, or null when the rules say no. */
function move(s: Seat, a: Act): R.Run | null {
  const r = s.run; switch (a[0]) {
    case "attack": { if (!ints(a[1])) return null; const t = R.attack(r, a[1]); if (!t) return null; s.attacks = [...s.attacks, { score: t.tally.score, name: t.tally.read.name }]; return t.run; }
    case "swap": return ints(a[1]) ? R.swap(r, a[1]) : null; case "buy": return int(a[1]) ? R.buy(r, a[1]) : null; case "pack": return int(a[1]) ? R.buyPack(r, a[1]) : null; case "take": return int(a[1]) ? R.take(r, a[1] < 0 ? undefined : a[1]) : null;
    case "talk": return ints(a[1]) ? R.talk(r, a[1]) : null; case "skip": return R.skipTalk(r); case "sell": return R.sell(r, a[1]); case "seat": return int(a[1]) && int(a[2]) && r.managers.some((o) => o.key === a[1]) ? R.seat(r, a[1], a[2]) : null; case "roll": return R.lookAgain(r); case "club": return R.upgrade(r); default: return null;
  }
}
/** Takes one entry from a seat. Gives back the same cup when it is not allowed; `wait` says it is for later. */
export function apply(from: Cup, seat: number, e: Entry): { cup: Cup; wait: boolean } {
  const no = { cup: from, wait: false }, s0 = from.seats[seat]; if (!s0 || !Array.isArray(e) || !Array.isArray(e[2])) return no; const [tie, phase, a] = e; if (!int(tie) || (phase !== 0 && phase !== 1)) return no;
  if (a[0] !== "left") { if (from.phase === 2 || s0.out || tie < from.tie || (tie === from.tie && phase < from.phase)) return no; if (tie > from.tie || phase > from.phase) return { cup: from, wait: true }; }
  const c: Cup = { ...from, took: [...from.took], seats: from.seats.map((s) => ({ ...s, rounds: [...s.rounds], due: [...s.due] })) }, s = c.seats[seat];
  if (a[0] === "left") { if (s.out || c.phase === 2) return no; s.out = s.left = true; s.outAt = c.tie; gate(c); return { cup: c, wait: false }; }
  if (s.done) return no;
  if (a[0] === "auto") { if (phase === 0 && s.run.phase === "match") { const r = structuredClone(s.run); r.pay = { prize: 3, attacks: 0, interest: Math.min(5, Math.floor(r.cash / 5)), people: [], total: 3 }; r.phase = "won"; r.sab = undefined; r.managers = r.managers.filter((o) => MANAGER[o.id]); s.run = r; } s.done = true; gate(c); return { cup: c, wait: false }; }
  if (phase === 1 && a[0] === "ready") { s.done = true; gate(c); return { cup: c, wait: false }; }
  if (phase === 1 && a[0] === "sab") { const t = c.seats[a[2]]; if (s.used || !(a[1] in SAB) || !t || t === s || t.out || t.due.length) return no; s.used = true; t.due = [{ by: seat, what: a[1] }]; return { cup: c, wait: false }; }
  const r = move(s, a); if (!r || (phase === 0) !== (a[0] === "attack" || a[0] === "swap" || (a[0] === "seat" && s.run.phase === "match"))) return no;
  s.run = r; if (phase === 0 && r.phase === "won") { s.done = true; gate(c); } return { cup: c, wait: false };
}

/** Everybody's lists and the cup they make. The host's copy is the one that counts; yours may run a move or two ahead for yourself. */
export class Book {
  lists: Entry[][]; cup: Cup; private at: number[];
  constructor(readonly seed: string, readonly n: number) { this.lists = Array.from({ length: n }, () => []); this.cup = newCup(seed, n); this.at = this.lists.map(() => 0); }
  /** Takes the entry when it is the next one of that seat. */
  add(seat: number, i: number, e: Entry): boolean { const l = this.lists[seat]; if (!l || i !== l.length || l.length > 400) return false; l.push(e); this.run(); return true; }
  private run() { for (let moved = true; moved; ) { moved = false; for (let s = 0; s < this.n; s++) while (this.at[s] < this.lists[s].length) { const { cup, wait } = apply(this.cup, s, this.lists[s][this.at[s]]); if (wait) break; this.cup = cup; this.at[s]++; moved = true; } } }
  /** From the lists again, with one of them cut short: the host saw it another way. */
  redo(seat: number, keep: Entry[]) { this.lists[seat] = keep; this.cup = newCup(this.seed, this.n); this.at = this.lists.map(() => 0); this.run(); }
}
