/**
 * THE FIRST TEN MINUTES, taught by pointing at the real thing. Nothing about it is saved: which lesson you
 * are on is read from the club itself, so it can never get out of step with what you have really done.
 */
import { FOES } from "./foes";
import { spotFor, squadSize, stadiumLevel, waiting, countOf, type Action, type Club } from "./rules";
import { LENGTH } from "./raid";
import { BUILDINGS, LAND, type BuildingId } from "./data";
/** What the hand points at: a building to buy, a button on a building you tap, something to pick up, or nothing yet. */
export type Point = { buy: BuildingId } | { on: number; press: "upgrade" | "train" } | { pick: number } | { go: "attack" } | null;
export interface Lesson { id: string; say: string; done: (c: Club) => boolean; point: (c: Club, t: number) => Point; robot: (c: Club, t: number) => Action | null }
const first = (c: Club, type: BuildingId) => c.buildings.find((b) => b.type === type);
const buy = (type: BuildingId, say: string, many = 1): Lesson => ({ id: type, say, done: (c) => countOf(c, type) >= many, point: () => ({ buy: type }), robot: (c) => { const at = spotFor(c, type, LAND / 2 + 2, LAND / 2 + 8); return at && { do: "place", type, ...at }; } });
export const LESSONS: Lesson[] = [
  // Play first, build second: three mates are there from the start and the first ground is a sure win.
  { id: "attack", say: "Your first away day", done: (c) => (c.stars[0] ?? 0) > 0, point: (c) => (c.players.sunday + c.players.winger + c.players.centrehalf >= 3 ? { go: "attack" } : null), robot: (c) => (c.players.sunday >= 3 ? { do: "raid", foe: 0, end: LENGTH, match: [2, 1], log: [[0, "sunday", 470, 470], [2, "sunday", 474, 470], [4, "sunday", 470, 474]] } : null) },
  buy("turnstiles", "Let the fans in"),
  buy("hut", "Hire a second builder", 2),
  { id: "collect", say: "Take the gate money", done: (c) => c.tally.cash > FOES[0].ground.cash, point: (c, t) => { const b = first(c, "turnstiles"), w = b && waiting(c, b, t); return b && w && w.n >= 10 ? { pick: b.id } : null; }, robot: (c, t) => { const b = first(c, "turnstiles")!; return (waiting(c, b, t)?.n ?? 0) >= 10 ? { do: "collect", id: b.id } : null; } },
  buy("scout", "Go and find talent"),
  buy("changing", "Somewhere to get changed"),
  buy("training", "Somewhere to train"),
  buy("pies", "Fans get hungry"),
  { id: "train", say: "Sign three more", done: (c) => squadSize(c) >= 6, point: (c) => { const b = first(c, "training"); return b && b.level > 0 && first(c, "changing")!.level > 0 ? { on: b.id, press: "train" } : null; }, robot: (c) => ({ do: "train", id: first(c, "training")!.id, player: "sunday" }) },
  buy("cannon", "Keep strangers out"),
  { id: "stadium", say: "Make the ground bigger", done: (c) => stadiumLevel(c) > 1 || !!first(c, "stadium")!.job, point: (c, t) => { if (c.cash >= BUILDINGS.stadium.cost[1]) return { on: first(c, "stadium")!.id, press: "upgrade" }; const most = c.buildings.map((b) => ({ id: b.id, w: waiting(c, b, t) })).filter((k) => k.w?.coin === "cash" && k.w.n >= 25).sort((a, b) => b.w!.n - a.w!.n)[0]; return most ? { pick: most.id } : null; }, robot: (c, t) => { const b = c.buildings.find((k) => (waiting(c, k, t)?.n ?? 0) >= 60); return c.cash < BUILDINGS.stadium.cost[1] && b ? { do: "collect", id: b.id } : { do: "upgrade", id: first(c, "stadium")!.id }; } },
];
export const lesson = (c: Club): Lesson | null => (stadiumLevel(c) > 1 ? null : LESSONS.find((l) => !l.done(c)) ?? null);
