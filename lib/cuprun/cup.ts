/** The cup: rounds, targets, opponents and the rules the big ties bring. */
import type { Card } from "./cards";
export const ROUNDS = 8;
export const ROUND_NAME = ["Round 1", "Round 2", "Round 3", "Round 4", "Round 5", "Quarter-final", "Semi-final", "The Final"];
export const MATCH_NAME = ["First match", "Second match", "The big tie"];
const BASE = [130, 370, 1050, 2700, 6200, 13500, 26000, 42000];
/** After the Final the targets run away: every round is a bigger jump than the one before. */
const base = (round: number) => { let n = BASE[Math.min(round, ROUNDS) - 1]; for (let k = 1; k <= round - ROUNDS; k++) n *= 1.6 + 0.25 * k; return n; };
export const roundName = (round: number) => ROUND_NAME[round - 1] ?? `Round ${round}`;
export const targetFor = (round: number, match: number, rule?: Rule, level = 1): number => { const n = base(round) * [1, 1.5, 2][match] * (rule?.target ?? 1) * (level >= 2 ? 1.07 ** (round - 1) : 1); return n < 1000 ? Math.round(n / 10) * 10 : n < 10000 ? Math.round(n / 50) * 50 : n < 1e6 ? Math.round(n / 500) * 500 : +n.toPrecision(3); };
export const goalsFor = (match: number) => [2, 3, 4][match];
export const prizeFor = (match: number) => [3, 4, 5][match];

export interface Rule { id: string; name: string; line: string; from: number; last?: boolean; target?: number; cut?: (c: Card, i: number) => boolean; hand?: number; attacks?: number; swaps?: number; half?: boolean; five?: boolean; once?: boolean; kick?: number; fewest?: boolean; mute?: boolean; tax?: boolean; off?: boolean }
export const RULES: readonly Rule[] = [
  { id: "midfield", name: "The Interceptors", line: "They cut out passes. A {pass} scores nothing.", from: 1, cut: (c) => c.kind === "pass" },
  { id: "stoppers", name: "The Hard Tacklers", line: "They tackle hard. A {dribble} scores nothing.", from: 1, cut: (c) => c.kind === "dribble" },
  { id: "headers", name: "The Big Centre-Halves", line: "They head it all away. A {cross} scores nothing.", from: 1, cut: (c) => c.kind === "cross" },
  { id: "blockers", name: "The Shot Blockers", line: "They block everything. A {shot} scores nothing.", from: 1, cut: (c) => c.kind === "shot" },
  { id: "press", name: "The High Press", line: "You hold one card fewer.", from: 1, hand: -1 },
  { id: "kickers", name: "The Dirty Side", line: "After each attack they kick two cards out of your hand.", from: 1, kick: 2 },
  { id: "trap", name: "The Offside Trap", line: "The first card you play scores nothing.", from: 2, cut: (_, i) => i === 0 },
  { id: "time", name: "The Time Wasters", line: "No swaps in this match.", from: 2, swaps: -99 },
  { id: "eleven", name: "The Full Eleven", line: "You must send five cards forward.", from: 2, five: true },
  { id: "kids", name: "The Old Pros", line: "Numbers 1 to 5 score nothing.", from: 2, cut: (c) => c.num <= 5 },
  { id: "mud", name: "The Mud Bath", line: "Every move starts at half its worth.", from: 3, half: true },
  { id: "students", name: "The Students", line: "Each named move works only once.", from: 3, once: true },
  { id: "tax", name: "The Money Men", line: "Every card you play costs {c1}.", from: 3, tax: true },
  { id: "wall", name: "The Wall", line: "The best keeper left. A bigger target.", from: 4, target: 1.5 },
  { id: "holders", name: "The Holders", line: "The best side in the land. A much bigger target.", from: 8, last: true, target: 2 },
  { id: "snatch", name: "The Snatch Squad", line: "Only two attacks to win it.", from: 8, last: true, attacks: -2 },
  { id: "minds", name: "The Mind Games", line: "Each attack, one of your people goes quiet.", from: 8, last: true, mute: true },
];
export const RULE = Object.fromEntries(RULES.map((r) => [r.id, r])) as Record<string, Rule>;
/** Made-up towns. */
export const SIDES = ["Muddlebrook", "Grimsley Dock", "Coldwick", "Pennyhurst", "Saltmoor", "Oxbarrow", "Tanfield Road", "Low Hatherby", "Brackenside", "Fogmarsh", "Ironmere", "Nettlecombe", "Skelby", "Wickerley", "Hobthorpe", "Marlingate", "Dunwater", "Causey End", "Thistleby", "Quarry Bank", "Eelpool", "Rustington Moor", "Clagthorpe", "Winterbeck"];
export const SIDE_KITS: [string, string][] = [["#f4efe6", "#1b1a1c"], ["#1f5c9e", "#f4efe6"], ["#6d1f2f", "#8fc1d8"], ["#1b1a1c", "#efb021"], ["#2a7d4f", "#f4efe6"], ["#8fc1d8", "#20314f"], ["#d9601f", "#1b1a1c"], ["#20314f", "#f4efe6"]];

export interface DeckDef { id: string; name: string; line: string; kit: [string, string]; cash?: number; swaps?: number; attacks?: number; hand?: number; seats?: number; make: () => [Card["kind"], number][]; lock?: { stat: "round" | "ties" | "goals"; need: number; say: string } }
const K = ["pass", "dribble", "cross", "shot"] as const, all = (kinds: readonly Card["kind"][], from: number, to: number) => kinds.flatMap((k) => Array.from({ length: to - from + 1 }, (_, i) => [k, i + from] as [Card["kind"], number]));
export const DECKS: readonly DeckDef[] = [
  { id: "first", name: "First Team", line: "All 44 cards. A fair start.", kit: ["#d2331f", "#f4efe6"], make: () => all(K, 1, 11) },
  { id: "wings", name: "Pass and Move", line: "Only {pass} and {dribble}, two of every card. One attack fewer.", kit: ["#1f5c9e", "#f4efe6"], attacks: -1, make: () => [...all(["pass", "dribble"], 1, 11), ...all(["pass", "dribble"], 1, 11)], lock: { stat: "round", need: 3, say: "Go further in the cup" } },
  { id: "old", name: "Senior Pros", line: "No numbers 1 or 2. One attack fewer.", kit: ["#1b1a1c", "#efb021"], attacks: -1, make: () => all(K, 3, 11), lock: { stat: "ties", need: 6, say: "Win big ties" } },
  { id: "money", name: "Big Spenders", line: "Start with {c20}. Only four seats in the dugout.", kit: ["#f2c12e", "#1f5c9e"], cash: 16, seats: -1, make: () => all(K, 1, 11), lock: { stat: "goals", need: 90, say: "Score goals" } },
];
export const DECK = Object.fromEntries(DECKS.map((d) => [d.id, d])) as Record<string, DeckDef>;

/** Harder cups: win one with a deck and the next opens for that deck. Each keeps everything before it. */
export const LEVELS: readonly { name: string; line: string; metal: string }[] = [
  { name: "Village Cup", line: "The cup as it is", metal: "gold" }, { name: "County Cup", line: "Targets climb faster", metal: "silver" }, { name: "City Cup", line: "First matches pay no winners' money", metal: "blue" },
  { name: "Crown Cup", line: "One swap fewer", metal: "green" }, { name: "Giants' Cup", line: "People cost {c2} more", metal: "red" }, { name: "Impossible Cup", line: "Hold one card fewer", metal: "black" },
];
export type ClubId = "dugout" | "window" | "bank" | "bibs" | "lights" | "lockers" | "scouts" | "haggle" | "phone" | "academy" | "ground";
/** Club upgrades: dear, and yours for the whole cup. One is on offer each round. */
export const CLUB: Record<ClubId, { name: string; line: string; price: number }> = {
  dugout: { name: "Bigger dugout", line: "One more seat for your people", price: 10 }, window: { name: "Bigger window", line: "Four to choose from, not three", price: 8 }, bank: { name: "Better bank", line: "Interest up to {c10} a match", price: 9 },
  bibs: { name: "New bibs", line: "One more swap in every match", price: 8 }, lights: { name: "New floodlights", line: "One more attack in every match", price: 10 }, lockers: { name: "Bigger changing room", line: "Hold one more card", price: 10 },
  scouts: { name: "Scouts abroad", line: "Foil, gold and signed people turn up much more", price: 8 }, haggle: { name: "Hard bargains", line: "Everything in the window costs a quarter less", price: 9 }, phone: { name: "Busy phone", line: "Look again costs {c2} less", price: 7 },
  academy: { name: "Youth academy", line: "One more to pick from in every pack", price: 7 }, ground: { name: "Training ground", line: "Training counts twice", price: 10 },
};
export const CLUBS = Object.keys(CLUB) as ClubId[];
export type PrizeId = "money" | "free" | "shiny" | "pack" | "drill" | "build" | "double";
/** What you get for walking past a match. */
export const PRIZES: Record<PrizeId, { name: string; line: string }> = {
  money: { name: "A quick £10m", line: "{c10} now" }, free: { name: "On the house", line: "The first person in the next window is free" }, shiny: { name: "A rare finish", line: "The next window has a foil, gold or signed person" },
  pack: { name: "Free packs", line: "Both packs are free in the next window" }, drill: { name: "Extra training", line: "Your best move goes up two levels now" }, build: { name: "Builders' favour", line: "The next club upgrade is half price" }, double: { name: "Double money", line: "Doubles your money, up to {c20} more" },
};
