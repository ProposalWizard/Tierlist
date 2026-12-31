/** The cup: rounds, targets, opponents and the rules the big ties bring. */
import type { Card } from "./cards";
export const ROUNDS = 8;
export const ROUND_NAME = ["Round 1", "Round 2", "Round 3", "Round 4", "Round 5", "Quarter-final", "Semi-final", "The Final"];
export const MATCH_NAME = ["First match", "Second match", "The big tie"];
const BASE = [130, 370, 1050, 2700, 5800, 11000, 18500, 29000];
export const targetFor = (round: number, match: number, rule?: Rule): number => { const n = BASE[round - 1] * [1, 1.5, 2][match] * (rule?.target ?? 1); return n < 1000 ? Math.round(n / 10) * 10 : n < 10000 ? Math.round(n / 50) * 50 : Math.round(n / 500) * 500; };
export const goalsFor = (match: number) => [2, 3, 4][match];
export const prizeFor = (match: number) => [3, 4, 5][match];

export interface Rule { id: string; name: string; line: string; from: number; last?: boolean; target?: number; cut?: (c: Card, i: number) => boolean; hand?: number; attacks?: number; swaps?: number; half?: boolean; five?: boolean; once?: boolean; kick?: number; fewest?: boolean; mute?: boolean; tax?: boolean }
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
