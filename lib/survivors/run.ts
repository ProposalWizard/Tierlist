/**
 * ONE MATCH of Tackle Storm, start to whistle: no pictures, no page, the same every time for the same seed and thumbs.
 * x runs across, y up the screen, z is height; metres. The ball's size, gravity, bounce and bend are the site's shared 3D ones (lib/star/play3d).
 * One to four footballers. Online, the host's copy decides; everybody else runs a PUPPET copy (`puppet`): the same men run and the same balls fly,
 * but nobody falls, scores or levels up until the host says so (lib/survivors/net.ts).
 * Nothing is made anew while it runs: men, balls, bodies and what they drop all come out of pools filled at the start.
 */
import { AIR_DRAG, BALL_R, BOUNCE_H, BOUNCE_SPIN_KEEP, BOUNCE_VZ, CURL_K, G, GROUND_FRICTION, MIN_BOUNCE_VZ } from "../star/play3d/constants";
import { newBall, stepBall3d, type Ball3, type GoalShape } from "../star/play3d/ball";
import { makeRng, type Rng } from "../star/play3d/rng";
import { AGAIN, BIG_MEN, BOSS_AT, FULL, GROUNDS, KIND, KINDS, MORE, MOST, MOVES, MOVE_IDS, PASSIVE_IDS, SLOTS, TOP_MOVE, WAVES, meanness, needFor, topOf, toughness, type GroundId, type KindName, type MoreId, type MoveId, type MoveNumbers, type PassiveId } from "./data";
import { KITS, KIT_AT, climb, type KitItem } from "./kit";
import { PLACES, ROUTE, landOf, type Land, type PlaceId } from "./places";
import { FILL, HOLD, REACH, RING, nextEvent, rollItem, rollRare, setOut, type EventKind, type Mouth, type Runner, type Smoke, type Stand } from "./world";

export const STEP = 1 / 60;
export const MOUTH: GoalShape = { x1: -4.1, x2: 4.1, h: 3.3, back: 2.6 };
/** how high a ball can still hit a man of size 1 */
const TALL = 2.7, HERO_R = 0.52, CELL = 1.7, SIDE = 64, HALF = (SIDE * CELL) / 2, APART = 40;
const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v), hyp = Math.hypot;
/** how wide a big man lands */
export const LAND = (kind: number) => (kind === KIND.bear ? 4.8 : 3.7);

export const enum Do { Run, Wind, Go, Rest, Down, Enter }
export class Man {
  id = 0; /** where he is in the list */ i = 0; kind = 0; /** which club he turned up with */ club = 0; x = 0; y = 0; vx = 0; vy = 0; /** shoved about, on top of his own running */ kx = 0; ky = 0; z = 0; vz = 0; hp = 1; full = 1; face = 0; ph = 0; flash = 0; bite = 0; act: Do = Do.Run; t = 0; tx = 0; ty = 0; orb = 0; slid = 0; seed = 0; r = 0.6; heavy = 1; turn = 0; more = 0; /** wet through, and slower for it */ wet = 0; pulse = 0; /** alight: seconds left, how much a go, and when next */ burn = 0; hot = 0; tick = 0; /** he carries something from the kit */ gift = false; /** online: how far he is from where the host has him, and when we last heard */ ex = 0; ey = 0; heard = 0;
}
export interface Body { kind: number; club: number; seed: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; dir: number; face: number; tilt: number; w: number; t: number; on: boolean }
export type ShotKind = MoveId | "goal" | "foe";
export class Shot {
  on = false; kind: ShotKind = "strike"; by = 0; x = 0; y = 0; z = 0; vx = 0; vy = 0; vz = 0; spin = 0; dmg = 0; through = 0; r = 0.3; t = 0; last = 1; left = 0; splash = 0; to: Man | null = null; loose = false; wasPass = false; great = false; still = 0; /** sent out by another ball */ spare = false; /** men it has bounced on to */ pin = 0; seen = new Int32Array(12); n = 0; ball: Ball3 = newBall(0, 0);
  saw(id: number) { for (let i = 0; i < 12; i++) if (this.seen[i] === id) return true; return false; }
  see(id: number) { this.seen[this.n++ % 12] = id; }
}
export const enum Drop { Ball, Boot, Gold, Orange, Coin, Bag, Whistle, Golden, Kit }
export interface Loot { on: boolean; what: Drop; n: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; pull: number; to: number; t: number; rest: boolean; turn: number }
export interface Slot { id: MoveId; lv: number; great: boolean; cd: number; /** time it stays on (keepie-uppies) */ on: number }
export type Pick = { what: "move"; id: MoveId; lv: number; great?: boolean } | { what: "passive"; id: PassiveId; lv: number } | { what: "more"; id: MoreId; lv: number } | { what: "orange" } | { what: "coins"; n: number };
export type Heard = "kick" | "hard" | "pass" | "hit" | "down" | "big" | "thump" | "ring" | "slide" | "hurt" | "ball" | "level" | "goalup" | "goaldown" | "goal" | "save" | "post" | "boss" | "bossdown" | "stampede" | "orange" | "coin" | "bag" | "whistle" | "warn" | "land" | "over" | "win" | "touch" | "goldenup" | "golden" | "card" | "throw" | "spray" | "bite" | "captain" | "fallen" | "revive" | "pow" | "chest" | "kit" | "poor" | "dearer" | "live" | "open" | "walk" | "runner" | "caught" | "away" | "plot" | "wet" | "smoke" | "burst" | "block" | "wind" | "mini" | "sale";
export interface Note { what: Heard; x: number; y: number; z: number; k: number; /** how hard it hit */ n: number; /** a double hit */ c: boolean; /** whose */ h: number }
export interface GoalUp { on: boolean; x: number; y: number; t: number; left: number; n: number; shots: number; /** seconds since it went in, or -1 */ scored: number; by: number; aim: number; cd: number; near: boolean; /** paid for at the penalty spot */ prize: boolean; keeper: { x: number; hx: number; hz: number; to: number; tz: number; t: number; dive: number; ph: number } }
/** a ring that runs out from a point and knocks back whoever it meets */
export interface Pulse { on: boolean; x: number; y: number; r: number; max: number; v: number; dmg: number; shove: number; by: string; id: number; h: number; t: number; golden: boolean; stun: boolean }
export interface Patch { on: boolean; x: number; y: number; r: number; t: number; last: number; dmg: number; tick: number; h: number; great: boolean }
export interface Dog { x: number; y: number; vx: number; vy: number; face: number; ph: number; to: number; cd: number; home: number }
export interface Built { start: MoveId; gifts: Record<PassiveId, number> }
export const BARE: Built = { start: "strike", gifts: { power: 0, pace: 0, stamina: 0, touch: 0, bag: 0, quick: 0, luck: 0, reach: 0 } };
const NONE = new Uint16Array(KITS.length), K = KIT_AT;
const SHOTS = 190, BODIES = 150, LOOT = 420, NOTES = 160, PULSES = 10, PATCHES = 14;
export const DOGS = 6;
const COUNTED: MoveId[] = ["strike", "curler", "freekick", "volley", "onetwo", "dog", "spray"];

export class Hero {
  x = 0; y = 0; vx = 0; vy = 0; ix = 0; iy = 0; face = Math.PI / 2; hp = 100; max = 100; speed = 5.1; ph = 0; hurt = 9; safe = 0; kick = 9; head = 9; slide = 0; sdx = 0; sdy = 0; z = 0; vz = 0; /** a card was shown: slower for a moment */ slow = 0;
  /** the ball at his feet */ feet = { x: 0, y: 0.8, vx: 0, vy: 0, gone: 0, next: 0 };
  /** the balls circling him */ orbs = new Float32Array(48); orbN = 0; orbA = 0; ringAt = 0; dogs: Dog[] = []; dogN = 0;
  moves: Slot[] = []; passives: { id: PassiveId; lv: number }[] = []; more: Record<MoreId, number> = { power: 0, quick: 0, stamina: 0 }; choices: Pick[] = []; found: Pick[] = []; /** coins in the last bag */ cash = 0; again = AGAIN; picked = true;
  power = 1; quick = 1; bag = 0; touch = 2.3; mend = 0; pace = 1; luck = 0.06; wide = 1; downs = 0; hits: Record<string, number> = {};
  /** online: lying down till a mate gets to him; left for good; played by somebody else's phone */ out = false; rise = 0; gone = false; remote = false; /** what the whole team has found */ kit: Uint16Array = NONE; /** how hard a knock lands */ soft = 1; /** hot streak: men down just now, and how long it lasts */ hot = 0; hotFor = 0; bus = 0; wall = 0; drip = 0; spare = 0; kicks = 0; ex = 0; ey = 0; slides = 0; asked = 0;
  /** how much of the pitch this screen shows round him */ view = { w: 10.5, up: 25, down: 14.5 };
  queue: { id: MoveId; t: number; k: number; of: number; on: boolean }[] = []; slideId = 0;
  constructor(public i: number, public from: Built) { for (let k = 0; k < 48; k++) this.queue.push({ id: "strike", t: 0, k: 0, of: 1, on: false }); for (let k = 0; k < DOGS; k++) this.dogs.push({ x: 0, y: 0, vx: 0, vy: 0, face: 0, ph: k, to: 0, cd: 0, home: 0 }); this.moves.push({ id: from.start, lv: 1, great: false, cd: 0.35, on: 0 }); this.sums(); this.hp = this.max; }
  lv(id: PassiveId) { for (const p of this.passives) if (p.id === id) return p.lv; return 0; }
  /** what he is worth right now, from his gifts and what he has picked up */
  sums() {
    const g = this.from.gifts, m = this.more, k = this.kit, max = Math.max(10, Math.round(100 * (1 + g.stamina + this.lv("stamina") * 0.18 + m.stamina * MORE.stamina.each + k[K.pie] * 0.12) * Math.pow(0.5, k[K.glass]))); if (max > this.max) this.hp += max - this.max; this.max = max; this.hp = Math.min(this.hp, max); this.mend = this.lv("stamina") * 0.45;
    this.power = (1 + g.power + this.lv("power") * 0.16 + m.power * MORE.power.each + k[K.pump] * 0.06) * Math.pow(2, k[K.glass]) * Math.pow(1.5, k[K.pants]); this.quick = Math.max(0.16, (Math.max(0.36, 1 - g.quick - this.lv("quick") * 0.085 - m.quick * MORE.quick.each) / (1 + k[K.laces] * 0.07)) * Math.pow(0.74, k[K.clock]) * Math.pow(1.18, k[K.muddy])); this.bag = this.lv("bag"); this.touch = 2.3 * (1 + (g.touch ?? 0) + this.lv("touch") * 0.5 + k[K.gloves] * 0.3); this.pace = (1 + g.pace + this.lv("pace") * 0.085 + climb(0.07, k[K.studs])) * Math.pow(1.22, k[K.hot]); this.luck = 0.06 + (g.luck ?? 0) + this.lv("luck") * 0.08 + climb(0.07, k[K.scarf]); this.wide = (1 + (g.reach ?? 0) + this.lv("reach") * 0.11 + k[K.pump] * 0.06) * Math.pow(1.45, k[K.muddy]); this.soft = Math.pow(1.35, k[K.hot]) / (1 + 0.1 * k[K.pads]);
  }
  nums(s: Slot): MoveNumbers { const m = MOVES[s.id]; return s.great ? m.best : m.at[s.lv - 1]; }
  get here() { return !this.out && !this.gone; }
}

export class Run {
  t = 0; phase: "play" | "level" | "bag" | "over" | "walk" = "play"; won = false; rng: Rng; heroes: Hero[] = []; /** whose screen this is */ me = 0; puppet = false; ground: GroundId; hard: number;
  men: Man[] = []; n = 0; shots: Shot[] = []; bodies: Body[] = []; loot: Loot[] = []; notes: Note[] = []; heard = 0; pulses: Pulse[] = []; patches: Patch[] = [];
  level = 1; xp = 0; need = 1; owed = 0; bags = 0; downs = 0; goals = 0; bosses = 0; coins = 0; boss: Man | null = null; /** coins to take home; `coins` is what you can spend here */ bank = 0; /** picks made, so a late one cannot answer the wrong question */ asks = 0;
  /** which step of the way, where that is, and when you walked in */ leg = 0; place: PlaceId = "park"; land: Land = landOf("park"); entered = 0; /** the walk through the tunnel: seconds left, and the page can hold it till the pictures are there */ walk = 0; wait = false;
  kit = new Uint16Array(KITS.length); stands: Stand[] = []; mouths: Mouth[] = []; runner: Runner = { on: false, kind: "fan", x: 0, y: 0, vx: 0, vy: 0, face: 0, ph: 0, left: 0, item: 0, turn: 0 }; smokes: Smoke[] = [0, 1, 2].map(() => ({ on: false, x: 0, y: 0, r: 0, t: 0, last: 1, col: 0 })); /** you wound him up: that many more big men, that many more things */ wound = 0; tunnels = 0; pens = 0; caught = 0; /** when you got to the third place */ third = 0; private lastEvent: EventKind | "" = ""; private nextEv = 34; private nextCap = 48; private nextGold = 11; private nextRush = 26; private rushN = 0; private chain = 0; private clocks = { roar: 20, magnet: 30 }; private heal = 0;
  goal: GoalUp = { on: false, x: 0, y: 0, t: 0, left: 0, n: 0, shots: 0, scored: -1, by: 0, aim: NaN, cd: 0, near: false, prize: false, keeper: { x: 0, hx: 0, hz: 1.2, to: 0, tz: 1, t: 9, dive: -1, ph: 0 } };
  /** online: everybody who went down since the last message */ onFell: ((m: Man, dx: number, dy: number, shove: number, drop: number) => void) | null = null; onGoalShot: ((s: Shot, h: Hero) => void) | null = null;
  private nextGoal = 32; private grid = new Int32Array(SIDE * SIDE); private link = new Int32Array(MOST + 12); private gx = 0; private gy = 0; private ids = 1; private due = 0; private wave = 0; private loops = 0; private joined = 0; private clubs: number;
  constructor(seed: number, from: Built | Built[] = BARE, ground: GroundId = "park") {
    this.rng = makeRng(seed); this.ground = ground; this.hard = GROUNDS.find((g) => g.id === ground)?.hard ?? 1; const all = Array.isArray(from) ? from : [from]; all.forEach((b, i) => { const h = new Hero(i, b); h.x = (i - (all.length - 1) / 2) * 2; h.feet.x = h.x; h.kit = this.kit; this.heroes.push(h); });
    for (let i = 0; i < MOST + 12; i++) { const m = new Man(); m.i = i; this.men.push(m); } for (let i = 0; i < SHOTS; i++) this.shots.push(new Shot()); for (let i = 0; i < PULSES; i++) this.pulses.push({ on: false, x: 0, y: 0, r: 0, max: 0, v: 0, dmg: 0, shove: 0, by: "", id: 0, h: 0, t: 0, golden: false, stun: false }); for (let i = 0; i < PATCHES; i++) this.patches.push({ on: false, x: 0, y: 0, r: 0, t: 0, last: 0, dmg: 0, tick: 0, h: 0, great: false });
    for (let i = 0; i < BODIES; i++) this.bodies.push({ kind: 0, club: 0, seed: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, dir: 0, face: 0, tilt: 0, w: 0, t: 0, on: false }); for (let i = 0; i < LOOT; i++) this.loot.push({ on: false, what: 0, n: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, pull: 0, to: 0, t: 0, rest: false, turn: 0 }); for (let i = 0; i < NOTES; i++) this.notes.push({ what: "hit", x: 0, y: 0, z: 0, k: 0, n: 0, c: false, h: 0 });
    this.need = this.needs(1); this.clubs = (this.rng() * 6) | 0;
    this.enter("park", 0);
    for (let i = 0; i < 4 * all.length; i++) { const h = this.heroes[i % all.length], a = 0.5 + i * 0.7; this.drop(Drop.Ball, 1, h.x + Math.cos(a) * 3.2, h.y + Math.sin(a) * 3.2, 0.3); }
  }
  /* ---------- what one screen asks about ---------- */
  get hero() { return this.heroes[this.me]; } get feet() { return this.hero.feet; } get moves() { return this.hero.moves; } get passives() { return this.hero.passives; } get choices() { return this.hero.choices; } get found() { return this.hero.found; } get hits() { return this.hero.hits; }
  get ix() { return this.hero.ix; } set ix(v: number) { this.hero.ix = v; } get iy() { return this.hero.iy; } set iy(v: number) { this.hero.iy = v; }
  nums(s: Slot) { return this.hero.nums(s); }
  /** how many of you are still in it */ get team() { let n = 0; for (const h of this.heroes) if (!h.gone) n++; return Math.max(1, n); }
  private needs(l: number) { return Math.round(needFor(l) * (1 + (this.heroes.length - 1) * 0.55)); }
  say(what: Heard, x: number, y: number, z = 0, k = 1, n = 0, c = false, h = this.me) { if (this.heard < NOTES) { const q = this.notes[this.heard++]; q.what = what; q.x = x; q.y = y; q.z = z; q.k = k; q.n = n; q.c = c; q.h = h; } }
  /** the nearest footballer still on his feet */
  near(x: number, y: number): Hero { let b = this.heroes[0], bd = 1e18; for (const h of this.heroes) { if (!h.here) continue; const d = (h.x - x) ** 2 + (h.y - y) ** 2; if (d < bd) { bd = d; b = h; } } return b; }
  private some(): Hero { const l = this.heroes.filter((h) => h.here); return l.length ? l[(this.rng() * l.length) | 0] : this.heroes[0]; }

  /* ---------- one sixtieth of a second ---------- */
  step() {
    const dt = STEP; if (this.phase === "walk") { this.walk -= dt; if (this.walk <= 0 && !this.wait && !this.puppet) this.phase = "play"; return; } if (this.phase !== "play") return; this.t += dt;
    for (const h of this.heroes) if (!h.gone) this.run(h, dt); this.lay(); if (!this.puppet) this.crowd(dt); this.herd(dt); for (const h of this.heroes) if (h.here) this.fire(h, dt); else h.orbN = h.dogN = 0; this.fly(dt); this.spread(dt); this.soak(dt); this.fall(dt); this.gather(dt); this.goalmouth(dt); this.around(dt);
    if (this.puppet || (this.phase as string) !== "play") return; this.fallen(dt); if ((this.phase as string) === "over") return;
    if (this.owed > 0 && this.goal.scored < 0) { this.owed--; this.offer(); }
  }
  /* ---------- you ---------- */
  private run(h: Hero, dt: number) {
    const f = h.feet; h.hurt += dt; h.kick += dt; h.head += dt; h.safe = Math.max(0, h.safe - dt); h.slow = Math.max(0, h.slow - dt); if (h.out) { h.vx = h.vy = 0; h.slide = 0; return; } if (h.mend && !this.puppet) h.hp = Math.min(h.max, h.hp + h.mend * dt); const own = !h.remote, kit = this.kit, on = this.land.under(h.x, h.y); if (!this.puppet) { if (kit[K.sponge] && h.hurt > 3.5) h.hp = Math.min(h.max, h.hp + 1.4 * kit[K.sponge] * dt); if (kit[K.clock] && h.hp > h.max * 0.45) h.hp -= 1.3 * kit[K.clock] * dt; } h.hotFor -= dt; if (h.hotFor <= 0) h.hot = 0; h.bus = Math.max(0, h.bus - dt); h.wall = Math.max(0, h.wall - dt);
    if (own) {
      const m = Math.min(1, hyp(h.ix, h.iy)), top = h.speed * h.pace * (h.slow > 0 ? 0.62 : 1) * (on === "mud" ? 0.74 : on === "sea" ? 0.64 : 1); let wx = 0, wy = 0; if (m > 0.12) { const a = Math.atan2(h.iy, h.ix); wx = Math.cos(a) * top; wy = Math.sin(a) * top; const d = Math.atan2(Math.sin(a - h.face), Math.cos(a - h.face)); h.face += d * Math.min(1, dt * 16); }
      if (h.slide <= 0) { const k = Math.min(1, dt * (on === "ice" ? 1.9 : 14)); h.vx += (wx - h.vx) * k; h.vy += (wy - h.vy) * k; }
    } else { const k = Math.min(1, dt * 7); h.x += h.ex * k; h.y += h.ey * k; h.ex -= h.ex * k; h.ey -= h.ey * k; }
    if (h.slide > 0) { h.slide -= dt; if (own) { h.vx = h.sdx * 13.5; h.vy = h.sdy * 13.5; } h.safe = Math.max(h.safe, 0.12); if (h.slide <= 0) { const s = h.moves.find((q) => q.id === "slide"); if (s?.great) this.boom(h.x, h.y, 3.6 * h.wide, h.nums(s).dmg * 0.8 * h.power, "slide", 9, h); } }
    h.x += h.vx * dt; h.y += h.vy * dt; const v = hyp(h.vx, h.vy); h.ph += dt * (3 + v * 1.75); if (h.z > 0 || h.vz > 0) { h.vz -= G * 1.6 * dt; h.z = Math.max(0, h.z + h.vz * dt); if (h.z === 0) h.vz = 0; }
    if (own) { this.solid(h, HERO_R); this.together(h); this.land.out(h, HERO_R); this.land.hold(h, 0.7); }
    // the ball at his feet: a touch every other stride, and it rolls on its own in between
    f.gone = Math.max(0, f.gone - dt); f.next -= dt; const c = Math.cos(h.face), s = Math.sin(h.face), ahead = h.slide > 0 ? 1.35 : 0.85, dx = h.x + c * ahead - f.x, dy = h.y + s * ahead - f.y, off = hyp(dx, dy);
    if (f.next <= 0 || off > 1.05) { const T = 0.26; if (v > 0.6 || off > 0.35) { f.vx = h.vx + (dx / T) * 0.9 + c * v * 0.13; f.vy = h.vy + (dy / T) * 0.9 + s * v * 0.13; if (f.next <= 0 && v > 1 && h.i === this.me) this.say("touch", f.x, f.y, 0, v / 5); } else { f.vx *= 0.5; f.vy *= 0.5; } if (f.next <= 0) f.next = clamp(1.75 / (v + 1), 0.2, 0.5); }
    const fs = hyp(f.vx, f.vy), rub = Math.max(0, fs - GROUND_FRICTION * dt) / (fs || 1); f.vx *= rub; f.vy *= rub; f.x += f.vx * dt; f.y += f.vy * dt; const far = hyp(f.x - h.x, f.y - h.y); if (far > 1.9) { f.x = h.x + ((f.x - h.x) / far) * 1.9; f.y = h.y + ((f.y - h.y) / far) * 1.9; }
  }
  /** Mates never lose each other: past this you drift back towards the rest. */
  private together(h: Hero) { if (this.heroes.length < 2) return; let x = 0, y = 0, n = 0; for (const q of this.heroes) if (q !== h && !q.gone) { x += q.x; y += q.y; n++; } if (!n) return; const dx = x / n - h.x, dy = y / n - h.y, d = hyp(dx, dy); if (d > APART) { const k = (d - APART) / d; h.x += dx * k; h.y += dy * k; } }
  /** Nobody runs through a goal that is standing. */
  private solid(o: { x: number; y: number }, r: number) { const g = this.goal; if (!g.on) return; const lx = o.x - g.x, ly = o.y - g.y, w = MOUTH.x2 + r, b = MOUTH.back + r; if (lx < -w || lx > w || ly < -r * 0.6 || ly > b) return; const l = lx + w, q = w - lx, d = ly + r * 0.6, u = b - ly, m = Math.min(l, q, d, u); if (m === l) o.x = g.x - w; else if (m === q) o.x = g.x + w; else if (m === d) o.y = g.y - r * 0.6; else o.y = g.y + b; }
  hit(h: Hero, n: number, x: number, y: number) { if (h.safe > 0 || !h.here || this.goal.scored >= 0 || n <= 0) return; if (this.puppet) return; const k = this.kit;
    if (k[K.bus] && h.bus <= 0) { h.bus = 9 / k[K.bus] + 1.5; h.safe = Math.max(h.safe, 0.5); this.say("block", h.x, h.y, 1, 0, 0, false, h.i); return; } if (k[K.nutmeg] && this.lucky(climb(0.09, k[K.nutmeg]))) { h.safe = Math.max(h.safe, 0.35); this.say("block", h.x, h.y, 1, 1, 0, false, h.i); return; }
    n *= h.soft * (0.45 + 0.55 * Math.min(1, this.t / 110)); /* the first two minutes forgive */ h.hp -= n; h.hurt = 0; this.say("hurt", x, y, 1, n, n, false, h.i); if (k[K.elbows]) this.boom(h.x, h.y, 2 + 0.35 * k[K.elbows], n * (1.4 + k[K.elbows]) * h.power, "roar", 9, h); if (k[K.wall] && h.wall <= 0 && h.hp > 0 && h.hp < h.max * 0.35) { h.wall = 32 / k[K.wall]; h.safe = Math.max(h.safe, 1.6); this.say("pow", h.x, h.y, 0, 9, 0, false, h.i); this.pulse(h.x, h.y, 10, 24, 20 * toughness(this.t), 15, "roar", h.i, false, true); } }
  /** a roll of the dice; the hand of luck rolls again */
  lucky(p: number) { for (let i = 0; i <= this.kit[K.hand]; i++) if (this.rng() < p) return true; return false; }
  /** Who is down, who gets picked up, and when it is all over. */
  private fallen(dt: number) {
    const co = this.heroes.length > 1; for (const h of this.heroes) {
      if (h.gone) continue; if (!h.out && h.hp <= 0 && this.kit[K.time]) { this.kit[K.time]--; h.hp = h.max; h.safe = 3; this.say("revive", h.x, h.y, 0, 2, 0, false, h.i); this.pulse(h.x, h.y, 16, 24, 40 * toughness(this.t), 14, "roar", h.i, false, true); } if (!h.out && h.hp <= 0) { h.hp = 0; if (!co) { this.phase = "over"; this.say("over", h.x, h.y, 0, 1, 0, false, h.i); return; } h.out = true; h.rise = 0; this.say("fallen", h.x, h.y, 0, 1, 0, false, h.i); }
      if (h.out) { let by = false; for (const q of this.heroes) if (q.here && hyp(q.x - h.x, q.y - h.y) < 2.6) by = true; h.rise = clamp(h.rise + (by ? dt / 2.4 : -dt / 4), 0, 1); if (h.rise >= 1) this.up(h); }
    }
    if (co && !this.heroes.some((h) => h.here)) { this.phase = "over"; this.say("over", this.hero.x, this.hero.y); }
  }
  up(h: Hero) { h.out = false; h.rise = 0; h.hp = Math.max(1, h.max * 0.5); h.safe = 2.2; this.say("revive", h.x, h.y, 0, 1, 0, false, h.i); this.pulse(h.x, h.y, 8, 22, 20 * toughness(this.t), 11, "roar", h.i); }

  /* ---------- who is on the pitch ---------- */
  private at(x: number, y: number) { const i = Math.floor((x - this.gx) / CELL), j = Math.floor((y - this.gy) / CELL); return i < 0 || j < 0 || i >= SIDE || j >= SIDE ? -1 : j * SIDE + i; }
  private lay() { let x = 0, y = 0, n = 0; for (const h of this.heroes) if (!h.gone) { x += h.x; y += h.y; n++; } this.gx = x / (n || 1) - HALF; this.gy = y / (n || 1) - HALF; this.grid.fill(-1); for (let i = 0; i < this.n; i++) { const m = this.men[i], c = this.at(m.x, m.y); if (c < 0) { this.link[i] = -1; continue; } this.link[i] = this.grid[c]; this.grid[c] = i; } }
  join(kind: number, x: number, y: number, id = 0): Man | null {
    if (this.n >= MOST + (KINDS[kind].boss ? 8 : 0)) return null; const m = this.men[this.n++], k = KINDS[kind], h = this.near(x, y); m.id = id || this.ids++; if (id >= this.ids) this.ids = id + 1; m.kind = kind; m.club = (((m.id / 45) | 0) + this.clubs + (m.id % 9 === 0 ? 1 : 0)) % 6; m.x = x; m.y = y; m.vx = m.vy = m.kx = m.ky = m.z = m.vz = 0; m.full = m.hp = k.hp * this.hard * (k.boss ? Math.max(0.75, toughness(this.t) / toughness(BOSS_AT[Math.min(3, this.leg)])) * (1 + (this.team - 1) * 0.8) : toughness(this.t) * (1 + this.leg * 0.18) * (1 + (this.team - 1) * 0.34)); m.burn = 0; m.gift = false; m.face = Math.atan2(h.y - y, h.x - x); m.ph = m.id * 1.7; m.flash = 0; m.bite = 0.2; m.act = Do.Run; m.t = 1 + (m.id % 7) * 0.3; m.orb = 0; m.slid = 0; m.seed = (m.id * 0.61803) % 1; m.r = k.r; m.heavy = k.heavy; m.turn = 0; m.more = 0; m.wet = 0; m.pulse = 0; m.ex = m.ey = 0; m.heard = this.t; if (k.boss) this.boss = m; return m;
  }
  /** Somewhere just out of the picture, more often the way you are going. Where nobody can climb in over the edge they come through a door, or drop in from above: then it says true. */
  private edge(o: { x: number; y: number }, h: Hero): boolean {
    const R = this.rng, v = hyp(h.vx, h.vy), { w, up, down } = h.view, side = up + down, top = w * 2.7, all = top + w * 1.7 + side * 2, L = this.land, open = L.at.open; for (let i = 0; i < (open ? 3 : 9); i++) { let p = R() * all, x: number, y: number; if (p < top) { x = p - top / 2; y = up; } else if ((p -= top) < w * 1.7) { x = p - w * 0.85; y = -down; } else { p -= w * 1.7; const s = p < side ? -1 : 1, u = (p % side) / side; y = -down + u * side; x = s * (w * (0.96 + u * 0.44)); } o.x = h.x + x; o.y = h.y + y; if (!open && (!L.inside(o.x, o.y) || L.hits(o.x, o.y, 0.7))) continue; if (open) L.out(o, 0.7); if (!open || v < 1 || x * h.vx + y * h.vy > 0 || R() < 0.45) return false; }
    if (open) return false; const near = L.at.doors.filter((d) => { const q = hyp(d[0] - h.x, d[1] - h.y); return q > 5 && q < 34; }); if (near.length && R() < 0.8) { const d = near[(R() * near.length) | 0]; o.x = d[0] + (R() - 0.5) * 1.6; o.y = d[1] + (R() - 0.5) * 1.6; L.hold(o, 0.3); return false; }
    const a = R() * 6.283, d = 7 + R() * 7; o.x = h.x + Math.cos(a) * d; o.y = h.y + Math.sin(a) * d; L.out(o, 0.8); L.hold(o, 0.8); return true;
  }
  private spot = { x: 0, y: 0 };
  private crowd(dt: number) {
    const t = this.t, n = this.team, R = this.rng; while (this.wave < WAVES.length - 1 && WAVES[this.wave + 1].at <= t) this.wave++; const w = WAVES[this.wave], wide = clamp(Math.sqrt(this.hero.view.w / 12), 1, 1.35), want = Math.min(MOST - 12, w.crowd * wide * (1 + (n - 1) * 0.35)), rate = w.rate * wide * (1 + (n - 1) * 0.5);
    if (this.n < want) this.due += rate * dt * (this.n < want * 0.5 ? 1.8 : 1); else this.due = Math.min(this.due, 1);
    while (this.due >= 1) {
      let s = 0; for (const q of w.who) s += q[1]; let r = R() * s, k: KindName = "sunday"; for (const q of w.who) { r -= q[1]; if (r <= 0) { k = q[0]; break; } } if (t > 40 && R() < 0.14) k = GROUNDS.find((g) => g.id === this.ground)!.more; const h = this.some(), fall = this.edge(this.spot, h);
      // pressers hunt in packs; everybody else comes as he likes
      const pack = k === "winger" ? 5 : 1; for (let i = 0; i < pack; i++) { const m = this.join(KIND[k], this.spot.x + (i ? (R() - 0.5) * 2.6 : 0), this.spot.y + (i ? (R() - 0.5) * 2.6 : 0)); if (m && fall) m.z = 11 + R() * 3; } this.due -= pack;
    }
    if (t >= this.nextRush) { this.nextRush = t + 44 + R() * 16; this.stampede(14 + Math.min(8, this.rushN++) * 5); }
    if (t >= this.nextCap) { this.nextCap = t + 24 + R() * 12; this.captain(false); }
    if (t >= this.nextGold) { this.nextGold = t + 96 + R() * 22; const h = this.some(), a = h.face + (R() - 0.5) * 0.8, q = this.drop(Drop.Golden, 1, h.x + Math.cos(a) * 6.5, h.y + Math.sin(a) * 6.5, 0.4); if (q) this.say("goldenup", q.x, q.y); }
  }
  private captain(gift: boolean) { const h = this.some(), fall = this.edge(this.spot, h), m = this.join(KIND.captain, this.spot.x, this.spot.y); if (!m) return; if (fall) m.z = 12; if (gift) { m.gift = true; m.full = m.hp *= 1.6; } this.say(gift ? "mini" : "captain", m.x, m.y); }
  private bossIn(x: number, y: number) { const b = BIG_MEN[Math.min(3, this.leg)], m = this.join(b, x, y); if (!m) return; m.act = Do.Enter; m.z = 30; m.vz = -14; for (const q of this.heroes) q.safe = Math.max(q.safe, 1.8); this.say("boss", m.x, m.y, 0, b); }
  private stampede(n: number) { const R = this.rng, h = this.some(), a = Math.floor(R() * 4) * (Math.PI / 2), c = Math.cos(a), s = Math.sin(a), far = this.land.at.open ? (Math.abs(c) > 0.5 ? h.view.w + 9 : 20) : 13; this.say("stampede", h.x - c * 12, h.y - s * 12); for (let i = 0; i < n; i++) { const back = far + (i % 5) * 1.5 + R(), side = (Math.floor(i / 5) - (n / 5 - 1) / 2) * 1.7 + R() * 0.6, m = this.join(KIND.invader, h.x - c * back - s * side, h.y - s * back + c * side); if (m) { m.tx = c; m.ty = s; m.face = a; if (!this.land.at.open) { this.land.hold(m, 0.6); this.land.out(m, 0.6); m.z = 8 + back * 0.4; } } } }
  private herd(dt: number) {
    const men = this.men, mean = meanness(this.t) * (0.6 + this.hard * 0.4) * (1 + this.leg * 0.16), pup = this.puppet, kit = this.kit, L = this.land, eager = Math.pow(1.16, kit[K.pants]), cold = kit[K.ice] ? 4.5 + kit[K.ice] * 1.5 : 0, puffs = this.smokes.some((q) => q.on);
    for (let i = this.n - 1; i >= 0; i--) {
      if (i >= this.n) continue; const m = men[i], k = KINDS[m.kind], h = this.near(m.x, m.y); let dx = h.x - m.x, dy = h.y - m.y; const d = hyp(dx, dy) || 1; m.flash -= dt; m.bite -= dt; m.orb -= dt; m.wet -= dt; let wx = 0, wy = 0, grip = 5;
      if (m.burn > 0) { m.burn -= dt; m.tick -= dt; if (m.tick <= 0) { m.tick = 0.5; if (this.hurt(m, m.hot, 0, 0, 0, "flare", h)) continue; } }
      if (puffs && !k.boss) for (const q of this.smokes) if (q.on && (q.x - m.x) ** 2 + (q.y - m.y) ** 2 < q.r * q.r) { const a = m.seed * 6.283 + this.t * (m.id & 1 ? 1.3 : -1.3); dx = Math.cos(a) * 3; dy = Math.sin(a) * 3; }
      if (pup) { const q = Math.min(1, dt * 6); m.x += m.ex * q; m.y += m.ey * q; m.ex -= m.ex * q; m.ey -= m.ey * q; if (this.t - m.heard > 1.1) { this.gone(i); continue; } }
      if (k.boss) { this.big(m, h, dx, dy, d, dt); if (d > 40 && !pup) { this.edge(this.spot, h); m.x = this.spot.x; m.y = this.spot.y; } if (m.act !== Do.Enter && !(m.act === Do.Go && m.slid)) { L.out(m, m.r * 0.7); L.hold(m, 1); } }
      else {
        const V = h.view; if (m.kind === KIND.invader) { if (dx * m.tx + dy * m.ty < -24 - (Math.abs(m.tx) > 0.5 ? V.w - 10 : 0)) { if (!pup) { this.gone(i); continue; } } } else if (!pup && (dx > V.w * 1.4 + 5 || dx < -V.w * 1.4 - 5 || dy > V.down + 5 || dy < -V.up - 6)) { m.z = this.edge(this.spot, h) ? 12 : 0; m.x = this.spot.x; m.y = this.spot.y; m.kx = m.ky = 0; continue; }
        const slow = (m.wet > 0 ? 0.5 : 1) * (d < cold ? 0.55 : 1) * eager;
        if (m.act === Do.Down) { m.t -= dt; m.turn = Math.min(1, m.turn + dt * 6); if (m.t <= 0.3) m.turn = Math.max(0, m.t / 0.3); if (m.t <= 0) { m.act = Do.Run; m.t = 1.5; m.turn = 0; } grip = 7; }
        else if ((m.kind === KIND.keeper || m.kind === KIND.slider) && m.act !== Do.Run) {
          const fly = m.kind === KIND.keeper; m.t -= dt; if (m.act === Do.Wind) { if (m.t > 0.12) { m.face = Math.atan2(dy, dx); } if (m.t <= 0) { const l = 0.35, ax = dx + h.vx * l, ay = dy + h.vy * l, q = hyp(ax, ay) || 1; m.act = Do.Go; m.t = fly ? 0.5 : 0.62; m.tx = ax / q; m.ty = ay / q; if (fly) m.vz = 2.6; m.face = Math.atan2(ay, ax); } } else if (m.act === Do.Go) { wx = m.tx * (fly ? 10.5 : 9.5); wy = m.ty * (fly ? 10.5 : 9.5); grip = 30; m.turn = Math.min(1, m.turn + dt * 7); if (m.t <= 0) { m.act = Do.Rest; m.t = 1; } } else { grip = 4; if (m.t < 0.3) m.turn = Math.max(0, m.t / 0.3); if (m.t <= 0) { m.act = Do.Run; m.t = 2.2; m.turn = 0; } }
        } else if ((m.kind === KIND.thrower || m.kind === KIND.ref) && m.act === Do.Wind) { m.t -= dt; m.face = Math.atan2(dy, dx); grip = 8; if (m.t <= 0) { m.act = Do.Run; if (m.kind === KIND.ref) { m.t = 5; this.say("card", m.x, m.y, 2); if (d < 9 && !pup) h.slow = 1.5; } else { m.t = 2.6 + m.seed; this.lob(m, h, k.hurt * mean); } } }
        else {
          const v = k.speed * (0.9 + m.seed * 0.2) * slow; if (m.kind === KIND.invader) { wx = m.tx * v; wy = m.ty * v; } else {
            let ax = dx, ay = dy, go = 1; if (m.kind === KIND.marker && d > 2.5) { const l = Math.min(1.3, d / 7); ax += h.vx * l; ay += h.vy * l; } if (m.kind === KIND.thrower) go = d > 8.5 ? 1 : d < 6.5 ? -0.8 : 0; if (m.kind === KIND.ref && d < 4.5) go = -0.6;
            const q = hyp(ax, ay) || 1; wx = (ax / q) * v * go; wy = (ay / q) * v * go; m.t -= dt; if (m.t <= 0) { if ((m.kind === KIND.keeper && d < 5.2) || (m.kind === KIND.slider && d < 5.6)) { m.act = Do.Wind; m.t = 0.42; } else if (m.kind === KIND.thrower && d < 11) { m.act = Do.Wind; m.t = 0.5; } else if (m.kind === KIND.ref && d < 7) { m.act = Do.Wind; m.t = 0.5; } }
            if (go <= 0 && !wx && !wy) { wx = 0; wy = 0; }
          }
          const a = m.kind === KIND.thrower || m.kind === KIND.ref ? Math.atan2(dy, dx) : Math.atan2(wy, wx), e = Math.atan2(Math.sin(a - m.face), Math.cos(a - m.face)); m.face += e * Math.min(1, dt * 8);
        }
        const g = Math.min(1, grip * dt); m.vx += (wx - m.vx) * g; m.vy += (wy - m.vy) * g; m.x += (m.vx + m.kx) * dt; m.y += (m.vy + m.ky) * dt; const f = Math.exp(-4.5 * dt); m.kx *= f; m.ky *= f; m.ph += dt * (2.5 + hyp(m.vx, m.vy) * 1.9); if (m.vz || m.z > 0) { m.vz -= G * dt; m.z += m.vz * dt; if (m.z <= 0) { m.z = 0; m.vz = 0; } } if (this.goal.on) this.solid(m, m.r * 0.8);
        if (m.z < 1.4 && L.hits(m.x, m.y, m.r * 0.7)) { const nx = L.nx, ny = L.ny, s = -dx * ny + dy * nx, side = Math.abs(s) > d * 0.3 ? Math.sign(s) : m.id & 1 ? 1 : -1, v = k.speed * slow * dt; m.x += nx * L.deep - ny * side * v; m.y += ny * L.deep + nx * side * v; if (m.kind === KIND.invader) { m.x += m.tx * v; m.y += m.ty * v; } }
      }
      if (!h.here) continue;
      if (kit[K.roller] && d < m.r + 0.9 && m.orb <= 0 && m.z < 1.5 && hyp(h.vx, h.vy) > 3.4) { m.orb = 0.5; m.bite = Math.max(m.bite, 0.35); if (this.hurt(m, 13 * kit[K.roller] * h.power * (1 + this.t / 200), -dx / d, -dy / d, 11, "roller", h)) continue; }
      if (d < m.r + HERO_R && m.bite <= 0 && k.hurt && m.act !== Do.Down && m.act !== Do.Rest && m.act !== Do.Enter && h.z < 0.9 && m.z < 1.5) { m.bite = 0.62; this.hit(h, k.hurt * mean * ((k.boss || m.kind === KIND.slider) && m.act === Do.Go ? 1.5 : 1), m.x, m.y); }
      // shoulder to shoulder: he cannot stand inside you
      if (d < m.r + 0.4 && h.slide <= 0 && m.z < 1.5) { const o = m.r + 0.4 - d; if (k.boss) { if (!h.remote) { h.x += (dx / d) * o * 0.6; h.y += (dy / d) * o * 0.6; } } else { m.x -= (dx / d) * o; m.y -= (dy / d) * o; } }
    }
    this.apart();
  }
  /** a long throw: it lands where you were going */
  private lob(m: Man, h: Hero, dmg: number) { const s = this.free(); s.on = true; s.kind = "foe"; s.x = m.x; s.y = m.y; s.z = 2.7; const T = 1.15, tx = h.x + h.vx * 0.55, ty = h.y + h.vy * 0.55; s.vx = (tx - s.x) / T; s.vy = (ty - s.y) / T; s.vz = (0.3 - s.z + 0.5 * G * T * T) / T; s.t = 0; s.last = 4; s.dmg = dmg * 1.6; s.r = 1; s.loose = false; s.great = false; s.spin = 0; s.splash = 0; s.still = 0; this.say("throw", m.x, m.y, 2); }
  private apart() {
    const men = this.men, g = this.grid, l = this.link;
    for (let c = 0; c < g.length; c++) for (let i = g[c]; i >= 0; i = l[i]) { if (i >= this.n) continue; this.pair(i, l[i]); const cx = c % SIDE; if (cx < SIDE - 1) this.pair(i, g[c + 1]); if (c + SIDE < g.length) { this.pair(i, g[c + SIDE]); if (cx < SIDE - 1) this.pair(i, g[c + SIDE + 1]); if (cx > 0) this.pair(i, g[c + SIDE - 1]); } }
    for (let b = 0; b < this.n; b++) { const m = men[b]; if (!KINDS[m.kind].boss || m.z > 1) continue; for (let i = 0; i < this.n; i++) { if (i === b) continue; const q = men[i], dx = q.x - m.x, dy = q.y - m.y, r = m.r + q.r, d2 = dx * dx + dy * dy; if (d2 < r * r && d2 > 1e-6) { const d = Math.sqrt(d2), o = (r - d) / d; q.x += dx * o; q.y += dy * o; } } }
  }
  private pair(i: number, j: number) { const a = this.men[i]; for (; j >= 0; j = this.link[j]) { if (j >= this.n) continue; const b = this.men[j], dx = b.x - a.x, dy = b.y - a.y, r = (a.r + b.r) * 0.92, d2 = dx * dx + dy * dy; if (d2 >= r * r || d2 < 1e-9) continue; const d = Math.sqrt(d2), o = ((r - d) / d) * 0.42, s = b.heavy / (a.heavy + b.heavy); a.x -= dx * o * s; a.y -= dy * o * s; b.x += dx * o * (1 - s); b.y += dy * o * (1 - s); } }
  /** The big men: drop in, walk, show you what is coming, do it, get their breath back. */
  private big(m: Man, h: Hero, dx: number, dy: number, d: number, dt: number) {
    const k = KINDS[m.kind], weak = m.hp < m.full * 0.5, far = LAND(m.kind); m.t -= dt; m.more -= dt; let wx = 0, wy = 0, grip = 5;
    if (m.act === Do.Enter) { m.face = Math.atan2(dy, dx); m.vz -= G * 1.5 * dt; m.z = Math.max(0, m.z + m.vz * dt); grip = 0; if (m.z <= 0) { m.vz = 0; m.act = Do.Rest; m.t = 1.3; m.turn = 0; this.say("land", m.x, m.y, 0, far); this.pulse(m.x, m.y, 13, 26, 30 * toughness(this.t) * this.hard, 13, "roar", -1, false, true); } return; }
    if (m.act === Do.Run) {
      m.turn = 0; wx = (dx / d) * k.speed; wy = (dy / d) * k.speed; m.face = Math.atan2(dy, dx); if ((m.kind === KIND.skipper || m.kind === KIND.bear) && m.more <= 0 && !this.puppet) { m.more = m.kind === KIND.bear ? 10 : 12; this.say("warn", m.x, m.y, 0, 3); if (m.kind === KIND.bear) this.stampede(30); else for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283, q = this.join(KIND.sunday, h.x + Math.cos(a) * 9.5, h.y + Math.sin(a) * 9.5); if (q) q.bite = 0.8; } }
      if (m.t <= 0 && d < 14) { m.act = Do.Wind; const jump = m.kind === KIND.octopus || m.kind === KIND.bear || (m.kind === KIND.skipper && (Math.floor(this.t) & 1) === 0); m.slid = jump ? 1 : 0; m.t = weak ? 0.72 : 0.92; const l = jump ? 0.55 : 0.35; m.tx = h.x + h.vx * l; m.ty = h.y + h.vy * l; this.say("warn", m.x, m.y, 0, jump ? 2 : 1); }
    } else if (m.act === Do.Wind) { grip = 9; const a = Math.atan2(m.ty - m.y, m.tx - m.x); m.face = a; if (m.t <= 0) { m.act = Do.Go; if (m.slid) { m.t = 0.78; m.vx = (m.tx - m.x) / 0.78; m.vy = (m.ty - m.y) / 0.78; m.vz = G * 0.39 * 1.7; } else { m.t = 0.72; m.tx = Math.cos(a); m.ty = Math.sin(a); this.say("slide", m.x, m.y, 0, 2); } } }
    else if (m.act === Do.Go) { if (m.slid) { grip = 0; m.vz -= G * 1.7 * dt; m.z = Math.max(0, m.z + m.vz * dt); if (m.t <= 0) { m.z = 0; m.vz = 0; m.act = Do.Rest; m.t = weak ? 0.7 : 1.1; this.say("land", m.x, m.y, 0, far); for (const q of this.heroes) if (hyp(q.x - m.x, q.y - m.y) < far) this.hit(q, k.hurt * 1.3 * (0.6 + this.hard * 0.4), m.x, m.y); } } else { wx = m.tx * 14.5; wy = m.ty * 14.5; grip = 40; m.turn = Math.min(1, m.turn + dt * 9); if (m.t <= 0) { m.act = Do.Rest; m.t = weak ? 0.8 : 1.25; } } }
    else { grip = 5; if (m.t < 0.35) m.turn = Math.max(0, Math.min(m.turn, m.t / 0.35)); if (m.t <= 0) { m.act = Do.Run; m.t = weak ? 1.7 : 2.8; m.turn = 0; } }
    if (grip) { const g = Math.min(1, grip * dt); m.vx += (wx - m.vx) * g; m.vy += (wy - m.vy) * g; } m.x += (m.vx + m.kx) * dt; m.y += (m.vy + m.ky) * dt; m.kx *= 0.9; m.ky *= 0.9; m.ph += dt * (2 + hyp(m.vx, m.vy) * 1.1); if (this.goal.on && m.act !== Do.Go) this.solid(m, 1);
  }
  gone(i: number) { const m = this.men[i], l = this.men[--this.n]; this.men[i] = l; this.men[this.n] = m; l.i = i; m.i = this.n; if (this.boss === m) { this.boss = null; for (let j = 0; j < this.n; j++) if (KINDS[this.men[j].kind].boss) this.boss = this.men[j]; } }
  find(id: number): Man | null { for (let i = 0; i < this.n; i++) if (this.men[i].id === id) return this.men[i]; return null; }

  /* ---------- knocking them over ---------- */
  /** He takes it; true if he goes down. dx, dy: which way he is hit. */
  hurt(m: Man, n: number, dx: number, dy: number, shove: number, by: string, h: Hero | null): boolean {
    if (m.z > 3) return false; const kit = this.kit, big = KINDS[m.kind].heavy > 4, own = !!h && by !== "roar" && by !== "flare" && n > 0, c = own && this.lucky(h!.luck); if (c) { n *= 2 + 0.5 * kit[K.trick]; shove *= 1.3; } if (h && n > 0) { if (kit[K.legs] && m.hp > m.full * 0.98) n *= 1 + 0.35 * kit[K.legs]; if (big && kit[K.nerve]) n *= 1 + 0.25 * kit[K.nerve]; }
    if (own) { if (kit[K.flare] && m.burn <= 0 && this.lucky(climb(0.12, kit[K.flare]))) { m.burn = 3; m.tick = 0.4; m.hot = n * (0.25 + 0.12 * kit[K.flare]); } if (!big && m.act === Do.Run && kit[K.peel] && this.lucky(climb(0.07, kit[K.peel]))) { m.act = Do.Down; m.t = 1.5; m.turn = 0; } if (!big && kit[K.red] && !this.puppet && this.lucky(climb(0.018, kit[K.red]))) { n = Math.max(n, m.hp); this.say("card", m.x, m.y, 2); } if (kit[K.second] && this.lucky((by === "spare" ? 0.05 : 0.1) * kit[K.second])) this.another(h!, m, n); } if (h) h.hits[by] = (h.hits[by] ?? 0) + Math.min(n, m.hp); if (n > 0) m.flash = 0.11; m.kx += (dx * shove) / m.heavy; m.ky += (dy * shove) / m.heavy; const mine = h?.i ?? -1;
    if (this.puppet) { m.hp = Math.max(m.full * 0.05, m.hp - n); if (n > 0) this.say("hit", m.x, m.y, KINDS[m.kind].size * 2.6, m.kind, n, c, mine); return false; }
    m.hp -= n; if (m.hp > 0) { if (n > 0) this.say("hit", m.x, m.y, KINDS[m.kind].size * 2.6, m.kind, n, c, mine); return false; } if (m.i < this.n) { if (h) { h.downs++; if (kit[K.streak]) { h.hot = Math.min(25 * kit[K.streak], h.hot + 1); h.hotFor = 4; } if (kit[K.love] && h.here && this.heal < 2 * kit[K.love]) { this.heal += 0.08 * kit[K.love]; h.hp = Math.min(h.max, h.hp + 0.08 * kit[K.love]); } } this.gone(m.i); this.topple(m, dx, dy, shove, -1, n, c, mine); if (h && kit[K.cushion] && this.chain < 6 && this.lucky(climb(0.1, kit[K.cushion]))) { this.chain++; this.say("burst", m.x, m.y, 0, 2.4 + 0.25 * kit[K.cushion]); this.boom(m.x, m.y, 2.4 + 0.25 * kit[K.cushion], m.full * (0.35 + 0.2 * kit[K.cushion]), "roar", 8, h); this.chain--; } } return true;
  }
  /** a hit sends out another ball, at whoever is next to him */
  private another(h: Hero, m: Man, n: number) { let b: Man | null = null, bd = 80; for (let i = 0; i < this.n; i++) { const q = this.men[i]; if (q === m || q.z > 2) continue; const d = (q.x - m.x) ** 2 + (q.y - m.y) ** 2; if (d < bd) { bd = d; b = q; } } if (!b) return; const s = this.shoot(h, "strike", MOVES.strike.at[0], false); s.x = m.x; s.y = m.y; s.z = 1; s.spare = true; s.see(m.id); s.dmg = n * 0.7; this.send(s, b); s.vz = 2; }
  private bodyAt = 0;
  /** He goes down. `has`: what he drops, when the host has already said. */
  topple(m: Man, dx: number, dy: number, shove: number, has = -1, n = 0, c = false, by = -1) {
    const k = KINDS[m.kind], R = this.rng, b = this.bodies[this.bodyAt++ % BODIES], f = shove / Math.sqrt(k.heavy); this.downs++; b.on = true; b.kind = m.kind; b.club = m.club; b.seed = m.seed; b.x = m.x; b.y = m.y; b.z = m.z; b.vx = m.vx * 0.3 + dx * (1.2 + f * 0.62); b.vy = m.vy * 0.3 + dy * (1.2 + f * 0.62); b.vz = 1.4 + f * 0.36 + R() * 1.2; b.dir = Math.atan2(dy, dx); b.face = m.face; b.tilt = m.turn * 1.4; b.w = 2.6 + f * 0.28; b.t = 0;
    this.say(k.boss ? "bossdown" : k.heavy > 3 ? "big" : "down", m.x, m.y, k.size * 2.6, m.kind, n, c, by);
    if (k.boss) { this.bosses++; for (let i = 0; i < 12; i++) this.drop(Drop.Gold, Math.round(k.xp / 12), m.x, m.y, 6); if (!this.puppet) { this.earn(k.xp); this.drop(Drop.Bag, 2, m.x, m.y, 2); this.drop(Drop.Whistle, 1, m.x, m.y, 3); } this.pulse(m.x, m.y, 16, 24, 40 * toughness(this.t), 12, "roar", -1); this.onFell?.(m, dx, dy, shove, 0); return; }
    const x = k.xp; if (!this.puppet) { this.earn(x); if (m.gift) this.gift(m.x, m.y, rollItem(R, R() < 0.5 ? "pro" : "sunday"), 2); } let extra = has; if (has < 0) { const r = R(), lucky = 1 + Math.max(0, this.near(m.x, m.y).luck - 0.06) * 3; extra = m.kind === KIND.captain ? Drop.Bag : m.kind === KIND.ref && R() < 0.5 ? Drop.Whistle : m.kind === KIND.mascot ? Drop.Coin : r < 0.006 * lucky ? Drop.Orange : r < 0.024 * lucky ? Drop.Coin : r < 0.0258 * lucky ? Drop.Whistle : 0; }
    if (m.kind !== KIND.invader || R() < 0.6) this.drop(x >= 8 ? Drop.Gold : x >= 3 ? Drop.Boot : Drop.Ball, x, m.x, m.y, 2.2); if (extra && !this.puppet) for (let i = 0; i < (m.kind === KIND.mascot ? 4 : 1); i++) this.drop(extra, extra === Drop.Coin ? 5 : 1, m.x, m.y, 2.4); this.onFell?.(m, dx, dy, shove, extra);
  }
  private lootAt = 0;
  /** everybody you knock over pays a bit */
  earn(n: number) { this.coins += n * 0.08 * (1 + this.kit[K.change] * 0.25) * Math.pow(2, this.kit[K.agent]); }
  /** something from the kit lands on the ground */
  gift(x: number, y: number, item: number, kick: number) { return this.drop(Drop.Kit, item + 1, x, y, kick); }
  drop(what: Drop, n: number, x: number, y: number, kick: number): Loot | null {
    let q: Loot | null = null; for (let i = 0; i < LOOT; i++) { const c = this.loot[(this.lootAt + i) % LOOT]; if (!c.on) { q = c; this.lootAt = (this.lootAt + i + 1) % LOOT; break; } }
    if (!q) { for (let i = 0; i < LOOT; i++) { const c = this.loot[(i * 37) % LOOT]; if (c.what < 3 && what < 3) { c.n += n; if (c.n >= 8) c.what = Drop.Gold; return null; } } return null; }
    const a = this.rng() * 6.283, v = kick * (0.4 + this.rng() * 0.6); q.on = true; q.what = what; q.n = n; q.x = x; q.y = y; this.land.out(q, 0.8); this.land.hold(q, 1.2); q.z = 0.9; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; q.vz = 3 + this.rng() * 1.6; q.pull = 0; q.t = 0; q.rest = false; q.turn = a; return q;
  }
  /** Everybody within r is knocked back from a point. */
  boom(x: number, y: number, r: number, dmg: number, by: string, shove: number, h: Hero | null) { for (let i = this.n - 1; i >= 0; i--) { if (i >= this.n) continue; const m = this.men[i]; const dx = m.x - x, dy = m.y - y, d = hyp(dx, dy) || 1; if (d < r + m.r) this.hurt(m, dmg, dx / d, dy / d, shove * (1.2 - (0.6 * d) / (r + m.r)), by, h); } }
  private pulseAt = 0;
  pulse(x: number, y: number, max: number, v: number, dmg: number, shove: number, by: string, h: number, golden = false, stun = false) { const p = this.pulses[this.pulseAt++ % PULSES]; p.on = true; p.x = x; p.y = y; p.r = 0.5; p.max = max; p.v = v; p.dmg = dmg; p.shove = shove; p.by = by; p.id = ++this.loops; p.h = h; p.t = 0; p.golden = golden; p.stun = stun; }
  private spread(dt: number) { for (const p of this.pulses) { if (!p.on) continue; p.t += dt; p.r += p.v * dt; for (let i = this.n - 1; i >= 0; i--) { if (i >= this.n) continue; const m = this.men[i]; if (m.pulse === p.id) continue; const dx = m.x - p.x, dy = m.y - p.y, d = hyp(dx, dy) || 1; if (d > p.r + m.r) continue; m.pulse = p.id; if (KINDS[m.kind].boss && !p.golden) continue; if (p.stun && !KINDS[m.kind].boss) { m.act = Do.Down; m.t = 2.2; m.turn = 0; } this.hurt(m, p.dmg, dx / d, dy / d, p.shove, p.by, this.heroes[p.h] ?? null); } if (p.r >= p.max) p.on = false; } }
  private soak(dt: number) { for (const p of this.patches) { if (!p.on) continue; p.t += dt; if (p.t > p.last) { p.on = false; continue; } p.tick -= dt; const go = p.tick <= 0; if (go) p.tick = 0.42; for (let i = this.n - 1; i >= 0; i--) { if (i >= this.n) continue; const m = this.men[i], dx = m.x - p.x, dy = m.y - p.y; if (dx * dx + dy * dy > (p.r + m.r * 0.5) ** 2 || m.z > 1) continue; m.wet = 0.35; if (go) { const d = hyp(dx, dy) || 1; this.hurt(m, p.dmg, dx / d, dy / d, 1.6, "spray", this.heroes[p.h]); } } } }

  /* ---------- your moves ---------- */
  private aimAt(h: Hero, k: number, far: number): Man | null { // the k-th nearest
    let best: Man | null = null, under = -1; for (let j = 0; j <= k; j++) { let b: Man | null = null, bd = far * far; for (let i = 0; i < this.n; i++) { const m = this.men[i], d = (m.x - h.x) ** 2 + (m.y - h.y) ** 2; if (d < bd && d > under && m.z < 2) { bd = d; b = m; } } if (!b) return best; best = b; under = bd; } return best;
  }
  private free(): Shot { let s = this.shots[0]; for (const q of this.shots) { if (!q.on) return q; if (q.t > s.t && q.kind !== "goal") s = q; } return s; }
  private shoot(h: Hero, kind: ShotKind, n: MoveNumbers, great: boolean): Shot { const s = this.free(), f = h.feet; s.on = true; s.kind = kind; s.by = h.i; s.x = f.x; s.y = f.y; s.z = BALL_R; s.vx = s.vy = s.vz = s.spin = 0; s.dmg = n.dmg * h.power; s.through = n.through; s.r = n.r; s.t = 0; s.last = n.last; s.left = 0; s.splash = 0; s.to = null; s.loose = false; s.wasPass = false; s.great = great; s.still = 0; s.seen.fill(0); s.n = 0; s.spare = false; s.pin = 0; f.gone = 0.16; if (this.kit[K.screamer] && kind !== "goal" && ++h.kicks % Math.max(4, 11 - this.kit[K.screamer]) === 0) { s.great = true; s.dmg *= 5 + 2 * this.kit[K.screamer]; s.through = 99; s.r = Math.max(0.9, s.r * 1.6); } return s; }
  /** A slide starts: by itself for whoever plays here, when his phone says so for a mate. */
  slideNow(h: Hero, dx: number, dy: number) { const s = h.moves.find((q) => q.id === "slide"); if (!s || !h.here) return; h.slide = h.nums(s).last; h.sdx = dx; h.sdy = dy; h.slides++; h.slideId = ++this.loops; s.cd = Math.max(h.slide + 0.95, h.nums(s).cd * h.quick); /* untouchable while he slides, so never one straight after another */ this.say("slide", h.x, h.y, 0, 1, h.face, false, h.i); }
  private fire(h: Hero, dt: number) {
    const busy = this.goal.scored >= 0; h.orbN = 0; h.dogN = 0; if (busy) return;
    for (const s of h.moves) {
      const n = h.nums(s); s.cd -= dt * (1 + h.hot * 0.01); if (s.id === "ups") { this.circle(h, s, n, dt); continue; } if (s.id === "dog") { this.dogs(h, s, n, dt); continue; } if (s.cd > 0) continue; const count = n.n + (COUNTED.includes(s.id) ? h.bag + this.kit[K.extra] : 0);
      if (s.id === "header") { const r = n.r * h.wide; let near = false; for (let i = 0; i < this.n && !near; i++) near = hyp(this.men[i].x - h.x, this.men[i].y - h.y) < r * 0.95; if (!near) continue; h.head = 0; h.vz = 4.4; this.say("ring", h.x, h.y, 0, r, 0, s.great, h.i); const was = this.downs; this.boom(h.x, h.y, r, n.dmg * h.power, "header", s.great ? 13 : 9.5, h); if (s.great && !this.puppet) h.hp = Math.min(h.max, h.hp + Math.min(2, (this.downs - was) * 0.25)); }
      else if (s.id === "slide") { if (h.remote || hyp(h.vx, h.vy) < 1.5 || !this.aimAt(h, 0, 7)) continue; this.slideNow(h, Math.cos(h.face), Math.sin(h.face)); }
      else if (s.id === "spray") { for (let i = 0; i < count; i++) this.sprinkle(h, n, s.great, i, count); }
      else { if (s.id === "strike" || s.id === "onetwo" || s.id === "volley") { if (!this.aimAt(h, 0, s.id === "strike" ? 12 : 10.5)) continue; } for (let i = 0; i < count; i++) for (const q of h.queue) if (!q.on) { q.on = true; q.id = s.id; q.t = i * (s.id === "strike" ? 0.085 : s.id === "volley" ? 0.13 : s.id === "onetwo" ? 0.12 : s.id === "curler" ? 0.05 : 0.04); q.k = i; q.of = count; break; } }
      s.cd = s.id === "slide" ? s.cd : n.cd * h.quick;
    }
    if (h.slide > 0) { const s = h.moves.find((q) => q.id === "slide"); if (s) { const n = h.nums(s); for (let i = this.n - 1; i >= 0; i--) { if (i >= this.n) continue; const m = this.men[i]; if (m.slid === h.slideId && !KINDS[m.kind].boss || KINDS[m.kind].boss && m.orb > 0) continue; const dx = m.x - h.x, dy = m.y - h.y, d = hyp(dx, dy) || 1; if (d < n.r * h.wide + m.r) { if (KINDS[m.kind].boss) m.orb = 0.5; else m.slid = h.slideId; const side = dx * -h.sdy + dy * h.sdx > 0 ? 1 : -1; this.hurt(m, n.dmg * h.power, h.sdx * 0.75 - h.sdy * side * 0.6, h.sdy * 0.75 + h.sdx * side * 0.6, 11, "slide", h); } } } }
    for (const q of h.queue) { if (!q.on) continue; q.t -= dt; if (q.t <= 0) { q.on = false; const s = h.moves.find((m) => m.id === q.id); if (s) this.kick(h, s, q.k, q.of); } }
  }
  private kick(h: Hero, s: Slot, k: number, of: number) {
    const n = h.nums(s), f = h.feet, side = k - (of - 1) / 2; h.kick = 0;
    if (s.id === "strike") { const m = this.aimAt(h, k, 14); if (!m) return; const q = this.shoot(h, "strike", n, s.great), v = s.great ? 26 : 20, d = hyp(m.x - f.x, m.y - f.y), l = d / v, a = Math.atan2(m.y + m.vy * l - f.y, m.x + m.vx * l - f.x); q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; q.vz = 1.2 + this.rng() * 1.1; q.last = 1.9; this.say(s.great ? "hard" : "kick", f.x, f.y, 0, 1, 0, false, h.i); }
    else if (s.id === "freekick") { const q = this.shoot(h, "freekick", n, s.great), a = h.face + side * 0.24, v = s.great ? 27 : 23; q.r *= h.wide; q.vx = Math.cos(a) * v; q.vy = Math.sin(a) * v; q.vz = 0.9; this.say("hard", f.x, f.y, 0, 1, 0, false, h.i); }
    else if (s.id === "curler") { const q = this.shoot(h, "curler", n, s.great), a = h.face - 0.75 + (k / of) * 6.283, v = s.great ? 15.5 : 12.8; q.r *= h.wide; q.vx = Math.cos(a) * v + h.vx * 0.35; q.vy = Math.sin(a) * v + h.vy * 0.35; q.vz = 3.4; q.spin = 6.283 / n.last / CURL_K; this.say("kick", f.x, f.y, 0, 0.8, 0, false, h.i); }
    else if (s.id === "volley") { const r = n.r * h.wide, b = this.thick(h, r, 10.5) ?? this.aimAt(h, 0, 12); if (!b) return; const l = 1.25, bx = b.x + b.vx * l * 0.9, by = b.y + b.vy * l * 0.9; const q = this.shoot(h, "volley", n, s.great); q.z = 1.2; q.vz = 7.2; const T = (q.vz + Math.sqrt(q.vz * q.vz + 2 * G * (q.z - BALL_R))) / G; q.vx = (bx - q.x) / T; q.vy = (by - q.y) / T; q.splash = r; q.left = n.last; q.last = 6; this.say("kick", f.x, f.y, 0, 1.2, 0, false, h.i); h.head = Math.min(h.head, 0.05); }
    else if (s.id === "onetwo") { const m = this.aimAt(h, k, 11); if (!m) return; const q = this.shoot(h, "onetwo", n, s.great); q.to = m; q.left = n.through; q.through = 0; q.last = 3; this.send(q, m); this.say("pass", f.x, f.y, 0, 1, 0, false, h.i); }
  }
  /** whoever stands in the thickest of them, out of a few looked at */
  private thick(h: Hero, r: number, far: number): Man | null { let b: Man | null = null, best = -1; for (let j = 0; j < 7 && this.n; j++) { const m = this.men[(this.rng() * this.n) | 0], d = hyp(m.x - h.x, m.y - h.y); if (d > far || d < 1.5 || m.z > 2) continue; let c = 0; for (let g = 0; g < this.n; g++) { const o = this.men[g]; if ((o.x - m.x) ** 2 + (o.y - m.y) ** 2 < r * r) c++; } if (c > best) { best = c; b = m; } } return b; }
  private patchAt = 0;
  private sprinkle(h: Hero, n: MoveNumbers, great: boolean, i: number, of: number) { const r = n.r * h.wide, p = this.patches[this.patchAt++ % PATCHES], a = h.face + (i / of) * 6.283 + this.rng(), m = this.thick(h, r, 9), x = i === 0 && m ? m.x + m.vx * 0.3 : h.x + Math.cos(a) * (r + 1.5), y = i === 0 && m ? m.y + m.vy * 0.3 : h.y + Math.sin(a) * (r + 1.5); p.on = true; p.x = x; p.y = y; p.r = r; p.t = 0; p.last = n.last; p.dmg = n.dmg * h.power; p.tick = 0.15; p.h = h.i; p.great = great; this.say("spray", x, y, 0, r, 0, false, h.i); }
  private dogs(h: Hero, s: Slot, n: MoveNumbers, dt: number) {
    const count = Math.min(DOGS, n.n + Math.min(1, h.bag)), v = s.great ? 15 : 12.5; h.dogN = count; for (let i = 0; i < count; i++) {
      const g = h.dogs[i]; g.cd -= dt; g.home -= dt; let d = hyp(g.x - h.x, g.y - h.y); if (d > 24) { g.x = h.x - 1; g.y = h.y - 1; d = 1.4; } let b: Man | null = null; if (d > 11.5) g.home = 0.3; if (g.home <= 0) { let bd = 90; for (let j = 0; j < this.n; j++) { const m = this.men[j]; if (m.z > 2) continue; const e = (m.x - g.x) ** 2 + (m.y - g.y) ** 2 + (m.id === g.to ? 40 : 0) + ((m.id + i) % 3) * 4; if (e < bd) { bd = e; b = m; } } }
      const a = this.t * 1.7 + i * 2.1, tx = b ? b.x : h.x + Math.cos(a) * 2.6, ty = b ? b.y : h.y + Math.sin(a) * 2.6, dx = tx - g.x, dy = ty - g.y, q = hyp(dx, dy) || 1, sp = b ? v : Math.min(v, q * 5), k = Math.min(1, dt * 9); g.vx += ((dx / q) * sp - g.vx) * k; g.vy += ((dy / q) * sp - g.vy) * k; g.x += g.vx * dt; g.y += g.vy * dt; const w = hyp(g.vx, g.vy); g.ph += dt * (4 + w * 1.5); if (w > 0.5) g.face = Math.atan2(g.vy, g.vx);
      if (b && q < n.r * h.wide + b.r && g.cd <= 0) { g.cd = n.cd * h.quick * 0.6; g.to = b.id; const u = w || 1; this.say("bite", g.x, g.y, 0.6, 1, 0, false, h.i); this.hurt(b, n.dmg * h.power, g.vx / u, g.vy / u, 9, "dog", h); }
    }
  }
  private send(q: Shot, m: Man) { const v = 18, d = hyp(m.x - q.x, m.y - q.y) || 1, l = d / v; const dx = m.x + m.vx * l - q.x, dy = m.y + m.vy * l - q.y, e = hyp(dx, dy) || 1; q.vx = (dx / e) * v; q.vy = (dy / e) * v; q.vz = 1; q.t = 0; }
  private circle(h: Hero, s: Slot, n: MoveNumbers, dt: number) {
    if (!s.great) { if (s.on > 0) { s.on -= dt; if (s.on <= 0) s.cd = n.cd * h.quick; } else if (s.cd <= 0) { s.on = n.last; h.ringAt = 0; this.say("kick", h.x, h.y, 0, 1, 0, false, h.i); } else return; } h.ringAt = Math.min(1, h.ringAt + dt * 4); if (!s.great && s.on < 0.25 && s.on > 0) h.ringAt = s.on * 4; if (s.on <= 0 && !s.great) return;
    const count = Math.min(14, n.n + h.bag), R0 = n.r * (0.5 + h.wide * 0.5); h.orbA += dt * (s.great ? 3.4 : 2.9); const inner = s.great ? Math.ceil(count * 0.42) : count, boss = this.boss;
    for (let i = 0; i < count; i++) { const out = i >= inner, of = out ? count - inner : inner, a = (out ? -h.orbA * 0.8 : h.orbA) + ((i - (out ? inner : 0)) / of) * 6.283, r = (out ? R0 + 1.9 : R0) * h.ringAt, x = h.x + Math.cos(a) * r, y = h.y + Math.sin(a) * r, z = 0.55 + Math.abs(Math.sin(a * 2 + i)) * 0.75; h.orbs[i * 3] = x; h.orbs[i * 3 + 1] = y; h.orbs[i * 3 + 2] = z; const R = 0.62; for (let j = -1; j < 2; j++) for (let g = -1; g < 2; g++) { const c = this.at(x + g * CELL, y + j * CELL); if (c < 0) continue; for (let q = this.grid[c]; q >= 0; q = this.link[q]) { if (q >= this.n) continue; const m = this.men[q]; if (m.orb > 0 || KINDS[m.kind].boss) continue; const dx = m.x - x, dy = m.y - y; if (dx * dx + dy * dy < (R + m.r * 0.8) ** 2) { m.orb = 0.42; const ox = m.x - h.x, oy = m.y - h.y, d = hyp(ox, oy) || 1; this.hurt(m, n.dmg * h.power, ox / d, oy / d, 5.5, "ups", h); } } } if (boss && boss.orb <= 0 && boss.z < 2 && hyp(boss.x - x, boss.y - y) < R + boss.r) { boss.orb = 0.42; this.hurt(boss, n.dmg * h.power, 0, 0, 0, "ups", h); } }
    h.orbN = count;
  }
  private fly(dt: number) {
    for (const s of this.shots) {
      if (!s.on) continue; s.t += dt; if (s.kind === "goal") { this.atGoal(s, dt); if (!s.on) continue; } else {
        const air = s.z > BALL_R + 0.02; if (s.spin) { const c = s.spin * CURL_K * dt, x = s.vx; s.vx += c * s.vy * -1; s.vy += c * x; const v = hyp(s.vx, s.vy), keep = (s.great ? 15.5 : 12.8) / (v || 1); s.vx *= keep; s.vy *= keep; } else if (air && s.kind !== "foe") { const k = 1 - AIR_DRAG * dt; s.vx *= k; s.vy *= k; }
        s.vz -= G * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
        if (s.z <= BALL_R) { s.z = BALL_R; if (s.kind === "foe" && !s.loose) { s.loose = true; s.last = s.t + 0.8; this.say("thump", s.x, s.y, 0, 1.1); for (const h of this.heroes) if (hyp(h.x - s.x, h.y - s.y) < s.r + HERO_R) this.hit(h, s.dmg, s.x, s.y); } if (s.vz < -MIN_BOUNCE_VZ) { if (s.splash && s.left > 0) { s.left--; this.say("thump", s.x, s.y, 0, s.splash, 0, s.great, s.by); this.boom(s.x, s.y, s.splash, s.dmg, "volley", 7.5, this.heroes[s.by]); if (s.left <= 0) { s.splash = 0; s.loose = true; s.dmg *= 0.25; } } s.vz *= -BOUNCE_VZ; s.vx *= BOUNCE_H; s.vy *= BOUNCE_H; if (s.loose) s.spin *= BOUNCE_SPIN_KEEP; } else { s.vz = 0; if (!s.spin && s.kind !== "freekick" && s.kind !== "onetwo") { const v = hyp(s.vx, s.vy), k = Math.max(0, v - GROUND_FRICTION * 1.6 * dt) / (v || 1); s.vx *= k; s.vy *= k; } } }
      }
      const v2 = s.vx * s.vx + s.vy * s.vy; if (v2 < 6) s.still += dt; if (s.still > 0.7 || (s.t > s.last && !(s.kind === "goal")) || (s.kind === "goal" && s.t > 2.6)) { s.on = false; continue; }
      if (s.kind !== "foe" && s.kind !== "goal" && s.kind !== "curler" && this.land.hits(s.x, s.y, Math.min(0.5, s.r), s.z)) { const L = this.land, vn = s.vx * L.nx + s.vy * L.ny; if (L.deep < 3) { s.x += L.nx * L.deep; s.y += L.ny * L.deep; } if (vn < 0) { s.vx -= 1.75 * vn * L.nx; s.vy -= 1.75 * vn * L.ny; s.dmg *= 0.85; if (s.t > 0.05 && h0(this, s)) this.say("post", s.x, s.y, s.z, 0); } }
      if (s.kind === "foe" || s.splash || v2 < 14 || s.z > TALL * 1.1) continue; if (this.goal.scored >= 0) continue;
      const bossed = this.boss; if (bossed && !s.saw(bossed.id) && bossed.z < 1 && hyp(bossed.x - s.x, bossed.y - s.y) < s.r + bossed.r) this.struck(s, bossed); if (!s.on) continue;
      const w = s.r > 0.9 ? 2 : 1; scan: for (let j = -w; j <= w; j++) for (let g = -w; g <= w; g++) { const c = this.at(s.x + g * CELL, s.y + j * CELL); if (c < 0) continue; let q = this.grid[c]; while (q >= 0) { const nx = this.link[q]; if (q < this.n) { const m = this.men[q], dx = m.x - s.x, dy = m.y - s.y, r = s.r + m.r; if (dx * dx + dy * dy < r * r && s.z < TALL * KINDS[m.kind].size && !KINDS[m.kind].boss && !s.saw(m.id)) { const pass = s.kind === "onetwo"; this.struck(s, m); if (!s.on || pass || s.through < 0) break scan; } /* one man a touch, or a packed crowd eats every bounce at once */ } q = nx; } }
      if (s.through < 0) s.through = 0;
    }
  }
  private struck(s: Shot, m: Man) {
    s.see(m.id); const v = hyp(s.vx, s.vy) || 1, dx = s.vx / v, dy = s.vy / v, big = s.kind === "freekick" || s.great; this.hurt(m, s.dmg, dx, dy, big ? 11 : s.kind === "curler" ? 5 : 6.5, s.spare ? "spare" : s.wasPass ? "onetwo" : s.kind, this.heroes[s.by] ?? null);
    if (s.kind === "goal") return; if (s.kind === "curler" && !s.loose) return;
    if (s.kind === "onetwo") { if (--s.left <= 0) { s.kind = "strike"; s.wasPass = true; s.loose = true; s.dmg *= 0.4; s.last = s.t + 1.2; this.off(s, m); return; } let b: Man | null = null, bd = 64; for (let i = 0; i < this.n; i++) { const q = this.men[i]; if (q === m || q.z > 2 || s.saw(q.id)) continue; const d = (q.x - s.x) ** 2 + (q.y - s.y) ** 2; if (d < bd) { bd = d; b = q; } } if (b) { s.to = b; this.send(s, b); } else { s.seen.fill(0); this.off(s, m); s.left = Math.min(s.left, 2); } return; }
    if (s.kind === "strike" && s.pin < this.kit[K.pinball] && s.through <= 0) { let b: Man | null = null, bd = 64; for (let i = 0; i < this.n; i++) { const q = this.men[i]; if (q === m || q.z > 2 || s.saw(q.id)) continue; const d = (q.x - s.x) ** 2 + (q.y - s.y) ** 2; if (d < bd) { bd = d; b = q; } } if (b) { s.pin++; this.send(s, b); return; } }
    if (s.through > 0) { s.through--; if (s.kind !== "freekick") { s.vx *= 0.95; s.vy *= 0.95; } return; } this.off(s, m); s.dmg *= 0.55; s.loose = true; s.through = -1;
  }
  /** Comes off him the way it would: straight back off the front, away off the side. */
  private off(s: Shot, m: Man) { const nx = s.x - m.x, ny = s.y - m.y, d = hyp(nx, ny) || 1, vn = (s.vx * nx + s.vy * ny) / d; if (vn < 0) { s.vx -= (1.55 * vn * nx) / d; s.vy -= (1.55 * vn * ny) / d; } s.vz = 2 + this.rng() * 2.4; }

  /* ---------- bodies, and what they drop ---------- */
  private fall(dt: number) {
    for (const b of this.bodies) { if (!b.on) continue; b.t += dt; const flat = Math.PI / 2; b.vz -= G * dt; b.z += b.vz * dt; const down = b.z <= 0; if (down) { b.z = 0; if (b.vz < -1.2) b.vz *= -0.3; else b.vz = 0; } b.w += Math.sin(Math.min(flat, b.tilt + 0.12)) * 9 * dt; b.tilt += b.w * dt; if (b.tilt > flat) { b.tilt = flat; b.w *= -0.28; if (Math.abs(b.w) < 0.6) b.w = 0; } if (down) { const v = hyp(b.vx, b.vy), k = Math.max(0, v - (b.tilt > 1.2 ? 7 : 3) * dt) / (v || 1); b.vx *= k; b.vy *= k; } b.x += b.vx * dt; b.y += b.vy * dt; if (b.t > LIES(b.kind)) b.on = false; }
  }
  /** Experience for the team, and the levels it is worth. */
  learn(n: number) { this.xp += n * (1 + this.kit[K.board] * 0.09); while (this.xp >= this.need) { this.xp -= this.need; this.level++; this.need = this.needs(this.level); this.owed++; } }
  private pickup(q: Loot, h: Hero) {
    q.on = false; const hi = h.i; if (q.what <= Drop.Gold) { this.say("ball", q.x, q.y, 0, q.what, q.n, false, hi); if (!this.puppet) this.learn(q.n); } else if (q.what === Drop.Orange) { h.hp = Math.min(h.max, h.hp + h.max * 0.3); this.say("orange", h.x, h.y, 0, 1, 0, false, hi); } else if (q.what === Drop.Coin) { if (!this.puppet) { this.bank += q.n; this.coins += q.n * (1 + this.t / 90); } this.say("coin", h.x, h.y, 0, q.n, 0, false, hi); } else if (q.what === Drop.Whistle) this.magnet(hi); else if (q.what === Drop.Golden) this.golden(h); else if (q.what === Drop.Kit) this.find_(q.n - 1, h); else this.open(q.n > 1 ? 1 : 0);
  }
  magnet(hi: number) { const h = this.heroes[hi]; for (const l of this.loot) if (l.on && l.what <= Drop.Gold && l.pull <= 0) { l.pull = 0.01; l.to = hi; } this.say("whistle", h.x, h.y, 0, 1, 0, false, hi); }
  /** The golden ball: it winds out from you and takes everybody with it. */
  golden(h: Hero) { h.kick = 0; h.safe = Math.max(h.safe, 1.5); this.say("golden", h.x, h.y, 0, 1, 0, false, h.i); this.pulse(h.x, h.y, 30, 23, 50 * toughness(this.t) * this.hard, 14, "golden", h.i, true); }
  private gather(dt: number) {
    for (const q of this.loot) {
      if (!q.on) continue; q.t += dt;
      if (q.pull > 0) { const h = this.heroes[q.to].here ? this.heroes[q.to] : this.near(q.x, q.y), dx = h.x - q.x, dy = h.y - q.y; q.pull += dt; const d = hyp(dx, dy) || 1, v = -3.5 + q.pull * 34; q.x += (dx / d) * Math.min(d, v * dt); q.y += (dy / d) * Math.min(d, v * dt); q.z += (0.5 - q.z) * dt * 8; q.turn += dt * 9; if (d < 0.75) this.pickup(q, h); continue; }
      const h = this.near(q.x, q.y), dx = h.x - q.x, dy = h.y - q.y, d2 = dx * dx + dy * dy, odd = q.what >= Drop.Orange; if (odd && this.puppet) { q.t = Math.min(q.t, 30); }
      else if (h.here && d2 < (q.what >= Drop.Bag ? 1.9 : h.touch) ** 2 && q.t > 0.3) { if (q.what === Drop.Bag || q.what === Drop.Golden || q.what === Drop.Kit) { if (q.what === Drop.Kit && q.t < 0.7) continue; this.pickup(q, h); if (this.phase !== "play") return; continue; } q.pull = 0.01; q.to = h.i; continue; }
      if (!q.rest) { q.vz -= G * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.turn += dt * 3; if (q.z <= 0) { q.z = 0; if (q.vz < -1) { q.vz *= -0.5; q.vx *= 0.7; q.vy *= 0.7; } else { q.vz = 0; const v = hyp(q.vx, q.vy), k = Math.max(0, v - 3 * dt) / (v || 1); q.vx *= k; q.vy *= k; if (v < 0.1) q.rest = true; } } }
    }
  }

  /* ---------- the goal ---------- */
  private goalmouth(dt: number) {
    const g = this.goal, k = g.keeper, pup = this.puppet; if (!g.on) { if (!pup && this.t >= this.nextGoal) this.stand(); return; }
    const h = this.near(g.x, g.y - 8), me = this.hero; g.t += dt; if (g.scored >= 0) { g.scored += dt; if (!pup && g.scored > 1.9) { const won = g.prize, q = this.heroes[g.by]?.here ? this.heroes[g.by] : this.near(g.x, g.y); g.on = false; g.scored = -1; g.prize = false; this.nextGoal = this.t + 46; if (won) { this.pens++; this.gift(q.x, q.y + 2, rollItem(this.rng, rollRare(this.rng, "spot")), 1); } else this.open(0); } return; }
    g.left -= dt; if (!pup && g.left <= 0 && !this.shots.some((s) => s.on && s.kind === "goal")) { g.on = false; g.prize = false; this.nextGoal = this.t + 30; this.say("goaldown", g.x, g.y); return; }
    g.cd -= dt; g.near = false; g.aim = NaN; for (const q of this.heroes) { if (!q.here) continue; const a = this.lineUp(q); if (q === me) { const ly = g.y - q.y; g.near = ly > 1.6 && ly < 17 && Math.abs(q.x - g.x) < 13; g.aim = a; } if (!isNaN(a) && !pup && g.cd <= 0 && g.t > 0.9 && hyp(q.vx, q.vy) > 1.5 && q.slide <= 0) this.strikeAtGoal(g, q, a); }
    // the keeper: shuffles across with you, then goes for where it is heading
    k.ph += dt * 6; const lx = h.x - g.x; if (k.dive < 0) { const want = clamp(lx * 0.3, -1.7, 1.7); k.x += clamp(want - k.x, -2.6 * dt, 2.6 * dt); k.hx = k.x; k.hz = 1.3; } else { k.dive += dt; const quick = 5 + Math.min(4, g.n) * 0.4; if (k.dive > k.t) { const far = k.to - k.hx, z = k.tz - k.hz; k.hx += clamp(far, -quick * dt, quick * dt); k.hz += clamp(z, -4 * dt, 4 * dt); } if (k.dive > 1.25) { k.dive = -1; k.x = clamp(k.hx, -2.8, 2.8); } }
  }
  /** where across the goal he is heading, or nowhere near it */
  private lineUp(h: Hero): number { const g = this.goal, lx = h.x - g.x, ly = g.y - h.y, dx = Math.cos(h.face), dy = Math.sin(h.face); if (!(ly > 1.6 && ly < 17 && Math.abs(lx) < 13 && dy > 0.12)) return NaN; const cx = lx + (dx / dy) * ly; return Math.abs(cx) < MOUTH.x2 + 3.2 ? clamp(cx, -MOUTH.x2 + 0.42, MOUTH.x2 - 0.42) : NaN; }
  private stand() {
    const h = this.some(), g = this.goal; let b = this.land.at.goals[0], best = 1e9; for (const q of this.land.at.goals) { const s = Math.abs(hyp(q[0] - h.x, q[1] - 9 - h.y) - 21) + (q[0] === g.x && q[1] === g.y ? 14 : 0) + (q[1] < h.y ? 3 : 0); if (s < best) { best = s; b = q; } } this.goalAt(b[0], b[1], 36);
  }
  goalAt(x: number, y: number, left: number) { const g = this.goal; g.on = true; g.x = x; g.y = y; g.t = 0; g.left = left; g.scored = -1; g.shots = 0; g.cd = 0.4; g.keeper.x = 0; g.keeper.dive = -1; for (let i = 0; i < this.n; i++) this.solid(this.men[i], 0.6); for (const h of this.heroes) this.solid(h, HERO_R); this.say("goalup", x, y); }
  private strikeAtGoal(g: GoalUp, h: Hero, aim: number) {
    const f = h.feet, s = this.shoot(h, "goal", MOVES.strike.at[0], false), ly = Math.max(1, g.y - f.y), lx = f.x - g.x, v = 20.5, dx = aim - lx, d = hyp(dx, ly); s.vx = (dx / d) * v; s.vy = (ly / d) * v; const T = d / v, z = 0.7 + this.rng() * 1.5; s.vz = (z - BALL_R + 0.5 * G * T * T) / T; g.cd = 1.15; g.shots++; const k = g.keeper; k.dive = 0; k.t = Math.max(0.16, 0.3 - g.n * 0.018); k.to = aim; k.tz = clamp(z, 0.5, 2.5); this.goalShot(s, h); this.onGoalShot?.(s, h);
  }
  /** it is on its way: the same on every screen */
  goalShot(s: Shot, h: Hero) { const g = this.goal, b = s.ball; s.dmg = 30 * h.power; s.r = 0.45; b.x = s.x - g.x; b.y = Math.max(1, g.y - s.y); b.z = BALL_R; b.vx = s.vx; b.vy = -s.vy; b.vz = s.vz; b.spin = 0; b.topspin = 0; b.inNet = false; h.kick = 0; this.say("hard", s.x, s.y, 0, 1.4, 0, false, h.i); }
  blank(h: Hero) { return this.shoot(h, "goal", MOVES.strike.at[0], false); }
  private atGoal(s: Shot, dt: number) {
    const g = this.goal, b = s.ball, k = g.keeper, was = b.y; const ev = stepBall3d(b, dt, MOUTH); s.x = g.x + b.x; s.y = g.y - b.y; s.z = b.z; s.vx = b.vx; s.vy = -b.vy; s.vz = b.vz; if (!g.on) { s.on = false; return; }
    if (g.scored < 0 && !b.inNet && was > 0.1 && b.y < 0.75 && b.vy < 0 && Math.abs(b.x - k.hx) < 0.82 && b.z < 3 && Math.abs(b.z - k.hz) < 1.35) { b.vy = 5 + this.rng() * 4; b.vx = (b.x - k.hx) * 7 + (this.rng() - 0.5) * 5; b.vz = 3; s.dmg *= 0.3; this.say("save", s.x, s.y, s.z); return; }
    for (const e of ev) { if (e.kind === "post" || e.kind === "bar") this.say("post", s.x, s.y, s.z); else if (e.kind === "goal" && g.scored < 0 && !this.puppet) this.scored(s.by); }
  }
  scored(by: number) { const g = this.goal, h = this.heroes[by] ?? this.hero; g.scored = 0; g.by = by; g.n++; this.goals++; for (const q of this.heroes) q.safe = 3; this.say("goal", g.x, g.y, 1, 1, 0, false, by); for (const l of this.loot) if (l.on && l.what <= Drop.Gold && l.pull <= 0) { l.pull = 0.01; l.to = by; } this.pulse(h.x, h.y, 20, 26, 20 + this.t * 0.14, 9, "roar", -1, false, true); }

  /* ---------- getting better ---------- */
  /** What could come next for him, each with how likely it is. */
  private could(h: Hero, fresh: boolean): { p: Pick; w: number }[] {
    const l: { p: Pick; w: number }[] = [], own = new Set(h.moves.map((m) => m.id)); for (const m of h.moves) if (!m.great && m.lv < TOP_MOVE) l.push({ p: { what: "move", id: m.id, lv: m.lv + 1 }, w: 3 }); for (const p of h.passives) if (p.lv < topOf(p.id)) l.push({ p: { what: "passive", id: p.id, lv: p.lv + 1 }, w: 1.7 });
    if (fresh) { if (h.moves.length < SLOTS) for (const id of MOVE_IDS) if (!own.has(id)) l.push({ p: { what: "move", id, lv: 1 }, w: this.level < 4 ? 2.4 : 1.3 }); if (h.passives.length < SLOTS) for (const id of PASSIVE_IDS) if (!h.lv(id)) l.push({ p: { what: "passive", id, lv: 1 }, w: h.moves.some((m) => MOVES[m.id].needs === id) ? 2 : 0.7 }); }
    if (l.length < 3) for (const id of ["power", "quick", "stamina"] as MoreId[]) if (id !== "quick" || h.more.quick < 10) l.push({ p: { what: "more", id, lv: h.more[id] + 1 }, w: 0.6 }); return l;
  }
  private cards(h: Hero): Pick[] { const l = this.could(h, true), R = this.rng, out: Pick[] = []; if (this.level <= 3) for (const q of l) if (q.p.what === "passive") q.w = 0.2; while (out.length < 3 && l.length) { let s = 0; for (const q of l) s += q.w; let r = R() * s, i = 0; for (; i < l.length - 1; i++) { r -= l[i].w; if (r <= 0) break; } out.push(l[i].p); l.splice(i, 1); } if (out.length < 3) out.push({ what: "orange" }); if (out.length < 3) out.push({ what: "coins", n: 20 }); return out; }
  private offer() { this.asks++; for (const h of this.heroes) { if (h.gone) { h.picked = true; continue; } h.choices = this.cards(h); h.picked = false; } this.phase = "level"; this.say("level", this.hero.x, this.hero.y); }
  /** whoever has just begun to decide may not know what the others were shown: they get new cards */
  deal() { if (this.phase === "level" && !this.puppet) for (const h of this.heroes) if (!h.gone && !h.picked && !h.choices.length) h.choices = this.cards(h); }
  take(i: number, hi = this.me) { const h = this.heroes[hi], p = h.choices[i]; if (this.phase !== "level" || !p || h.picked) return; h.picked = true; if (this.puppet) return; this.give(h, p); h.choices = []; h.safe = Math.max(h.safe, 0.7); this.allIn(); }
  /** other cards, a few times a match */
  reroll(hi = this.me) { const h = this.heroes[hi]; if (this.phase !== "level" || h.picked || h.again <= 0) return false; h.again--; if (!this.puppet) h.choices = this.cards(h); return true; }
  /** back to it once everybody has chosen */
  allIn() { if (this.puppet || !this.heroes.every((h) => h.gone || h.picked)) return; const was = this.phase; this.phase = "play"; if (was === "level") for (const h of this.heroes) if (h.here) { this.say("pow", h.x, h.y, 0, 4.5, 0, false, h.i); this.pulse(h.x, h.y, 4.5, 20, 3, 10, "roar", h.i); } }
  give(h: Hero, p: Pick) {
    if (p.what === "move") { const m = h.moves.find((q) => q.id === p.id); if (m) { m.lv = p.lv; if (p.great) m.great = true; m.cd = Math.min(m.cd, 0.3); } else { h.moves.push({ id: p.id, lv: 1, great: false, cd: 0.1, on: 0 }); if (p.id === "dog") for (const g of h.dogs) { g.x = h.x - 1; g.y = h.y - 1; } } } else if (p.what === "passive") { const q = h.passives.find((o) => o.id === p.id); if (q) q.lv = p.lv; else h.passives.push({ id: p.id, lv: p.lv }); } else if (p.what === "more") h.more[p.id] = p.lv; else if (p.what === "orange") h.hp = Math.min(h.max, h.hp + 35); else { this.coins += p.n * (1 + this.t / 90); this.bank += p.n; } h.sums();
  }
  /** A kit bag: a move that is ready becomes its great version, else one, three or five of what you have gets better. Everybody gets his own. */
  private open(from: number) {
    this.bags++; this.asks++; let cash = 0; for (const h of this.heroes) {
      if (h.gone) { h.picked = true; continue; } const out: Pick[] = [], ready = h.moves.find((m) => !m.great && m.lv >= TOP_MOVE && h.lv(MOVES[m.id].needs) > 0), r = this.rng(); h.picked = false; h.cash = 10 + ((this.rng() * 30) | 0) + from * 20; cash = Math.max(cash, h.cash);
      if (ready) { const p: Pick = { what: "move", id: ready.id, lv: TOP_MOVE, great: true }; out.push(p); this.give(h, p); } else { const n = r < 0.1 + from * 0.18 ? 5 : r < 0.36 + from * 0.4 ? 3 : 1; for (let i = 0; i < n; i++) { const l = this.could(h, false); if (!l.length) break; let s = 0; for (const q of l) s += q.w; let w = this.rng() * s, j = 0; for (; j < l.length - 1; j++) { w -= l[j].w; if (w <= 0) break; } const p = l[j].p; out.push(p); this.give(h, p); } if (!out.length) { const p: Pick = { what: "coins", n: 40 }; out.push(p); this.give(h, p); } } h.found = out;
    }
    this.coins += cash * (1 + this.t / 90); this.bank += cash; this.phase = "bag"; this.say("bag", this.hero.x, this.hero.y);
  }
  carryOn(hi = this.me) { const h = this.heroes[hi]; if (this.phase !== "bag" || h.picked) return; h.picked = true; if (this.puppet) return; h.found = []; h.safe = Math.max(h.safe, 0.7); this.allIn(); }
  /** a mate has gone for good: the rest play on */
  leave(hi: number) { const h = this.heroes[hi]; if (!h || h.gone) return; h.gone = true; h.picked = true; if (!this.puppet && (this.phase === "level" || this.phase === "bag")) this.allIn(); }
  /** the host has gone and this copy now decides: carry on from where it stands */
  lead() { this.puppet = false; const t = this.t, late = (v: number, by: number) => Math.max(v, t + by); this.wave = 0; this.nextCap = late(this.nextCap, 12); this.nextGold = late(this.nextGold, 40); this.nextRush = late(this.nextRush, 20); this.nextEv = late(this.nextEv, 15); this.nextGoal = late(this.nextGoal, 15); this.due = 0; for (const h of this.heroes) if (h.hp <= 0 && !h.out && !h.gone) h.hp = 1; if (this.phase === "level" || this.phase === "bag") { for (const h of this.heroes) if (!h.gone) h.picked = false; } }
  /** the match clock: 90 is full time, and it goes on past that */
  get minute() { return Math.floor((this.t / FULL) * 90); }
  get took() { return { t: this.t, won: this.won, downs: this.downs, goals: this.goals, bosses: this.bosses, coins: Math.round(this.bank), ground: this.ground, places: this.leg + 1, tunnels: this.tunnels, pens: this.pens, caught: this.caught, third: this.third }; }

  /* ---------- places, and what stands about in them ---------- */
  /** You walk into a place: nobody and nothing comes with you but what you carry. */
  enter(to: PlaceId, leg: number) {
    const R = this.rng; if (leg > 0 && !this.puppet) { let n = 0; for (const l of this.loot) { if (!l.on) continue; if (l.what <= Drop.Gold) n += l.n; else if (l.what === Drop.Coin) { this.bank += l.n; this.coins += l.n * (1 + this.t / 90); } else if (l.what === Drop.Kit) this.find_(l.n - 1, this.hero); } if (n) this.learn(n); for (const h of this.heroes) if (!h.gone) { h.out = false; h.rise = 0; h.hp = Math.min(h.max, Math.max(h.hp, 0) + h.max * 0.3); } }
    this.place = to; this.leg = leg; this.land = landOf(to); this.entered = this.t; if (leg === 2 && !this.third) this.third = this.t; this.n = 0; this.boss = null; this.wound = 0; for (const l of [this.loot, this.shots, this.bodies, this.patches, this.pulses, this.smokes]) for (const q of l) q.on = false; this.runner.on = false; for (const h of this.heroes) for (const q of h.queue) q.on = false; const g = this.goal; g.on = false; g.scored = -1; g.prize = false; g.x = g.y = 0;
    const [sx, sy] = this.land.at.start, all = this.heroes.length; this.heroes.forEach((h, i) => { h.x = sx + (i - (all - 1) / 2) * 2; h.y = sy; h.vx = h.vy = h.ex = h.ey = 0; h.slide = 0; h.feet.x = h.x; h.feet.y = h.y + 0.8; h.safe = Math.max(h.safe, leg ? 2.4 : 0); for (const d of h.dogs) { d.x = h.x - 1; d.y = h.y - 1; } });
    const next = ROUTE[leg + 1]; this.mouths = this.land.at.tunnels.map(([x, y], i) => { const d = hyp(sx - x, sy - y) || 1, k = next ? 5.5 : 0; return { x, y, cx: x + ((sx - x) / d) * k, cy: y + ((sy - y) / d) * k, to: next ? next[i % next.length] : null, door: "shut" as const, k: 0, full: 0, since: 0 }; }); if (this.puppet) { this.stands = []; return; }
    this.stands = setOut(to, R, this.t, 1); for (const q of this.stands) this.land.out(q, 1); if (leg) { this.nextGoal = this.t + 20 + R() * 8; this.nextEv = this.t + 13 + R() * 6; this.nextGold = Math.max(this.nextGold, this.t + 14); this.nextCap = Math.max(this.nextCap, this.t + 12); }
    // they are already all round you: you are playing from the first second
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + R() * 0.2, d = (leg ? 9.4 : 7.6) + (i % 3) * 2 + R(), o = this.spot; o.x = sx + Math.cos(a) * d; o.y = sy + Math.sin(a) * d + 1; this.land.out(o, 0.8); this.join(KIND.sunday, o.x, o.y); }
  }
  /** what it costs today: the dodgy agent takes his share */
  costOf(q: Stand) { return Math.round(q.cost * (1 + 0.35 * this.kit[K.agent])); }
  /** You have found something: it is the whole team's. */
  find_(i: number, h: Hero) { const k: KitItem | undefined = KITS[i]; if (!k) return; if (!this.puppet) { this.kit[i]++; for (const q of this.heroes) q.sums(); } this.say("kit", h.x, h.y, 0, i, 0, false, h.i); }
  private rest(h: Hero) { return hyp(h.vx, h.vy) < 1.6; }
  private around(dt: number) {
    const pup = this.puppet, kit = this.kit, R = this.rng; this.heal = Math.max(0, this.heal - dt * 1.6 * kit[K.love]);
    for (const q of this.smokes) if (q.on && (q.t += dt) > q.last) q.on = false; this.chase(dt);
    for (const h of this.heroes) if (h.here) { if (kit[K.bottle] && (h.drip -= dt) <= 0) { h.drip = 4.5 / kit[K.bottle]; this.puddle(h.x, h.y, 2.4 * h.wide, 5, 9 * h.power * (1 + this.t / 240), h.i); } if (kit[K.ballboy] && (h.spare -= dt) <= 0) { h.spare = 7.5 / (1 + 0.5 * (kit[K.ballboy] - 1)); const n = 6 + kit[K.ballboy] * 2; for (let i = 0; i < n; i++) { const s = this.shoot(h, "strike", MOVES.strike.at[2], false), a = h.face + (i / n) * 6.283; s.x = h.x; s.y = h.y; s.vx = Math.cos(a) * 19; s.vy = Math.sin(a) * 19; s.vz = 1.4; s.spare = true; s.dmg *= 1 + this.t / 260; } this.say("kick", h.x, h.y, 0, 0.9, 0, false, h.i); } }
    for (const q of this.stands) { q.since += dt; if (q.used) continue; let by: Hero | null = null; for (const h of this.heroes) if (h.here && hyp(h.x - q.x, h.y - q.y) < (q.kind === "table" ? 1.35 : REACH)) by = h; const slow = q.cost === 0, ok = !!by && this.coins >= this.costOf(q) && (!slow || this.rest(by)) && !(q.kind === "spot" && this.goal.on && this.goal.scored >= 0); if (by && !ok && !slow && q.k >= 0) { q.k = -1; this.say("poor", q.x, q.y, 0, 1, 0, false, by.i); } if (!by && q.k < 0) q.k = 0; if (q.k < 0 && ok) q.k = 0; if (q.k >= 0) q.k = clamp(q.k + (ok ? dt / (slow ? 1.3 : HOLD) : -dt * 2), 0, 1); if (q.k >= 1 && !pup && by) { q.k = 0; this.use(q, by); } }
    this.ways(dt); if (pup || this.phase !== "play") return;
    if (kit[K.roar] && (this.clocks.roar -= dt) <= 0) { this.clocks.roar = 20 / (1 + 0.6 * (kit[K.roar] - 1)); const h = this.some(); this.say("ring", h.x, h.y, 0, 18, 0, false, h.i); this.pulse(h.x, h.y, 19, 24, 16 * (1 + kit[K.roar]) * toughness(this.t) * this.hard * 0.6, 13, "roar", h.i, false, true); } if (kit[K.magnet] && (this.clocks.magnet -= dt) <= 0) { this.clocks.magnet = 42 / kit[K.magnet]; this.magnet(this.some().i); }
    if (this.t >= this.nextEv && !this.boss) { this.nextEv = this.t + nextEvent(R, this.t); this.happen(); }
  }
  private use(q: Stand, h: Hero) {
    const R = this.rng, cost = this.costOf(q); this.coins = Math.max(0, this.coins - cost); q.since = 0; q.used = true; const at = (i: number) => this.gift(q.x, q.y - 0.6, i, 2.2); this.say("chest", q.x, q.y, 0, q.kind === "trunk" ? 2 : q.kind === "bag" ? 1 : 0, 0, false, h.i);
    if (q.kind === "bag") at(rollItem(R, rollRare(R, "bag"))); else if (q.kind === "trunk") at(rollItem(R, rollRare(R, "trunk"))); else if (q.kind === "table") { for (const o of this.stands) if (o.set === q.set) o.used = true; at(q.item); } else if (q.kind === "deal") at(q.item);
    else if (q.kind === "spot") { q.n++; q.used = q.n >= 3; q.cost = Math.round(q.cost * 1.5); let b = this.land.at.goals[0], bd = 1e9; for (const o of this.land.at.goals) { const d = hyp(o[0] - q.x, o[1] - 8 - q.y); if (d < bd) { bd = d; b = o; } } if (!this.goal.on) this.goalAt(b[0], b[1], 24); this.goal.prize = true; this.goal.left = Math.max(this.goal.left, 24); }
    else if (q.kind === "wind") { this.wound++; this.say("wind", q.x, q.y, 0, 1, 0, false, h.i); } else if (q.kind === "physio") { h.hp = Math.max(1, h.hp * 0.5); const n = this.stands.find((o) => o.kind === "bag")?.cost ?? 40; this.coins += n * 1.6; this.say("sale", q.x, q.y, 0, n, 0, false, h.i); }
  }
  /** The ways out. */
  private ways(dt: number) {
    const team = this.team, busy = this.mouths.find((m) => m.door !== "shut"); for (const m of this.mouths) {
      m.since += dt; if (busy && busy !== m) { m.k = 0; continue; } let by: Hero | null = null, n = 0; for (const h of this.heroes) if (h.here) { if (hyp(h.x - m.x, h.y - m.y) < 3.1) by = h; if (hyp(h.x - m.cx, h.y - m.cy) < RING) n++; }
      if (m.door === "shut") { m.k = clamp(m.k + (by ? dt / 1.2 : -dt), 0, 1); if (m.k >= 1 && !this.puppet) { m.door = "live"; m.k = 0; m.since = 0; m.full = 0; this.say("live", m.cx, m.cy, 0, RING); for (let i = 0; i <= this.wound; i++) { const o = this.spot; o.x = m.cx + (i - this.wound / 2) * 6; o.y = m.cy + 2; this.land.out(o, 2); this.land.hold(o, 2); this.bossIn(o.x, o.y); } } }
      else if (m.door === "live") { m.full = Math.min(1, m.full + (dt / FILL) * (n / team)); if (m.full >= 1 && !this.boss && !this.puppet) { m.door = "open"; m.since = 0; m.k = 0; this.say("open", m.x, m.y); this.pulse(m.cx, m.cy, 18, 24, 40 * toughness(this.t), 14, "roar", -1, false, true); if (!m.to) { this.phase = "over"; this.won = true; this.say("win", this.hero.x, this.hero.y); return; } for (let i = 0; i <= this.wound + (team > 2 ? 1 : 0); i++) this.gift(m.cx + i * 1.4, m.cy, rollItem(this.rng, rollRare(this.rng, "boss")), 2.5); } }
      else if (m.to) { m.k = clamp(m.k + (by ? dt / (n >= this.heroes.filter((h) => h.here).length ? 0.8 : 4) : -dt), 0, 1); if (m.k >= 1 && !this.puppet) { this.tunnels++; this.say("walk", m.x, m.y); this.enter(m.to, this.leg + 1); this.phase = "walk"; this.walk = 2.4; return; } }
    }
  }
  puddle(x: number, y: number, r: number, last: number, dmg: number, h: number) { const p = this.patches[this.patchAt++ % PATCHES]; p.on = true; p.x = x; p.y = y; p.r = r; p.t = 0; p.last = last; p.dmg = dmg; p.tick = 0.15; p.h = h; p.great = false; }
  smoke(x: number, y: number, col: number) { const q = this.smokes.find((o) => !o.on) ?? this.smokes[0]; q.on = true; q.x = x; q.y = y; q.r = 6.2; q.t = 0; q.last = 12; q.col = col; }
  /** Something happens. You see it before you read it. */
  happen(what?: EventKind) {
    const R = this.rng, h = this.some(), l = (["fan", "dog", "ref", "wet", "smoke", "captain"] as EventKind[]).filter((e) => e !== this.lastEvent && !(e === "wet" && (this.place === "roof" || this.place === "snow"))), e = what ?? l[(R() * l.length) | 0]; this.lastEvent = e; const ahead = (d: number) => { const a = h.face + (R() - 0.5) * 1.6, o = { x: h.x + Math.cos(a) * d, y: h.y + Math.sin(a) * d }; this.land.hold(o, 2); this.land.out(o, 1); return o; };
    if (e === "fan" || e === "dog") { const o = ahead(9), q = this.runner; q.on = true; q.kind = e; q.x = o.x; q.y = o.y; q.vx = q.vy = 0; q.left = e === "dog" ? 20 : 18; q.turn = 0; q.item = e === "dog" ? 0 : rollItem(R, R() < 0.4 ? "pro" : "sunday") + 1; this.say("runner", q.x, q.y, 0, e === "dog" ? 1 : 0); }
    else if (e === "ref") { this.say("plot", h.x, h.y); this.cardsOut(); } else if (e === "wet") { for (let i = 0; i < 5; i++) { const o = ahead(4 + i * 1.6), a = i * 1.256 + R(); o.x = h.x + Math.cos(a) * (4.5 + R() * 3); o.y = h.y + Math.sin(a) * (4.5 + R() * 3); this.land.hold(o, 1); this.puddle(o.x, o.y, 3.2, 9, 5 * toughness(this.t) * this.hard, h.i); this.say("wet", o.x, o.y, 0, 3.2, 0, false, h.i); } }
    else if (e === "smoke") { const o = ahead(6), c = (R() * 3) | 0; this.smoke(o.x, o.y, c); this.say("smoke", o.x, o.y, 0, c); } else this.captain(true);
  }
  /** the ref has lost it: everybody goes down holding something */
  cardsOut() { for (let i = 0; i < this.n; i++) { const m = this.men[i]; if (KINDS[m.kind].boss || m.z > 1) continue; m.act = Do.Down; m.t = 3 + m.seed * 0.8; m.turn = 0; } for (const h of this.heroes) h.slow = Math.max(h.slow, 0.8); }
  /** The one with your prize keeps away from you, and runs out of puff now and then. */
  private chase(dt: number) {
    const q = this.runner; if (!q.on) return; const h = this.near(q.x, q.y), dx = q.x - h.x, dy = q.y - h.y, d = hyp(dx, dy) || 1, dog = q.kind === "dog"; q.left -= dt; q.turn += dt; const puff = (q.turn % 3.4) > 2.3, top = (dog ? 7.4 : 6) * (puff ? 0.18 : 1) * (d > 13 ? 0.5 : 1); let ax = dx / d, ay = dy / d; const s = Math.sin(q.turn * 2.1) * 0.7; [ax, ay] = [ax - ay * s, ay + ax * s]; const c = this.land.at.start, e = hyp(q.x - c[0], q.y - c[1]); if (e > 24) { ax += ((c[0] - q.x) / e) * (e - 24) * 0.14; ay += ((c[1] - q.y) / e) * (e - 24) * 0.14; } const l = hyp(ax, ay) || 1, k = Math.min(1, dt * 5); q.vx += ((ax / l) * top - q.vx) * k; q.vy += ((ay / l) * top - q.vy) * k; q.x += q.vx * dt; q.y += q.vy * dt; this.land.out(q, 0.7); this.land.hold(q, 1); const v = hyp(q.vx, q.vy); q.ph += dt * (3 + v * 1.8); if (v > 0.6) q.face = Math.atan2(q.vy, q.vx); if (this.puppet) return;
    if (d < 1.7 && h.here) { q.on = false; this.caught++; this.say("caught", q.x, q.y, 0, dog ? 1 : 0, 0, false, h.i); if (dog) { this.drop(Drop.Golden, 1, q.x, q.y, 0.3); this.coins += priceOf(this) * 0.5; } else this.gift(q.x, q.y, q.item - 1, 1.5); } else if (q.left <= 0) { q.on = false; this.say("away", q.x, q.y); }
  }
}
const priceOf = (r: Run) => r.stands.find((q) => q.kind === "bag")?.cost ?? 30, h0 = (r: Run, s: Shot) => s.by === r.me;
/** how long he lies there */
export const LIES = (kind: number) => (KINDS[kind].boss ? 5 : 3.2);
