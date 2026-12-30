/** lib/mb/make.ts — what a place is made of, and the helper that lays one out. The places themselves are in levels.ts (the first sixteen) and worlds.ts. */
import { SLOPE, type Air } from "./sim"; import { crowd } from "./crowd"; import { company, ease } from "./company";
export type Theme = "meadow" | "cave" | "tree" | "dusk" | "frost" | "night" | "pond" | "plot" | "roots" | "shed" | "hearth" | "flue" | "sands" | "reef" | "snow" | "ice" | "fair" | "tent" | "brass" | "pipes" | "cake" | "truffle" | "dragon" | "keep";
/** Places with a wall behind them instead of a sky. */ export const ROOMS = new Set<Theme>(["roots", "shed", "flue", "reef", "ice", "tent", "pipes", "truffle", "keep"]);
/** Which world's machines a place uses: what slams down, rolls, swings (tools/mb/art/gear.py). "" = the garden's and Ember Mountain's. */
export const gearOf = (theme: string) => { const n = [["sands", "reef"], ["snow", "ice"], ["fair", "tent"], ["brass", "pipes"], ["cake", "truffle"], ["dragon", "keep"]].findIndex((q) => q.includes(theme)); return n < 0 ? "" : `gear${n + 3}`; };
/** And its own rafts, wheels, giving-way boards and gate blocks (tools/mb/art/ride.py). */
export const rideOf = (theme: string) => gearOf(theme).replace("gear", "ride");
/** Places whose creatures, jets and pits are fire and black stone. */ export const FIERY = new Set<string>(["hearth", "flue", "dragon", "keep"]);
export interface Foe { kind: "dozer" | "drip" | "burr" | "moth" | "toad" | "pill" | "fin" | "jelly" | "mole" | "wasp" | "spider" | "chick" | "cinder" | "spud" | "spark" | "goon"; /** the ground under a pill bug, four a tile, so it can roll over hills */ ys?: number[]; a: number; b: number; y: number; speed: number; phase: number; amp: number; face: 1 | -1 }
export interface Lift { x: number; y: number; n: number; dx: number; dy: number; every: number; phase: number; /** on a water wheel: x, y is the hub and r how far out */ r?: number; /** a rock on a chain that you stand on: x, y is where it hangs from. Jump off it and you keep its speed */ hang?: { len: number; arc: number }; /** a slab that floats on the glow and rises with it; `rest` is where it lies when the glow is out */ float?: { sea: Hot; rest: number }; /** a stone lid on top of a geyser */ cap?: Jet; /** a giant icicle that drops from `up` higher when its pull is pulled, `wait` seconds later, and stays there to stand on */ drop?: { up: number; wait: number }; /** a ride: it waits at the first of these spots until somebody stands on it, then goes along them at `speed` */ path?: [number, number][]; speed?: number; /** another ride that leaves with this one */ with?: number; look?: "car" | "rocket" | "tube" | "cart" | "turtle" | "coaster" | "dragon" | "cloud"; /** stands still until this pull is pulled */ pull?: number; /** when it set off (World keeps this up to date) */ t0?: number }
/** Something you set off, once, for everybody: a lever you touch, a plug or a lid you slam, or a great stone: two of you slam it together, or one of you three times. */
export interface Pull { x: number; y: number; w: number; how: "touch" | "slam" | "stone"; look: "lever" | "plug" | "lid" | "stone" }
/** Something that comes after you and fills the whole height: run. */
/** Wind that pushes you along, more in the air than on the ground. It comes and goes; `on` 1 is always. */
export interface Gust extends Box { push: number; every: number; on: number; phase: number; /** nothing until this is pulled */ pull?: number }
/** A round bumper: touch it and it throws you straight off again. */
export interface Bump { x: number; y: number; r: number }
/** Warm air that carries you up: always, or coming and going, or only once something is pulled. */
export interface Wind extends Box { every?: number; on?: number; phase?: number; pull?: number }
/** A glowing pit. With `sea` it comes in and goes out, over whatever ground is there: `up` is how far. */
export interface Hot { x: number; w: number; y: number; sea?: { up: number; every: number; phase: number } }
export interface Chase { x: number; to: number; speed: number; on: Box; look: "snow" | "bite" }
export interface Water extends Box { /** what empties it, or fills it, to `to` deep in `secs` */ drain?: { pull: number; to: number; secs: number } }
export interface Box { x: number; y: number; w: number; h: number }
/** Comes on and off: a sprinkler lifts you, steam burns. */
export interface Jet { x: number; y: number; w: number; h: number; every: number; /** the share of the time it is on */ on: number; /** it has a stone lid on it: it carries the lid, not you */ cap?: boolean; phase: number; kind: "lift" | "burn"; /** only once this is pulled, and then for `secs` */ pull?: number; secs?: number; t0?: number }
/** Something heavy on a string. Keep clear of the end of it. */
export interface Swing { x: number; y: number; len: number; arc: number; every: number; phase: number }
/** Stand on the button and its bridge is there for a few seconds. */
export interface Plate { x: number; y: number; secs: number; tiles: [number, number][] }
/** Heat that rises once somebody steps into `on`. */
export interface Tide { x: number; y: number; w: number; h: number; secs: number; on: Box }
/** Something very heavy that hangs, shakes and slams down: x is its left edge, y the floor it lands on, `up` how high it hangs. */
export interface Stamp { x: number; y: number; w: number; h: number; up: number; every: number; phase: number; /** hangs still until this is pulled */ pull?: number; t0?: number }
/** The garden roller: once somebody is in `on` it comes after them from x to `to`, and drops into the pit there. */
export interface Roller { x: number; y: number; to: number; r: number; speed: number; on: Box; /** the ground it rolls on, worked out by done() */ beds?: [number, number][]; /** it follows the hills: how high the bottom of it is, four a tile */ ys?: number[]; look?: "spud" }
/** Touch the chime and its drops appear for a few seconds. Catch them all and you both get a life. */
export interface Chime { x: number; y: number; secs: number; drops: { x: number; y: number }[] }
export interface Level { bumps?: Bump[]; id: number; name: string; theme: Theme; ice: boolean; w: number; h: number; g: string[][]; start: { x: number; y: number }; goal: { x: number; y: number; /** the high bell of the story places: its top is out of reach of any jump from the ground beside it */ tall?: boolean }; seeds: { x: number; y: number }[]; lamps: { x: number; y: number }[]; foes: Foe[]; lifts: Lift[]; /** warm wind that carries you up */ winds: Wind[]; /** ponds and streams you swim in */ waters: Water[]; pulls?: Pull[]; /** walls that go when something is pulled ("Q" tiles) */ doors?: { pull: number; /** or: once this rising heat has come up `at` */ tide?: number; at?: number; /** or: when the boss pulls the floor away ("D" is a ledge that goes with it) */ fell?: boolean; tiles: [number, number][] }[]; /** the belts stand still until this is pulled */ power?: number; chases?: Chase[]; /** the second bell, well hidden: it opens another way on the map */ sly?: { x: number; y: number }; /** above this height you are over the clouds */ sky?: number; /** one giant beanpole, behind you */ pole?: { x: number; y: number; h: number }; /** hidden rooms: look like solid ground until somebody walks in */ hollows: Box[]; rushes: Chime[]; /** a pair of pads for two friends: stand on both at once and it rains drops */ duets: { x: number; y: number; w: number }[]; /** the inside of a great tree: a wall of bark behind you */ bark?: Box; /** Lord Pilfer seen ahead of you: he waits at each of these and flies on when you come near (props.ts) */ peek?: [number, number][]; boss?: { a: number; b: number; y: number; /** the floor is pulled away half way through and the rest is played this much lower; `top` is where it began, `low` that it has gone */ drop?: number; top?: number; low?: boolean; hops: boolean; kind?: "carp" | "hornet" | "magpie" | "teapot" | "slush" | "icing"; /** the very last fight: no getaway afterwards */ last?: boolean; hp?: number; name?: string; /** a gate falls behind you ("E" tiles) and you come back inside until it is won */ shut?: boolean }; jets?: Jet[]; swings?: Swing[]; plates?: Plate[]; tides?: Tide[]; stamps?: Stamp[]; rollers?: Roller[]; /** glowing pits: touch the glow and you are out */ hots?: Hot[]; gusts?: Gust[]; /** a dark place that is lit for good once this is pulled */ lit?: number; moods?: (Box & { kind: Air })[]; /** what the air is like where no mood says otherwise */ air?: Air; /** only lit round the two of them */ dark?: boolean; /** falling rain, with thunder */ storm?: boolean }

export class Make {
  constructor(readonly H = 24) { this.g = Array.from({ length: H }, () => []); }
  g: string[][]; winds: Wind[] = []; waters: Water[] = []; hollows: Box[] = []; rushes: Chime[] = []; bark?: Box; at = 0; top = 3; seeds: Level["seeds"] = []; lamps: Level["lamps"] = []; foes: Foe[] = []; lifts: Lift[] = []; goal: Level["goal"] = { x: 0, y: 0 }; boss?: Level["boss"];
  private fill(n: number) { for (let y = 0; y < this.H; y++) for (let x = this.at; x < this.at + n; x++) this.g[y][x] ??= " "; }
  /** Ground, n long, `h` high. Returns where it starts. */
  land(n: number, h = this.top) { const a = this.at; this.fill(n); for (let x = a; x < a + n; x++) for (let y = 0; y < h; y++) this.g[y][x] = "#"; this.at += n; this.top = h; return a; }
  gap(n: number) { const a = this.at; this.fill(n); this.at += n; return a; }
  put(x: number, y: number, c: string) { if (this.g[y] && x >= 0) this.g[y][x] = c; return this; }
  row(x: number, y: number, s: string) { for (let i = 0; i < s.length; i++) if (s[i] !== " ") this.put(x + i, y, s[i]); return this; }
  box(x: number, y: number, w: number, h: number, c = "#") { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c); return this; }
  /** An arc of drops, showing a jump. */
  arc(x: number, y: number, n: number, up = 2) { for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) : 0; this.put(x + i, Math.round(y + 4 * up * u * (1 - u)), "d"); } return this; }
  roof(a: number, b: number, y: number) { for (let x = a; x < b; x++) for (let j = y; j < this.H; j++) if (this.g[j][x] === " ") this.g[j][x] = "#"; return this; }
  seed(x: number, y: number) { this.seeds.push({ x, y }); return this; }
  lamp(x: number, y = this.top) { this.lamps.push({ x: x + 0.5, y }); return this; }
  foe(kind: Foe["kind"], a: number, b: number, y: number, o: Partial<Foe> = {}) { this.foes.push({ kind, a: a + 0.5, b: b + 0.5, y, speed: kind === "moth" ? 2.6 : kind === "drip" ? 1.5 : 2, phase: (this.foes.length * 0.37) % 1, amp: 1.1, face: -1, ...o }); return this; }
  lift(x: number, y: number, n: number, dx: number, dy: number, every = 5, phase = 0) { this.lifts.push({ x, y, n, dx, dy, every, phase }); return this; }
  /** A wheel of `k` platforms, each n wide, turning round a hub. */
  wheel(x: number, y: number, r: number, k = 4, n = 3, every = 14) { for (let i = 0; i < k; i++) this.lifts.push({ x, y, n, dx: 0, dy: 0, every, phase: i / k, r }); return this; }
  wind(x: number, y: number, w: number, h: number, o: Omit<Wind, keyof Box> = {}) { this.winds.push({ x, y, w, h, ...o }); return this; }
  /** A room that fills with water once `pull` is pulled, `to` deep after `secs`. */
  flood(pull: number, x: number, y: number, w: number, to: number, secs: number) { this.waters.push({ x, y, w, h: 0.4, drain: { pull, to, secs } }); return this; }
  /** A room cut out of the ground and hidden behind a false front. */
  hollow(x: number, y: number, w: number, h: number) { this.box(x, y, w, h, " "); this.hollows.push({ x, y, w, h }); return this; }
  chime(x: number, y: number, secs: number, drops: [number, number][]) { this.rushes.push({ x, y, secs, drops: drops.map(([a, b]) => ({ x: a, y: b })) }); return this; }
  jets: Jet[] = []; swings: Swing[] = []; plates: Plate[] = []; tides: Tide[] = []; stamps: Stamp[] = []; rollers: Roller[] = []; hots: Hot[] = []; gusts: Gust[] = []; moods: (Box & { kind: Air })[] = []; extra: Partial<Level> = {};
  jet(kind: Jet["kind"], x: number, y: number, w: number, h: number, every = 3.6, on = 0.5, phase = 0) { this.jets.push({ kind, x, y, w, h, every, on, phase }); return this; }
  swing(x: number, y: number, len: number, every = 3, phase = 0, arc = 1.05) { this.swings.push({ x: x + 0.5, y, len, every, phase, arc }); return this; }
  /** A button at x, y and the bridge it makes: rows of [x, y, length]. */
  plate(x: number, y: number, secs: number, rows: [number, number, number][]) { const tiles: [number, number][] = []; for (const [a, b, n] of rows) for (let i = 0; i < n; i++) { this.put(a + i, b, "q"); tiles.push([a + i, b]); } this.plates.push({ x, y, secs, tiles }); return this; }
  tide(x: number, y: number, w: number, h: number, secs: number, on: Box) { this.tides.push({ x, y, w, h, secs, on }); return this; }
  /** Pots that slam down, `k` of them in a row, `gap` apart, one after another. */
  stamp(x: number, y: number, k = 1, gap = 5, every = 3.2, up = 6, w = 3) { for (let i = 0; i < k; i++) this.stamps.push({ x: x + i * gap, y, w, h: 3.2, up, every, phase: (1 - i / Math.max(1, k)) % 1 }); return this; }
  roller(x: number, y: number, to: number, speed: number, on: Box, r = 2.4) { this.rollers.push({ x, y, to, r, speed, on }); return this; }
  /** A gap with something glowing at the bottom. */
  hot(n: number, y = 1.4) { const a = this.gap(n); this.hots.push({ x: a - 0.02, w: n + 0.04, y }); return a; }
  /** The glow comes in like the sea over whatever was laid from x on, n long: down for most of the time, then up, then down again. */
  sea(x: number, n: number, y: number, up: number, every = 7, phase = 0) { this.hots.push({ x: x - 0.02, w: n + 0.04, y, sea: { up, every, phase } }); return this; }
  /** A slab floating on the sea that was made last. */
  float(x: number, n: number, rest: number) { const sea = this.hots[this.hots.length - 1]; this.lifts.push({ x, y: rest, n, dx: 0, dy: 0, every: 1, phase: 0, float: { sea, rest } }); return this; }
  /** A geyser with a stone lid, n wide: stand on it and it takes you `h` up. */
  cap(x: number, y: number, h: number, every = 5, on = 0.5, phase = 0, n = 3) { const j: Jet = { kind: "lift", x: x + (n - Math.min(3, n)) / 2, y, w: Math.min(3, n), h, every, on, phase, cap: true }; this.jets.push(j); this.lifts.push({ x, y: y + 0.5, n, dx: 0, dy: 0, every, phase, cap: j }); return this; }
  gust(x: number, y: number, w: number, h: number, push: number, every = 4, on = 1, phase = 0, pull?: number) { this.gusts.push({ x, y, w, h, push, every, on, phase, ...(pull === undefined ? {} : { pull }) }); return this; }
  bumps: Bump[] = [];
  /** Round bumpers, with their middles here. */
  bump(at: [x: number, y: number][], r = 1.1) { for (const [x, y] of at) this.bumps.push({ x, y, r }); return this; }
  /** Giant icicles: they fall one after another when `pull` is pulled, and their flat tops, at each y, are the way on. */
  spikes(pull: number, up: number, at: [x: number, y: number, n: number][], gap = 0.35) { at.forEach(([x, y, n], i) => this.lifts.push({ x, y, n, dx: 0, dy: 0, every: 1, phase: 0, pull, drop: { up, wait: 0.5 + i * gap } })); return this; }
  /** A rock on a chain that you ride: it hangs from (x, y). */
  hang(x: number, y: number, len: number, n = 3, every = 4, phase = 0, arc = 0.9) { this.lifts.push({ x: x + 0.5, y, n, dx: 0, dy: 0, every, phase, hang: { len, arc } }); return this; }
  mood(kind: Air, x: number, y: number, w: number, h: number) { this.moods.push({ kind, x, y, w, h }); return this; }
  /** Something round that rolls from one end to the other, again and again. It comes out of a cart that stands at the start (SPUD_OUT in sim.ts), and bursts at the end. */
  spud(a: number, b: number, face: 1 | -1, k = 1, speed = 5) { this.roll(a, b, speed); const f = this.foes.pop()!; for (let i = 0; i < k; i++) this.foes.push({ ...f, kind: "spud", face, phase: i / k }); return this; }
  pulls: Pull[] = []; doors: NonNullable<Level["doors"]> = []; chases: Chase[] = []; sly?: Level["sly"];
  /** Something to set off. Returns its number, for whatever it works. */
  pull(look: Pull["look"], x: number, y: number, w = 2): number { this.pulls.push({ x, y, w, how: look === "lever" ? "touch" : look === "stone" ? "stone" : "slam", look }); return this.pulls.length - 1; }
  /** A wall that goes when `pull` is pulled. */
  door(pull: number, x: number, y: number, w: number, h: number) { const tiles: [number, number][] = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { this.put(x + i, y + j, "Q"); tiles.push([x + i, y + j]); } this.doors.push({ pull, tiles }); return this; }
  /** A ride along these spots (its left end), n wide. */
  rideOn(look: NonNullable<Lift["look"]>, path: [number, number][], speed = 7, n = 4) { this.lifts.push({ x: path[0][0], y: path[0][1], n, dx: 0, dy: 0, every: 1, phase: 0, path, speed, look }); return this; }
  /** The floor of a boss's first room: two thick, its top at y. The ledges over it go with it. */
  trapdoor(x: number, y: number, w: number, ledges: [number, number, number][]) { this.door(-1, x, y - 2, w, 2); const d = this.doors[this.doors.length - 1]; d.fell = true; for (const [a, b, n] of ledges) for (let i = 0; i < n; i++) { this.put(a + i, b, "D"); d.tiles.push([a + i, b]); } return this; }
  chase(look: Chase["look"], x: number, to: number, speed: number, on: Box) { this.chases.push({ x, to, speed, on, look }); return this; }
  /** How high the ground is at x, hills and all. */
  ground(x: number) { const tx = Math.max(0, Math.min(this.at - 1, Math.floor(x))); let y = 0; while (y < this.H && this.g[y][tx] === "#") y++; const s = SLOPE[this.g[y]?.[tx]]; return s ? y + s[0] + (s[1] - s[0]) * Math.max(0, Math.min(1, x - tx)) : y; }
  /** Something huge and round that comes over the hills after you. */
  boulder(x: number, to: number, speed: number, on: Box, rad = 2.2) { this.rollers.push({ x, y: this.ground(x), to, r: rad, speed, on, look: "spud", ys: [] }); return this; }
  bell(x: number, y = this.top, tall = true) { this.goal = { x: x + 0.5, y, tall }; return this; }
  /** A pool `n` long and `deep` tiles deep, its bed at `floor`. The water stops just under the banks. */
  pool(n: number, floor: number, top = this.top) { const a = this.at; this.land(n, floor); this.top = top; this.waters.push({ x: a, y: floor, w: n, h: top - floor - 0.25 }); return a; }
  /** Ground that climbs or drops to `h`: gentle (two tiles for each one up) or steep. */
  hill(h: number, steep = false) { const a = this.at, up = h > this.top, n = Math.abs(h - this.top), base = this.top; for (let i = 0; i < n; i++) { const y = up ? base + i : base - i - 1; for (const c of steep ? [up ? "/" : "\\"] : up ? ["a", "b"] : ["e", "f"]) { this.land(1, y); this.put(this.at - 1, y, c); } } this.top = h; return a; }
  /** A smooth hill up or down to `h`: it starts gently, runs steadily and rounds off at the top. */
  rise(h: number) {
    const up = h > this.top, n = Math.abs(h - this.top), base = Math.min(this.top, h), run = n === 1 ? [1, 2, 1] : [1, 1, ...Array.from({ length: 2 * n - 2 }, () => 2), 1, 1], a = this.at; let q = 0;
    const l = run.map((k) => { const o = [q, q + k]; q += k; return o; }); if (!up) l.reverse();
    for (const [lo, hi] of l) { const y = Math.floor(lo / 4), s = (lo - y * 4) / 4, e = (hi - y * 4) / 4, c = Object.keys(SLOPE).find((k) => SLOPE[k][0] === (up ? s : e) && SLOPE[k][1] === (up ? e : s))!; this.land(1, base + y); this.put(this.at - 1, base + y, c); }
    this.top = h; return a;
  }
  /** Drops that follow the ground from a to b: up a hill and down the other side. */
  trail(a: number, b: number, step = 2) { for (let x = a; x < b; x += step) { let y = 0; while (y < this.H && this.g[y][x] !== " ") y++; if (y && (this.g[y + 1]?.[x] ?? "#") === " ") this.put(x, y + 1, "d"); } return this; }
  /** A pill bug rolling between a and b over whatever ground is there. */
  roll(a: number, b: number, speed = 3.4) { const ys: number[] = []; for (let i = 0; i <= (b - a) * 4; i++) { const x = a + 0.5 + i / 4, tx = Math.floor(x); let y = 0; while (y < this.H && this.g[y][tx] === "#") y++; const s = SLOPE[this.g[y]?.[tx]]; ys.push(s ? y + s[0] + (s[1] - s[0]) * (x - tx) : y); } return this.foe("pill", a, b, ys[0], { speed, ys }); }
  /** Rounds the steps outdoors into little hills, wherever nothing stands in the way. */
  soften() {
    const top = (x: number) => { let y = 0; while (y < this.H && this.g[y][x] === "#") y++; return y; }, clear = (x: number, y: number) => [0, 1, 2].every((k) => (this.g[y + k]?.[x] ?? " ") === " "), used = (a: number, b: number, y: number) => this.foes.some((f) => f.a < b + 1.2 && f.b > a - 0.2 && Math.abs(f.y - y) < 3) || this.lamps.some((l) => l.x > a - 1 && l.x < b + 1) || this.rushes.some((r) => r.x >= a - 1 && r.x <= b);
    for (let x = 3; x < this.at - 3; x++) { const l = top(x - 1), r = top(x), n = Math.abs(r - l), up = r > l; if (!l || !r || n < 1 || n > 2) continue; const lo = Math.min(l, r), run = Array.from({ length: n * 2 }, (_, i) => (up ? x - 1 - i : x + i)); if (!run.every((c) => top(c) === lo && Array.from({ length: n + 1 }, (_, k) => lo + k).every((y) => clear(c, y)))) continue; if (used(Math.min(...run), Math.max(...run) + 1, lo)) continue;
      run.forEach((c, i) => { const y = lo + n - 1 - Math.floor(i / 2); for (let j = lo; j < y; j++) this.g[j][c] = "#"; this.g[y][c] = up ? (i % 2 ? "a" : "b") : i % 2 ? "f" : "e"; }); }
    return this;
  }
  /** Where the friends' pads go: the flattest open places, one near a third of the way and one past the middle. */
  private pairUp(): Level["duets"] {
    let W = 9; const out: Level["duets"] = [], top = (x: number) => { let y = 0; while (y < this.H && this.g[y][x] === "#") y++; return y; }, bare = (x: number, y: number) => [0, 1, 2].every((k) => " d".includes(this.g[y + k]?.[x] ?? " "));
    const open = (a: number, y: number) => { for (let x = a; x < a + W; x++) for (let k = 3; k < 9; k++) if ("#=".includes(this.g[y + k]?.[x] ?? " ")) return false; return true; };
    const fits = (a: number, calm: boolean) => { const y = top(a); if (!y) return 0; for (let x = a; x < a + W; x++) if (top(x) !== y || !bare(x, y)) return 0; const hit = (x: number, w = 1) => x < a + W && x + w > a; if (this.rushes.some((r) => hit(r.x)) || this.plates.some((q) => hit(q.x)) || this.jets.some((j) => hit(j.x - 1, j.w + 2)) || this.stamps.some((q) => hit(q.x - 1, q.w + 2)) || this.tides.some((q) => hit(q.x, q.w)) || this.rollers.some((q) => a + W > q.x - 3 && a < q.to + 3) || this.pulls.some((q) => hit(q.x - 2, q.w + 4)) || this.chases.some((q) => hit(q.x - 2, q.to - q.x + 4)) || this.lifts.some((l) => l.path && hit(l.x - 2, l.n + 3)) || this.swings.some((q) => hit(q.x - 3, 7)) || Math.abs(this.goal.x - a - W / 2) < 9 || (this.boss && a + W > this.boss.a - 3 && a < this.boss.b + 4) || this.hots.some((h) => hit(h.x, h.w)) || this.gusts.some((q) => hit(q.x, q.w)) || this.winds.some((q) => hit(q.x, q.w)) || this.waters.some((q) => hit(q.x, q.w)) || (calm && this.foes.some((f) => f.a < a + W + 1 && f.b > a - 1 && Math.abs(f.y - y) < 5))) return 0; if (this.foes.some((f) => f.kind === "spud" && Math.min(f.a, f.b) < a + W + 2 && Math.max(f.a, f.b) > a - 2 && Math.abs(f.y - y) < 9)) return 0; return y; };
    for (const [from, to, aim] of [[0.07, 0.5, 0.3], [0.52, 0.95, 0.7]]) { let best = -1, y = 0, wide = 0; for (const calm of [true, false]) for (W = 9; W > (calm ? 6 : 5) && best < 0; W--) for (let a = Math.floor(this.at * from); a < this.at * to; a++) { const q = fits(a, calm); if (q && (!calm || open(a, q)) && (best < 0 || Math.abs(a - this.at * aim) < Math.abs(best - this.at * aim))) { best = a; y = q; wide = W; } } if (best >= 0) out.push({ x: best + 1.5, y, w: wide - 3 }); }
    return out;
  }
  done(id: number, name: string, theme: Theme): Level { this.fill(0); if (theme !== "cave" && theme !== "hearth" && theme !== "brass" && !ROOMS.has(theme)) this.soften();
    for (const o of this.rollers) if (o.ys) { const n = Math.ceil((o.to - o.x + 4) * 4); o.ys = Array.from({ length: n }, (_, i) => { const x = o.x + i / 4; let c = -99; for (let d = -o.r; d <= o.r; d += o.r / 6) { const g = this.ground(x + d); if (g > 0) c = Math.max(c, g + Math.sqrt(Math.max(0, o.r * o.r - d * d))); } return c - o.r; }); o.ys = o.ys.map((_, i, l) => { let s = 0, k = 0; for (let j = -3; j <= 3; j++) if (l[i + j] > -50) { s += l[i + j]; k++; } return Math.max(l[i], k ? s / k : -99); }); }
    for (const r of this.rollers) { r.beds = []; for (let x = Math.floor(r.x) - 4; x < r.to + 6; x++) if (this.g[r.y - 1]?.[x] === "#") { const l = r.beds[r.beds.length - 1]; if (l && l[1] === x) l[1]++; else r.beds.push([x, x + 1]); } }  const lv: Level = { id, name, theme, ice: theme === "frost" || theme === "ice", w: this.at, h: this.H, g: this.g, start: { x: 4.5, y: this.startY }, goal: this.goal, seeds: this.seeds, lamps: this.lamps, foes: this.foes, lifts: this.lifts, winds: this.winds, waters: this.waters, hollows: this.hollows, rushes: this.rushes, duets: id < 16 ? [] : this.pairUp(), bark: this.bark, boss: this.boss, jets: this.jets, swings: this.swings, plates: this.plates, tides: this.tides, stamps: this.stamps, rollers: this.rollers, hots: this.hots, gusts: this.gusts, bumps: this.bumps, moods: this.moods, pulls: this.pulls, doors: this.doors, chases: this.chases, sly: this.sly, ...this.extra }; if (id > 15) crowd(lv, this.begun); company(lv); ease(lv); return lv; }
  startY = 3; /** how it begins (openers.ts) */ opened: string[] = []; /** where the opening ends */ begun = 14;
}

