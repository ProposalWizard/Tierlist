/** The dugout: managers and players who bend the rules. Words in {} are drawn as small printed chips: p = power, m = multiplier, x = times, c = cash. */
import type { Bend, Card, Kind, MoveId, Read } from "./cards";
import type { Run } from "./run";
/** A rare finish on a card: it scores as well, whoever he is. */
export type Fin = "foil" | "gold" | "signed" | "free";
export const FINS: Record<Fin, { name: string; line: string; price: number; gain?: Gain; odds: number }> = {
  foil: { name: "Foil", line: "{p+50} on top", price: 2, gain: { power: 50 }, odds: 45 }, gold: { name: "Gold", line: "{m+10} on top", price: 3, gain: { mult: 10 }, odds: 30 },
  signed: { name: "Signed", line: "{x1.5} on top", price: 5, gain: { times: 1.5 }, odds: 15 }, free: { name: "Free agent", line: "Needs no seat", price: 5, odds: 10 },
};
export interface Owned { id: string; n: number; paid: number; key: number; fin?: Fin }
export interface Gain { power?: number; mult?: number; times?: number; cash?: number; /** the man who made this happen */ from?: number }
/** What people hand each other. One man gives it, another lives off it: that is a link. */
export type Tie = "again" | "low" | "shot" | "same" | "row" | "cash" | "hand" | "swap" | "value" | "sale" | "gone" | "new" | "special" | "sets";
/** What just happened in an attack, for people who act after it. */
export interface Done { ids: readonly number[]; read: Read; first: boolean; last: boolean; goals: number; score: number }
export interface Scene {
  played: readonly Card[]; ids: ReadonlySet<number>; held: readonly Card[]; read: Read; move: MoveId;
  first: boolean; last: boolean; cash: number; seats: number; count: number; deckOff: number; favourite: number; swapped: number; chance: () => number;
  /** everybody in the dugout */ own: readonly Owned[]; /** what the others would sell for */ value: number; /** cards with something special in the whole deck */ special: number; /** how often this move has been played before */ before: number;
}
export interface Manager {
  id: string; name: string; line: string; rarity: 1 | 2 | 3; price: number;
  /** says what the counter stands at, for managers who grow */ tally?: (n: number) => string; start?: number;
  card?: (s: Scene, c: Card, i: number, me: Owned) => Gain | void;
  again?: (s: Scene, c: Card, i: number, me: Owned) => number;
  held?: (s: Scene, c: Card, me: Owned) => Gain | void;
  attack?: (s: Scene, me: Owned) => Gain | Gain[] | void;
  /** cards left in hand work this many times more */ heldAgain?: number;
  /** after the attack: may change the run; says in a word what he did */ after?: (r: Run, me: Owned, d: Done) => string | void;
  /** at kick-off */ kick?: (r: Run, me: Owned) => void;
  onSpend?: (me: Owned, n: number) => void; onNew?: (me: Owned) => void; onGone?: (me: Owned, n: number) => void;
  /** a big side's trick does nothing */ calm?: boolean; /** sold in a big tie, he ends the trick */ streak?: boolean; /** half the goals are enough, once */ saves?: boolean;
  gives?: readonly Tie[]; wants?: readonly Tie[]; /** what stands on his card when his line has no number */ tag?: string;
  /** before the points are counted; true when he grew */ grow?: (s: Scene, me: Owned) => boolean;
  /** when a match is won */ won?: (me: Owned, left: { attacks: number; swaps: number; interest: number }) => number;
  onSwap?: (me: Owned, n: number) => void; onRoll?: (me: Owned) => void; onSell?: (me: Owned) => void; onMatch?: (me: Owned) => void;
  hand?: number; attacks?: number; swaps?: number; freeRoll?: boolean; all?: boolean; bend?: Bend; worth?: (me: Owned) => number;
  /** opened between runs */ lock?: { stat: Stat; need: number; say: string };
}
export type Stat = "ties" | "long" | "team" | "style" | "sold" | "goals" | "swaps" | "round" | "rondo";
const each = (k: Kind, g: Gain) => (_: Scene, c: Card) => (c.kind === k ? g : undefined);
const when = (f: (s: Scene) => boolean, g: Gain) => (s: Scene) => (f(s) ? g : undefined);

export const MANAGERS: readonly Manager[] = [
  { id: "gaffer", name: "The Old Gaffer", line: "{m+4}, always", rarity: 1, price: 3, attack: () => ({ mult: 4 }) },
  { id: "metronome", name: "The Metronome", line: "Each {pass}: {m+4}", wants: ["again"], rarity: 1, price: 5, card: each("pass", { mult: 4 }) },
  { id: "street", name: "Street Kid", line: "Each {dribble}: {p+30}", wants: ["again"], rarity: 1, price: 5, card: each("dribble", { power: 30 }) },
  { id: "winger", name: "The Old Winger", line: "Each {cross}: {p+15} and {m+3}", wants: ["again"], rarity: 1, price: 5, card: each("cross", { power: 15, mult: 3 }) },
  { id: "thunder", name: "Thunderboots", line: "Each {shot}: {x1.4}", wants: ["again", "shot"], rarity: 2, price: 7, card: each("shot", { times: 1.4 }) },
  { id: "target", name: "The Target Man", line: "The card after a {cross} plays twice", gives: ["again"], tag: "Again", rarity: 2, price: 6, again: (s, _, i) => (i > 0 && s.played[i - 1].kind === "cross" ? 1 : 0) },
  { id: "poacher", name: "The Poacher", line: "End on a {shot}: {x2}", wants: ["shot"], rarity: 2, price: 7, attack: when((s) => s.played[s.played.length - 1]?.kind === "shot", { times: 2 }) },
  { id: "twins", name: "The Twins", line: "Any one-two inside: {m+8}", wants: ["sets"], rarity: 1, price: 4, attack: when((s) => s.read.pair, { mult: 8 }) },
  { id: "professor", name: "The Professor", line: "Any triangle inside: {x3}", wants: ["sets"], rarity: 2, price: 7, attack: when((s) => s.read.three, { times: 3 }) },
  { id: "driver", name: "The Bus Driver", line: "Five in a row: {x4}", wants: ["row"], rarity: 2, price: 7, attack: when((s) => s.read.row, { times: 4 }) },
  { id: "stylist", name: "The Stylist", line: "All one action: {x3}", wants: ["same"], rarity: 2, price: 7, attack: when((s) => s.read.same, { times: 3 }) },
  { id: "veteran", name: "The Veteran", line: "Numbers 1 to 4: {m+5} each", wants: ["low", "again"], rarity: 1, price: 5, card: (_, c) => (c.num <= 4 ? { mult: 5 } : undefined) },
  { id: "keeper", name: "Keeper Goes Up", line: "Each number 1: {p+60} and {m+6}", wants: ["low"], rarity: 1, price: 4, card: (_, c) => (c.num === 1 ? { power: 60, mult: 6 } : undefined) },
  { id: "ten", name: "The Playmaker", line: "Each number 10: {x2}", wants: ["again"], rarity: 2, price: 7, card: (_, c) => (c.num === 10 ? { times: 2 } : undefined) },
  { id: "strikers", name: "Nine and Eleven", line: "Each 9 or 11: {p+15} and {m+3}", wants: ["again"], rarity: 1, price: 5, card: (_, c) => (c.num === 9 || c.num === 11 ? { power: 15, mult: 3 } : undefined) },
  { id: "obsessed", name: "Mister Superstition", line: "His number tonight, {n}: {x2} each", wants: ["again"], rarity: 3, price: 8, card: (s, c) => (c.num === s.favourite ? { times: 2 } : undefined) },
  { id: "counter", name: "Counter Attack", line: "Three cards or fewer: {m+20}", rarity: 1, price: 5, attack: when((s) => s.played.length <= 3, { mult: 20 }) },
  { id: "lone", name: "The Lone Wolf", line: "One card only: {x8}", rarity: 2, price: 6, attack: when((s) => s.played.length === 1, { times: 8 }), lock: { stat: "long", need: 12, say: "Play long balls" } },
  { id: "bench", name: "The Quiet Bench", line: "Each card left in hand: {m+2}", wants: ["hand"], rarity: 1, price: 5, held: () => ({ mult: 2 }) },
  { id: "purist", name: "The Purist", line: "No {shot} at all: {x1.75}", rarity: 2, price: 6, attack: when((s) => s.played.every((c) => c.kind !== "shot"), { times: 1.75 }) },
  { id: "showman", name: "The Showman", line: "All four actions: {x2.5}", rarity: 2, price: 7, attack: when((s) => new Set(s.played.map((c) => c.kind)).size === 4, { times: 2.5 }) },
  { id: "starter", name: "The Fast Starter", line: "First attack: {x2}", rarity: 1, price: 6, attack: when((s) => s.first, { times: 2 }) },
  { id: "late", name: "Stoppage Time", line: "Last attack: {x4}", rarity: 2, price: 7, attack: when((s) => s.last, { times: 4 }) },
  { id: "drill", name: "The Drill Sergeant", line: "Every card you play counts, and gets {p+4}", rarity: 1, price: 5, all: true, card: () => ({ power: 4 }) },
  { id: "overlap", name: "The Overlapper", line: "The first card plays twice more", gives: ["again"], tag: "Again", rarity: 1, price: 5, again: (_, __, i) => (i === 0 ? 2 : 0) },
  { id: "schoolboy", name: "The Schoolboy", line: "Numbers 1 to 5 play twice", gives: ["low"], tag: "Again", rarity: 2, price: 6, again: (_, c) => (c.num <= 5 ? 1 : 0) },
  { id: "gambler", name: "The Gambler", line: "{m+0} to {m+24}. Who knows?", rarity: 1, price: 4, attack: (s) => ({ mult: Math.floor(s.chance() * 25) }) },
  { id: "groundsman", name: "The Groundsman", line: "Grows {p+20} with every team move", wants: ["row"], rarity: 1, price: 5, tally: (n) => `{p+${n}} so far`, start: 20, grow: (s, me) => { if (!s.read.row) return false; me.n += 20; return true; }, attack: (_, me) => ({ power: me.n }) },
  { id: "academy", name: "Academy Coach", line: "Grows {m+1} for every match won", rarity: 1, price: 5, tally: (n) => `{m+${n}} so far`, start: 4, won: (me) => { me.n += 1; return 0; }, attack: (_, me) => ({ mult: me.n }) },
  { id: "butcher", name: "Two-Touch Terry", line: "Grows {m+1} with every one-two or double", rarity: 1, price: 5, tally: (n) => `{m+${n}} so far`, start: 2, grow: (s, me) => { if (s.move !== "onetwo" && s.move !== "double") return false; me.n += 1; return true; }, attack: (_, me) => ({ mult: me.n }) },
  { id: "supersub", name: "The Super Sub", line: "Each card swapped this match: {m+2}", wants: ["swap"], rarity: 2, price: 6, tally: (n) => `{m+${n * 2}} right now`, start: 0, onSwap: (me, n) => { me.n += n; }, onMatch: (me) => { me.n = 0; }, attack: (_, me) => (me.n ? { mult: me.n * 2 } : undefined) },
  { id: "physio", name: "The Physio", line: "Two more swaps in every match", gives: ["swap"], tag: "+2 swaps", rarity: 1, price: 5, swaps: 2, attack: () => ({ power: 15 }) },
  { id: "kitman", name: "The Kit Man", line: "Hold one more card", gives: ["hand"], tag: "+1 card", rarity: 1, price: 6, hand: 1 },
  { id: "engine", name: "The Engine", line: "One more attack in every match", tag: "+1 go", rarity: 2, price: 7, attacks: 1 },
  { id: "agent", name: "The Agent", line: "{c+4} after every win", gives: ["cash"], rarity: 1, price: 6, won: () => 4 },
  { id: "owner", name: "The Rich Owner", line: "{m+2} for every {c5} you hold", wants: ["cash"], rarity: 1, price: 6, attack: (s) => (s.cash >= 5 ? { mult: 2 * Math.floor(s.cash / 5) } : undefined) },
  { id: "tout", name: "The Ticket Tout", line: "{c+2} for each swap you did not use", gives: ["cash"], wants: ["swap"], rarity: 1, price: 4, won: (_, l) => l.swaps * 2 },
  { id: "chairman", name: "The Chairman", line: "His own price grows {c+3} every win", gives: ["value"], rarity: 1, price: 4, start: 0, tally: (n) => `Sells for {c${2 + n}}`, won: (me) => { me.n += 3; return 0; }, worth: (me) => me.n, attack: () => ({ mult: 2 }) },
  { id: "scout", name: "The Scout", line: "First look again is free. {m+1} per look", rarity: 1, price: 4, freeRoll: true, start: 0, tally: (n) => `{m+${n}} so far`, onRoll: (me) => { me.n += 1; }, attack: (_, me) => (me.n ? { mult: me.n } : undefined) },
  { id: "fourfour", name: "Four Will Do", line: "Team moves and one-style moves need only 4 cards", gives: ["same", "row"], tag: "Only 4", rarity: 2, price: 7, bend: { four: true }, lock: { stat: "style", need: 12, say: "Play one-style moves" } },
  { id: "ghost", name: "The Ghost Runner", line: "Team moves may skip numbers", gives: ["row"], tag: "Gaps", rarity: 2, price: 7, bend: { gap: true }, lock: { stat: "team", need: 12, say: "Play team moves" } },
  { id: "both", name: "Two Good Feet", line: "{pass} = {cross}, and {dribble} = {shot}, for one-style moves", gives: ["same"], tag: "Two feet", rarity: 2, price: 7, bend: { both: true }, lock: { stat: "swaps", need: 60, say: "Swap cards" } },
  { id: "loner", name: "The Loner", line: "{x1.5}, and {x1} more for each empty seat", rarity: 2, price: 7, attack: (s) => ({ times: 1.5 + Math.max(0, s.seats - s.count) }), lock: { stat: "ties", need: 5, say: "Win big ties" } },
  { id: "tightship", name: "The Tight Ship", line: "{m+3} for every card you have let go", wants: ["gone"], rarity: 2, price: 6, attack: (s) => (s.deckOff > 0 ? { mult: 3 * s.deckOff } : undefined), lock: { stat: "rondo", need: 3, say: "Play rondos" } },
  { id: "door", name: "The Revolving Door", line: "Grows {x0.3} each time you sell someone", wants: ["sale"], rarity: 3, price: 8, start: 10, tally: (n) => `{x${n / 10}} so far`, onSell: (me) => { me.n += 3; }, attack: (_, me) => (me.n > 10 ? { times: me.n / 10 } : undefined), lock: { stat: "sold", need: 8, say: "Sell people" } },
  { id: "copycat", name: "The Assistant", line: "Copies whoever sits to his right", tag: "Copy", rarity: 3, price: 9, lock: { stat: "goals", need: 120, say: "Score goals" } },
  /* ---------- people made to work together ---------- */
  { id: "wonderkid", name: "The Wonderkid", line: "Grows {x0.2} for every match won", rarity: 2, price: 7, start: 10, tally: (n) => `{x${n / 10}} so far`, won: (me) => { me.n += 2; return 0; }, attack: (_, me) => (me.n > 10 ? { times: me.n / 10 } : undefined) },
  { id: "songbook", name: "The Song Leader", line: "Grows {p+2} with every card that plays", wants: ["again"], rarity: 1, price: 5, start: 0, tally: (n) => `{p+${n}} so far`, card: (_, __, ___, me) => { me.n += 2; }, attack: (_, me) => ({ power: me.n }) },
  { id: "mascot", name: "The Mascot", line: "Grows {m+3} with every goal attack. No goal: back to nothing", rarity: 2, price: 6, start: 0, tally: (n) => `{m+${n}} so far`, attack: (_, me) => (me.n ? { mult: me.n } : undefined), after: (_, me, d) => { me.n = d.goals ? me.n + 3 : 0; return d.goals ? "Grows" : "Gone"; } },
  { id: "collector", name: "The Sticker Boy", line: "Grows {x0.25} for every new card in your deck", wants: ["new"], rarity: 3, price: 8, start: 100, tally: (n) => `{x${n / 100}} so far`, onNew: (me) => { me.n += 25; }, attack: (_, me) => (me.n > 100 ? { times: me.n / 100 } : undefined) },
  { id: "cobbler", name: "The Boot Mender", line: "{x0.2} more for every special card in your deck", wants: ["special"], rarity: 2, price: 7, attack: (s) => (s.special ? { times: 1 + s.special * 0.2 } : undefined) },
  { id: "pies", name: "The Pie Seller", line: "{m+24}. He sells two after every attack", rarity: 1, price: 4, start: 24, tally: (n) => `{m+${n}} left`, attack: (_, me) => (me.n > 0 ? { mult: me.n } : undefined), after: (_, me) => { me.n = Math.max(0, me.n - 2); } },
  { id: "mirror", name: "The Understudy", line: "Copies whoever sits first", tag: "Copy", rarity: 3, price: 9, lock: { stat: "goals", need: 300, say: "Score goals" } },
  { id: "referee", name: "The Friendly Ref", line: "Big sides may not use their tricks", tag: "No tricks", calm: true, rarity: 3, price: 9, lock: { stat: "ties", need: 12, say: "Win big ties" } },
  { id: "superfan", name: "The Superfan", line: "Hold two more cards. One attack fewer", tag: "+2 cards", gives: ["hand"], hand: 2, attacks: -1, rarity: 1, price: 5 },
  { id: "lawyer", name: "The Lawyer", line: "Beaten with half the goals? You go through. He leaves", tag: "Saves you", saves: true, rarity: 2, price: 5 },
  { id: "shootcoach", name: "The Striker Coach", line: "Your first card turns into a {shot} for good", tag: "To shots", gives: ["shot", "same"], rarity: 2, price: 6, after: (r, _, d) => { const c = r.deck.find((x) => x.id === d.ids[0]); if (!c || c.kind === "shot") return; c.kind = "shot"; return "A shot now!"; } },
  { id: "doctor", name: "Doctor Double", line: "Start a match with one card only: you get his twin", tag: "Twins", gives: ["new", "sets"], rarity: 3, price: 8, after: (r, _, d) => { const c = r.deck.find((x) => x.id === d.ids[0]); if (!d.first || d.ids.length !== 1 || !c) return; r.deck.push({ ...c, id: r.nextId++ }); return "new"; }, lock: { stat: "long", need: 25, say: "Play long balls" } },
  { id: "goldman", name: "The Gold Painter", line: "Any triangle inside: the last card gets gold boots for good", tag: "Gold boots", gives: ["special"], wants: ["sets"], rarity: 3, price: 8, after: (r, _, d) => { const c = r.deck.find((x) => x.id === d.ids[d.ids.length - 1]); if (!d.read.three || !c || c.extra === "gold") return; c.extra = "gold"; return "Gold boots!"; } },
  { id: "rita", name: "Ruthless Ron", line: "Start a match with one card only: he leaves for good, {c+4}", gives: ["gone", "cash"], rarity: 2, price: 6, after: (r, _, d) => { if (!d.first || d.ids.length !== 1 || r.deck.length < 12) return; r.deck = r.deck.filter((x) => x.id !== d.ids[0]); r.cash += 4; return "gone"; } },
  { id: "banker", name: "The Bookkeeper", line: "Interest pays twice", tag: "Interest", gives: ["cash"], wants: ["cash"], rarity: 2, price: 6, won: (_, l) => l.interest },
  { id: "bookie", name: "The Bookie", line: "Any triangle inside: {c+3}", gives: ["cash"], wants: ["sets"], rarity: 1, price: 5, attack: when((s) => s.read.three, { cash: 3 }) },
  { id: "seven", name: "Lucky Seven", line: "Each number 7: {c+1} and {m+7}", gives: ["cash"], wants: ["again"], rarity: 1, price: 5, card: (_, c) => (c.num === 7 ? { mult: 7, cash: 1 } : undefined) },
  { id: "mogul", name: "The Mogul", line: "Grows {x0.1} for every {c5} you spend", wants: ["cash"], rarity: 3, price: 8, start: 0, tally: (n) => `{x${+(1 + Math.floor(n / 5) * 0.1).toFixed(1)}} so far`, onSpend: (me, n) => { me.n += n; }, attack: (_, me) => (me.n >= 5 ? { times: 1 + Math.floor(me.n / 5) * 0.1 } : undefined), lock: { stat: "sold", need: 15, say: "Sell people" } },
  { id: "taxman", name: "The Tax Man", line: "{p+3} for every {c1} you hold", wants: ["cash"], rarity: 1, price: 5, attack: (s) => (s.cash ? { power: 3 * s.cash } : undefined) },
  { id: "auction", name: "The Auctioneer", line: "{m+1} for every {c1} the others would sell for", wants: ["value"], rarity: 1, price: 5, attack: (s) => (s.value ? { mult: s.value } : undefined) },
  { id: "hatchet", name: "The Hatchet Man", line: "At kick-off he sacks the man to his right. Twice his price as {m+}", tag: "Sacks", gives: ["sale"], wants: ["value"], rarity: 2, price: 6, start: 0, tally: (n) => `{m+${n}} so far`, attack: (_, me) => (me.n ? { mult: me.n } : undefined) },
  { id: "streaker", name: "The Streaker", line: "Sell him in a big tie: their trick is off", tag: "Sell me", streak: true, rarity: 1, price: 4, attack: () => ({ mult: 3 }) },
  { id: "binman", name: "The Bin Man", line: "Grows {x0.3} for every card that leaves for good", wants: ["gone"], rarity: 3, price: 8, start: 10, tally: (n) => `{x${n / 10}} so far`, onGone: (me, n) => { me.n += 3 * n; }, attack: (_, me) => (me.n > 10 ? { times: me.n / 10 } : undefined), lock: { stat: "swaps", need: 150, say: "Swap cards" } },
  { id: "skipper", name: "The Skipper", line: "{x1.4} for every other rare person here", rarity: 3, price: 8, attack: (s, me) => s.own.filter((o) => o.key !== me.key && MANAGER[o.id].rarity > 1).map((o) => ({ times: 1.4, from: o.key })), lock: { stat: "ties", need: 9, say: "Win big ties" } },
  { id: "choir", name: "The Choir", line: "{m+3} for everyone in the dugout", rarity: 1, price: 5, attack: (s) => ({ mult: 3 * s.own.length }) },
  { id: "replay", name: "The Replay Man", line: "Last attack: every card plays again", tag: "Again", gives: ["again"], rarity: 2, price: 6, again: (s) => (s.last ? 1 : 0) },
  { id: "coats", name: "The Cloakroom Man", line: "Each {shot} left in hand: {x1.3}", wants: ["hand", "shot"], rarity: 3, price: 8, held: (_, c) => (c.kind === "shot" ? { times: 1.3 } : undefined) },
  { id: "subsclub", name: "The Subs' Club", line: "Cards left in hand work twice", tag: "Twice", gives: ["hand"], heldAgain: 1, rarity: 2, price: 6 },
  { id: "odd", name: "Odd Bob", line: "Odd numbers: {p+20} each", wants: ["again"], rarity: 1, price: 4, card: (_, c) => (c.num % 2 ? { power: 20 } : undefined) },
  { id: "even", name: "Even Stevie", line: "Even numbers: {m+4} each", wants: ["again"], rarity: 1, price: 4, card: (_, c) => (c.num % 2 ? undefined : { mult: 4 }) },
  { id: "analyst", name: "The Analyst", line: "Every third attack trains its move for good", rarity: 2, price: 7, start: 0, tag: "Trains", after: (r, me, d) => { me.n++; if (me.n % 3) return; r.levels[d.read.move] = (r.levels[d.read.move] ?? 1) + 1; return "Trained!"; } },
  { id: "memory", name: "The Old Rivals", line: "{m+1} for every time you have played this move", rarity: 1, price: 5, attack: (s) => (s.before ? { mult: s.before } : undefined) },
];
export const MANAGER = Object.fromEntries(MANAGERS.map((m) => [m.id, m])) as Record<string, Manager>;

/** Who feeds whom: the first lives of the second, by key. A copy is fed by the man he copies. */
export function linksOf(own: readonly Owned[]): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = []; own.forEach((b, i) => { const B = MANAGER[b.id], t = model(own, i); if (t >= 0 && t !== i) out.push({ from: own[t].key, to: b.key }); own.forEach((a) => { if (a.key !== b.key && feeds(a.id, b.id)) out.push({ from: a.key, to: b.key }); }); void B; }); return out;
}
/** Would the first help the second? */
export const feeds = (a: string, b: string) => !!MANAGER[a].gives?.some((t) => MANAGER[b].wants?.includes(t)) || (b === "skipper" && MANAGER[a].rarity > 1);
/** The seat a man acts for: his own, or the one he copies. -1 when there is nobody to copy. */
export function model(own: readonly { id: string }[], i: number): number { const seen = new Set<number>(); let j = i; while (own[j] && (own[j].id === "copycat" || own[j].id === "mirror")) { if (seen.has(j)) return -1; seen.add(j); j = own[j].id === "mirror" ? 0 : j + 1; } return own[j] ? j : -1; }
