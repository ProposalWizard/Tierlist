/**
 * lib/mb/levels.ts — Mo and Barry's sixteen places. All laid out by hand here;
 * tests/mb/levels.mts plays each one to prove the bell and all three moon
 * seeds can be reached.
 *
 * Tiles: # ground · % ledge you can stand on and bump · = thin platform (jump
 * up through it) · o pot with drops · K kite pot · L leaf pot · H heart pot ·
 * J hopper pot · P pebble pot · C clover pot (a life each) ·
 * x crate · ^ thorns · S spring drum · d dewdrop · G gate (opens when the boss
 * is beaten) · / \ steep slope · a b gentle slope up (low half, high half) ·
 * e f gentle slope down. Ponds are boxes, not tiles (pool).
 */
import { SLOPE } from "./sim";
export type Theme = "meadow" | "cave" | "tree" | "dusk" | "frost" | "night" | "pond";
export interface Foe { kind: "dozer" | "drip" | "burr" | "moth" | "toad" | "pill" | "fin" | "jelly" | "mole" | "wasp" | "spider"; /** the ground under a pill bug, four a tile, so it can roll over hills */ ys?: number[]; a: number; b: number; y: number; speed: number; phase: number; amp: number; face: 1 | -1 }
export interface Lift { x: number; y: number; n: number; dx: number; dy: number; every: number; phase: number; /** on a water wheel: x, y is the hub and r how far out */ r?: number }
export interface Box { x: number; y: number; w: number; h: number }
/** Touch the chime and its drops appear for a few seconds. Catch them all and you both get a life. */
export interface Chime { x: number; y: number; secs: number; drops: { x: number; y: number }[] }
export interface Level { id: number; name: string; theme: Theme; ice: boolean; w: number; h: number; g: string[][]; start: { x: number; y: number }; goal: { x: number; y: number }; seeds: { x: number; y: number }[]; lamps: { x: number; y: number }[]; foes: Foe[]; lifts: Lift[]; /** warm wind that carries you up */ winds: Box[]; /** ponds and streams you swim in */ waters: Box[]; /** hidden rooms: look like solid ground until somebody walks in */ hollows: Box[]; rushes: Chime[]; /** the inside of a great tree: a wall of bark behind you */ bark?: Box; boss?: { a: number; b: number; y: number; hops: boolean; kind?: "carp" | "hornet" } }

/** The first eight open one after the other; the rest are open from the start. */
export const WALK = 8;
class Make {
  constructor(readonly H = 24) { this.g = Array.from({ length: H }, () => []); }
  g: string[][]; winds: Box[] = []; waters: Box[] = []; hollows: Box[] = []; rushes: Chime[] = []; bark?: Box; at = 0; top = 3; seeds: Level["seeds"] = []; lamps: Level["lamps"] = []; foes: Foe[] = []; lifts: Lift[] = []; goal = { x: 0, y: 0 }; boss?: Level["boss"];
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
  wind(x: number, y: number, w: number, h: number) { this.winds.push({ x, y, w, h }); return this; }
  /** A room cut out of the ground and hidden behind a false front. */
  hollow(x: number, y: number, w: number, h: number) { this.box(x, y, w, h, " "); this.hollows.push({ x, y, w, h }); return this; }
  chime(x: number, y: number, secs: number, drops: [number, number][]) { this.rushes.push({ x, y, secs, drops: drops.map(([a, b]) => ({ x: a, y: b })) }); return this; }
  bell(x: number, y = this.top) { this.goal = { x: x + 0.5, y }; return this; }
  /** A pool `n` long and `deep` tiles deep, its bed at `floor`. The water stops just under the banks. */
  pool(n: number, floor: number, top = this.top) { const a = this.at; this.land(n, floor); this.top = top; this.waters.push({ x: a, y: floor, w: n, h: top - floor - 0.25 }); return a; }
  /** Ground that climbs or drops to `h`: gentle (two tiles for each one up) or steep. */
  hill(h: number, steep = false) { const a = this.at, up = h > this.top, n = Math.abs(h - this.top), base = this.top; for (let i = 0; i < n; i++) { const y = up ? base + i : base - i - 1; for (const c of steep ? [up ? "/" : "\\"] : up ? ["a", "b"] : ["e", "f"]) { this.land(1, y); this.put(this.at - 1, y, c); } } this.top = h; return a; }
  /** A pill bug rolling between a and b over whatever ground is there. */
  roll(a: number, b: number, speed = 3.4) { const ys: number[] = []; for (let i = 0; i <= (b - a) * 4; i++) { const x = a + 0.5 + i / 4, tx = Math.floor(x); let y = 0; while (y < this.H && this.g[y][tx] === "#") y++; const s = SLOPE[this.g[y]?.[tx]]; ys.push(s ? y + s[0] + (s[1] - s[0]) * (x - tx) : y); } return this.foe("pill", a, b, ys[0], { speed, ys }); }
  /** Rounds the steps outdoors into little hills, wherever nothing stands in the way. */
  soften() {
    const top = (x: number) => { let y = 0; while (y < this.H && this.g[y][x] === "#") y++; return y; }, clear = (x: number, y: number) => [0, 1, 2].every((k) => (this.g[y + k]?.[x] ?? " ") === " "), used = (a: number, b: number, y: number) => this.foes.some((f) => f.a < b + 1.2 && f.b > a - 0.2 && Math.abs(f.y - y) < 3) || this.lamps.some((l) => l.x > a - 1 && l.x < b + 1) || this.rushes.some((r) => r.x >= a - 1 && r.x <= b);
    for (let x = 3; x < this.at - 3; x++) { const l = top(x - 1), r = top(x), n = Math.abs(r - l), up = r > l; if (!l || !r || n < 1 || n > 2) continue; const lo = Math.min(l, r), run = Array.from({ length: n * 2 }, (_, i) => (up ? x - 1 - i : x + i)); if (!run.every((c) => top(c) === lo && Array.from({ length: n + 1 }, (_, k) => lo + k).every((y) => clear(c, y)))) continue; if (used(Math.min(...run), Math.max(...run) + 1, lo)) continue;
      run.forEach((c, i) => { const y = lo + n - 1 - Math.floor(i / 2); for (let j = lo; j < y; j++) this.g[j][c] = "#"; this.g[y][c] = up ? (i % 2 ? "a" : "b") : i % 2 ? "f" : "e"; }); }
    return this;
  }
  done(id: number, name: string, theme: Theme): Level { this.fill(0); if (theme !== "cave") this.soften(); return { id, name, theme, ice: theme === "frost", w: this.at, h: this.H, g: this.g, start: { x: 4.5, y: this.startY }, goal: this.goal, seeds: this.seeds, lamps: this.lamps, foes: this.foes, lifts: this.lifts, winds: this.winds, waters: this.waters, hollows: this.hollows, rushes: this.rushes, bark: this.bark, boss: this.boss }; }
  startY = 3;
}

/* 1 — running, jumping, pots, the first beetles */
function dewdrop() {
  const m = new Make(); let a = m.land(24, 3); m.row(9, 3, "ddd").row(13, 6, "o%o").foe("dozer", 17, 22, 3);
  a = m.land(10, 5); m.row(a + 3, 8, "%o%").arc(a + 7, 7, 7, 2); m.gap(4); a = m.land(14, 4); m.foe("dozer", a + 3, a + 11, 4).row(a + 4, 7, "%%K%%").row(a + 5, 11, "ddd").row(a + 4, 10, "=====").seed(a + 6, 13);
  a = m.land(4, 7); a = m.land(12, 3); m.row(a, 3, "ddd").foe("drip", a + 4, a + 9, 3); m.gap(3); a = m.land(5, 3); m.gap(3); a = m.land(5, 5); m.gap(4); a = m.land(16, 4); m.lamp(a + 2).foe("dozer", a + 5, a + 9, 4).foe("dozer", a + 8, a + 13, 4).row(a + 6, 7, "ooo");
  // A hollow under the hill: slam the crates.
  a = m.land(14, 7); m.box(a + 4, 3, 7, 3, " ").row(a + 6, 6, "xx").row(a + 4, 3, "ddd").seed(a + 9, 3).row(a + 6, 10, "ddd"); a = m.gap(5); m.arc(a, 8, 5, 2);
  a = m.land(9, 5); m.put(a + 4, 5, "S").row(a + 2, 13, "=====").row(a + 2, 14, "ddddd"); m.row(a + 9, 16, "===").seed(a + 10, 17); a = m.land(14, 3); m.foe("moth", a + 2, a + 9, 6).foe("dozer", a + 5, a + 11, 3).row(a + 9, 6, "oHo");
  a = m.land(4, 5); a = m.land(4, 7); a = m.land(4, 9); m.gap(4); a = m.land(18, 3); m.bell(a + 10); return m.done(0, "Dewdrop Green", "meadow");
}
/* 2 — under the hill: wall jumps, toads, dark */
function glowroot() {
  const m = new Make(); let a = m.land(18, 3); m.roof(0, 18, 12).foe("dozer", 11, 16, 3).row(8, 6, "oo"); a = m.land(6, 5); m.roof(a, a + 6, 13); a = m.land(12, 3); m.foe("toad", a + 9, a + 9, 3).row(a + 3, 6, "%%%%").row(a + 3, 7, "dddd").roof(a, a + 12, 13);
  // The first shaft.
  a = m.land(14, 3); m.roof(a, a + 14, 21).box(a + 4, 6, 2, 9).box(a + 9, 3, 2, 9).row(a + 6, 7, "d").row(a + 7, 9, "d").row(a + 6, 11, "d").row(a, 13, "===").seed(a + 1, 14); a = m.land(12, 6); m.lamp(a + 3).roof(a, a + 12, 14).foe("drip", a + 5, a + 10, 6);
  a = m.gap(12); m.roof(a, a + 12, 15).lift(a + 1, 6, 3, 6, 0, 5).arc(a + 2, 9, 8, 1); a = m.land(12, 6); m.roof(a, a + 12, 15).foe("burr", a + 4, a + 9, 6).row(a + 5, 9, "%L%"); a = m.land(16, 3); m.roof(a, a + 16, 11).row(a + 4, 3, "^^").row(a + 9, 3, "^^^").arc(a + 8, 6, 5, 1).foe("moth", a + 5, a + 13, 7);
  // Crates hide a room below the ledge.
  a = m.land(12, 7); m.roof(a, a + 12, 15).box(a + 2, 2, 8, 4, " ").row(a + 5, 6, "xx").seed(a + 3, 3).row(a + 6, 3, "ddd"); m.box(a + 9, 2, 1, 3, "="); a = m.land(10, 4); m.lamp(a + 2).roof(a, a + 10, 13).foe("toad", a + 8, a + 8, 4);
  // The tall shaft.
  a = m.land(16, 4); m.roof(a, a + 16, 23).box(a + 3, 7, 2, 11).box(a + 8, 4, 2, 11).row(a + 10, 14, "===").row(a + 5, 8, "d").row(a + 7, 11, "d").row(a + 5, 14, "d").row(a + 7, 16, "d").row(a, 17, "===").seed(a + 1, 19); a = m.land(8, 9); m.roof(a, a + 8, 18).foe("dozer", a + 2, a + 6, 9); a = m.land(16, 5); m.roof(a, a + 16, 14).bell(a + 9); return m.done(1, "Glowroot Hollow", "cave");
}
/* 3 — treetops: thin branches, lifts, moths, the kite */
function canopy() {
  const m = new Make(); let a = m.land(14, 5); m.startY = 5; m.row(9, 8, "K"); a = m.gap(10); m.row(a + 1, 6, "====").row(a + 6, 8, "====").row(a + 6, 9, "dddd"); a = m.land(5, 7); m.foe("dozer", a, a + 4, 7); a = m.gap(15); m.lift(a + 1, 7, 3, 8, 0, 5).arc(a + 3, 10, 9, 1).foe("moth", a + 4, a + 12, 12);
  a = m.land(4, 6); a = m.gap(12); m.row(a + 1, 8, "===").row(a + 5, 11, "===").row(a + 9, 14, "===").row(a + 1, 15, "===").seed(a + 2, 17).foe("moth", a + 2, a + 9, 10); a = m.land(8, 6); m.lamp(a + 2).row(a + 4, 9, "oKo"); a = m.gap(18); m.arc(a + 1, 11, 7, 2).row(a + 8, 7, "===").arc(a + 11, 10, 6, 1).foe("moth", a + 3, a + 14, 8).seed(a + 9, 3).row(a + 8, 2, "===").put(a + 10, 3, "S");
  a = m.land(7, 7); m.foe("drip", a + 1, a + 5, 7); a = m.gap(14); m.lift(a + 1, 5, 3, 0, 7, 5).lift(a + 6, 12, 3, 0, -7, 5, 0.1).lift(a + 11, 6, 3, 0, 6, 5, 0.4).arc(a + 2, 13, 10, 1); a = m.land(9, 9); m.lamp(a + 2).foe("burr", a + 4, a + 8, 9); a = m.gap(16); m.row(a + 1, 10, "==").row(a + 5, 11, "==").row(a + 9, 12, "==").row(a + 13, 11, "==").foe("moth", a + 2, a + 13, 14).row(a + 8, 17, "====").seed(a + 11, 18).put(a + 9, 13, "S");
  a = m.land(5, 8); a = m.gap(5); m.arc(a, 11, 5, 1); a = m.land(16, 6); m.foe("dozer", a + 2, a + 6, 6).bell(a + 10); return m.done(2, "Canopy Swing", "tree");
}
/* 4 — the beetle king */
function kingsburrow() {
  const m = new Make(); let a = m.land(16, 3); m.roof(0, 16, 13).foe("dozer", 9, 14, 3).row(7, 6, "oo"); a = m.gap(9); m.roof(a, a + 9, 14).row(a + 3, 4, "===").arc(a, 7, 9, 1).foe("moth", a + 1, a + 7, 9); a = m.land(12, 4); m.roof(a, a + 12, 14).row(a + 3, 4, "^^").row(a + 8, 4, "^^").seed(a + 6, 9).row(a + 5, 7, "%%%"); a = m.land(14, 3); m.roof(a, a + 14, 21).box(a + 3, 6, 2, 8).box(a + 8, 3, 2, 8).row(a, 12, "===").seed(a + 1, 14).foe("burr", a + 10, a + 13, 3); a = m.gap(11); m.roof(a, a + 11, 15).lift(a + 1, 3, 3, 5, 3, 5).seed(a + 5, 10);
  a = m.land(12, 5); m.roof(a, a + 12, 14).lamp(a + 3).row(a + 6, 8, "HLH"); a = m.land(26, 3); m.roof(a, a + 26, 16).row(a + 6, 6, "===").row(a + 17, 6, "==="); m.boss = { a, b: a + 26, y: 3, hops: false }; const g = m.land(2, 3); m.roof(g, g + 2, 12).box(g, 3, 2, 9, "G"); a = m.land(14, 3); m.roof(a, a + 14, 13).bell(a + 7); return m.done(3, "The King's Burrow", "cave");
}
/* 5 — dusk: longer jumps, burrs, springs */
function amber() {
  const m = new Make(); let a = m.land(16, 4); m.startY = 4; m.foe("burr", 9, 14, 4).row(8, 7, "oLo"); a = m.gap(6); m.arc(a, 7, 6, 2); a = m.land(6, 5); a = m.gap(5); a = m.land(12, 7); m.foe("dozer", a + 2, a + 9, 7).foe("moth", a + 2, a + 9, 10).row(a + 4, 10, "%o%"); a = m.land(8, 3); m.put(a + 6, 3, "S").row(a + 1, 3, "ddd").row(a + 5, 13, "===").seed(a + 6, 15); a = m.land(10, 11); m.lamp(a + 6).foe("dozer", a + 1, a + 5, 11);
  a = m.gap(7); m.arc(a, 13, 7, 1); a = m.land(4, 8); a = m.gap(6); a = m.land(4, 6); a = m.gap(6); m.arc(a, 8, 6, 2); a = m.land(20, 4); m.foe("toad", a + 16, a + 16, 4).row(a + 4, 4, "^^").row(a + 8, 7, "%H%").row(a + 11, 4, "^^").foe("drip", a + 13, a + 15, 4); m.box(a + 17, 8, 3, 8).row(a + 12, 8, "===").row(a + 17, 16, "ddd").seed(a + 18, 17).box(a + 12, 11, 2, 6);
  a = m.land(10, 3); m.lamp(a + 6); a = m.gap(20); m.lift(a + 1, 4, 3, 5, 4, 5).lift(a + 11, 8, 3, 6, -4, 5, 0.5).arc(a + 3, 11, 14, 1).foe("moth", a + 6, a + 13, 11); a = m.land(14, 5); m.box(a + 5, 2, 8, 2, " ").row(a + 5, 4, "xx").seed(a + 11, 2).foe("burr", a + 8, a + 12, 5); a = m.land(4, 7); a = m.gap(5); a = m.land(16, 5); m.bell(a + 9); return m.done(4, "Amber Ridge", "dusk");
}
/* 6 — frost: slippery */
function frost() {
  const m = new Make(); let a = m.land(20, 3); m.foe("drip", 10, 16, 3).row(8, 6, "ooo"); a = m.land(8, 5); a = m.gap(4); a = m.land(8, 5); m.foe("dozer", a + 1, a + 6, 5); a = m.gap(4); a = m.land(12, 4); m.row(a + 5, 4, "^^").arc(a + 3, 7, 6, 1).row(a + 8, 7, "%K%"); a = m.gap(12); m.row(a + 1, 6, "===").row(a + 5, 8, "===").row(a + 9, 6, "===").seed(a + 6, 13).foe("moth", a + 2, a + 9, 10); a = m.land(10, 5); m.lamp(a + 3).foe("burr", a + 5, a + 8, 5);
  // Ice chimney.
  a = m.land(12, 5); m.box(a + 3, 8, 2, 9).box(a + 8, 5, 2, 9).row(a + 5, 9, "d").row(a + 7, 11, "d").row(a + 5, 13, "d").row(a, 16, "===").seed(a + 1, 18); a = m.land(12, 9); m.foe("dozer", a + 2, a + 9, 9).foe("toad", a + 10, a + 10, 9); a = m.gap(14); m.lift(a + 1, 9, 3, 7, 0, 4.6).arc(a + 2, 12, 10, 1); a = m.land(8, 7); m.lamp(a + 2); a = m.gap(5); a = m.land(3, 7); a = m.gap(5); a = m.land(3, 9); a = m.gap(5); a = m.land(14, 6); m.foe("drip", a + 3, a + 10, 6).foe("moth", a + 2, a + 11, 10).put(a + 7, 6, "S").row(a + 6, 14, "===").seed(a + 7, 16);
  a = m.land(6, 4); a = m.land(16, 4); m.foe("burr", a + 1, a + 5, 4).bell(a + 10); return m.done(5, "Frostfern Pass", "frost");
}
/* 7 — night: a bit of everything */
function midnight() {
  const m = new Make(); let a = m.land(15, 3); m.foe("dozer", 8, 13, 3).row(8, 6, "oLo"); a = m.gap(5); a = m.land(3, 4); a = m.gap(5); a = m.land(3, 6); m.foe("moth", a - 6, a + 6, 9); a = m.gap(6); a = m.land(12, 5); m.foe("toad", a + 10, a + 10, 5).row(a + 3, 5, "^").row(a + 6, 5, "^").row(a + 4, 8, "===").seed(a + 5, 12); a = m.gap(16); m.lift(a + 1, 5, 2, 4, 0, 4).lift(a + 9, 6, 2, 4, 0, 4, 0.5).arc(a + 3, 9, 11, 1); a = m.land(8, 6); m.lamp(a + 2).row(a + 4, 9, "HK");
  a = m.land(16, 3); m.roof(a, a + 16, 22).box(a + 4, 6, 2, 10).box(a + 10, 3, 2, 10).put(a + 7, 3, "S").foe("moth", a + 6, a + 9, 14).row(a, 14, "===").seed(a + 1, 16); a = m.land(8, 8); m.foe("burr", a + 1, a + 6, 8); a = m.gap(22); m.row(a + 2, 9, "==").row(a + 6, 10, "==").lift(a + 10, 7, 3, 0, 6, 4).row(a + 15, 12, "==").row(a + 19, 10, "==").foe("moth", a + 2, a + 9, 13).foe("moth", a + 13, a + 20, 14).row(a + 14, 4, "===").seed(a + 15, 5).put(a + 16, 5, "S"); a = m.land(8, 8); m.lamp(a + 3);
  a = m.gap(6); a = m.land(12, 5); m.foe("dozer", a + 1, a + 9, 5).foe("dozer", a + 4, a + 10, 5).foe("drip", a + 2, a + 9, 5); a = m.gap(6); m.arc(a, 8, 6, 2); a = m.land(16, 4); m.bell(a + 9); return m.done(6, "Midnight Thicket", "night");
}
/* 8 — the last tower */
function crown() {
  const m = new Make(); let a = m.land(14, 3); m.row(8, 6, "LoK"); a = m.gap(14); m.lift(a + 1, 4, 2, 3, 0, 3.6).lift(a + 8, 5, 2, 4, 0, 3.6, 0.5).foe("moth", a + 2, a + 11, 8).seed(a + 6, 9); a = m.land(8, 4); m.foe("burr", a + 1, a + 6, 4); a = m.land(16, 3); m.roof(a, a + 16, 23).box(a + 3, 6, 2, 12).box(a + 8, 3, 2, 12).foe("moth", a + 6, a + 7, 11, { speed: 1 }).row(a, 17, "===").seed(a + 1, 19); a = m.land(10, 6); m.lamp(a + 3).foe("toad", a + 8, a + 8, 6); a = m.gap(17); m.row(a + 1, 7, "==").row(a + 5, 9, "==").lift(a + 9, 8, 2, 5, 0, 4).foe("moth", a + 3, a + 12, 12).arc(a + 5, 13, 8, 1).seed(a + 9, 15); a = m.land(12, 5); m.lamp(a + 3).row(a + 6, 8, "HLH");
  a = m.land(30, 3); m.row(a + 6, 6, "===").row(a + 21, 6, "===").row(a + 13, 8, "===="); m.boss = { a, b: a + 30, y: 3, hops: true }; const g = m.land(2, 3); m.box(g, 3, 2, 14, "G"); a = m.land(16, 3); m.bell(a + 8); return m.done(7, "The Moonlit Crown", "night");
}

/* 9 — a mill stream: water wheels, a barn cellar behind a false wall, the first chime */
function millrace() {
  const m = new Make(); let a = m.land(22, 4); m.startY = 4; m.row(9, 7, "oJo").foe("dozer", 13, 20, 4).row(16, 4, "ddd");
  a = m.gap(16); m.wheel(a + 8, 5, 4.5, 4, 3, 16).arc(a + 4, 11, 9, 1); a = m.land(12, 5); m.foe("drip", a + 4, a + 9, 5).row(a + 5, 8, "%o%");
  // The cellar: walk through the foot of the hill.
  a = m.land(20, 10); m.hollow(a, 5, 15, 3).row(a + 4, 5, "dd").row(a + 7, 5, "dd").put(a + 10, 7, "C").seed(a + 13, 5).box(a - 3, 8, 3, 1, "=").foe("dozer", a + 6, a + 16, 10).row(a + 9, 10, "ddd");
  a = m.gap(5); a = m.land(26, 4); m.lamp(a + 2).chime(a + 6, 4, 9, [[a + 9, 4], [a + 11, 7], [a + 13, 4], [a + 15, 7], [a + 17, 4], [a + 19, 7], [a + 21, 4], [a + 23, 7]]).foe("moth", a + 10, a + 22, 10);
  a = m.gap(26); m.wheel(a + 7, 5, 4.5, 4, 3, 15).wheel(a + 19, 7, 4.5, 4, 3, -15).row(a + 12, 15, "===").seed(a + 13, 17).arc(a + 15, 13, 8, 1); a = m.land(10, 7); m.lamp(a + 3).row(a + 5, 10, "HJ");
  a = m.land(6, 9); a = m.land(6, 11); m.foe("dozer", a, a + 5, 11); a = m.land(16, 5); m.foe("dozer", a + 3, a + 7, 5).foe("dozer", a + 6, a + 10, 5).foe("dozer", a + 9, a + 13, 5).foe("drip", a + 10, a + 14, 5).foe("drip", a + 12, a + 15, 5).row(a + 6, 9, "ddddd"); a = m.gap(12); m.wheel(a + 6, 5, 4, 3, 3, 14); a = m.land(8, 6); m.put(a + 3, 6, "S").row(a + 1, 14, "=====").seed(a + 3, 16);
  a = m.land(6, 4); a = m.land(24, 4); m.foe("dozer", a + 2, a + 7, 4).row(a + 10, 4, "ddd").bell(a + 15); return m.done(8, "Millrace", "meadow");
}
/* 10 — breathing caves: warm wind, thorns, the pebble coat, two hidden rooms */
function breathing() {
  const m = new Make(30); let a = m.land(20, 4); m.startY = 4; m.roof(a, a + 20, 14).foe("toad", 17, 17, 4).row(9, 7, "oPo"); a = m.land(14, 4); m.roof(a, a + 14, 13).row(a + 3, 4, "^^^").row(a + 9, 4, "^^").arc(a + 2, 7, 5, 1).foe("burr", a + 6, a + 8, 4);
  a = m.land(4, 4); m.roof(a, a + 4, 24).wind(a, 4, 4, 10).row(a + 1, 7, "dd").row(a + 1, 10, "dd"); a = m.land(16, 12); m.roof(a, a + 16, 21).foe("dozer", a + 3, a + 12, 12).hollow(a + 10, 7, 6, 3).row(a + 11, 7, "dd").seed(a + 14, 7); a = m.land(12, 7); m.roof(a, a + 12, 17).lamp(a + 4).foe("drip", a + 6, a + 10, 7);
  a = m.gap(18); m.roof(a, a + 18, 22).wind(a + 2, 0, 3, 13).wind(a + 8, 0, 3, 13).wind(a + 14, 0, 3, 13).row(a + 5, 10, "ddd").row(a + 11, 10, "ddd").foe("moth", a + 3, a + 15, 7).row(a + 5, 12, "===").seed(a + 6, 14);
  a = m.land(20, 8); m.roof(a, a + 20, 18).row(a + 4, 8, "^^").row(a + 8, 8, "^^").row(a + 12, 8, "^^").row(a + 5, 11, "%P%").foe("burr", a + 14, a + 18, 8).foe("moth", a + 3, a + 15, 13); a = m.land(12, 5); m.roof(a, a + 12, 16).lamp(a + 3).put(a + 7, 8, "H");
  a = m.land(18, 11); m.roof(a, a + 18, 22).hollow(a, 5, 14, 4).row(a + 3, 5, "ddd").put(a + 8, 8, "C").seed(a + 12, 5).box(a - 3, 8, 3, 1, "=").foe("toad", a + 15, a + 15, 11).foe("dozer", a + 4, a + 11, 11);
  a = m.gap(20); m.roof(a, a + 20, 23).wind(a + 1, 0, 3, 13).lift(a + 6, 10, 3, 5, 0, 5).wind(a + 15, 0, 3, 13).arc(a + 5, 14, 9, 1); a = m.land(10, 9); m.roof(a, a + 10, 19).foe("burr", a + 3, a + 8, 9); a = m.land(24, 4); m.roof(a, a + 24, 16).foe("dozer", a + 4, a + 9, 4).bell(a + 15); return m.done(9, "The Breathing Caves", "cave");
}
/* 11 — one enormous oak: in at the roots, up the inside on warm wind, out along a branch */
function oldoak() {
  const m = new Make(64); let a = m.land(16, 4); m.startY = 4; m.row(8, 7, "oKo").foe("dozer", 10, 15, 4); a = m.land(26, 4); const w = a + 25; m.box(a, 9, 2, 47).box(w - 1, 4, 2, 43);
  // The trunk, floor by floor.
  m.bark = { x: a + 1, y: 4, w: 24, h: 53 };
  m.row(a + 18, 7, "=====").row(a + 11, 10, "=====").row(a + 4, 13, "=====").foe("drip", a + 12, a + 15, 11).row(a + 12, 11, "ddd"); m.wind(a + 2, 14, 2, 8).row(a + 4, 21, "======").row(a + 13, 21, "=====").foe("dozer", a + 13, a + 17, 22).lamp(a + 8, 22).row(a + 4, 22, "ddd").row(a + 20, 24, "====").row(a + 18, 16, "======").seed(a + 22, 17);
  m.row(a + 12, 27, "======").foe("moth", a + 5, a + 20, 25); m.lift(a + 5, 28, 4, 0, 7, 6).row(a + 9, 36, "=====").put(a + 11, 39, "J").foe("dozer", a + 9, a + 13, 37); m.wind(a + 19, 36, 3, 9).row(a + 15, 36, "====").row(a + 19, 33, "===").row(a + 14, 44, "=====").row(a + 15, 45, "ddd").row(a + 3, 40, "====").seed(a + 4, 42);
  m.row(a + 6, 47, "======").lamp(a + 8, 48).row(a + 14, 50, "====").foe("moth", a + 8, a + 20, 53); m.row(a + 20, 48, "===="); a = m.gap(12); m.box(a, 44, 12, 3);
  // Out on the branch, high over the wood.
  m.foe("dozer", a + 3, a + 9, 47).row(a + 5, 50, "oHo"); a = m.gap(20); m.row(a + 2, 48, "===").row(a + 7, 50, "===").wind(a + 12, 38, 3, 14).row(a + 16, 50, "===").arc(a + 6, 53, 7, 1).row(a + 7, 56, "===").seed(a + 8, 58).foe("moth", a + 3, a + 15, 54); a = m.gap(20); m.box(a, 43, 20, 3).bell(a + 12, 46); return m.done(10, "The Old Oak", "tree");
}
/* 12 — a dusk fair in the wood: everything at once */
function fair() {
  const m = new Make(28); let a = m.land(20, 4); m.startY = 4; m.row(9, 7, "KoL").foe("burr", 12, 18, 4); a = m.gap(16); m.wheel(a + 8, 5, 4.5, 5, 2, 13).arc(a + 5, 12, 7, 1).foe("moth", a + 3, a + 13, 13); a = m.land(26, 6); m.foe("toad", a + 24, a + 24, 6).chime(a + 3, 6, 9, [[a + 6, 9], [a + 8, 9], [a + 10, 6], [a + 12, 9], [a + 14, 11], [a + 16, 9], [a + 18, 6], [a + 20, 9]]).row(a + 13, 9, "===");
  a = m.gap(6); a = m.land(12, 8); m.lamp(a + 3).foe("dozer", a + 5, a + 10, 8).row(a + 6, 11, "HPJ"); a = m.gap(24); m.wind(a + 2, 0, 3, 13).wheel(a + 12, 9, 4.5, 4, 3, -14).wind(a + 19, 0, 3, 13).row(a + 10, 15, "=====").seed(a + 12, 17).foe("moth", a + 5, a + 19, 19);
  a = m.land(22, 13); m.hollow(a, 7, 17, 3).row(a + 3, 7, "dd").put(a + 7, 9, "C").row(a + 9, 7, "dd").seed(a + 15, 7).box(a - 4, 6, 4, 1, "=").foe("burr", a + 5, a + 8, 13).foe("dozer", a + 13, a + 19, 13).row(a + 8, 16, "ooo"); a = m.land(14, 5); m.lamp(a + 4).foe("drip", a + 7, a + 12, 5).foe("drip", a + 5, a + 10, 5);
  a = m.gap(30); m.wheel(a + 6, 5, 4, 4, 3, 13).lift(a + 12, 8, 3, 5, 0, 5).wheel(a + 24, 7, 4, 4, 3, -13).arc(a + 9, 14, 12, 1); a = m.land(8, 7); m.put(a + 4, 7, "S").row(a + 2, 15, "=====").seed(a + 4, 17).row(a + 2, 16, "dd"); a = m.land(16, 5); m.foe("dozer", a + 2, a + 6, 5).foe("dozer", a + 5, a + 9, 5).foe("dozer", a + 8, a + 12, 5).foe("dozer", a + 10, a + 14, 5).foe("drip", a + 9, a + 14, 5).row(a + 5, 9, "dddddd"); a = m.land(24, 4); m.bell(a + 14); return m.done(11, "Dusk Fair", "dusk");
}
/* 13 — hills: belly slides, pill bugs that roll, moles */
function tumble() {
  const m = new Make(26); let a = m.land(12, 3); m.row(7, 3, "ddd"); a = m.hill(7); m.land(7, 7); m.row(a + 9, 10, "oJo"); a = m.hill(3); let b = m.land(14, 3); m.foe("dozer", b + 2, b + 6, 3).foe("dozer", b + 4, b + 8, 3).foe("dozer", b + 7, b + 11, 3).row(b + 2, 3, "ddddddddd");
  a = m.hill(6, true); a = m.land(8, 6); m.foe("mole", a + 3, a + 6, 6); m.gap(5); m.arc(a + 8, 9, 5, 1); a = m.land(4, 6); const r0 = m.at; m.hill(10); a = m.land(5, 10); m.hill(6); m.land(4, 6); m.roll(r0 - 3, m.at - 2); m.row(a + 1, 14, "===").seed(a + 2, 17);
  a = m.land(8, 4); m.lamp(a + 4); a = m.land(4, 6); m.put(a + 1, 6, "S"); a = m.land(6, 13); m.row(a + 2, 16, "HCo"); a = m.hill(5); b = m.land(6, 5); m.row(a + 2, 13, "d").row(a + 5, 12, "d").row(a + 8, 10, "d").row(a + 11, 9, "d").row(b, 5, "dddd"); m.gap(7); m.arc(b + 6, 8, 7, 2); a = m.land(16, 4); m.foe("wasp", a + 3, a + 12, 8.2, { amp: 3.2 }).row(a + 6, 7, "%L%").row(a + 11, 4, "^^");
  // A hollow hill: walk in at the foot of the slope.
  a = m.hill(10); b = m.land(16, 10); m.hollow(b, 4, 13, 3).box(b - 12, 4, 12, 3, " ").row(b + 3, 4, "ddd").seed(b + 10, 4).foe("mole", b + 4, b + 9, 10).foe("wasp", b + 3, b + 13, 14.2, { amp: 3.4 }).row(b + 6, 13, "ooo"); for (let x = b - 12; x < b; x++) if (x < b - 10) m.row(x, 7, " "); a = m.hill(4); a = m.land(10, 4); m.lamp(a + 4);
  a = m.hill(8, true); a = m.land(5, 8); a = m.hill(4, true); a = m.land(6, 4); a = m.hill(8, true); a = m.land(5, 8); m.roll(a - 14, a + 3, 4); m.wind(a + 5, 0, 3, 16); m.gap(9); m.row(a + 9, 14, "====").seed(a + 11, 16); a = m.land(8, 9); a = m.hill(3); a = m.land(24, 3); m.foe("dozer", a + 3, a + 7, 3).foe("drip", a + 5, a + 10, 3).row(a, 3, "ddddddd").bell(a + 16); return m.done(12, "Tumbledown Hill", "meadow");
}
/* 14 — under the lily pads: swimming */
function sunken() {
  const m = new Make(26); let a = m.land(14, 10); m.startY = 10; m.row(8, 13, "oKo"); a = m.pool(26, 3, 10); m.arc(a + 3, 5, 6, 1).arc(a + 14, 6, 7, -1).foe("fin", a + 7, a + 19, 5.2, { amp: 0.8 }).row(a + 8, 11, "====").row(a + 9, 12, "dd").box(a + 12, 3, 2, 3).row(a + 20, 3, "^^");
  a = m.land(9, 11); m.foe("drip", a + 2, a + 7, 11).row(a + 4, 14, "%P%"); a = m.pool(34, 1, 11); m.box(a + 7, 5, 3, 7).box(a + 16, 1, 3, 6).foe("jelly", a + 13, a + 13, 2, { amp: 4 }).foe("jelly", a + 22, a + 22, 3, { amp: 4.5 }).foe("fin", a + 11, a + 15, 8, { amp: 0.5 }).row(a + 6, 2, "ddddd").row(a + 20, 8, "dddd").box(a + 26, 4, 8, 7).box(a + 27, 5, 6, 3, " ").box(a + 25, 5, 2, 2, " ").seed(a + 31, 5).row(a + 28, 5, "dd");
  a = m.land(10, 12); m.lamp(a + 4).foe("toad", a + 9, a + 9, 12); a = m.pool(40, 0, 12); // a long dive under the roots
  m.box(a + 6, 7, 12, 6).row(a + 6, 13, "").box(a + 24, 5, 10, 8).foe("fin", a + 7, a + 16, 4, { amp: 1.4 }).foe("jelly", a + 21, a + 21, 1, { amp: 6 }).foe("fin", a + 25, a + 35, 2.6, { amp: 0.7 }).row(a + 8, 1, "ddd").row(a + 14, 4, "ddd").row(a + 26, 2, "dddd").chime(a + 36, 0, 10, [[a + 33, 2], [a + 30, 3], [a + 27, 1], [a + 24, 3], [a + 21, 5], [a + 19, 8], [a + 21, 10]]).seed(a + 12, 15).row(a + 11, 14, "===").row(a + 27, 13, "oHo");
  a = m.land(8, 12); m.lamp(a + 3); a = m.gap(12); m.lift(a + 1, 12, 3, 6, 0, 5).foe("wasp", a + 2, a + 10, 16.2, { amp: 3 }).row(a + 8, 5, "====").seed(a + 9, 7).wind(a + 6, 0, 2, 13); a = m.pool(16, 4, 11); m.foe("fin", a + 3, a + 13, 7, { amp: 1.5 }).foe("jelly", a + 8, a + 8, 4.4, { amp: 4 }); a = m.land(20, 12); m.bell(a + 11); return m.done(13, "The Sunken Garden", "pond");
}
/* 15 — the weir and its carp */
function weir() {
  const m = new Make(24); let a = m.land(14, 8); m.startY = 8; m.row(8, 11, "oLo"); a = m.pool(18, 3, 8); m.foe("fin", a + 4, a + 14, 5, { amp: 1 }).arc(a + 4, 5, 9, 1).seed(a + 9, 14).row(a + 7, 10, "=====").row(a + 8, 13, "==="); a = m.land(6, 9); a = m.gap(20); m.wheel(a + 5, 8, 4, 4, 3, 12).wheel(a + 15, 9, 4, 4, 3, -12).arc(a + 7, 15, 7, 1).seed(a + 10, 4).row(a + 9, 3, "===").wind(a + 9, 0, 3, 12); a = m.land(12, 9); m.lamp(a + 4).foe("spider", a + 8, a + 8, 14, { amp: 4.6 }).row(a + 2, 12, "H J").box(a + 7, 15, 4, 2);
  a = m.pool(20, 1, 9); m.foe("jelly", a + 6, a + 6, 1.5, { amp: 5 }).foe("jelly", a + 13, a + 13, 1.5, { amp: 5, phase: 0.5 }).seed(a + 10, 1).row(a + 8, 2, "ddddd"); a = m.land(10, 9); m.lamp(a + 3).row(a + 5, 12, "HPH");
  // The arena: a bank each side, the pool between.
  a = m.land(7, 8); m.pool(14, 2, 8); m.land(7, 8); m.row(a + 9, 10, "===").row(a + 16, 10, "==="); m.boss = { a, b: a + 28, y: 8, hops: false, kind: "carp" }; const g = m.land(2, 8); m.box(g, 8, 2, 14, "G"); a = m.land(16, 8); m.bell(a + 8); return m.done(14, "Carp Weir", "pond");
}
/* 16 — up through the paper nest to the queen */
function nest() {
  const m = new Make(26); let a = m.land(14, 4); m.startY = 4; m.row(8, 7, "oJo").foe("spider", 12, 12, 10, { amp: 5.2 }); a = m.gap(14); m.row(a + 1, 6, "===").row(a + 6, 8, "===").row(a + 11, 10, "===").foe("wasp", a + 1, a + 12, 13.5, { amp: 3.6 }).arc(a + 2, 11, 10, 1); a = m.land(10, 9); m.foe("mole", a + 3, a + 7, 9); a = m.hill(13, true); a = m.land(7, 13); m.lamp(a + 3); a = m.hill(8);
  a = m.land(8, 8); m.foe("spider", a + 4, a + 4, 13.5, { amp: 5 }).row(a + 2, 16, "=====").seed(a + 4, 18); a = m.gap(18); m.lift(a + 1, 6, 3, 0, 6, 5).wind(a + 6, 0, 3, 14).row(a + 11, 13, "===").lift(a + 14, 12, 3, 0, -6, 5).foe("wasp", a + 3, a + 15, 17, { amp: 3 }).seed(a + 7, 16); a = m.land(12, 7); m.roll(a + 1, a + 10, 4).row(a + 3, 11, "%C%").foe("spider", a + 9, a + 9, 13, { amp: 5 }); a = m.gap(6); m.arc(a, 10, 6, 1); a = m.land(8, 7); m.put(a + 5, 7, "S").row(a + 4, 16, "====").seed(a + 6, 18); a = m.land(10, 10); m.lamp(a + 4).row(a + 6, 13, "HLH");
  a = m.land(26, 6); m.row(a + 5, 9, "===").row(a + 18, 9, "==="); m.boss = { a, b: a + 26, y: 6, hops: false, kind: "hornet" }; const g = m.land(2, 6); m.box(g, 6, 2, 18, "G"); a = m.land(16, 6); m.bell(a + 8); return m.done(15, "The Paper Nest", "dusk");
}
export const LEVELS: Level[] = [dewdrop(), glowroot(), canopy(), kingsburrow(), amber(), frost(), midnight(), crown(), millrace(), breathing(), oldoak(), fair(), tumble(), sunken(), weir(), nest()];
