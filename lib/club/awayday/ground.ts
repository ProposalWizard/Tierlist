/**
 * AWAY DAY: a ground to get into, as plain data. Metres: x across (0 = middle), y up the ground (0 = where the coach stops,
 * bigger = nearer their pitch). Walls and everything in the way are lists, so an owner can lay out their own later.
 */
export type P2 = [x: number, y: number];
export type Wall = [x0: number, y0: number, x1: number, y1: number];
export interface Beat { /** where they walk, there and back */ path: P2[]; speed: number; /** how far and how wide the torch reaches (metres, half angle in degrees) */ see: number; wide: number; /** seconds stood at each end */ wait: number; /** where whoever they catch is sat down */ bench: P2 }
export interface Turnstile { gate: Wall; open: number; shut: number; from: number; bench: P2 }
export interface Sprinkler { at: P2; r: number; on: number; off: number; from: number; bench: P2 }
export interface Lock { door: Wall; button: P2 }
export interface Ground {
  club: string; town: string; kit: [string, string];
  start: P2; coach: { at: P2; turn: number }; /** past this line you are in the tunnel */ goal: number; tunnel: P2; time: number;
  walls: Wall[]; stewards: Beat[]; turnstiles: Turnstile[]; sprinklers: Sprinkler[]; locks: Lock[];
  /** floors: x0,y0,x1,y1,kind. Only looks. */
  floors: [...Wall, "tar" | "hall" | "room" | "grass" | "tunnel"][];
  /** things stood about, only against walls: name, x, y, turn, size */
  props: [name: string, x: number, y: number, turn: number, size: number][];
  /** ways round for a computer player and the test, as corners to run to. */
  ways: { name: string; legs: Leg[] }[];
}
/** Run to `to`; before setting off, wait until `clear` says it is safe. */
export interface Leg { to: P2; clear?: string }

const W = 13;
/** Harbour Lane: left is short, with a turnstile, two torches and a locked door; right is long, with sprinklers and one slow steward. The store in the middle goes nowhere. */
export const HARBOUR: Ground = {
  club: "Saltmarsh Rovers", town: "Harbour Lane", kit: ["#1f49a8", "#f2b51d"],
  start: [-1, 6.9], coach: { at: [-4.6, 3], turn: 90 }, goal: 48, tunnel: [0, 51], time: 60,
  walls: [
    [-W, 12, -9.4, 12], [-5.8, 12, 5.6, 12], [9.4, 12, W, 12], [-W, 12, -W, 46], [W, 12, W, 46],
    [0, 12, 0, 23], [3.6, 17.4, W, 17.4], [1.6, 40.2, W, 40.2],
    [-W, 23, -11.2, 23], [-7.2, 23, 2, 23], [5, 23, 8.6, 23], [12, 23, W, 23],
    [-1.6, 23, -1.6, 34.5], [5, 23, 5, 34.5],
    [-W, 34.5, -7.4, 34.5], [-3.8, 34.5, 7.6, 34.5], [11.6, 34.5, W, 34.5],
    [-3, 34.5, -3, 40.4], [-3, 44, -3, 46],
    [-W, 46, -2, 46], [2, 46, W, 46], [-2, 46, -2, 52], [2, 46, 2, 52],
  ],
  turnstiles: [{ gate: [-9.4, 12, -5.8, 12], open: 2.6, shut: 1.9, from: 0, bench: [-4.4, 10.6] }],
  stewards: [
    { path: [[-10.6, 18.6], [-2.4, 18.6]], speed: 2.1, see: 6.2, wide: 27, wait: 0.9, bench: [-1, 21.6] },
    { path: [[-3.4, 31.2], [-3.4, 25.4]], speed: 1.7, see: 6.4, wide: 26, wait: 1.1, bench: [-2.6, 24.2] },
    { path: [[11.4, 20.2], [2, 20.2]], speed: 1.8, see: 5, wide: 24, wait: 1.2, bench: [1, 13.4] },
    { path: [[1.2, 37.4], [11, 37.4]], speed: 2, see: 5.4, wide: 25, wait: 1.2, bench: [-1.8, 35.8] },
  ],
  sprinklers: [
    { at: [7.3, 27], r: 2.6, on: 2, off: 2.2, from: 0, bench: [5.8, 30.2] },
    { at: [10.8, 31.4], r: 2.6, on: 2, off: 2.2, from: 2.1, bench: [12.3, 28] },
  ],
  locks: [{ door: [-7.4, 34.5, -3.8, 34.5], button: [-11.6, 31.8] }],
  floors: [[-19, -6, 19, 12, "tar"], [-W, 12, W, 34.5, "hall"], [-W, 34.5, -3, 46, "room"], [-3, 34.5, W, 46, "hall"], [-2, 46, 2, 52, "tunnel"], [-1.6, 23, 5, 34.5, "room"]],
  props: [
    ["barrel", 4, 33.2, 20, 1.2], ["crate", 2.4, 33.3, 8, 1.3], ["box", -0.4, 33.4, -14, 1], ["crate", -0.6, 31.7, 80, 1.2], ["toolbox", 4.2, 31.6, -80, 0.8],
    ["basket", -12, 36, 30, 1.1], ["chalk", -8.6, 45.2, 0, 1.6], ["chair", -11.6, 41, 90, 1.1], ["chair", -11.6, 42.8, 84, 1.1], ["ball", -5, 36, 0, 0.55], ["ball", -5.7, 35.6, 40, 0.55],
    ["bucket", 12, 13.4, 0, 0.7], ["bike", -11.6, 10.6, 84, 1.9], ["lamp", 0, 0, 0, 0],
  ],
  ways: [
    { name: "short", legs: [{ to: [-7.6, 9.4] }, { to: [-7.6, 13.5], clear: "gate0" }, { to: [-12, 13.4] }, { to: [-9.2, 22.4], clear: "steward0" }, { to: [-9.2, 25.4] }, { to: [-11.6, 31.4], clear: "steward1" }, { to: [-5.6, 33.4], clear: "steward1" }, { to: [-5.6, 37] }, { to: [-4.4, 42.2] }, { to: [-0.4, 43.4] }, { to: [0, 49] }] },
    { name: "long", legs: [{ to: [7.5, 9.4] }, { to: [7.5, 13.6] }, { to: [2, 14.6] }, { to: [2, 18.4], clear: "steward2" }, { to: [10.2, 22.2] }, { to: [10.8, 24.2] }, { to: [11.3, 26.4] }, { to: [10.9, 28.2] }, { to: [6.8, 30.6] }, { to: [6.9, 33] }, { to: [8.8, 35.4], clear: "steward3" }, { to: [0, 38.6] }, { to: [0, 49] }] },
  ],
};
/** The other grounds are the same plan the other way round: a second away day that does not feel like the first. */
export function mirror(g: Ground, club: string, town: string, kit: [string, string]): Ground {
  const p = ([x, y]: P2): P2 => [-x, y], w = ([a, b, c, d]: Wall): Wall => [-c, b, -a, d];
  return { ...g, club, town, kit, start: p(g.start), coach: { at: p(g.coach.at), turn: -g.coach.turn }, tunnel: p(g.tunnel), walls: g.walls.map(w), turnstiles: g.turnstiles.map((t) => ({ ...t, gate: w(t.gate), bench: p(t.bench) })), stewards: g.stewards.map((s) => ({ ...s, path: s.path.map(p), bench: p(s.bench) })), sprinklers: g.sprinklers.map((s) => ({ ...s, at: p(s.at), bench: p(s.bench) })), locks: g.locks.map((l) => ({ door: w(l.door), button: p(l.button) })), floors: g.floors.map(([a, b, c, d, k]) => [-c, b, -a, d, k]), props: g.props.map(([n, x, y, t, k]) => [n, -x, y, -t, k]), ways: g.ways.map((q) => ({ name: q.name, legs: q.legs.map((l) => ({ ...l, to: p(l.to) })) })) };
}
export const GROUNDS: Ground[] = [HARBOUR, mirror(HARBOUR, "Quarry Town", "The Quarry", ["#6a3fa0", "#f4e6cf"]), { ...HARBOUR, club: "Alder Vale", town: "Mill Bank", kit: ["#1f7a55", "#f7f3e6"] }];
