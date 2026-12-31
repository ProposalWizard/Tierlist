/** The dugout: managers and players who bend the rules. Words in {} are drawn as small printed chips: p = power, m = multiplier, x = times, c = cash. */
import type { Bend, Card, Kind, MoveId, Read } from "./cards";
export interface Owned { id: string; n: number; paid: number; key: number }
export interface Gain { power?: number; mult?: number; times?: number; cash?: number }
export interface Scene {
  played: readonly Card[]; ids: ReadonlySet<number>; held: readonly Card[]; read: Read; move: MoveId;
  first: boolean; last: boolean; cash: number; seats: number; count: number; deckOff: number; favourite: number; swapped: number; chance: () => number;
}
export interface Manager {
  id: string; name: string; line: string; rarity: 1 | 2 | 3; price: number;
  /** says what the counter stands at, for managers who grow */ tally?: (n: number) => string; start?: number;
  card?: (s: Scene, c: Card, i: number, me: Owned) => Gain | void;
  again?: (s: Scene, c: Card, i: number, me: Owned) => number;
  held?: (s: Scene, c: Card, me: Owned) => Gain | void;
  attack?: (s: Scene, me: Owned) => Gain | void;
  /** before the points are counted; true when he grew */ grow?: (s: Scene, me: Owned) => boolean;
  /** when a match is won */ won?: (me: Owned, left: { attacks: number; swaps: number }) => number;
  onSwap?: (me: Owned, n: number) => void; onRoll?: (me: Owned) => void; onSell?: (me: Owned) => void; onMatch?: (me: Owned) => void;
  hand?: number; attacks?: number; swaps?: number; freeRoll?: boolean; all?: boolean; bend?: Bend; worth?: (me: Owned) => number;
  /** opened between runs */ lock?: { stat: Stat; need: number; say: string };
}
export type Stat = "ties" | "long" | "team" | "style" | "sold" | "goals" | "swaps" | "round" | "rondo";
const each = (k: Kind, g: Gain) => (_: Scene, c: Card) => (c.kind === k ? g : undefined);
const when = (f: (s: Scene) => boolean, g: Gain) => (s: Scene) => (f(s) ? g : undefined);

export const MANAGERS: readonly Manager[] = [
  { id: "gaffer", name: "The Old Gaffer", line: "{m+4}, always", rarity: 1, price: 3, attack: () => ({ mult: 4 }) },
  { id: "metronome", name: "The Metronome", line: "Each {pass}: {m+4}", rarity: 1, price: 5, card: each("pass", { mult: 4 }) },
  { id: "street", name: "Street Kid", line: "Each {dribble}: {p+30}", rarity: 1, price: 5, card: each("dribble", { power: 30 }) },
  { id: "winger", name: "The Old Winger", line: "Each {cross}: {p+15} and {m+3}", rarity: 1, price: 5, card: each("cross", { power: 15, mult: 3 }) },
  { id: "thunder", name: "Thunderboots", line: "Each {shot}: {x1.4}", rarity: 2, price: 7, card: each("shot", { times: 1.4 }) },
  { id: "target", name: "The Target Man", line: "The card after a {cross} plays twice", rarity: 2, price: 6, again: (s, _, i) => (i > 0 && s.played[i - 1].kind === "cross" ? 1 : 0) },
  { id: "poacher", name: "The Poacher", line: "End on a {shot}: {x2}", rarity: 2, price: 7, attack: when((s) => s.played[s.played.length - 1]?.kind === "shot", { times: 2 }) },
  { id: "twins", name: "The Twins", line: "Any one-two inside: {m+8}", rarity: 1, price: 4, attack: when((s) => s.read.pair, { mult: 8 }) },
  { id: "professor", name: "The Professor", line: "Any triangle inside: {x3}", rarity: 2, price: 7, attack: when((s) => s.read.three, { times: 3 }) },
  { id: "driver", name: "The Bus Driver", line: "Five in a row: {x4}", rarity: 2, price: 7, attack: when((s) => s.read.row, { times: 4 }) },
  { id: "stylist", name: "The Stylist", line: "All one action: {x3}", rarity: 2, price: 7, attack: when((s) => s.read.same, { times: 3 }) },
  { id: "veteran", name: "The Veteran", line: "Numbers 1 to 4: {m+5} each", rarity: 1, price: 5, card: (_, c) => (c.num <= 4 ? { mult: 5 } : undefined) },
  { id: "keeper", name: "Keeper Goes Up", line: "Each number 1: {p+60} and {m+6}", rarity: 1, price: 4, card: (_, c) => (c.num === 1 ? { power: 60, mult: 6 } : undefined) },
  { id: "ten", name: "The Playmaker", line: "Each number 10: {x2}", rarity: 2, price: 7, card: (_, c) => (c.num === 10 ? { times: 2 } : undefined) },
  { id: "strikers", name: "Nine and Eleven", line: "Each 9 or 11: {p+15} and {m+3}", rarity: 1, price: 5, card: (_, c) => (c.num === 9 || c.num === 11 ? { power: 15, mult: 3 } : undefined) },
  { id: "obsessed", name: "Mister Superstition", line: "His number tonight, {n}: {x2} each", rarity: 3, price: 8, card: (s, c) => (c.num === s.favourite ? { times: 2 } : undefined) },
  { id: "counter", name: "Counter Attack", line: "Three cards or fewer: {m+20}", rarity: 1, price: 5, attack: when((s) => s.played.length <= 3, { mult: 20 }) },
  { id: "lone", name: "The Lone Wolf", line: "One card only: {x8}", rarity: 2, price: 6, attack: when((s) => s.played.length === 1, { times: 8 }), lock: { stat: "long", need: 12, say: "Play long balls" } },
  { id: "bench", name: "The Quiet Bench", line: "Each card left in hand: {m+2}", rarity: 1, price: 5, held: () => ({ mult: 2 }) },
  { id: "purist", name: "The Purist", line: "No {shot} at all: {x1.75}", rarity: 2, price: 6, attack: when((s) => s.played.every((c) => c.kind !== "shot"), { times: 1.75 }) },
  { id: "showman", name: "The Showman", line: "All four actions: {x2.5}", rarity: 2, price: 7, attack: when((s) => new Set(s.played.map((c) => c.kind)).size === 4, { times: 2.5 }) },
  { id: "starter", name: "The Fast Starter", line: "First attack: {x2}", rarity: 1, price: 6, attack: when((s) => s.first, { times: 2 }) },
  { id: "late", name: "Stoppage Time", line: "Last attack: {x4}", rarity: 2, price: 7, attack: when((s) => s.last, { times: 4 }) },
  { id: "drill", name: "The Drill Sergeant", line: "Every card you play counts, and gets {p+4}", rarity: 1, price: 5, all: true, card: () => ({ power: 4 }) },
  { id: "overlap", name: "The Overlapper", line: "The first card plays twice more", rarity: 1, price: 5, again: (_, __, i) => (i === 0 ? 2 : 0) },
  { id: "schoolboy", name: "The Schoolboy", line: "Numbers 1 to 5 play twice", rarity: 2, price: 6, again: (_, c) => (c.num <= 5 ? 1 : 0) },
  { id: "gambler", name: "The Gambler", line: "{m+0} to {m+24}. Who knows?", rarity: 1, price: 4, attack: (s) => ({ mult: Math.floor(s.chance() * 25) }) },
  { id: "groundsman", name: "The Groundsman", line: "Grows {p+20} with every team move", rarity: 1, price: 5, tally: (n) => `{p+${n}} so far`, start: 20, grow: (s, me) => { if (!s.read.row) return false; me.n += 20; return true; }, attack: (_, me) => ({ power: me.n }) },
  { id: "academy", name: "Academy Coach", line: "Grows {m+1} for every match won", rarity: 1, price: 5, tally: (n) => `{m+${n}} so far`, start: 4, won: (me) => { me.n += 1; return 0; }, attack: (_, me) => ({ mult: me.n }) },
  { id: "butcher", name: "Two-Touch Terry", line: "Grows {m+1} with every one-two or double", rarity: 1, price: 5, tally: (n) => `{m+${n}} so far`, start: 2, grow: (s, me) => { if (s.move !== "onetwo" && s.move !== "double") return false; me.n += 1; return true; }, attack: (_, me) => ({ mult: me.n }) },
  { id: "supersub", name: "The Super Sub", line: "Each card swapped this match: {m+2}", rarity: 2, price: 6, tally: (n) => `{m+${n * 2}} right now`, start: 0, onSwap: (me, n) => { me.n += n; }, onMatch: (me) => { me.n = 0; }, attack: (_, me) => (me.n ? { mult: me.n * 2 } : undefined) },
  { id: "physio", name: "The Physio", line: "Two more swaps in every match", rarity: 1, price: 5, swaps: 2, attack: () => ({ power: 15 }) },
  { id: "kitman", name: "The Kit Man", line: "Hold one more card", rarity: 1, price: 6, hand: 1 },
  { id: "engine", name: "The Engine", line: "One more attack in every match", rarity: 2, price: 7, attacks: 1 },
  { id: "agent", name: "The Agent", line: "{c+4} after every win", rarity: 1, price: 6, won: () => 4 },
  { id: "owner", name: "The Rich Owner", line: "{m+2} for every {c5} you hold", rarity: 1, price: 6, attack: (s) => (s.cash >= 5 ? { mult: 2 * Math.floor(s.cash / 5) } : undefined) },
  { id: "tout", name: "The Ticket Tout", line: "{c+2} for each swap you did not use", rarity: 1, price: 4, won: (_, l) => l.swaps * 2 },
  { id: "chairman", name: "The Chairman", line: "His own price grows {c+3} every win", rarity: 1, price: 4, start: 0, tally: (n) => `Sells for {c${2 + n}}`, won: (me) => { me.n += 3; return 0; }, worth: (me) => me.n, attack: () => ({ mult: 2 }) },
  { id: "scout", name: "The Scout", line: "First look again is free. {m+1} per look", rarity: 1, price: 4, freeRoll: true, start: 0, tally: (n) => `{m+${n}} so far`, onRoll: (me) => { me.n += 1; }, attack: (_, me) => (me.n ? { mult: me.n } : undefined) },
  { id: "fourfour", name: "Four Will Do", line: "Team moves and one-style moves need only 4 cards", rarity: 2, price: 7, bend: { four: true }, lock: { stat: "style", need: 12, say: "Play one-style moves" } },
  { id: "ghost", name: "The Ghost Runner", line: "Team moves may skip numbers", rarity: 2, price: 7, bend: { gap: true }, lock: { stat: "team", need: 12, say: "Play team moves" } },
  { id: "both", name: "Two Good Feet", line: "{pass} = {cross}, and {dribble} = {shot}, for one-style moves", rarity: 2, price: 7, bend: { both: true }, lock: { stat: "swaps", need: 60, say: "Swap cards" } },
  { id: "loner", name: "The Loner", line: "{x1.5}, and {x1} more for each empty seat", rarity: 2, price: 7, attack: (s) => ({ times: 1.5 + Math.max(0, s.seats - s.count) }), lock: { stat: "ties", need: 5, say: "Win big ties" } },
  { id: "tightship", name: "The Tight Ship", line: "{m+3} for every card you have let go", rarity: 2, price: 6, attack: (s) => (s.deckOff > 0 ? { mult: 3 * s.deckOff } : undefined), lock: { stat: "rondo", need: 3, say: "Play rondos" } },
  { id: "door", name: "The Revolving Door", line: "Grows {x0.3} each time you sell someone", rarity: 3, price: 8, start: 10, tally: (n) => `{x${n / 10}} so far`, onSell: (me) => { me.n += 3; }, attack: (_, me) => (me.n > 10 ? { times: me.n / 10 } : undefined), lock: { stat: "sold", need: 8, say: "Sell people" } },
  { id: "copycat", name: "The Assistant", line: "Copies whoever sits to his right", rarity: 3, price: 9, lock: { stat: "goals", need: 120, say: "Score goals" } },
];
export const MANAGER = Object.fromEntries(MANAGERS.map((m) => [m.id, m])) as Record<string, Manager>;
