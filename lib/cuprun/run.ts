/** One cup run: every rule of the game, no screen. Each action takes a run and gives back a new one. */
import { EXTRA, KINDS, MOVE, MOVES, moveValue, readMove, type Bend, type Card, type Extra, type Kind, type MoveId, type Read } from "./cards";
import { CLUB, CLUBS, DECK, goalsFor, prizeFor, PRIZES, ROUNDS, RULE, RULES, SIDES, targetFor, type ClubId, type PrizeId, type Rule } from "./cup";
import { FINS, MANAGER, MANAGERS, model, type Done, type Fin, type Gain, type Manager, type Owned, type Scene } from "./managers";
import { pick, roll, shuffled, type Dice } from "./rng";

export const RUN_VERSION = 1, SEATS = 5, HAND = 8, ATTACKS = 4, SWAPS = 3, MOST = 5;
export type TalkId = "gold" | "armband" | "spray" | "sponsor" | "older" | "copy" | "twin" | "release" | "topass" | "todribble" | "tocross" | "toshot";
export interface Talk { id: TalkId; name: string; line: string; pick: number; min?: number }
/** Team talks: used once, on cards in your deck. */
export const TALKS: readonly Talk[] = [
  { id: "gold", name: "Gold boots", line: "One card: {x1.5} when he scores", pick: 1 },
  { id: "armband", name: "The armband", line: "One card: he plays twice", pick: 1 },
  { id: "spray", name: "Magic spray", line: "Two cards: {p+40} each", pick: 2 },
  { id: "sponsor", name: "New sponsor", line: "Two cards: {c+1} each time", pick: 2 },
  { id: "older", name: "New shirts", line: "Two cards go up one number", pick: 2 },
  { id: "copy", name: "Same shirt", line: "The first becomes the second", pick: 2, min: 2 },
  { id: "twin", name: "Twin brother", line: "Adds a copy of one card", pick: 1 },
  { id: "release", name: "Let go", line: "Up to two cards leave for good", pick: 2 },
  { id: "topass", name: "Passing drill", line: "Up to three become {pass}", pick: 3 },
  { id: "todribble", name: "Dribbling drill", line: "Up to three become {dribble}", pick: 3 },
  { id: "tocross", name: "Crossing drill", line: "Up to three become {cross}", pick: 3 },
  { id: "toshot", name: "Shooting drill", line: "Up to three become {shot}", pick: 3 },
];
export const TALK = Object.fromEntries(TALKS.map((t) => [t.id, t])) as Record<TalkId, Talk>;
export type Good = { is: "manager"; id: string; price: number; fin?: Fin } | { is: "training"; id: MoveId; price: number } | { is: "talk"; id: TalkId; price: number };
export type PackId = "players" | "training" | "talks" | "dugout";
export const PACKS: Record<PackId, { name: string; line: string; price: number; show: number }> = {
  players: { name: "Player pack", line: "Pick one new card", price: 3, show: 4 }, training: { name: "Training pack", line: "Pick one move to train", price: 4, show: 3 },
  talks: { name: "Team talk pack", line: "Pick one team talk", price: 4, show: 3 }, dugout: { name: "Dugout pack", line: "Pick one manager", price: 5, show: 2 },
};
export type Option = { is: "card"; card: Card } | { is: "manager"; id: string; fin?: Fin } | { is: "training"; id: MoveId } | { is: "talk"; id: TalkId };
export interface Match { target: number; score: number; attacks: number; swaps: number; hand: number[]; pile: number[]; made: number; used: MoveId[]; swapped: number; favourite: number; quiet: number; best: number; /** their trick is off for this match */ calm?: boolean }
export interface Pay { prize: number; attacks: number; interest: number; people: { key: number; id: string; cash: number }[]; total: number }
export interface Run {
  v: number; seed: string; daily: boolean; deckId: string; first: boolean; round: number; match: number; phase: "road" | "match" | "won" | "shop" | "lost" | "champion";
  deck: Card[]; nextId: number; startSize: number; cash: number; managers: Owned[]; levels: Partial<Record<MoveId, number>>; played: Partial<Record<MoveId, number>>;
  dice: Dice; rules: string[]; sides: string[]; pool: string[]; m: Match; pay?: Pay;
  shop?: { goods: (Good | null)[]; packs: ({ id: PackId; price: number } | null)[]; rolls: number };
  open?: { from: "pack"; pack: PackId; options: Option[] } | { from: "talk"; id: TalkId; cards: number[] };
  best: { score: number; name: string; ids: { kind: Kind; num: number }[] }; goals: number; ties: number; sold: number; swaps: number;
  /** club upgrades bought */ club: ClubId[]; /** the one on offer this round */ offer?: { round: number; id: ClubId | null; price: number }; /** how hard the cup is, from 1 */ level: number;
  /** what walking past each match is worth, two a round */ prizes: PrizeId[]; /** won by skipping, for the next window */ due: PrizeId[]; skipped: number; /** playing on after the Final */ on?: boolean; /** a lawyer got you through the last one */ saved?: boolean;
  /** an online cup: every attack is played and the best total takes the round */ party?: boolean; /** what a rival did to you for this match */ sab?: { kick?: boolean; hush?: boolean };
}
export const calmed = (r: Run) => !!r.m.calm || r.managers.some((o, i) => MANAGER[o.id].calm && i !== r.m.quiet);
/** The trick the other side plays tonight. Once it is off, only the bigger target is left. */
export const ruleOf = (r: Run): Rule | undefined => { if (r.match !== 2) return; const x = RULE[r.rules[r.round - 1]]; return calmed(r) ? { id: x.id, name: x.name, line: x.line, from: x.from, target: x.target, off: true } : x; };
/** The next big side: this round's, or the next round's once it is beaten. */
export const nextRule = (r: Run): Rule => RULE[r.rules[r.round - 1 + ((r.match === 2 || r.party) && (r.phase === "shop" || r.phase === "won") ? 1 : 0)] ?? r.rules[r.rules.length - 1]];
export const has = (r: Run, id: ClubId) => r.club.includes(id);
export const sideOf = (r: Run, match = r.match) => (match === 2 ? RULE[r.rules[r.round - 1]].name : r.sides[((r.round - 1) * 2 + match) % r.sides.length]);
export const kitOf = (r: Run, match = r.match) => ((r.round - 1) * 3 + match + r.seed.length) % 8;
export const targetOf = (r: Run, match = r.match) => (r.first && r.round === 1 && match === 0 ? 100 : targetFor(r.round, match, match === 2 ? RULE[r.rules[r.round - 1]] : undefined, r.level));
export const seatsOf = (r: Run) => SEATS + (DECK[r.deckId].seats ?? 0) + (has(r, "dugout") ? 1 : 0);
/** Free agents stand: they take no seat. */
export const seated = (r: Run) => r.managers.filter((o) => o.fin !== "free" && o.key >= 0).length;
export const levelOf = (r: Run, id: MoveId) => r.levels[id] ?? 1;
export const cardOf = (r: Run, id: number) => r.deck.find((c) => c.id === id)!;
export const worth = (o: Owned) => Math.max(1, Math.floor(o.paid / 2)) + (MANAGER[o.id].worth?.(o) ?? 0);
export const looks = (r: Run) => { const free = r.managers.some((o) => MANAGER[o.id].freeRoll); return r.shop!.rolls === 0 && free ? 0 : Math.max(1, 5 + r.shop!.rolls - (free ? 1 : 0) - (has(r, "phone") ? 2 : 0)); };
export const bankTop = (r: Run) => (has(r, "bank") ? 10 : 5);
export const goalsNow = (r: Run, score = r.m.score) => Math.min(r.party ? 9 : goalsFor(r.match), Math.floor((score / r.m.target) * goalsFor(r.match) + 1e-9));
const copy = (r: Run): Run => structuredClone(r), sum = (r: Run, k: "hand" | "attacks" | "swaps") => r.managers.reduce((s, o) => s + (MANAGER[o.id][k] ?? 0), 0);
export const handSize = (r: Run) => Math.max(5, HAND + sum(r, "hand") + (DECK[r.deckId].hand ?? 0) + (has(r, "lockers") ? 1 : 0) - (r.level >= 6 ? 1 : 0) + (ruleOf(r)?.hand ?? 0) - (r.sab?.kick ? 1 : 0));

export function newRun(seed: string, deckId: string, pool: readonly string[], opt: { daily?: boolean; first?: boolean; level?: number } = {}): Run {
  const d = DECK[deckId], deck = d.make().map(([kind, num], i) => ({ id: i + 1, kind, num })), dice: Dice = {};
  const rules: string[] = []; for (let n = 1; n <= ROUNDS; n++) rules.push(nextTrick(seed, dice, rules)); const prizes: PrizeId[] = []; for (let n = 0; n < ROUNDS * 2; n++) prizes.push(nextPrize(seed, dice, prizes));
  const r: Run = { v: RUN_VERSION, seed, daily: !!opt.daily, deckId, first: !!opt.first, round: 1, match: 0, phase: "road", deck, nextId: deck.length + 1, startSize: deck.length, cash: 4 + (d.cash ?? 0), managers: [], levels: {}, played: {}, dice, rules, sides: shuffled(seed, dice, "sides", SIDES), pool: [...pool], m: blank(), best: { score: 0, name: "", ids: [] }, goals: 0, ties: 0, sold: 0, swaps: 0, club: [], level: opt.level ?? 1, prizes, due: [], skipped: 0 };
  return r;
}
/** Every eighth side is one of the giants. No trick comes back within seven rounds. */
function nextTrick(seed: string, dice: Dice, rules: string[]): string { const n = rules.length + 1, last = n % ROUNDS === 0, near = rules.slice(-7), fit = RULES.filter((x) => x.from <= n && !!x.last === last && !near.includes(x.id)); return pick(seed, dice, "rules", fit).id; }
function nextPrize(seed: string, dice: Dice, had: PrizeId[]): PrizeId { const n = had.length, near = had.slice(-3); return pick(seed, dice, "prizes", (Object.keys(PRIZES) as PrizeId[]).filter((p) => !near.includes(p) && (n > 1 || (p !== "double" && p !== "drill")))); }
/** Rounds after the Final are drawn as they come. */
function grow(r: Run) { while (r.rules.length < r.round + 1) r.rules.push(nextTrick(r.seed, r.dice, r.rules)); while (r.prizes.length < (r.round + 1) * 2) r.prizes.push(nextPrize(r.seed, r.dice, r.prizes)); }
/** A run saved before club upgrades, skips and harder cups gets what it lacks. */
export function mend(r: Run): Run { const o = r as Partial<Run>; r.club = (o.club ?? []).filter((c) => c in CLUB); r.level = o.level ?? 1; r.prizes = o.prizes ?? []; r.due = o.due ?? []; r.skipped = o.skipped ?? 0; grow(r); return r; }
const blank = (): Match => ({ target: 0, score: 0, attacks: 0, swaps: 0, hand: [], pile: [], made: 0, used: [], swapped: 0, favourite: 10, quiet: -1, best: 0 });

/** The very first hand anyone holds: two 10s and three 9s, with two stars on loan for the day. The first attack is enormous on purpose. */
const FIRST_HAND: [Kind, number][] = [["pass", 9], ["dribble", 9], ["shot", 9], ["pass", 10], ["cross", 10], ["cross", 6], ["dribble", 4], ["pass", 2]], LOANS = ["professor", "ten"];
/** Here for one match only: nobody's to sell. */
export const onLoan = (o: Owned) => o.key < 0;
export function kickOff(from: Run): Run {
  const r = copy(from), d = DECK[r.deckId]; r.phase = "match"; r.shop = undefined; r.pay = undefined; r.open = undefined; r.m = blank(); for (const o of [...r.managers]) MANAGER[o.id].kick?.(r, o); sackings(r); const rule = ruleOf(r);
  let pile = shuffled(r.seed, r.dice, `deal${r.round}.${r.match}`, r.deck.map((c) => c.id));
  if (r.first && r.round === 1 && r.match === 0) { const top = FIRST_HAND.map(([k, n]) => r.deck.find((c) => c.kind === k && c.num === n)!.id); pile = [...top, ...pile.filter((i) => !top.includes(i))]; r.managers = [...r.managers, ...LOANS.map((id, i) => ({ id, n: 0, paid: 0, key: -1 - i }))]; }
  r.m = { ...blank(), target: targetOf(r), attacks: Math.max(1, ATTACKS + sum(r, "attacks") + (has(r, "lights") ? 1 : 0) + (d.attacks ?? 0) + (rule?.attacks ?? 0)), swaps: Math.max(0, SWAPS + sum(r, "swaps") + (has(r, "bibs") ? 1 : 0) - (r.level >= 4 ? 1 : 0) + (d.swaps ?? 0) + (rule?.swaps ?? 0)), pile };
  const nums = Array.from(new Set(r.deck.map((c) => c.num))); r.m.favourite = pick(r.seed, r.dice, "favourite", nums);
  for (const o of r.managers) MANAGER[o.id].onMatch?.(o);
  draw(r); quieten(r); return r;
}
/** The hatchet man and the man to his right. */
function sackings(r: Run) { for (const me of r.managers.filter((o) => o.id === "hatchet")) { const i = r.managers.indexOf(me), v = r.managers[i + 1]; if (i < 0 || !v || onLoan(v)) continue; me.n += worth(v) * 2; r.managers.splice(i + 1, 1); r.sold++; r.managers.forEach((x) => MANAGER[x.id].onSell?.(x)); } }
function draw(r: Run) { const want = handSize(r); while (r.m.hand.length < want && r.m.pile.length) r.m.hand.push(r.m.pile.shift()!); }
function quieten(r: Run) { r.m.quiet = r.sab?.hush && r.m.quiet >= 0 ? r.m.quiet : (ruleOf(r)?.mute || r.sab?.hush) && r.managers.length ? Math.floor(roll(r.seed, r.dice, "quiet") * r.managers.length) : -1; }

/* ---------- the points ---------- */
export type Beat =
  | { t: "card"; id: number; again?: boolean; /** the man who made him play again */ by?: number; cut?: boolean; power: number; mult: number; add: Gain } | { t: "boss"; key: number; id: string; on?: number; from?: number; fin?: Fin; power: number; mult: number; add: Gain } | { t: "grow"; key: number }
  | { t: "held"; id: number; key: number; from?: number; power: number; mult: number; add: Gain };
export interface Tally { read: Read; power: number; mult: number; base: { power: number; mult: number }; score: number; cash: number; beats: Beat[]; /** what people did once it was over */ did?: { key: number; words: string }[] }
export const bendOf = (r: Run): Bend => { const b: Bend = {}; r.managers.forEach((o, i) => { if (i !== r.m.quiet) Object.assign(b, MANAGER[o.id].bend); }); return b; };
export const named = (r: Run, ids: readonly number[]) => readMove(ids.map((i) => cardOf(r, i)), bendOf(r));
/** Can this attack be played at all? */
export const blocked = (r: Run, ids: readonly number[]): boolean => !!ruleOf(r)?.five && ids.length < 5 && r.m.hand.length >= 5;
/** They have seen this move before: it can be played, but it is worth nothing. */
export const seenIt = (r: Run, move: MoveId): boolean => !!ruleOf(r)?.once && r.m.used.includes(move);
export function baseOf(r: Run, move: MoveId) { const v = moveValue(move, levelOf(r, move)); return ruleOf(r)?.half ? { power: Math.ceil(v.power / 2), mult: Math.max(1, Math.ceil(v.mult / 2)) } : v; }

/** Counts an attack without changing the run. The copies of the managers that grew come back in `after`. */
export function count(r: Run, ids: readonly number[], chance: () => number, log = true): Tally & { after: Owned[] } {
  const played = ids.map((i) => cardOf(r, i)), read = readMove(played, bendOf(r)), rule = ruleOf(r), base = baseOf(r, read.move), beats: Beat[] = []; let { power, mult } = base, cash = 0;
  const own = r.managers.map((o) => ({ ...o })), all = own.some((o, i) => i !== r.m.quiet && MANAGER[o.id].all), idSet = new Set(all ? ids : read.ids);
  const s: Scene = { played, ids: idSet, held: r.m.hand.filter((i) => !ids.includes(i)).map((i) => cardOf(r, i)), read, move: read.move, first: r.m.made === 0, last: r.m.attacks === 1, cash: r.cash, seats: seatsOf(r), count: own.filter((o) => o.fin !== "free" && o.key >= 0).length, own, value: 0, special: 0, before: r.played[read.move] ?? 0, deckOff: r.startSize - r.deck.length, favourite: r.m.favourite, swapped: r.m.swapped, chance }; for (const c of r.deck) if (c.extra) s.special++; const sells = own.reduce((t, o) => t + (o.key < 0 ? 0 : worth(o)), 0);
  // The assistant and the understudy act for somebody else.
  const act: { def: Manager; me: Owned; key: number; fin?: Fin; own: boolean }[] = []; own.forEach((o, i) => { if (i === r.m.quiet) return; const j = model(own, i); if (j >= 0 && j !== r.m.quiet) act.push({ def: MANAGER[own[j].id], me: own[j], key: o.key, fin: o.fin, own: j === i }); else if (o.fin) act.push({ def: MANAGER[o.id], me: o, key: o.key, fin: o.fin, own: true }); });
  const give = (g: Gain | void, beat: (g: Gain) => Beat) => { if (!g) return; power += g.power ?? 0; mult += g.mult ?? 0; if (g.times) mult = Math.round(mult * g.times * 100) / 100; cash += g.cash ?? 0; if (log) beats.push(beat(g)); };
  for (const a of act) if (a.own && a.def.grow?.(s, a.me) && log) beats.push({ t: "grow", key: a.key });
  played.forEach((c, i) => {
    if (!idSet.has(c.id)) return; if (rule?.cut?.(c, i)) { if (log) beats.push({ t: "card", id: c.id, cut: true, power, mult, add: {} }); return; }
    const by: (number | undefined)[] = [undefined]; if (c.extra === "armband") by.push(undefined); for (const a of act) for (let k = a.def.again?.(s, c, i, a.me) ?? 0; k > 0; k--) by.push(a.key);
    for (let k = 0; k < by.length; k++) {
      give({ power: c.num + (c.extra === "spray" ? 40 : 0), cash: c.extra === "sponsor" ? 1 : 0, times: c.extra === "gold" ? 1.5 : undefined }, (add) => ({ t: "card", id: c.id, again: k > 0, by: by[k], power, mult, add }));
      for (const a of act) give(a.def.card?.(s, c, i, a.me), (add) => ({ t: "boss", key: a.key, id: a.def.id, on: c.id, from: by[k], power, mult, add }));
    }
  });
  const twice = act.filter((a) => a.def.heldAgain); for (const c of s.held) for (let k = 0; k <= twice.length; k++) for (const a of act) give(a.def.held?.(s, c, a.me), (add) => ({ t: "held", id: c.id, key: a.key, from: twice[k - 1]?.key, power, mult, add }));
  for (const a of act) {
    const fin = a.fin && FINS[a.fin].gain, tell = (add: Gain): Beat => ({ t: "boss", key: a.key, id: a.def.id, from: add.from, power, mult, add }), shine = () => give(fin, (add) => ({ t: "boss", key: a.key, id: a.def.id, fin: a.fin, power, mult, add }));
    if (fin && !fin.times) shine(); s.value = sells - (a.me.key < 0 ? 0 : worth(a.me)); const g = a.def.attack?.(s, a.me); if (Array.isArray(g)) for (const x of g) give(x, tell); else give(g, tell); if (fin?.times) shine();
  }
  return { read, power, mult, base, score: seenIt(r, read.move) ? 0 : Math.floor(power * mult), cash, beats, after: own };
}
export function attack(from: Run, ids: readonly number[]): { run: Run; tally: Tally; goals: [number, number] } | null {
  if (from.phase !== "match" || !ids.length || ids.length > MOST || from.m.attacks < 1 || new Set(ids).size !== ids.length || ids.some((i) => !from.m.hand.includes(i)) || blocked(from, ids)) return null;
  const r = copy(from), t = count(r, ids, () => roll(r.seed, r.dice, "gamble")), rule = ruleOf(r), before = goalsNow(r);
  r.managers = t.after; r.cash = Math.max(0, r.cash + t.cash - (rule?.tax ? ids.length : 0)); r.m.score += t.score; r.m.attacks--; r.m.made++; r.m.best = Math.max(r.m.best, t.score); r.m.used.push(t.read.move); r.played[t.read.move] = (r.played[t.read.move] ?? 0) + 1;
  if (t.score > r.best.score) r.best = { score: t.score, name: t.read.name, ids: ids.map((i) => { const c = cardOf(r, i); return { kind: c.kind, num: c.num }; }) };
  r.m.hand = r.m.hand.filter((i) => !ids.includes(i)); const now = goalsNow(r); r.goals += now - before;
  const d: Done = { ids, read: t.read, first: from.m.made === 0, last: from.m.attacks === 1, goals: now - before, score: t.score }; t.did = [];
  r.managers.forEach((o, i) => { if (i === r.m.quiet) return; const size = r.deck.length, w = MANAGER[o.id].after?.(r, o, d); if (r.deck.length > size) fresh(r, r.deck.length - size); if (r.deck.length < size) gone(r, size - r.deck.length); if (w) t.did!.push({ key: o.key, words: w === "new" ? "A twin!" : w === "gone" ? "Out he goes" : w }); });
  if (!r.party && r.m.score >= r.m.target) win(r);
  else { if (rule?.kick) for (let k = 0; k < rule.kick && r.m.hand.length; k++) r.m.hand.splice(Math.floor(roll(r.seed, r.dice, "kick") * r.m.hand.length), 1); draw(r); quieten(r); if (r.m.attacks < 1 || !r.m.hand.length) { if (r.party) win(r); else beaten(r); } }
  return { run: r, tally: t, goals: [before, now] };
}
export function swap(from: Run, ids: readonly number[]): Run | null {
  if (from.phase !== "match" || !ids.length || ids.length > MOST || from.m.swaps < 1 || ids.some((i) => !from.m.hand.includes(i))) return null;
  const r = copy(from); r.m.swaps--; r.m.swapped += ids.length; r.swaps += ids.length; r.managers.forEach((o) => MANAGER[o.id].onSwap?.(o, ids.length)); r.m.hand = r.m.hand.filter((i) => !ids.includes(i)); draw(r); if (!r.m.hand.length) { if (r.party) win(r); else beaten(r); } return r;
}
/** What someone in the dugout is worth this minute, when it hangs on money, seats or your deck. */
const NOW = new Set(["owner", "taxman", "auction", "choir", "cobbler", "tightship", "loner", "skipper"]);
export function standing(r: Run, me: Owned): Gain | null {
  if (!NOW.has(me.id)) return null; const s = { cash: r.cash, seats: seatsOf(r), count: seated(r), deckOff: r.startSize - r.deck.length, own: r.managers, value: r.managers.reduce((t, o) => t + (o.key < 0 || o.key === me.key ? 0 : worth(o)), 0), special: r.deck.filter((c) => c.extra).length } as unknown as Scene;
  const g = MANAGER[me.id].attack!(s, me); if (!g) return { mult: 0 }; return Array.isArray(g) ? { times: g.reduce((t, x) => t * (x.times ?? 1), 1) } : g;
}
/** Out, unless a lawyer finds something in the small print. */
function beaten(r: Run) { const i = r.managers.findIndex((o) => MANAGER[o.id].saves); if (i >= 0 && r.m.score * 2 >= r.m.target) { r.managers.splice(i, 1); r.saved = true; win(r); } else r.phase = "lost"; }
const fresh = (r: Run, n: number) => { for (let k = 0; k < n; k++) r.managers.forEach((o) => MANAGER[o.id].onNew?.(o)); }, gone = (r: Run, n: number) => r.managers.forEach((o) => MANAGER[o.id].onGone?.(o, n));
function win(r: Run) {
  const interest = Math.min(bankTop(r), Math.floor(r.cash / 5)), prize = r.level >= 3 && r.match === 0 ? 0 : prizeFor(r.match); 
  const people: Pay["people"] = []; r.managers.forEach((o, i) => { const j = model(r.managers, i), who = r.managers[j]; if (!who) return; const def = MANAGER[who.id], c = def.won?.(j === i ? who : { ...who }, { attacks: r.m.attacks, swaps: r.m.swaps, interest }) ?? 0; if (c) people.push({ key: o.key, id: o.id, cash: c }); });
  r.pay = { prize, attacks: r.m.attacks, interest, people, total: prize + r.m.attacks + interest + people.reduce((s, p) => s + p.cash, 0) };
  r.managers = r.managers.filter((o) => !onLoan(o)); r.sab = undefined; if (r.party) { r.phase = "won"; return; }
  if (r.match === 2) r.ties++; r.phase = r.match === 2 && r.round === ROUNDS && !r.on ? "champion" : "won";
}

/* ---------- the transfer window ---------- */
export function toShop(from: Run): Run { const r = copy(from); if (r.phase !== "won") return r; r.cash += r.pay!.total; r.pay = undefined; r.phase = "shop"; r.saved = undefined; r.shop = { goods: [], packs: [], rolls: 0 }; grow(r); stock(r); r.shop.packs = packs(r); offer(r); gifts(r); return r; }
/** The Final is won: take the money and keep going. */
export function playOn(from: Run): Run { if (from.phase !== "champion" || from.party) return from; return toShop({ ...copy(from), on: true, phase: "won" }); }
/** A quarter off, once the chairman drives a hard bargain. */
const cost = (r: Run, n: number) => (has(r, "haggle") ? Math.max(1, Math.ceil(n * 0.75)) : n);
function offer(r: Run) { if (shopStage(r) < 2 || r.offer?.round === r.round) return; const left = CLUBS.filter((c) => !has(r, c)); if (!left.length) { r.offer = { round: r.round, id: null, price: 0 }; return; } const id = pick(r.seed, r.dice, "club", left); r.offer = { round: r.round, id, price: cost(r, CLUB[id].price) }; }
/** What was won by walking past a match. */
function gifts(r: Run) {
  const s = r.shop!; for (const p of r.due) {
    const man = s.goods.find((g) => g?.is === "manager") as Extract<Good, { is: "manager" }> | undefined;
    if (p === "free" && man) man.price = 0; if (p === "pack") s.packs.forEach((x) => x && (x.price = 0)); if (p === "shiny" && man && !man.fin) man.fin = pick(r.seed, r.dice, "gift", ["foil", "gold", "signed"] as Fin[]); if (p === "build" && r.offer?.id) r.offer.price = Math.ceil(r.offer.price / 2);
  } r.due = [];
}
export function upgrade(from: Run): Run | null { const o = from.offer; if (!from.shop || from.open || !o?.id || from.cash < o.price) return null; const r = copy(from); spend(r, o.price); r.club.push(o.id); r.offer!.id = null; return r; }
/** Can the next match be walked past, and what for? Never the big tie, never while you learn, never online. */
export const skipFor = (r: Run): PrizeId | null => { const m = r.phase === "shop" ? r.match + 1 : r.phase === "road" ? r.match : 9; return m > 1 || r.party || (r.first && r.round === 1) ? null : r.prizes[(r.round - 1) * 2 + m] ?? null; };
export function skipMatch(from: Run): Run | null {
  const p = skipFor(from); if (!p || from.open) return null; const r = from.phase === "shop" ? onward(from) : copy(from); r.match++; r.skipped++; r.phase = "road";
  if (p === "money") r.cash += 10; else if (p === "double") r.cash += Math.min(20, r.cash); else if (p === "drill") train(r, bestMove(r), 2); else r.due.push(p); return r;
}
export const bestMove = (r: Run): MoveId => (Object.entries(r.played).sort((a, b) => b[1]! - a[1]!)[0]?.[0] as MoveId) ?? "onetwo";
const train = (r: Run, id: MoveId, n = has(r, "ground") ? 2 : 1) => { r.levels[id] = levelOf(r, id) + n; };
const spend = (r: Run, n: number) => { r.cash -= n; r.managers.forEach((o) => MANAGER[o.id].onSpend?.(o, n)); };
/** The first windows are small on purpose: people first, then training, then packs. */
export const shopStage = (r: Run) => (r.first && r.round === 1 ? r.match : 2);
const WEIGHT = [0, 70, 26, 5];
function someone(r: Run, not: Set<string>): string | null { const free = r.pool.filter((id) => !not.has(id) && !r.managers.some((o) => o.id === id)); if (!free.length) return null; const x = roll(r.seed, r.dice, "rare") * 101, want = x < WEIGHT[1] ? 1 : x < WEIGHT[1] + WEIGHT[2] ? 2 : 3, fit = free.filter((id) => MANAGER[id].rarity === want); return pick(r.seed, r.dice, "who", fit.length ? fit : free); }
/** Now and then a card comes with a rare finish. */
function finish(r: Run): Fin | undefined { if (shopStage(r) < 2) return; if (roll(r.seed, r.dice, "shine") > (has(r, "scouts") ? 0.4 : 0.12)) return; let x = roll(r.seed, r.dice, "shine") * 100; for (const f of Object.keys(FINS) as Fin[]) { x -= FINS[f].odds; if (x < 0) return f; } return "foil"; }
export const manPrice = (r: Run, id: string, fin?: Fin) => cost(r, MANAGER[id].price + (fin ? FINS[fin].price : 0) + (r.level >= 5 ? 2 : 0));
function drill(r: Run, not: Set<string>): MoveId { return pick(r.seed, r.dice, "drill", MOVES.filter((m) => !not.has(m.id) && (!m.secret || r.played[m.id])).map((m) => m.id)); }
function stock(r: Run) {
  const goods: (Good | null)[] = [], taken = new Set<string>(), stage = shopStage(r);
  for (let i = 0; i < (has(r, "window") ? 4 : 3); i++) {
    const x = roll(r.seed, r.dice, "stall"), kind = stage === 0 || i === 0 ? "manager" : x < 0.5 ? "manager" : x < 0.75 ? "training" : "talk";
    let g: Good | null = null;
    if (kind === "manager") { const id = stage === 0 && i === 0 && r.shop!.rolls === 0 && r.pool.includes("gaffer") ? "gaffer" : someone(r, taken); if (id) { const fin = finish(r); g = { is: "manager", id, price: manPrice(r, id, fin), ...(fin ? { fin } : {}) }; } }
    if (!g && kind === "talk" && stage > 0) { const id = pick(r.seed, r.dice, "talk", TALKS.filter((t) => !taken.has(t.id))).id; g = { is: "talk", id, price: cost(r, 3) }; }
    if (!g) { const id = drill(r, taken); g = { is: "training", id, price: cost(r, 3) }; }
    taken.add(g.id); goods.push(g);
  }
  r.shop!.goods = goods;
}
function packs(r: Run) { if (shopStage(r) < 2) return []; const ids = shuffled(r.seed, r.dice, "packs", Object.keys(PACKS) as PackId[]).slice(0, 2); return ids.map((id) => ({ id, price: cost(r, PACKS[id].price) })); }
export function lookAgain(from: Run): Run | null { if (!from.shop || from.open) return null; const c = looks(from); if (from.cash < c) return null; const r = copy(from); spend(r, c); r.shop!.rolls++; r.managers.forEach((o) => MANAGER[o.id].onRoll?.(o)); stock(r); return r; }
/** Is there room for him? */
export const room = (r: Run, fin?: Fin) => fin === "free" || seated(r) < seatsOf(r);
function hire(r: Run, id: string, paid: number, fin?: Fin): boolean { if (!room(r, fin)) return false; r.managers.push({ id, n: MANAGER[id].start ?? 0, paid, key: r.nextId++, ...(fin ? { fin } : {}) }); return true; }
export function whyNot(r: Run, g: { is: string; price: number; fin?: Fin }): "cash" | "seats" | null { return r.cash < g.price ? "cash" : g.is === "manager" && !room(r, g.fin) ? "seats" : null; }
export function buy(from: Run, slot: number): Run | null {
  const g = from.shop?.goods[slot]; if (!g || from.open || whyNot(from, g)) return null; const r = copy(from); spend(r, g.price); r.shop!.goods[slot] = null;
  if (g.is === "manager") hire(r, g.id, MANAGER[g.id].price + (g.fin ? FINS[g.fin].price : 0), g.fin); else if (g.is === "training") train(r, g.id); else talkTo(r, g.id); return r;
}
export function buyPack(from: Run, slot: number): Run | null {
  const p = from.shop?.packs[slot]; if (!p || from.open || from.cash < p.price) return null; const r = copy(from), n = PACKS[p.id].show + (has(r, "academy") ? 1 : 0), options: Option[] = [], taken = new Set<string>(); spend(r, p.price); r.shop!.packs[slot] = null;
  for (let i = 0; i < n; i++) {
    if (p.id === "players") { const extra = roll(r.seed, r.dice, "extra") < 0.45 ? pick(r.seed, r.dice, "extra", Object.keys(EXTRA) as Extra[]) : undefined, kinds = Array.from(new Set(r.deck.map((c) => c.kind))), nums = Array.from(new Set(r.deck.map((c) => c.num))); options.push({ is: "card", card: { id: 0, kind: pick(r.seed, r.dice, "newcard", kinds.length ? kinds : KINDS), num: pick(r.seed, r.dice, "newcard", nums), ...(extra ? { extra } : {}) } }); continue; }
    if (p.id === "dugout") { const id = someone(r, taken); if (id) { const fin = finish(r); taken.add(id); options.push({ is: "manager", id, ...(fin ? { fin } : {}) }); } continue; }
    if (p.id === "training") { const id = drill(r, taken); taken.add(id); options.push({ is: "training", id }); continue; }
    const id = pick(r.seed, r.dice, "talk", TALKS.filter((t) => !taken.has(t.id))).id; taken.add(id); options.push({ is: "talk", id });
  }
  r.open = { from: "pack", pack: p.id, options }; return r;
}
/** Takes one thing out of an open pack; no number = leave them all. */
export function take(from: Run, i?: number): Run | null {
  if (from.open?.from !== "pack") return null; const r = copy(from), o = i === undefined ? undefined : from.open.options[i]; if (i !== undefined && !o) return null; r.open = undefined; if (!o) return r;
  if (o.is === "card") { r.deck.push({ ...o.card, id: r.nextId++ }); fresh(r, 1); } else if (o.is === "manager") { if (!hire(r, o.id, MANAGER[o.id].price + (o.fin ? FINS[o.fin].price : 0), o.fin)) return null; } else if (o.is === "training") train(r, o.id); else talkTo(r, o.id); return r;
}
function talkTo(r: Run, id: TalkId) { r.open = { from: "talk", id, cards: shuffled(r.seed, r.dice, "talkcards", r.deck.map((c) => c.id)).slice(0, 8).sort((a, b) => cardOf(r, b).num - cardOf(r, a).num) }; }
export function talk(from: Run, ids: readonly number[]): Run | null {
  if (from.open?.from !== "talk") return null; const { id, cards } = from.open, t = TALK[id]; if (!ids.length || ids.length < (t.min ?? 1) || ids.length > t.pick || ids.some((i) => !cards.includes(i))) return null;
  const r = copy(from), on = ids.map((i) => cardOf(r, i)); r.open = undefined;
  if (id === "gold" || id === "armband" || id === "spray" || id === "sponsor") for (const c of on) c.extra = id;
  else if (id === "older") for (const c of on) c.num = c.num >= 11 ? 1 : c.num + 1;
  else if (id === "copy") { on[0].kind = on[1].kind; on[0].num = on[1].num; if (on[1].extra) on[0].extra = on[1].extra; else delete on[0].extra; }
  else if (id === "twin") { r.deck.push({ ...on[0], id: r.nextId++ }); fresh(r, 1); }
  else if (id === "release") { r.deck = r.deck.filter((c) => !ids.includes(c.id)); gone(r, ids.length); }
  else { const k: Kind = id === "topass" ? "pass" : id === "todribble" ? "dribble" : id === "tocross" ? "cross" : "shot"; for (const c of on) c.kind = k; }
  return r;
}
export function skipTalk(from: Run): Run | null { if (from.open?.from !== "talk") return null; const r = copy(from); r.open = undefined; return r; }
export function sell(from: Run, key: number): Run | null { const o = from.managers.find((x) => x.key === key); if (!o || onLoan(o) || from.phase === "lost" || from.phase === "champion") return null; const r = copy(from); r.managers = r.managers.filter((x) => x.key !== key); r.cash += worth(o); r.sold++; r.managers.forEach((x) => MANAGER[x.id].onSell?.(x)); if (r.m.quiet >= r.managers.length) r.m.quiet = -1; if (r.phase === "match") { if (MANAGER[o.id].streak && r.match === 2) r.m.calm = true; draw(r); } return r; }
export function seat(from: Run, key: number, to: number): Run { const r = copy(from), i = r.managers.findIndex((x) => x.key === key); if (i < 0) return r; const quiet = r.managers[r.m.quiet]?.key, [o] = r.managers.splice(i, 1); r.managers.splice(Math.max(0, Math.min(r.managers.length, to)), 0, o); if (quiet !== undefined) r.m.quiet = r.managers.findIndex((x) => x.key === quiet); return r; }
/** Out of the window and on to the next match. */
export function onward(from: Run): Run { const r = copy(from); if (r.phase !== "shop") return r; r.shop = undefined; r.open = undefined; if (r.match === 2) { r.round++; r.match = 0; } else r.match++; r.m = blank(); r.phase = "road"; return r; }
export const POOL_ALL = MANAGERS.map((m) => m.id);
/** Two of these only matter when you can be knocked out, or sell in a match: not in an online cup. */
export const POOL_PARTY = POOL_ALL.filter((id) => !["lawyer", "streaker"].includes(id));
export { MOVE };
