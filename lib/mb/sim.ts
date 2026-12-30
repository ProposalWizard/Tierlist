/**
 * lib/mb/sim.ts — Mo and Barry: the rules (Leo, 25 Dec 2026).
 *
 * Our own platformer for one to four players. One tile = 1; y goes up; a player's x is his
 * middle and y his feet. No drawing and no network in here.
 *
 * Why online works: each phone moves only its OWN player. Everything else that
 * moves (enemies, lifts, mud, the boss) is a pure sum of the level clock, so
 * both phones see it in the same place without sending it. Everything that
 * HAPPENS (a drop collected, a pot broken, an enemy squashed) is one short word,
 * a "mark". Marks can arrive twice or late and nothing goes wrong.
 */
import type { Now } from "./thumbs"; import type { Chase, Gust, Hot, Level, Foe, Jet, Lift, Roller, Stamp, Swing, Wind } from "./make"; import { fell, settle, BLAST, END, partOf, pilferAt, pilferButton, pilferEnd, pilferShots, type Shot, ALARM, bedOf, blastAt, FLIGHT, huddle } from "./pilfer";

export const STEP = 1 / 120, HW = 0.33, TALL = 1.12, REACH_W = 0.5;
/** Stage 1: small, one hit and you are out. Stage 2 (a bean): tall. Stage 3 (a suit): tall with a power; a suit picked up when small takes you straight there (Mikey, 28 Dec 2026). Each hit takes you down one stage.
 * chilli: throw hot seeds · wing: spin to fly up, hold jump to drift down · pebble (the nutshell): thorns and burrs cannot hurt you. The other three are in the first sixteen places only: kite: float down · sling: throw leaves · hopper: a second jump in the air */
export type Power = "" | "kite" | "sling" | "hopper" | "pebble" | "chilli" | "wing";
export const POWERS: Power[] = ["kite", "sling", "hopper", "pebble", "chilli", "wing"];
export type Item = "kite" | "sling" | "hopper" | "pebble" | "heart" | "clover" | "chilli" | "wing";
export const POT: Record<string, Item> = { K: "kite", L: "sling", H: "heart", J: "hopper", P: "pebble", C: "clover", B: "heart", F: "chilli", W: "wing" };
export interface Input { x: number; jump: boolean; run: boolean; down: boolean; /** pick the friend up, put them down again, or throw a seed */ act?: boolean; /** this act is only for throwing a leaf or a seed: it never picks the friend up */ fire?: boolean; /** spin: a spinning jump, a lift in the air, and the way to throw a friend */ spin?: boolean; /** wrap yourself in a dandelion puff */ puff?: boolean; /** Settings, "Stop when I let go": nothing pressed means standing still at once. Only his own walking stops; jumps, slides, belts, wind and knocks carry on */ halt?: boolean }
/** How tall somebody is now. */
export const TALL2 = 1.62; export const tallOf = (p: { hearts: number; duck: boolean }) => (p.hearts > 1 ? (p.duck ? 0.86 : TALL2) : p.duck ? 0.62 : TALL);
export const REST: Input = { x: 0, jump: false, run: false, down: false };
/** Hands off, but a leap still goes its full height. */ const HELD: Input = { ...REST, jump: true };
/** Seconds into a fight before the gate behind you is down. */ export const SHUT = 0.5;
/** Which of the up to four players: the order they came in. What they look like is their hero (save.ts), not this. */
export type Seat = 0 | 1 | 2 | 3; export const SEATS = 4;
export interface Player {
  id: Seat; /** nobody sits here (any more) */ off: boolean; /** who he carries, and who carries him; -1 = nobody */ load: number; by: number; x: number; y: number; vx: number; vy: number; face: 1 | -1; ground: boolean; wall: -1 | 0 | 1; slam: number; glide: boolean; hearts: number; power: Power;
  inv: number; /** seconds until he drifts back in; 0 = in play */ out: number; drift: boolean; away: boolean; throws: number; hops: number;
  coyote: number; buf: number; held: boolean; ranHeld: boolean; spinHeld: boolean; /** in a spinning jump: prickly things only bounce him */ whirl: boolean; /** the wing suit has already lifted him since he last stood */ flown: boolean; /** seeds thrown in this burst */ shots: number; lock: number; lift: number; cool: number;
  lives: number; /** how many times he has run out of lives */ conts: number; /** no lives left: sits out until a lantern, a restart or the next place */ gone: boolean; /** drops he picked up himself */ got: number;
  /** riding a jet of water */ jet: boolean; duck: boolean; /** holding the friend up */ carry: boolean; /** being held up */ up: boolean; upT: number; chain: number; landT: number; twirl: number; dizzy: number; slamT: number; /** the second jump is spent */ hopped: boolean; /** turning at speed */ skid: boolean; /** how well he rang the bell: 0 not yet, 1 to 3 */ rang: number; /** seconds in the puff */ puffT: number; swim: boolean; /** the ground under him: which way is up, 0 = flat */ slope: -1 | 0 | 1; /** sliding on his belly: squashes what he hits */ slide: boolean;
  /** the wall he last touched, and for how much longer a jump still counts as off it */ wallS: -1 | 0 | 1; wallT: number; /** leaning on something that will not move (for the picture) */ shove: number; /** after a wall jump: still pushing the way he was pushing (`kickD`) does nothing for this long */ kick: number; kickD: -1 | 0 | 1; /** the speed of the ride he stands on */ rode: number; /** thrown straight up: goes the full height with nothing held */ loft: boolean; /** down was pressed since he left the ground, so it is a slam and not a crouch that ran out of floor */ dive: boolean; downHeld: boolean;
}
/** Forgiving walls (Leo, 27 Dec 2026: "add a little leniency there"): a jump counts this near a wall and this long after it, facing any way, and holding on towards the wall is ignored this long. */
export const WALL_NEAR = 0.2, WALL_LATE = 0.2, WALL_KICK = 0.45;
/** crouched, on hands and knees */ export const CRAWL = 2.6;
/** The bell: feet this far above the bottom of the pole ring the top. Higher than any jump from the ground beside it (tests/mb/round9.mts). */ export const BELL_TOP = 6.9, BELL_MID = 3.6;
/** how near the friend must be to be picked up: the button shows at the same distance */
export const GRAB = 1.5;
export const LIVES = 5, DROPS_A_LIFE = 50, START_HEARTS = 1;
const down = (p: Player) => p.off || p.out > 0 || p.drift || p.gone || p.away;
export interface Leaf { x: number; y: number; vx: number; t: number; mine: boolean; /** a hot seed bounces along the ground */ hot?: boolean; vy?: number; /** a step ago, and the true place while a picture is drawn (World.between) */ ox?: number; oy?: number; nx?: number; ny?: number }
export type Fx = { e: "jump" | "wall" | "land" | "slam" | "bounce" | "hurt" | "out" | "back" | "throw" | "drop" | "seed" | "pot" | "stomp" | "power" | "heart" | "lamp" | "goal" | "boss" | "bossdead" | "spring" | "friend" | "thud" | "grab" | "toss" | "bump" | "pop" | "life" | "gone" | "quake" | "twirl" | "puff" | "hop" | "chime" | "allin" | "both" | "skid" | "splash" | "stroke" | "slide" | "squash" | "grow" | "shrink" | "fly" | "crack" | "plate" | "tide" | "burn" | "fizz" | "duet" | "pad" | "pull" | "chip" | "ride" | "spot" | "sly" | "drain"; x: number; y: number; id?: number; v?: number; /** which creature or prize it is */ what?: string };
export const MAX_HEARTS = 2;

/** Slopes: how high the ground is at the left and right edge of the tile. */
export const SLOPE: Record<string, [number, number]> = { "/": [0, 1], "\\": [1, 0], a: [0, 0.5], b: [0.5, 1], e: [1, 0.5], f: [0.5, 0], /* long rolling hills: a quarter of a tile at a time where a hill begins and ends */ "1": [0, 0.25], "2": [0.25, 0.5], "3": [0.5, 0.75], "4": [0.75, 1], "5": [0.25, 0.75], "6": [0.25, 0], "7": [0.5, 0.25], "8": [0.75, 0.5], "9": [1, 0.75], "0": [0.75, 0.25] };
export const POP_X = 1.2, POP_Y = 1.4;
/* ── things that are only a function of time ── */
const part = (v: number) => v - Math.floor(v), soft = (u: number) => u * u * (3 - 2 * u);
const tri = (t: number) => { const f = t - Math.floor(t); return f < 0.5 ? f * 2 : 2 - f * 2; };
/** What rolls (Mikey, 28 Dec 2026: "it just completely vanishes … I'm not really sure where the potatoes are coming from"): the cart shakes for SOON, tips one out in a small arc for the rest of SPUD_OUT, and at the far end it slows, wobbles and bursts for SPUD_END. */
export const SPUD_SOON = 0.55, SPUD_OUT = 1.15, SPUD_END = 0.55, SPUD_HIGH = 2.3;
export function foeAt(f: Foe, t: number): { x: number; y: number; dir: 1 | -1; up: number; /** cannot be touched */ hide?: boolean; /** still in the cart, shaking it: 0 to 1 */ soon?: number; /** bursting: 0 to 1 */ burst?: number } {
  const span = f.b - f.a, per = span > 0.1 ? (2 * span) / f.speed : 1, k = t / per + f.phase, u = tri(k), dir = (k - Math.floor(k) < 0.5 ? 1 : -1) as 1 | -1, x = f.a + span * u;
  if (f.kind === "drip") { const h = ((t * 0.85 + f.phase) % 1 + 1) % 1, up = h < 0.62 ? 4 * 2.5 * (h / 0.62) * (1 - h / 0.62) : 0; return { x, y: f.y + up, dir, up }; }
  if (f.kind === "moth") return { x, y: f.y + Math.sin(t * 2.1 + f.phase * 6.283) * f.amp, dir, up: 1 };
  if (f.kind === "fin") return { x, y: f.y + Math.sin(t * 1.6 + f.phase * 6.283) * f.amp, dir, up: 1 };
  if (f.kind === "jelly") { const h = part(t / 3.2 + f.phase); return { x, y: f.y + f.amp * (h < 0.4 ? soft(h / 0.4) : 1 - soft((h - 0.4) / 0.6)), dir, up: 1 }; }
  if (f.kind === "spider") { const h = part(t / 4.4 + f.phase), d = h < 0.3 ? 0 : h < 0.45 ? soft((h - 0.3) / 0.15) : h < 0.65 ? 1 : 1 - soft((h - 0.65) / 0.35); return { x: f.a, y: f.y - f.amp * d, dir: f.face, up: 1 }; }
  if (f.kind === "wasp") { const h = part(t / 3.8 + f.phase), d = h < 0.55 ? 0 : Math.sin(((h - 0.55) / 0.45) * Math.PI); return { x, y: f.y - f.amp * d + Math.sin(t * 5) * 0.12, dir, up: 1 }; }
  if (f.kind === "mole") { const c = t / 3 + f.phase, h = part(c), up = h < 0.25 ? 0 : h < 0.35 ? (h - 0.25) * 10 : h < 0.85 ? 1 : (1 - h) / 0.15; return { x: Math.floor(c) % 2 ? f.b : f.a, y: f.y - 0.95 * (1 - up), dir: f.face, up: 0, hide: up < 0.35 }; }
  if (f.kind === "spud") { const n = f.ys!.length - 1, run = Math.max(1, span) / f.speed, all = SPUD_OUT + run + SPUD_END, v = part(t / all + f.phase) * all, from = f.face > 0 ? f.a : f.b, foot = f.ys![f.face > 0 ? 0 : n];
    if (v < SPUD_SOON) return { x: from - f.face * 1.1, y: foot + SPUD_HIGH, dir: f.face, up: 1, hide: true, soon: v / SPUD_SOON };
    if (v < SPUD_OUT) { const u = (v - SPUD_SOON) / (SPUD_OUT - SPUD_SOON); return { x: from - f.face * 1.1 * (1 - u), y: foot + SPUD_HIGH + 1.6 * u - (SPUD_HIGH + 1.6) * u * u, dir: f.face, up: 1 }; }
    const q = (v - SPUD_OUT) / run, h = q >= 1 ? 1 : q < 0.8 ? q / 0.9 : 1 - ((1 - q) * (1 - q)) / 0.36, i = Math.min(n - 0.001, h * n), j = Math.floor(i);
    return { x: from + f.face * span * h, y: (f.amp === 3 && q < 1 ? Math.abs(Math.sin(q * run * 2.6)) * 2.9 : 0) + f.ys![f.face > 0 ? j : n - j] + (f.ys![f.face > 0 ? j + 1 : n - j - 1] - f.ys![f.face > 0 ? j : n - j]) * (i - j), dir: f.face, up: 1, ...(q > 1 ? { hide: true, burst: (v - SPUD_OUT - run) / SPUD_END } : {}) }; }
  if (f.kind === "spark") { const h = part(t / 2.6 + f.phase), u = h / 0.55; return { x: f.a, y: u < 1 ? f.y + f.amp * 4 * u * (1 - u) : f.y, dir: f.face, up: 1, hide: u >= 1 }; }
  if (f.ys) { const i = Math.max(0, Math.min(f.ys.length - 1.001, (x - f.a) * 4)), n = Math.floor(i), q = f.ys[n], r = f.ys[n + 1] ?? q; return { x, y: Math.abs(r - q) > 0.6 ? q : q + (r - q) * (i - n), dir, up: 0 }; }
  return { x, y: f.y, dir, up: 0 };
}
/** Cinders glow half the time. Only step on one when it has gone dark. */
export const isHot = (f: Foe, t: number) => f.kind === "cinder" && part(t / 3.4 + f.phase) < 0.5;
const PRICKLY = (f: Foe, t: number) => f.kind === "burr" || f.kind === "spud" || f.kind === "spark" || isHot(f, t);
/* the workings of the two new worlds, all sums of the clock too */
/** how far outside the water still counts as in it */ const JET_SIDE = 0.4;
/** A lid goes up in half a second and comes down in one. */ const lidOn = (j: Jet, t: number) => { const u = part(t / j.every + j.phase) * j.every, off = j.on * j.every, e = (k: number) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); }; return e(u / 0.55) * (1 - e((u - off) / 1)); };
export const jetOn = (j: Jet, t: number) => { if (j.cap) return lidOn(j, t); if (j.pull !== undefined) { const u = t - (j.t0 ?? 1e9); return u < 0.35 || u > (j.secs ?? 1e9) ? 0 : Math.min(1, (u - 0.35) / 0.25); } if (j.on >= 1) return 1; const h = part(t / j.every + j.phase); return h < j.on ? Math.min(1, h / 0.06, (j.on - h) / 0.05) : 0; };
/** Just before a jet comes on it fizzes, so nobody is caught out. */
export const jetSoon = (j: Jet, t: number) => j.pull !== undefined ? t - (j.t0 ?? 1e9) >= 0 && t - j.t0! < 0.35 : j.on < 1 && part(t / j.every + j.phase) > 1 - 0.7 / j.every;
/** How high a glowing pit stands now. The sea is out for 46 parts in a hundred, comes in over 17, stays for 17 and goes out over 20. */
export const SEA = [0.46, 0.63, 0.8] as const, seaOf = (h: Hot, t: number) => (h.sea ? part(t / h.sea.every + h.sea.phase) : 0);
export function hotAt(h: Hot, t: number) { if (!h.sea) return h.y; const u = seaOf(h, t), e = (k: number) => k * k * (3 - 2 * k); return h.y + h.sea.up * (u < SEA[0] ? 0 : u < SEA[1] ? e((u - SEA[0]) / (SEA[1] - SEA[0])) : u < SEA[2] ? 1 : 1 - e((u - SEA[2]) / (1 - SEA[2]))); }
/** How hard a gust blows now, 0 to 1. */
export const gustOn = (g: { on?: number; every?: number; phase?: number }, t: number) => { const on = g.on ?? 1; if (on >= 1) return 1; const h = part(t / g.every! + (g.phase ?? 0)); return h < on ? Math.min(1, h / 0.1, (on - h) / 0.1) : 0; };
export function swingAt(s: Swing, t: number) { const a = s.arc * Math.sin((t / s.every + s.phase) * 6.283185); return { x: s.x + Math.sin(a) * s.len, y: s.y - Math.cos(a) * s.len, a }; }
/** The slamming pots: where the bottom of one is, whether it is about to fall, and how it is moving. */
export function stampAt(s: Stamp, t: number): { y: number; soon: boolean; fall: boolean; hit: boolean } { if (s.pull !== undefined) { if (!(t > (s.t0 ?? 1e9))) return { y: s.y + s.up, soon: false, fall: false, hit: false }; t -= s.t0!; } const h = part(t / s.every + s.phase), a = 0.55, b = a + 0.17 / s.every; if (h < a) return { y: s.y + s.up, soon: h > a - 0.65 / s.every, fall: false, hit: false }; if (h < b) { const u = (h - a) / (b - a); return { y: s.y + s.up * (1 - u * u), soon: false, fall: true, hit: false }; } if (h < b + 0.2) return { y: s.y, soon: false, fall: false, hit: h < b + 0.03 }; return { y: s.y + s.up * soft((h - b - 0.2) / (1 - b - 0.2)), soon: false, fall: false, hit: false }; }
/** The grindstone, `u` seconds after it was woken (Mikey, 28 Dec 2026: "it shouldn't start there. And then when it falls down, it shouldn't get stuck on the screen"): dust shakes out of the hole in the roof, it drops in behind you, rolls (dipping into every gap), and falls down the pit until nobody can see it any more. */
export const ROLL_SOON = 0.9, ROLL_HIGH = 17, ROLL_SIT = 0.35; const sink = (u: number) => (u <= 0 ? 0 : u < 0.56 ? 25 * u * u : 7.84 + 28 * (u - 0.56)), ROLL_FALL = 0.56 + (ROLL_HIGH - 7.84) / 28; export const ROLL_DOWN = ROLL_SOON + ROLL_FALL;
/** How high the bottom of it is, resting on whatever ground is under it. */
const restAt = (r: Roller, x: number) => { if (r.ys) { const i = Math.max(0, Math.min(r.ys.length - 1.001, (x - r.x) * 4)), n = Math.floor(i); return r.ys[n] + (r.ys[n + 1] - r.ys[n]) * (i - n); } let d = 99; for (const [a, b] of r.beds ?? []) d = Math.min(d, x < a ? a - x : x > b ? x - b : 0); return d >= r.r ? -99 : r.y - r.r + Math.sqrt(r.r * r.r - d * d); };
export function rollerAt(r: Roller, u: number): { x: number; y: number; a: number; /** rolling */ go: boolean; /** still up the hole: nothing to see or touch yet */ hide?: boolean; soon?: number } | null {
  if (u < 0) return null; if (u < ROLL_SOON) return { x: r.x, y: r.y + ROLL_HIGH, a: 0, go: false, hide: true, soon: u / ROLL_SOON }; const f = u - ROLL_SOON; if (f < ROLL_FALL) return { x: r.x, y: r.y + ROLL_HIGH - sink(f), a: 0, go: false };
  const s = f - ROLL_FALL; if (s < ROLL_SIT) return { x: r.x, y: r.y + 0.35 * Math.sin((s / ROLL_SIT) * Math.PI), a: 0, go: false }; const v = s - ROLL_SIT, run = (r.to - r.x) / r.speed + 0.35, x = v < 0.7 ? r.x + (r.speed * v * v) / 1.4 : r.x + r.speed * (v - 0.35);
  if (x < r.to) return { x, y: r.ys ? restAt(r, x) : Math.max(r.y - r.r, restAt(r, x)), a: -(x - r.x) / r.r, go: true }; if (r.ys) { const q = v - run, y = restAt(r, r.to) - sink(q); return y < -8 ? null : { x: r.to + Math.min(1.5, q * r.speed), y, a: -(x - r.x) / r.r, go: y > 0 }; } const w = v - run, X = r.to + Math.min(r.r + 0.5, w * r.speed), y = Math.max(r.y - sink(w - 0.1), restAt(r, X)); return y < -8 ? null : { x: X, y, a: -(x - r.x) / r.r, go: y > r.y - 1 };
}
export const CRUMB = 0.55, CRUMB_BACK = 4;
/** The friends' pads (Mikey, 29 Dec 2026: playing with friends "is the best part"): one of you on each, and it rains drops. Whoever catches the most, catches the most. */
export const RAIN = 24, RAIN_SECS = 8.6;
export const padOf = (d: { x: number; w: number }, k: number) => d.x + d.w * k;
/** Where drop j of the rain is, `u` seconds after it began; nothing before it falls or once it has soaked away. */
export function rainAt(d: { x: number; y: number; w: number }, j: number, u: number): { x: number; y: number; flat: number } | null { const v = u - 0.7 - j * 0.24; if (v < 0) return null; const x = d.x + d.w / 2 + (part(Math.sin((j + 1) * 12.9898) * 43758.5453) * 2 - 1) * (d.w / 2 + 0.7), fall = 8 / 6.5, rest = v - fall; return rest > 1.5 ? null : { x, y: d.y + Math.max(0, 8 - 6.5 * v), flat: Math.max(0, rest) }; }
export const MUD_EVERY = 2.6;
/** The mud ball a toad has in the air now. */
export function mudAt(f: Foe, t: number): { x: number; y: number } | null { const u = (((t / MUD_EVERY + f.phase) % 1) + 1) % 1 * MUD_EVERY; if (u > 1.9) return null; return { x: f.a + f.face * (0.5 + 4.6 * u), y: f.y + 0.7 + 7.5 * u - 6.2 * u * u }; }
/** How long a ride waits for the others, once somebody stands on it, and how long it rests at the end. */ export const BOARD = 1.1, REST_END = 3;
const lengths = new WeakMap<object, number[]>(); const legs = (l: Lift) => { let a = lengths.get(l.path!); if (!a) { a = [0]; for (let i = 1; i < l.path!.length; i++) a.push(a[i - 1] + Math.hypot(l.path![i][0] - l.path![i - 1][0], l.path![i][1] - l.path![i - 1][1])); lengths.set(l.path!, a); } return a; };
/** Seconds from stepping on to the far end. */ export const rideSecs = (l: Lift) => { const a = legs(l); return BOARD + a[a.length - 1] / l.speed! + 0.5; };
/** The wall of snow, or the great mouth: where its front is, `u` seconds after it woke. Null = not about. */
export const CHASE_SOON = 1; export function chaseAt(c: Chase, u: number): { x: number; go: boolean; soon?: number } | null { if (u < 0) return null; if (u < CHASE_SOON) return { x: c.x, go: false, soon: u / CHASE_SOON }; const v = u - CHASE_SOON, x = c.x + (v < 1 ? (c.speed * v * v) / 2 : c.speed * (v - 0.5)); if (x < c.to) return { x, go: true }; const w = (x - c.to) / c.speed; return w < 1.6 ? { x: c.to - w * 5, go: false } : null; }
export function liftAt(l: Lift, t: number) { if (l.path) { const u = t - (l.t0 ?? 1e9), a = legs(l), all = a[a.length - 1]; if (u < BOARD || u > rideSecs(l) + REST_END) return { x: l.path[0][0], y: l.path[0][1] - (u > 0 && u < BOARD ? 0.06 : 0) }; const v = u - BOARD, d = Math.min(all, v < 1 ? (l.speed! * v * v) / 2 : l.speed! * (v - 0.5)); let i = 1; while (i < a.length - 1 && a[i] < d) i++; const k = (d - a[i - 1]) / Math.max(0.001, a[i] - a[i - 1]), [p, q] = [l.path[i - 1], l.path[i]]; return { x: p[0] + (q[0] - p[0]) * k, y: p[1] + (q[1] - p[1]) * k }; } if (l.pull !== undefined) t = Math.max(0, t - (l.t0 ?? 1e9)); if (l.drop) { const u = Math.max(0, Math.min(1, (t - l.drop.wait) / 0.45)); return { x: l.x, y: l.y + l.drop.up * (1 - u * u) }; } if (l.float) return { x: l.x, y: Math.max(l.float.rest, hotAt(l.float.sea, t) + 0.35) }; if (l.cap) return { x: l.x, y: l.y + l.cap.h * lidOn(l.cap, t) }; if (l.hang) { const a = l.hang.arc * Math.sin((t / l.every + l.phase) * 6.283185); return { x: l.x + Math.sin(a) * l.hang.len - l.n / 2, y: l.y - Math.cos(a) * l.hang.len }; } if (l.r) { const a = (t / l.every + l.phase) * 6.283185; return { x: l.x + Math.cos(a) * l.r - l.n / 2, y: l.y + Math.sin(a) * l.r }; } const s = (1 - Math.cos((t / l.every + l.phase) * 6.283185)) / 2; return { x: l.x + l.dx * s, y: l.y + l.dy * s }; }

/** A creature that has seen you (dozer, chick, goon, drip-free walkers on the flat): a hop on the spot, then a short run at you, then back to its walk. Worked out from one word, so every phone agrees. */
export interface Spot { t0: number; x: number; y: number; dir: 1 | -1 }
export const SEES = new Set(["dozer", "chick", "goon", "cinder"]), SPOT_HOP = 0.45, SPOT_RUN = 1.5, SPOT_BACK = 1.1, SPOT_ALL = SPOT_HOP + SPOT_RUN + SPOT_BACK;
export function chaseOf(f: Foe, s: Spot, t: number): { x: number; y: number; dir: 1 | -1; up: number; /** has just seen you: 0 to 1 */ spot?: number } | null {
  const u = t - s.t0; if (u < 0 || u > SPOT_ALL) return null; if (u < SPOT_HOP) return { x: s.x, y: s.y + Math.sin((u / SPOT_HOP) * Math.PI) * 0.55, dir: s.dir, up: 0, spot: u / SPOT_HOP };
  const far = (v: number) => Math.max(f.a, Math.min(f.b, s.x + s.dir * v * 4.6)), v = Math.min(SPOT_RUN, u - SPOT_HOP), x = far(v); if (u < SPOT_HOP + SPOT_RUN) return { x, y: s.y, dir: s.dir, up: 0 };
  const k = soft((u - SPOT_HOP - SPOT_RUN) / SPOT_BACK), q = foeAt(f, t); return { x: x + (q.x - x) * k, y: s.y, dir: q.x > x ? 1 : -1, up: 0 };
}
export interface BossState { hp: number; t0: number; side: 1 | -1; /** where he was when he was hit: he tumbles from there back into his fight */ x?: number; y?: number }
/** Seconds he tumbles after a hit: he cannot be hit again and does nobody any harm. */ export const KNOCK = 0.85;
/** These two can be jumped on at any moment (Mikey, 28 Dec 2026: "you should be able to jump on his head to attack him basically at any point"). */ export const anytime = (lv: Level) => !!lv.boss?.shut;
export const BOSS_HP = 4; export const hpOf = (lv: Level) => lv.boss?.hp ?? BOSS_HP;
export const BOSS_W = 1.5, BOSS_H = 2.1;
export function bossAt(lv: Level, b: BossState, t: number) {
  const o = bossWay(lv, b, t), d = t - b.t0; if (b.x === undefined || b.y === undefined || d >= KNOCK || !b.hp) return o;
  const u = soft(Math.max(0, d) / KNOCK); return { x: b.x + (o.x - b.x) * u, y: b.y + (o.y - b.y) * u + Math.sin(u * Math.PI) * 1.6, mode: "spin" as const, dir: o.dir };
}
/** The beetle king: shakes, charges across, then sits dazed. */
function bossWay(lv: Level, b: BossState, t: number) {
  const A = lv.boss!, d0 = Math.max(0, t - b.t0), mid = (A.a + A.b) / 2, full = hpOf(lv), mad = full - b.hp; if (A.kind === "magpie") return pilferAt(A, b, t);
  if (A.kind === "carp") { // waits under the water, leaps for a bank, flops about, leaps back in
    const cyc = 6.4 - mad * 0.5, wait = 1.9 - mad * 0.25, n = Math.floor(d0 / cyc), v = d0 - n * cyc, to = ((n % 2 ? 1 : -1) * b.side) as 1 | -1, bank = to < 0 ? A.a + 2.6 : A.b - 2.6, low = A.y - 3.4, leap = 1.15, flop = cyc - wait - leap * 2;
    if (v < wait) return { x: mid + Math.sin(d0 * 1.7) * 2.2, y: low + Math.sin(d0 * 3) * 0.2, mode: "shake" as const, dir: to };
    const arc = (u: number, x0: number, y0: number, x1: number, y1: number, h: number) => ({ x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u + h * 4 * u * (1 - u) }), sx = mid + Math.sin((n * cyc + wait) * 1.7) * 2.2;
    if (v < wait + leap) return { ...arc((v - wait) / leap, sx, low, bank, A.y, 4.6), mode: "dash" as const, dir: to };
    if (v < wait + leap + flop) return { x: bank, y: A.y + Math.abs(Math.sin((v - wait - leap) * 7)) * 0.35, mode: "dazed" as const, dir: to };
    return { ...arc((v - wait - leap - flop) / leap, bank, A.y, mid + Math.sin((n + 1) * cyc * 1.7) * 2.2, low, 3.6), mode: "dash" as const, dir: -to };
  }
  if (A.kind === "hornet") { // hovers, swoops across, and the last swoop leaves the sting stuck in the floor
    const sw = 1.75 - mad * 0.17, k = b.hp <= 2 ? 3 : 2, cyc = k * (sw + 0.75) + 2.5, n = Math.floor(d0 / cyc), v = d0 - n * cyc, i = Math.floor(v / (sw + 0.75)), flip = (n * (k + 1) + Math.min(i, k)) % 2 ? -1 : 1, from = (b.side * flip) as 1 | -1, X = (q: number) => (q < 0 ? A.a + 2 : A.b - 2), top = A.y + 6.2;
    if (i < k) { const u = v - i * (sw + 0.75); if (u < 0.75) return { x: X(from) + Math.sin(d0 * 40) * 0.05, y: top + Math.sin(d0 * 5) * 0.25, mode: "shake" as const, dir: -from }; const q = (u - 0.75) / sw; return { x: X(from) + (X(-from) - X(from)) * soft(q), y: top - (top - A.y - 0.25) * Math.sin(q * Math.PI), mode: "dash" as const, dir: -from }; }
    const u = v - k * (sw + 0.75), gx = X(from) * 0.55 + mid * 0.45; if (u < 0.3) return { x: X(from) + (gx - X(from)) * (u / 0.3), y: top + (A.y - top) * (u / 0.3) ** 2, mode: "dash" as const, dir: -from }; if (u < 2.1) return { x: gx, y: A.y, mode: "dazed" as const, dir: -from };
    const nx = ((n + 1) * (k + 1)) % 2 ? -b.side : b.side, q = (u - 2.1) / 0.4; return { x: gx + (X(nx) - gx) * q, y: A.y + (top - A.y) * q, mode: "spin" as const, dir: -from };
  }
  if (A.kind === "teapot") { // flies over dropping coals until the pot boils over and drops
    const fly = 4.6 - mad * 0.32, sweeps = mad >= 3 ? 2 : 1, F = fly * sweeps, cyc = F + 0.6 + 2.4 + 0.7, n = Math.floor(d0 / cyc), v = d0 - n * cyc, from = ((n * sweeps) % 2 ? -b.side : b.side) as 1 | -1, X = (q: number) => (q < 0 ? A.a + 2.6 : A.b - 2.6), top = A.y + 6.6, bob = Math.sin(d0 * 3) * 0.3;
    if (v < F) { const i = Math.floor(v / fly), u = v / fly - i, k = i % 2 ? -from : from; return { x: X(k) + (X(-k) - X(k)) * soft(u), y: top + bob, mode: "spin" as const, dir: -k }; }
    const end = sweeps % 2 ? -from : from, x = X(end); if (v < F + 0.6) { const u = (v - F) / 0.6; return { x, y: top + bob + (A.y - top - bob) * u * u, mode: "dash" as const, dir: -end }; } if (v < F + 3) return { x, y: A.y, mode: "dazed" as const, dir: -end }; const u = (v - F - 3) / 0.7; return { x, y: A.y + (top + bob - A.y) * soft(u), mode: "spin" as const, dir: -end };
  }
  if (A.kind === "slush") { // King Slush: three great leaps across his hall; every landing sends a ripple along the floor and shakes the icicles down
    const { v, from, hop, k, air } = slushTurn(b, d0, mad), l = A.a + 2, r = A.b - 2, X = (s: number) => (s < 0 ? l : r); if (d0 < 1) return { x: X(b.side), y: A.y, mode: "spin" as const, dir: -b.side };
    if (v < 0.8) return { x: X(from) + Math.sin(v * 50) * 0.06, y: A.y, mode: "shake" as const, dir: -from }; const u = (v - 0.8) / hop; if (u >= k) return { x: X(-from), y: A.y, mode: "dazed" as const, dir: from }; const i = Math.floor(u), q = Math.min(1, (u - i) / air); return { x: X(from) + ((X(-from) - X(from)) * (i + q)) / k, y: A.y + Math.sin(q * Math.PI) * 4.4, mode: "dash" as const, dir: -from };
  }
  if (A.kind === "icing") { // Sir Sprinkle: throws cherries, lowers his lance and runs; from half way he turns and runs back too; then the lance is stuck in the wall
    const { v, from, run, k, aim } = knightTurn(b, d0, mad), l = A.a + 2.4, r = A.b - 2.4, X = (s: number) => (s < 0 ? l : r); if (d0 < 1) return { x: X(b.side), y: A.y, mode: "spin" as const, dir: -b.side };
    if (v < aim) return { x: X(from), y: A.y + Math.abs(Math.sin(v * 6)) * 0.12, mode: "shake" as const, dir: -from }; const u = (v - aim) / (run + 0.45), i = Math.floor(u), s = (i % 2 ? -from : from) as 1 | -1; if (i >= k) { const e = (k % 2 ? -from : from) as 1 | -1; return { x: X(e), y: A.y, mode: "dazed" as const, dir: e }; }
    const q = Math.min(1, ((u - i) * (run + 0.45)) / run); return { x: X(s) + (X(-s) - X(s)) * q * q * (3 - 2 * q), y: A.y, mode: q >= 1 && i + 1 < k ? "shake" as const : "dash" as const, dir: -s };
  }
  const dash = 2.1 - (full - b.hp) * 0.28, cyc = 0.9 + dash + 1.9, u = Math.max(0, t - b.t0 - 1.2), n = Math.floor(u / cyc), v = u - n * cyc, from = (n % 2 === 0 ? b.side : -b.side) as 1 | -1, l = A.a + 1.8, r = A.b - 1.8, X = (s: number) => (s < 0 ? l : r);
  if (t - b.t0 < 1.2) return { x: X(b.side), y: A.y, mode: "spin" as const, dir: -b.side };
  if (v < 0.9) return { x: X(from) + Math.sin(v * 60) * 0.07, y: A.y, mode: "shake" as const, dir: -from };
  if (v < 0.9 + dash) { const s = (v - 0.9) / dash, e = s * s * (3 - 2 * s), hop = A.hops || b.hp <= 2 ? Math.abs(Math.sin(s * Math.PI * (b.hp <= 1 ? 3 : 2))) * 3.4 : 0; return { x: X(from) + (X(-from) - X(from)) * e, y: A.y + hop, mode: "dash" as const, dir: -from }; }
  return { x: X(-from), y: A.y, mode: "dazed" as const, dir: from };
}

const slushTurn = (b: BossState, d0: number, mad: number) => { const k = 3, hop = 1.05 - mad * 0.05, cyc = 0.8 + hop * k + 2.1, u = Math.max(0, d0 - 1), n = Math.floor(u / cyc); return { n, k, hop, air: 0.8, v: u - n * cyc, cyc, from: (n % 2 ? -b.side : b.side) as 1 | -1 }; };
const knightTurn = (b: BossState, d0: number, mad: number) => { const k = b.hp <= 4 ? 2 : 1, run = 1.75 - mad * 0.09, aim = 1.9, cyc = aim + (run + 0.45) * k + 2.1, u = Math.max(0, d0 - 1), n = Math.floor(u / cyc); return { n, k, run, aim, v: u - n * cyc, cyc, from: (k === 2 || n % 2 === 0 ? b.side : -b.side) as 1 | -1 }; };
/** What the boss has thrown or dropped, now. */
export function bossShots(lv: Level, b: BossState, t: number): Shot[] {
  const A = lv.boss!, d0 = t - b.t0, mad = hpOf(lv) - b.hp, out: Shot[] = []; if (b.hp <= 0 || d0 < 0) return out; if (A.kind === "magpie") return pilferShots(A, b, t);
  if (A.kind === "slush" && d0 > 1) { const { n, k, hop, v, from, air } = slushTurn(b, d0, mad), l = A.a + 2, r = A.b - 2; for (let i = 1; i <= k; i++) { const at = 0.8 + hop * (i - 1 + air), w = v - at; if (w < 0) continue; const x = (from < 0 ? l : r) + ((from < 0 ? r - l : l - r) * i) / k;
      if (w < 0.8) for (const s of [-1, 1]) { const q = x + s * (1.2 + w * 7); if (q > A.a + 0.5 && q < A.b - 0.5) out.push({ x: q, y: A.y + 0.25, a: s, k: 2 }); }
      for (let j = 0; j < (mad >= 3 ? 2 : 1); j++) { const fall = (w - 0.35 - j * 0.3) / 0.85; if (fall > 0 && fall < 1) out.push({ x: A.a + 3 + ((i * 7 + n * 11 + j * 13 + b.hp * 5) % Math.floor(A.b - A.a - 5)), y: A.y + 10.5 - 10.2 * fall * fall, a: 0, k: 0 }); } } }
  if (A.kind === "icing" && d0 > 1) { const { n, v, from, aim } = knightTurn(b, d0, mad), X = from < 0 ? A.a + 2.4 : A.b - 2.4, N = 2 + Math.floor(mad / 2); for (let i = 0; i < N; i++) { const u = (v - 0.45 - i * 0.34) / 1.35; if (u > 0 && u < 1 && v < aim + 1.6) out.push({ x: X - from * (1 + u * (4.5 + ((i * 6 + n * 5 + b.hp * 3) % 15))), y: A.y + 1.8 + 11 * u - 13 * u * u, a: u * 9, k: 0 }); } }
  if (A.kind === "teapot") { const fly = 4.6 - mad * 0.32, sweeps = mad >= 3 ? 2 : 1, cyc = fly * sweeps + 3.7, gap = mad >= 3 ? 0.85 : 1.05; for (let i = 0; i < Math.floor((fly * sweeps) / gap); i++) { const at = 0.5 + i * gap, n = Math.floor((d0 - at) / cyc); if (n < 0) continue; const u = d0 - at - n * cyc, o = bossAt(lv, b, b.t0 + n * cyc + at); if (u < 0.95) out.push({ x: o.x, y: o.y + 0.3 + (A.y + 0.4 - o.y - 0.3) * (u / 0.95) ** 2, a: u * 5, k: 0 }); else if (u < 2.1) for (const k of mad >= 2 ? [-1, 1] : [o.dir]) { const x = o.x + k * (u - 0.95) * 3.4; if (x > A.a + 0.6 && x < A.b - 0.6) out.push({ x, y: A.y + 0.4, a: u * 8, k: 0 }); } } }
  return out;
}
/** How long the friend has to ring too, and how many stomps without landing earn a life. */
export const RING_WAIT = 5, HOPS_A_LIFE = 5;
const SOLID = new Set(["#", "o", "K", "L", "H", "J", "P", "C", "B", "F", "W", "x", "G", "E", "%", "<", ">", "c", "q", "Q"]);
export const isPot = (c: string) => c === "o" || c in POT;
/** "Jump higher": about 5.4 blocks instead of 4.75. */ export const HIGH = 1.066;
export type Air = "open" | "water" | "high" | "rain" | "storm" | "fire" | "cave";
/** Something out of a pot: it pops up (or down, if the pot was slammed), slides along, drops off ledges and turns at walls. Each has its own way of moving. */
export interface Roll { x: number; y: number; vx: number; vy: number; ground: boolean; /** the clock it has been worked out to */ at: number; /** when it came out */ t0: number; /** as with Leaf */ ox?: number; oy?: number; nx?: number; ny?: number }
const ROLL: Record<Item, { v: number; g: number; hop: number }> = { heart: { v: 2.9, g: 34, hop: 0 }, chilli: { v: 3, g: 34, hop: 6.5 }, wing: { v: 1.9, g: 9, hop: 3.2 }, clover: { v: 4, g: 34, hop: 8 }, pebble: { v: 3.4, g: 40, hop: 0 }, kite: { v: 1.9, g: 9, hop: 0 }, sling: { v: 2.6, g: 34, hop: 0 }, hopper: { v: 2.8, g: 34, hop: 9 } };
export interface Rush { n: number; t0: number; got: Set<number>; done: boolean }

/** The things out of one pot, one word for each: up to four players, up to four things. */ const THINGS = ["i", "j", "y", "z"];
export class World {
  t = 0; p: Player[] = []; marks = new Set<string>(); fx: Fx[] = []; /** marks made here since last asked, for the other phone */ news: string[] = [];
  leaves: Leaf[] = []; items = new Map<string, Item>(); /** the things that jumped out of a pot and are on their way */ rolling = new Map<string, Roll>(); /** the chimes: which try, when it began, what has been caught */ rush: Rush[] = []; /** the friends' pads: when the rain began, which drops are gone, who caught how many */ duet: { t0: number; got: Set<number>; by: number[] }[] = []; /** when the bell was first rung; the level ends when both have, or a little later */ ring = 0; /** both rang it */ both = false; popped = new Map<string, number>(); deadAt = new Map<number, number>();
  lamp = -1; boss: BossState | null = null; won = 0; drops = 0; seeds = 0; /** ledges that gave way: when */ crumbs = new Map<string, number>(); /** when each button was last pressed */ plateAt: number[] = []; /** rising heat: which time, and since when */ tides: { n: number; t0: number }[] = []; /** the garden roller, the same way */ rolls: { n: number; t0: number }[] = []; /** the levers, plugs and stones: when each was set off, and how many cracks a stone has */ pullAt: number[] = []; chips: number[] = []; /** the rides and the things that chase: which time, and since when */ rides: { n: number; t0: number }[] = []; runs: { n: number; t0: number }[] = []; /** somebody found the second bell */ sly = false; /** below this somebody has fallen out: just under the bottom of the picture (the view sets it for this phone) */ deep = -2.5; /** one screen: how far apart they may be (0 = as far as they like) */ tether = 0; falls = 0; /** seconds before somebody lets go because the other phone has said nothing about it */ patience = 0.6; private clock = 0; resets = 0; /** drops carried over towards the next extra life */ bank = 0; /** true while old marks are being handed over */ replay = false; /** numbers the words between the two; Duo starts it somewhere new each time a level is joined */ seq = 0; private said = new Set<string>();
  /** `mine`: which players this phone moves. The rest are puppets. */
  readonly lv: Level;
  constructor(lv: Level, readonly mine: Seat[], count: number, /** how many things come out of a pot: one for everybody who was there when the level began, the same number on every phone */ readonly share = count) {
    this.lv = lv.pulls?.length || lv.lifts.some((l) => l.path) ? { ...lv, waters: lv.waters.map((q) => ({ ...q })), jets: lv.jets?.map((q) => ({ ...q })), lifts: lv.lifts.map((q) => ({ ...q })), stamps: lv.stamps?.map((q) => ({ ...q })) } : lv; this.deepest = lv.waters.map((q) => q.h);
    this.pullAt = (lv.pulls ?? []).map(() => -99); this.chips = this.pullAt.map(() => 0); this.rides = lv.lifts.map(() => ({ n: 0, t0: -99 })); this.runs = (lv.chases ?? []).map(() => ({ n: 0, t0: -99 }));
    this.plateAt = (lv.plates ?? []).map(() => -99); this.tides = (lv.tides ?? []).map(() => ({ n: 0, t0: -99 })); this.rolls = (lv.rollers ?? []).map(() => ({ n: 0, t0: -99 })); this.duet = (lv.duets ?? []).map(() => ({ t0: -99, got: new Set<number>(), by: [0, 0, 0, 0] })); this.rush = lv.rushes.map(() => ({ n: 0, t0: -99, got: new Set<number>(), done: false })); for (let i = 0; i < count; i++) this.sit(i);
  }
  private deepest: number[]; /** stores the muck has opened: they stay open */ private shown = new Set<number>();
  /** Everything that is not a player, for the tests that search for a way through. */
  snap() { return { pl: [...this.plateAt], td: this.tides.map((d) => ({ ...d })), rl: this.rolls.map((d) => ({ ...d })), pu: [...this.pullAt], ch: [...this.chips], ri: this.rides.map((d) => ({ ...d })), ru: this.runs.map((d) => ({ ...d })), sp: Array.from(this.spots), sh: Array.from(this.shown) }; }
  put(s: ReturnType<World["snap"]>) { this.plateAt = [...s.pl]; this.tides = s.td.map((d) => ({ ...d })); this.rolls = s.rl.map((d) => ({ ...d })); this.pullAt = [...s.pu]; this.chips = [...s.ch]; this.rides = s.ri.map((d) => ({ ...d })); this.runs = s.ru.map((d) => ({ ...d })); this.spots = new Map(s.sp); this.shown = new Set(s.sh); this.sync(); }
  /** Has it been set off? */ pulled(i?: number) { return i !== undefined && this.pullAt[i] >= 0 && this.t >= this.pullAt[i]; }
  /** Has the boss pulled the floor away? */ fell() { const A = this.lv.boss; return !A || fell(A, this.boss, this.t); }
  /** The rest of the fight is played in the room below. */ private floorAt() { const A = this.lv.boss; if (A) settle(A, this.boss); }
  /** Everything a pull works follows from when it was pulled. */
  private sync() {
    const L = this.lv; this.floorAt(); if (L.lifts.length) L.lifts.forEach((l, i) => { if (l.path) l.t0 = this.rides[i].n ? this.rides[i].t0 : 1e9; else if (l.pull !== undefined) l.t0 = this.pullAt[l.pull] >= 0 ? this.pullAt[l.pull] : 1e9; }); for (const d of L.doors ?? []) if (d.tide !== undefined && L.tides?.[d.tide] && !this.shown.has(d.tide) && this.tide(d.tide) > L.tides![d.tide].y + d.at! + 2) this.shown.add(d.tide); if (!L.pulls?.length) return;
    const at = (i: number) => (this.pullAt[i] >= 0 ? this.pullAt[i] : 1e9); for (const j of L.jets ?? []) if (j.pull !== undefined) j.t0 = at(j.pull); for (const s of L.stamps ?? []) if (s.pull !== undefined) s.t0 = at(s.pull);
    L.waters.forEach((v, i) => { const d = v.drain; if (d) { const u = Math.max(0, Math.min(1, (this.t - at(d.pull) - 0.5) / d.secs)), k = u * u * (3 - 2 * u); v.h = this.deepest[i] + (d.to - this.deepest[i]) * k; } });
  }
  /** Where a creature is now. One left dry by a pulled plug flops about on the floor; one that has seen somebody comes after them. */
  foe(i: number, t = this.t) {
    const f = this.lv.foes[i], o = foeAt(f, t); if (f.kind === "fin" || f.kind === "jelly") { const v = this.lv.waters.find((q) => q.drain && (this.pulled(q.drain.pull) || q.drain.to > q.h) && f.a >= q.x && f.a <= q.x + q.w); if (v && o.y > v.y + v.h - 0.7) return { ...o, y: Math.max(v.y + Math.max(0, v.h - 0.8), v.y) + Math.abs(Math.sin(t * 7 + i)) * 0.5, dry: v.h < 1.2, up: 0 }; return o; }
    const s = this.spots.get(i); if (!s) return o; const e = chaseOf(f, s, t); return e ? { ...o, ...e } : o;
  }
  /** creatures that have seen somebody: when, where they were, and which way they run */ spots = new Map<number, Spot>();
  /** Where the thing that chases you is. */
  run_(i: number) { const s = this.runs[i]; return s.n ? chaseAt(this.lv.chases![i], this.t - s.t0) : null; }
  /** Somebody takes a seat, at the start or while the others are already playing. */
  sit(id: number) { while (this.p.length <= id) { const i = this.p.length; this.p.push({ id: i as Seat, off: true, load: -1, by: -1, x: this.lv.start.x - i * 1.1, y: this.lv.start.y, vx: 0, vy: 0, face: 1, ground: true, wall: 0, slam: 0, glide: false, hearts: START_HEARTS, power: "", inv: 0, out: 0, drift: false, away: false, throws: 0, hops: 0, coyote: 0, buf: 0, held: true, ranHeld: true, spinHeld: true, whirl: false, flown: false, shots: 0, lock: 0, lift: -1, cool: 0, lives: LIVES, conts: 0, gone: false, got: 0, duck: false, carry: false, up: false, upT: 0, chain: 0, landT: -9, twirl: 0, dizzy: 0, slamT: -9, hopped: false, skid: false, rang: 0, puffT: 0, swim: false, slope: 0, slide: false, jet: false, wallS: 0, wallT: 0, shove: 0, kick: 0, kickD: 0, dive: false, downHeld: false, rode: 0, loft: false }); } this.p[id].off = false; return this.p[id]; }
  /** Everybody who is here. */
  get here() { return this.p.filter((q) => !q.off); }
  /** The nearest friend who is up and about. */
  pal(p: Player): Player | undefined { let best: Player | undefined, bd = 1e9; for (const q of this.p) if (q !== p && !down(q)) { const d = Math.abs(q.x - p.x) + Math.abs(q.y - p.y); if (d < bd) { bd = d; best = q; } } return best; }
  tile(tx: number, ty: number): string { if (tx < 0 || tx >= this.lv.w) return "#"; if (ty < 0 || ty >= this.lv.h) return " "; const c = this.lv.g[ty][tx]; if (c === " " || c === "#") return c; if ((isPot(c) || c === "x") && this.marks.has(`p${tx},${ty}`)) return " "; if (c === "G" && this.beaten) return " "; if (c === "E") return this.zone ? c : " "; if (c === "c") { const d = this.t - (this.crumbs.get(`${tx},${ty}`) ?? -99); return d > CRUMB && d < CRUMB_BACK ? " " : c; } if (c === "D") return this.fell() ? " " : "="; if (c === "Q") return (this.lv.doors ?? []).some((d) => (d.fell ? this.fell() : d.tide === undefined ? this.pulled(d.pull) : this.tide(d.tide) > (this.lv.tides?.[d.tide]?.y ?? 0) + d.at! || this.shown.has(d.tide)) && d.tiles.some(([a, b]) => a === tx && b === ty)) ? " " : c; if (c === "q") return (this.lv.plates ?? []).some((q, i) => this.plate(i) > 0 && q.tiles.some(([a, b]) => a === tx && b === ty)) ? c : " "; return c; }
  /** The height of the slope under a spot, if there is one. */
  surf(x: number, y: number): { h: number; up: -1 | 1 } | null { const tx = Math.floor(x), t0 = Math.floor(y + 0.5); for (let ty = t0; ty >= t0 - 1; ty--) { const s = SLOPE[this.tile(tx, ty)]; if (s) return { h: ty + s[0] + (s[1] - s[0]) * (x - tx), up: s[1] > s[0] ? 1 : -1 }; } return null; }
  /** Seconds left on a button's bridge. */
  plate(i: number) { return Math.max(0, this.lv.plates![i].secs - (this.t - this.plateAt[i])); }
  /** How high the rising heat stands now, or -99. */
  tide(i: number) { const d = this.lv.tides![i], s = this.tides[i], u = this.t - (s?.t0 ?? 0); if (!s?.n || u < 0 || u > d.secs + 3.5) return -99; return d.y + d.h * Math.min(1, u / d.secs) - Math.max(0, u - d.secs - 2.5) * d.h; }
  /** The boss is done with and the way on is open. Pilfer gets away first. */
  get beaten() { const b = this.boss; return !!b && b.hp === 0 && (this.lv.boss?.kind !== "magpie" || this.t - b.t0 > (this.lv.boss.last ? 4 : END)); }
  /** The battle zone (Mikey, 28 Dec 2026: "a battle zone, which you enter. Where you can't escape from and you respawn in there"): from half a second into the fight until it is won, nobody is outside it. */
  get zone() { const A = this.lv.boss, b = this.boss; return A?.shut && b && !this.beaten && this.t - b.t0 > SHUT ? A : null; }
  /** Pilfer's getaway is being shown: how many seconds in, or -1. Nobody can do anything until it is over. */
  get scene() { const b = this.boss, e = b && b.hp === 0 && this.lv.boss?.kind === "magpie" && !this.lv.boss.last ? this.t - b.t0 : -1; return e >= 0 && e <= END ? e : -1; }
  /** Where you come back to while the fight is on: inside, on the side he is not. */
  private inside(A: NonNullable<Level["boss"]>) { return { x: bossAt(this.lv, this.boss!, this.t).x > (A.a + A.b) / 2 ? A.a + 4.2 : A.b - 4.2, y: A.y }; }
  private struck = new Map<number, { x: number; y: number; e: number }>(); private posed = new Set<number>();
  /** From the blast on, every phone acts out everybody itself: the film is the same everywhere, and news from the others would be late (duo.ts leaves them alone). */
  acting(i: number) { return this.scene >= 0 && this.struck.has(i); }
  /** The getaway, for the players of this phone: they stop, are blasted through the air by the gang, and lie there until it is over. */
  private play(p: Player, e: number) {
    const A = this.lv.boss!, i = p.id; if (p.gone || p.away || (p.out > 0 && !p.lives)) return;
    const own = this.mine.includes(i); if (own && !this.posed.has(i)) { this.posed.add(i); if (p.out > 0 || p.drift) { p.out = 0; p.x = A.a + 3 + i * 1.8; p.y = A.y; p.vx = p.vy = 0; } p.drift = p.up = p.carry = p.duck = p.slide = p.whirl = p.glide = false; p.by = p.load = -1; p.slam = p.buf = p.lock = p.inv = p.twirl = p.dizzy = 0; p.held = p.ranHeld = p.spinHeld = true; }
    const o = pilferEnd(A, this.boss!, this.t), hit = this.struck.get(i); if (!hit) {
      if (blastAt(o, p.x)) { this.struck.set(i, { x: p.x, y: p.y, e }); this.say("slam", p.x, p.y + 0.5, p.id); if (own) this.say("hurt", p.x, p.y + 0.6, p.id); p.lift = -1; return; } if (!own) return;
      const go = huddle(A, i) - p.x; if (e > 0.35 && e < ALARM && Math.abs(go) > 0.06) { p.vx = Math.sign(go) * Math.min(8.4, Math.abs(go) * 7); p.face = go > 0 ? 1 : -1; } else { p.vx = p.ground ? 0 : p.vx * 0.98; p.face = 1; } p.lock = 0.1; return; }
    // Through the air on a curve of its own, slower than anything in play, and one bounce.
    const to = bedOf(A, i), u = Math.min(1, (e - hit.e) / FLIGHT), v = (e - hit.e - FLIGHT) / 0.34; p.face = 1; p.lock = 1; if (v >= 1) { p.x = to; p.vx = 0; if (!own) { p.y = A.y; p.vy = 0; p.ground = true; } return; } const x = p.x, y = p.y; p.x = hit.x + (to + 0.7 - hit.x) * u - (v > 0 ? 0.7 * v : 0); p.y = v > 0 ? A.y + Math.sin(v * Math.PI) * 0.5 : hit.y + (A.y - hit.y) * u + 4 * u * (1 - u) * 4.6; p.vx = (p.x - x) / STEP; p.vy = (p.y - y) / STEP; p.ground = false;
  }
  /** The two gates are plain walls: you can lean on them, slide down them and jump off them (Mikey, 28 Dec 2026: "they should just become regular walls"). Only somebody who is really outside, or in the gateway when the gate falls, is put inside. */
  private keepIn(A: NonNullable<Level["boss"]>) { for (const i of this.mine) { const p = this.p[i], lo = A.a + HW, hi = A.b - HW; if (!p || p.off || p.gone || p.away || p.out > 0 || p.up || (p.x > lo - 0.02 && p.x < hi + 0.02)) continue; if (p.drift || (p.x > lo - 0.9 && p.x < hi + 0.9)) { p.x = Math.max(lo, Math.min(hi, p.x)); if (p.vx * (p.x - (A.a + A.b) / 2) > 0) p.vx = 0; } else { if (p.carry) this.letGo(p, false); const s = this.inside(A); p.x = s.x - i * 0.9; p.y = s.y; p.vx = p.vy = 0; p.ground = true; p.slam = 0; p.lift = -1; p.inv = 2; p.held = true; this.say("back", p.x, p.y, p.id); } } }
  /** Where the grindstone is, if it is about. */
  roller(i: number) { const s = this.rolls[i]; return s.n ? rollerAt(this.lv.rollers![i], this.t - s.t0) : null; }
  /** What the air is like here, for the sound of a voice. */
  air(x: number, y: number): Air { if (this.wet(x, y + 0.5)) return "water"; for (const m of this.lv.moods ?? []) if (x > m.x && x < m.x + m.w && y > m.y && y < m.y + m.h) return m.kind; return this.lv.air ?? "open"; }
  wet(x: number, y: number) { return this.lv.waters.some((v) => x > v.x && x < v.x + v.w && y > v.y && y < v.y + v.h); }
  /** What somebody can do at this moment, for the swipes (thumbs.ts). */
  can(p: Player): Now { const pal = this.reach(p); return { ground: p.ground, slide: p.slide, carry: p.carry, near: !!pal && !p.up && !p.carry && p.ground && p.cool <= 0, swim: p.swim, float: p.drift || p.up, power: p.power === "sling" || p.power === "chilli" }; }
  /** The friend he can pick up from here: the nearest one standing within reach. */
  reach(p: Player): Player | undefined { let best: Player | undefined, bd = GRAB; for (const q of this.p) { const d = Math.abs(q.x - p.x); if (q !== p && !down(q) && !q.up && !q.carry && q.ground && d < bd && Math.abs(q.y - p.y) < 0.6) { bd = d; best = q; } } return best; }
  solid(tx: number, ty: number) { return SOLID.has(this.tile(tx, ty)); }
  /** the "Jump higher" setting, being tried out (Mikey, 29 Dec 2026): only for the players on this device */ high = false;
  private say(e: Fx["e"], x: number, y: number, id?: number, v?: number, what?: string) { this.fx.push({ e, x, y, id, v, what }); }

  /** Riding a jet of water (Mikey, 26 Dec 2026: "I can get really close, but I can't actually get it"). It carries you up and holds you at the top; a fresh jump there is a full jump, and going off the side throws you clear. */
  private ride(p: Player, k: Input, dir: number, g: number, dt: number) {
    const j = (this.lv.jets ?? []).find((q) => q.kind === "lift" && !q.cap && p.x > q.x - JET_SIDE && p.x < q.x + q.w + JET_SIDE && p.y > q.y - 0.2 && p.y < q.y + q.h + (p.jet ? 1.4 : 0) && jetOn(q, this.t) > 0.5);
    if (!j) { if (p.jet && !p.ground && dir && p.slam === 0) p.vy = Math.max(p.vy, k.jump ? 16.5 : 12); p.jet = false; return; }
    p.jet = true; if (p.y >= j.y + j.h) return; p.coyote = 0.12; p.hops = 0; p.hopped = false; const room = j.y + j.h - p.y, up = Math.min(k.jump || p.glide ? 11 : 9, 3 + room * 5); if (p.vy < up) p.vy = Math.min(up, p.vy + (g + 70) * dt); if (!dir) p.vx += (j.x + j.w / 2 - p.x) * 9 * dt;
  }
  /** Something happened, here or on the other phone. Safe to repeat. */
  mark(m: string, by?: number): boolean {
    const k = m[0];
    if (k === "b") { const [hp, t0, side, x, y] = m.slice(1).split("@").map(Number), B = this.lv.boss; if (!(hp >= 0) || !Number.isFinite(t0) || (this.boss && hp >= this.boss.hp)) return false; const was = this.boss; this.boss = { hp, t0, side: side < 0 ? -1 : 1, ...(B && Number.isFinite(x) && Number.isFinite(y) ? { x: Math.max(B.a, Math.min(B.b, x)), y: Math.max(B.y - 4, Math.min(B.y + 12, y)) } : {}) }; if (was) { const q = bossAt(this.lv, was, this.t); this.say(hp || (this.lv.boss!.kind === "magpie" && !this.lv.boss!.last) ? "boss" : "bossdead", q.x, q.y + 1); } else this.say("thud", this.lv.boss!.b - 2, this.lv.boss!.y); this.news.push(m); return true; }
    if (k === "x") { if (this.said.has(m)) return false; this.said.add(m); this.meet(m); this.news.push(m); return true; }
    if (k === "k") { const [a, c, e] = m.slice(1).split(",").map(Number), id = `${a},${c}`; if (this.lv.g[c]?.[a] !== "c" || !Number.isFinite(e) || e / 100 < (this.crumbs.get(id) ?? -99) + CRUMB_BACK - 0.5) return false; this.crumbs.set(id, e / 100); this.say("crack", a + 0.5, c + 1); this.news.push(m); return true; }
    if (k === "t") { const [a, e] = m.slice(1).split(",").map(Number), q = this.lv.plates?.[a]; if (!q || !Number.isFinite(e) || e / 100 < this.plateAt[a] + 0.8) return false; this.plateAt[a] = e / 100; this.say("plate", q.x + 0.5, q.y); this.news.push(m); return true; }
    if (k === "h") { const [a, n, e] = m.slice(1).split(",").map(Number), q = this.lv.tides?.[a]; if (!q || !Number.isFinite(e) || !(n > this.tides[a].n)) return false; this.tides[a] = { n, t0: e / 100 }; this.say("tide", q.x + q.w / 2, q.y); this.news.push(m); return true; }
    if (k === "w") { const [a, n, e] = m.slice(1).split(",").map(Number), q = this.lv.rollers?.[a]; if (!q || !Number.isFinite(e) || !(n > this.rolls[a].n)) return false; this.rolls[a] = { n, t0: e / 100 }; this.say("tide", q.x, q.y); this.news.push(m); return true; }
    if (k === "v") { // how a pot was hit: v<x>,<y>,<way>,<from above>,<when>. If both hit it, the earlier one counts on both phones.
      const [a, c, way, top, e] = m.slice(1).split(",").map(Number), t = this.lv.g[c]?.[a]; if (!t || !(t in POT) || !Number.isFinite(e) || this.marks.has(m)) return false; const was = THINGS.map((n) => this.rolling.get(`${n}${a},${c}`)).find((q) => q); if (was && was.t0 <= e / 100) return false; const r = ROLL[POT[t]], d = way < 0 ? -1 : 1;
      THINGS.slice(0, this.share).forEach((n, k) => this.rolling.set(`${n}${a},${c}`, { x: a + 0.5, y: c + (top ? -0.05 : 0.2), vx: (k % 2 ? -d : d) * r.v * (k > 1 ? 0.55 : 1), vy: top ? -3 : r.g < 20 ? 6.5 : 10.5, ground: false, at: e / 100, t0: e / 100 })); /* one each way, then two slower ones */ this.marks.add(m); this.news.push(m); return true;
    }
    if (k === "n") { const [a, c, e] = m.slice(1).split(",").map(Number), q = this.lv.pulls?.[a]; if (!q || !(c > 0) || !Number.isFinite(e) || this.pullAt[a] >= 0) return false; if (q.how === "stone" && c < 3) { if (c <= this.chips[a]) return false; this.chips[a] = c; this.say("chip", q.x + q.w / 2, q.y, undefined, c); } else { this.chips[a] = 3; this.pullAt[a] = e / 100; this.say("pull", q.x + q.w / 2, q.y, undefined, a); if (this.lv.waters.some((v) => v.drain?.pull === a)) this.say("drain", q.x, q.y); } this.news.push(m); return true; }
    if (k === "j" && m.includes("@")) { const [a, n, e] = m.slice(1).split("@").map(Number), l = this.lv.lifts[a]; if (!l?.path || !Number.isFinite(e) || !(n > this.rides[a].n || (n === this.rides[a].n && e < this.rides[a].t0))) return false; /* two of us stepped on at the same moment: the earlier counts everywhere */ this.rides[a] = { n, t0: e }; if (l.with !== undefined) this.rides[l.with] = { n, t0: e }; this.say("ride", l.path[0][0], l.path[0][1]); this.news.push(m); return true; }
    if (k === "y" && m.includes("@")) { const [a, n, e] = m.slice(1).split("@").map(Number), l = this.lv.chases?.[a]; if (!l || !Number.isFinite(e) || !(n > this.runs[a].n)) return false; this.runs[a] = { n, t0: e }; this.say("tide", l.x, l.on.y); this.news.push(m); return true; }
    if (k === "o") { const [a, t0, x, y, d] = m.slice(1).split("@").map(Number), f = this.lv.foes[a]; if (!f || !Number.isFinite(t0 + x + y) || (this.spots.get(a)?.t0 ?? -99) > t0 - SPOT_ALL) return false; this.spots.set(a, { t0, x: Math.max(f.a, Math.min(f.b, x)), y, dir: d < 0 ? -1 : 1 }); this.say("spot", x, y + 1); this.news.push(m); return true; }
    if (this.marks.has(m)) return false; const [a, c, e] = m.slice(1).split(",").map(Number); if (!Number.isFinite(a)) return false;
    if (k === "r") { if (a <= this.resets) return false; this.resets = a; this.restart(); }
    else if (k === "d") { this.bankDrops(1); if (by !== undefined && this.mine.includes(by as Seat)) this.p[by].got++; this.say("drop", a + 0.5, c + 0.5); }
    else if (k === "m") this.bankDrops(Math.max(0, Math.min(20, c || 0))); // a bean when you are already tall
    else if (k === "s") { const s = this.lv.seeds[a]; if (!s) return false; this.seeds |= 1 << a; this.say("seed", s.x + 0.5, s.y + 0.5); }
    else if (k === "p") { const t = this.lv.g[c]?.[a]; if (!t || !(isPot(t) || t === "x")) return false; this.say("pot", a + 0.5, c + 0.5); if (t === "o") { this.bankDrops(3); this.popped.set(m, this.t); } else if (t !== "x") { for (const n of THINGS.slice(0, this.share)) this.items.set(`${n}${a},${c}`, POT[t]); this.trim(a, c); } }
    else if (THINGS.includes(k)) { // everybody gets a thing out of a pot, each a real one: whoever touches it has it and it is gone on every screen. Two touching the same one before the word got across: both keep it, and one of the others goes instead.
      this.marks.add(m); this.news.push(m); this.trim(a, c); return true; }
    else if (k === "f") { const f = this.lv.foes[a]; if (!f) return false; this.deadAt.set(a, this.t); const q = this.foe(a); this.say("stomp", q.x, q.y + 0.4, undefined, undefined, f.kind); }
    else if (k === "l") { const l = this.lv.lamps[a]; if (!l) return false; if (a > this.lamp) this.lamp = a; if (!this.replay) for (const i of this.mine) if (this.p[i]?.gone) this.back(this.p[i]); this.say("lamp", l.x, l.y + 1.5); }
    else if (k === "g") { const p = this.p[a], h = Math.max(1, Math.min(3, c || 1)); if (!p || p.rang) return false; p.rang = h; if (!this.ring) this.ring = this.t || 0.001; this.bankDrops(h * 5); const B = e === 1 && this.lv.sly ? this.lv.sly : this.lv.goal; if (B !== this.lv.goal) { this.sly = true; this.say("sly", B.x, B.y + 3, a); } this.say("goal", B.x, B.y + 2.5, a, h); if (h === 3 && !this.replay && this.mine.includes(p.id)) this.life(p); const all = this.here; if (all.length > 1 && all.every((q) => q.rang)) { this.both = true; this.bankDrops(10); this.say("both", this.lv.goal.x, this.lv.goal.y + 3); } }
    else if (k === "c") { const r = this.rush[a]; if (!r || r.done || !(c > r.n) || !Number.isFinite(e)) return false; r.n = c; r.t0 = e / 100; r.got = new Set(); const o = this.lv.rushes[a]; this.say("chime", o.x + 0.5, o.y + 1); }
    else if (k === "e") { const r = this.rush[a], o = this.lv.rushes[a]; if (!r || !o?.drops[c] || r.n !== e) return false; r.got.add(c); this.bankDrops(1); if (by !== undefined && this.mine.includes(by as Seat)) this.p[by].got++; this.say("drop", o.drops[c].x + 0.5, o.drops[c].y + 0.5); if (r.got.size === o.drops.length) { r.done = true; this.say("allin", o.drops[c].x, o.drops[c].y + 1); if (!this.replay) for (const i of this.mine) this.life(this.p[i]); } }
    else if (k === "a") { const o = this.duet[a], d = this.lv.duets?.[a]; if (!o || !d || !Number.isFinite(e)) return false; if (o.t0 < 0) this.say("duet", d.x + d.w / 2, d.y + 2); o.t0 = o.t0 < 0 ? e / 100 : Math.min(o.t0, e / 100); } // two pairs at the same moment: the earlier counts everywhere
    else if (k === "u") { const o = this.duet[a], d = this.lv.duets?.[a]; if (!o || !d || !(c >= 0 && c < RAIN) || !(e >= 0 && e < SEATS)) return false; o.by[e]++; if (!o.got.has(c)) { o.got.add(c); this.bankDrops(1); } if (this.mine.includes(e as Seat) && this.p[e] && !this.replay) this.p[e].got++; const q = rainAt(d, c, this.t - o.t0); if (q) this.say("drop", q.x, q.y + 0.5); }
    else return false;
    this.marks.add(m); this.news.push(m); return true;
  }
  /** Takes away what somebody has, and never leaves more than there are people still without one. */
  private trim(a: number, c: number) { let had = 0; const left: string[] = []; for (const n of THINGS.slice(0, this.share)) { const id = `${n}${a},${c}`; let k = 0; for (let i = 0; i < SEATS; i++) if (this.marks.has(`${id},${i}`)) k++; if (k) { had += k; this.items.delete(id); this.rolling.delete(id); } else left.push(id); } for (const id of left.slice(Math.max(0, this.share - had))) { this.items.delete(id); this.rolling.delete(id); } }
  private life(p?: Player) { if (!p || p.gone) return; p.lives = Math.min(99, p.lives + 1); this.say("life", p.x, p.y + 1, p.id); }
  /** Can this chime's drops be caught now? */
  live(i: number) { const r = this.rush[i]; return !!r && r.n > 0 && !r.done && this.t - r.t0 < this.lv.rushes[i].secs && this.t - r.t0 > -1; }
  /** Which of the pair of pads he is standing on: 0, 1, or -1. */
  onPad(d: { x: number; y: number; w: number }, p: Player) { return !p.ground || Math.abs(p.y - d.y) > 0.4 ? -1 : [0, 1].findIndex((k) => Math.abs(padOf(d, k) - p.x) < 0.95); }
  /** Who has picked up the most drops: wears the crown. Nobody, alone or level. */
  get best() { const l = this.here; if (l.length < 2) return -1; const a = l.slice().sort((p, q) => q.got - p.got); return a[0].got >= 5 && a[0].got > a[1].got ? a[0].id : -1; }
  /** The strength of the warm wind here: 0 or 1. */
  /** How hard the wind pushes sideways here, and which way. */
  gust(x: number, y: number) { let v = 0; for (const g of this.lv.gusts ?? []) if (x > g.x && x < g.x + g.w && y >= g.y && y < g.y + g.h && (g.pull === undefined || this.pulled(g.pull))) v += g.push * gustOn(g, this.t); return v; }
  /** A dark place, until somebody lights it. 0 dark, 1 lit. */
  lit() { const k = this.lv.lit; return !this.lv.dark ? 1 : k === undefined || !this.pulled(k) ? 0 : Math.min(1, Math.max(0, (this.t - this.pullAt[k]) / 0.9)); }
  /** How strong one of the warm winds is now, 0 to 1. */ windOn(v: Wind) { return v.pull !== undefined && !this.pulled(v.pull) ? 0 : gustOn(v, this.t); }
  wind(x: number, y: number) { return this.lv.winds.some((v) => (v.on === undefined && v.pull === undefined || this.windOn(v) > 0.4) && x > v.x && x < v.x + v.w && y >= v.y - 0.1 && y < v.y + v.h) ? 1 : 0; }
  private bankDrops(n: number) { const was = Math.floor((this.bank + this.drops) / DROPS_A_LIFE); this.drops += n; if (!this.replay && Math.floor((this.bank + this.drops) / DROPS_A_LIFE) > was) for (const i of this.mine) { const p = this.p[i]; this.life(p); } }
  /* ── one to another ── What one does to another is a word too: x<number>,<who>,<what>,<x>,<y>,<way>,<to whom, -1 = everybody near>. The one it happens to decides what it does to him, so all phones agree. */
  private tell(from: number, what: "slam" | "pop" | "grab" | "toss" | "drop" | "head", to = -1, x = 0, y = 0, way = 0) { this.mark(`x${++this.seq},${from},${["slam", "pop", "grab", "toss", "drop", "head"].indexOf(what)},${Math.round(x * 100)},${Math.round(y * 100)},${Math.round(way * 100)},${to}`); }
  private meet(m: string) {
    if (this.replay) return; const [, from, what, X, Y, W, to = -1] = m.slice(1).split(",").map(Number); if (!Number.isFinite(what + X + Y + W + to)) return; const f = this.p[from]; if (!f || f.off) return; const x = X / 100, y = Y / 100, way = Math.max(-20, Math.min(20, W / 100));
    if (what === 0) { f.slamT = this.t; const o = this.p.find((p) => p !== f && !p.off && Math.abs(p.slamT - this.t) < 0.55); if (o) { this.quake((o.x + f.x) / 2, y); return; } for (const p of this.p) { const d = p.x - x; if (p !== f && this.mine.includes(p.id) && !down(p) && !p.up && Math.abs(p.y - y) < 1.4 && Math.abs(d) < 2.1 && p.slam === 0) { const hard = Math.abs(d) < 0.75; p.dizzy = hard ? 0.6 : 0.3; p.lock = p.dizzy; p.vx = Math.sign(d || 1) * (hard ? 3 : 7.5); p.vy = hard ? 5 : 8.5; p.ground = false; p.lift = -1; if (p.carry) this.letGo(p, false); this.say("bump", p.x, p.y + 0.5, p.id); } } return; }
    const p = this.p[to]; if (!p || p === f || !this.mine.includes(p.id)) return;
    if (what === 1) this.popOut(p, f);
    else if (what === 2) { if (down(p) || p.up || p.carry) return; p.up = true; p.by = f.id; p.upT = 0; p.slam = 0; p.duck = false; p.held = true; this.say("grab", p.x, p.y + 0.5, p.id); }
    else if (what === 3 || what === 4) { if (!p.up || p.by !== f.id) return; p.up = false; p.by = -1; if (!this.free(p.x, p.y)) { p.x = f.x; p.y = f.y; } p.vx = what === 3 ? way : Math.sign(way) * 2.6; p.vy = what === 3 ? (way ? 10 : 20) : 3; p.loft = what === 3 && !way; p.lock = what === 3 ? 0.4 : 0.1; p.ground = false; p.held = true; this.say(what === 3 ? "toss" : "bump", p.x, p.y + 0.5, p.id); }
    else if (what === 5) { if (!p.ground && p.vy > -6) p.vy = -6; p.dizzy = Math.max(p.dizzy, 0.12); this.say("bump", p.x, p.y + 1, p.id); }
  }
  /** A slam on a plug, a lid or a great stone. */
  private pound(x: number, y: number, both: boolean) { (this.lv.pulls ?? []).forEach((q, i) => { if (q.how === "touch" || this.pullAt[i] >= 0 || Math.abs(y - q.y) > 1.2 || x < q.x - (both ? 3 : 0.4) || x > q.x + q.w + (both ? 3 : 0.4)) return; this.mark(`n${i},${q.how === "stone" && !both ? this.chips[i] + 1 : 3},${Math.round(this.t * 100)}`); }); }
  /** Both slammed together: everything on the ground nearby is squashed. */
  private quake(x: number, y: number) { for (const p of this.p) p.slamT = -9; this.say("quake", x, y); this.pound(x, y, true); this.lv.foes.forEach((f, i) => { const q = this.foe(i); if (!this.deadAt.has(i) && q.up < 0.3 && Math.abs(q.x - x) < 11 && Math.abs(q.y - y) < 7) this.mark("f" + i); }); }
  /** Is `p` touching the puff `q` floats in? Checked on BOTH phones, so a lost word cannot leave you stuck in there. */
  private popping(p: Player, q: Player) { return q.drift && !q.away && q.puffT > 0.6 && Math.abs(q.x - p.x) < POP_X && Math.abs(q.y - p.y) < POP_Y + (p.vy > 2 ? 0.5 : 0); }
  private popOut(p: Player, by: Player) { if (!p.drift) return; p.drift = false; p.puffT = 0; p.inv = 1.4; p.vy = 7; p.vx = 0; p.held = true; if (!this.free(p.x, p.y)) { p.x = by.x; p.y = by.y; } this.say("pop", p.x, p.y + 0.6, p.id); }
  private free(x: number, y: number, h = TALL) { for (const a of [-HW + 0.02, HW - 0.02]) for (const b of [0.05, 0.6, h - 0.05]) if (this.solid(Math.floor(x + a), Math.floor(y + b))) return false; return true; }
  /** Something to stand on just below. */ private under(x: number, y: number) { const tx = Math.floor(x), ty = Math.floor(y - 0.3); return this.solid(tx, ty) || this.tile(tx, ty) === "=" || !!this.surf(x, y); }
  private letGo(p: Player, toss: boolean) { if (!p.carry) return; p.carry = false; p.cool = 0.35; const to = p.load; p.load = -1; this.tell(p.id, toss ? "toss" : "drop", to, 0, 0, toss && Math.abs(p.vx) < 1 ? 0 : p.face * 11.5 + p.vx * 0.5); }
  /** Back in after running out: five more lives. Alone, or with nobody up, straight to the lantern. */
  private back(p: Player) { p.gone = false; p.lives = LIVES; p.out = 0; this.comeBack(p); }
  /** Nobody is up: everyone on this phone starts again from the last lantern. */
  private restart() { for (const d of this.tides) d.t0 = -99; for (const d of this.runs) d.t0 = -99; for (const d of this.rides) d.t0 = -99; this.spots.clear(); for (const d of this.rolls) d.t0 = -99; if (this.replay) return; const s = this.lampSpot(); for (const i of this.mine) { const p = this.p[i]; if (!p) continue; if (p.gone) { p.gone = false; p.lives = LIVES; } p.out = 0; p.drift = p.up = p.carry = p.duck = false; p.load = p.by = -1; p.x = s.x - i * 0.9; p.y = s.y; if (!this.free(p.x, p.y + 0.02) || !this.under(p.x, p.y)) p.x = s.x; p.vx = p.vy = 0; p.ground = true; p.inv = 2; p.held = true; p.slam = 0; p.hearts = START_HEARTS; this.say("back", p.x, p.y, p.id); } }

  /** Everything so far, for a friend who has just come (back) in. */
  all() { return [...Array.from(this.marks), ...Array.from(this.crumbs, ([k, t]) => `k${k},${Math.round(t * 100)}`), ...this.plateAt.map((t, i) => (t > -99 ? `t${i},${Math.round(t * 100)}` : "")).filter(Boolean), ...this.tides.map((d, i) => (d.n ? `h${i},${d.n},${Math.round(d.t0 * 100)}` : "")).filter(Boolean), ...this.rolls.map((d, i) => (d.n ? `w${i},${d.n},${Math.round(d.t0 * 100)}` : "")).filter(Boolean), ...this.pullAt.map((t, i) => (t >= 0 ? `n${i},3,${Math.round(t * 100)}` : this.chips[i] ? `n${i},${this.chips[i]},0` : "")).filter(Boolean), ...this.rides.map((d, i) => (d.n ? `j${i}@${d.n}@${d.t0}` : "")).filter(Boolean), ...this.runs.map((d, i) => (d.n ? `y${i}@${d.n}@${d.t0}` : "")).filter(Boolean), ...(this.boss ? [`b${this.boss.hp}@${this.boss.t0}@${this.boss.side}${this.boss.x !== undefined && this.boss.y !== undefined ? `@${this.boss.x.toFixed(2)}@${this.boss.y.toFixed(2)}` : ""}`] : [])]; }
  takeNews() { const n = this.news; this.news = []; return n; } takeFx() { const f = this.fx; this.fx = []; return f; }

  /** Run `dt` real seconds. `rate` nudges the clock to match the friend's. */
  run(dt: number, input: (i: number) => Input, rate = 1) { this.clock += Math.min(dt, 0.1); while (this.clock >= STEP) { this.clock -= STEP; if (this.clock < STEP) this.note(); this.step(input, STEP * rate); } }
  /* ── between two steps ── The rules move in steps of 1/120 s and a picture comes whenever the screen wants one, so nearly every
   * picture falls between two steps. Drawing the last step made you go an uneven distance from picture to picture: 27 to 45%
   * uneven at 60, 90 and 144 pictures a second, 0 to 2% now (tools/mb/judder.mjs). */
  private wasT = 0; private was = new Float64Array(SEATS * 2).fill(NaN); private now = new Float64Array(SEATS * 2 + 1);
  private note() { this.wasT = this.t; for (const p of this.p) { this.was[p.id * 2] = p.x; this.was[p.id * 2 + 1] = p.y; } for (const l of this.leaves) { l.ox = l.x; l.oy = l.y; } for (const r of Array.from(this.rolling.values())) { r.ox = r.x; r.oy = r.y; } }
  /** Puts everything where it is at the moment of this picture. Always followed by `exact()`. */
  between() {
    const k = Math.max(0, Math.min(1, this.clock / STEP)), N = this.now; N[SEATS * 2] = this.t; if (this.t - this.wasT < 0.05 && this.t > this.wasT) this.t = this.wasT + (this.t - this.wasT) * k;
    const mid = (a: number | undefined, b: number) => (a === undefined || !(Math.abs(b - a) < 0.9) ? b : a + (b - a) * k);
    for (const p of this.p) { const i = p.id * 2; N[i] = p.x; N[i + 1] = p.y; if (this.mine.includes(p.id) || this.acting(p.id)) { const x = mid(this.was[i], p.x), y = Math.abs(p.x - x) < 0.9 && Math.abs(p.x - this.was[i]) < 0.9 ? mid(this.was[i + 1], p.y) : p.y; p.x = x; p.y = y; } }
    for (const p of this.p) if (p.up && !this.mine.includes(p.id) && this.mine.includes(p.by as Seat)) { const c = p.by * 2; p.x += this.p[p.by].x - N[c]; p.y += this.p[p.by].y - N[c + 1]; }
    for (const l of this.leaves) { l.nx = l.x; l.ny = l.y; l.x = mid(l.ox, l.x); l.y = mid(l.oy, l.y); } for (const r of Array.from(this.rolling.values())) { r.nx = r.x; r.ny = r.y; r.x = mid(r.ox, r.x); r.y = mid(r.oy, r.y); }
  }
  /** Back to what the rules know. */
  exact() { const N = this.now; this.t = N[SEATS * 2]; for (const p of this.p) { p.x = N[p.id * 2]; p.y = N[p.id * 2 + 1]; } for (const l of this.leaves) if (l.nx !== undefined) { l.x = l.nx; l.y = l.ny!; } for (const r of Array.from(this.rolling.values())) if (r.nx !== undefined) { r.x = r.nx; r.y = r.ny!; } }
  step(input: (i: number) => Input, adv = STEP) {
    const t0 = this.t; this.t += adv; this.sync(); for (const q of this.p) { q.puffT = q.drift ? q.puffT + STEP : 0; if (!this.mine.includes(q.id)) { q.swim = this.wet(q.x, q.y + 0.5); q.slope = q.ground ? this.surf(q.x, q.y)?.up ?? 0 : 0; } }
    const e = this.scene; for (const i of this.mine) if (this.p[i]) { if (e >= 0) this.play(this.p[i], e); this.move(this.p[i], e >= 0 ? HELD : this.won || this.p[i].rang ? REST : input(i), t0); } if (e >= 0) for (const q of this.p) if (!q.off && !this.mine.includes(q.id)) this.play(q, e); if (this.zone) this.keepIn(this.zone);
    this.roll();
    if (this.ring && !this.won) { const slow = this.p.some((q) => !q.off && !q.rang && !q.gone && !q.away && !q.out); if (this.t - this.ring > (slow ? RING_WAIT : 0.6)) this.won = this.t; }
    for (const l of this.leaves) { l.t += STEP; l.x += l.vx * STEP; l.vx *= 1 - 0.5 * STEP; if (l.hot) { l.vy = l.vy! - 34 * STEP; l.y += l.vy * STEP; if (l.vy < 0 && (this.solid(Math.floor(l.x), Math.floor(l.y - 0.18)) || (this.surf(l.x, l.y)?.h ?? -9) > l.y - 0.18)) l.vy = 9; } const hit = this.solid(Math.floor(l.x), Math.floor(l.y)); if (hit) { if (l.hot) { this.say("fizz", l.x, l.y); if (l.mine && this.tile(Math.floor(l.x), Math.floor(l.y)) === "x") this.mark(`p${Math.floor(l.x)},${Math.floor(l.y)}`); } l.t = 9; } if (l.mine) this.leafHits(l); } this.leaves = this.leaves.filter((l) => l.t < 1.3);
    if (this.mine.length && !this.ring && this.p.every(down) && this.mine.every((i) => !this.p[i] || this.p[i].out <= 0)) this.mark("r" + (this.resets + 1));
    const A = this.lv.boss; if (A && !this.boss && this.mine.some((i) => this.p[i] && this.p[i].x > A.a + 3 && !this.p[i].out)) this.mark(`b${hpOf(this.lv)}@${this.t.toFixed(2)}@1`);
  }
  leaf(x: number, y: number, face: number, mine: boolean, hot = false) { this.leaves.push({ x: x + face * 0.4, y: y + (hot ? 0.9 : 0.6), vx: face * (hot ? 13 : 15), t: 0, mine, hot, vy: hot ? 1 : 0 }); }
  private leafHits(l: Leaf) {
    for (let i = 0; i < this.lv.foes.length; i++) { const f = this.lv.foes[i]; if (Math.abs(f.a - l.x) > 30 || this.deadAt.has(i)) continue; const q = this.foe(i); if (Math.abs(q.x - l.x) < 0.6 && l.y > q.y - 0.1 && l.y < q.y + 1.1 && !q.hide) { l.t = 9; if (f.kind === "spud" || f.kind === "spark") this.say("fizz", l.x, l.y); else this.mark("f" + i); return; } } if (l.hot && this.boss && this.boss.hp > 0) { const q = bossAt(this.lv, this.boss, this.t); if (Math.abs(q.x - l.x) < BOSS_W && l.y > q.y && l.y < q.y + BOSS_H + 0.3) { l.t = 9; if (this.soft) this.hitBoss(q.x); else this.say("fizz", l.x, l.y); } }
  }

  /** Can he be hurt now? */ get soft() { const b = this.boss; return !!b && b.hp > 0 && (anytime(this.lv) ? this.t - b.t0 > KNOCK || b.hp === hpOf(this.lv) : bossAt(this.lv, b, this.t).mode === "dazed"); }
  private hitBoss(x: number) { const q = bossAt(this.lv, this.boss!, this.t); this.mark(`b${this.boss!.hp - 1}@${this.t.toFixed(2)}@${x > (this.lv.boss!.a + this.lv.boss!.b) / 2 ? 1 : -1}${anytime(this.lv) ? `@${q.x.toFixed(2)}@${q.y.toFixed(2)}` : ""}`); }
  /** The bean: you shoot up a stage. If the roof is low you stay ducked until there is room. */
  private grow(p: Player) { p.hearts = 2; if (!this.free(p.x, p.y, TALL2)) p.duck = true; this.say("grow", p.x, p.y + 0.8, p.id); }
  private lampSpot() { if (this.zone) return this.inside(this.zone); const l = this.lamp >= 0 ? this.lv.lamps[this.lamp] : null; return l ? { x: l.x, y: l.y } : { x: this.lv.start.x, y: this.lv.start.y }; }
  private knock(p: Player) { if (p.out) return; p.out = 1.6; p.hearts = START_HEARTS; if (p.carry) this.letGo(p, false); p.up = false; p.duck = false; p.dizzy = 0; p.lives = Math.max(0, p.lives - 1); if (!p.lives) p.conts++; p.power = ""; p.by = p.load = -1; p.vx = p.vy = 0; p.slam = 0; p.glide = false; p.lift = -1; this.falls++; this.say("out", p.x, p.y + 0.5, p.id); }
  hurt(p: Player, from: number) { if (p.inv > 0 || p.out || p.drift || p.gone || p.up || p.rang || this.won || this.scene >= 0) return; const was = p.power; if (p.power) p.power = ""; else if (--p.hearts <= 0) return this.knock(p); p.inv = 1.8; p.vx = p.x < from ? -5.5 : 5.5; p.vy = 8; p.lock = 0.2; p.slam = 0; p.ground = false; if (p.carry) this.letGo(p, false); this.say("hurt", p.x, p.y + 0.6, p.id); this.say("shrink", p.x, p.y + 0.6, p.id, was ? 2 : 1); }
  private comeBack(p: Player) {
    if (!p.lives) { p.gone = true; this.say("gone", p.x, Math.max(1, p.y), p.id); return; }
    const pal = this.pal(p); p.inv = 2; p.vx = p.vy = 0; p.held = true; p.buf = 0; p.drift = true; if (pal) { p.x = Math.max(1, pal.x - 5); p.y = Math.min(this.lv.h + 1, pal.y + 6); this.say("back", p.x, p.y, p.id); } // nobody up: step() restarts them both
  }

  private move(p: Player, k: Input, t0: number) {
    const dt = STEP; p.inv = Math.max(0, p.inv - dt); p.cool = Math.max(0, p.cool - dt);
    p.dizzy = Math.max(0, p.dizzy - dt); p.shove = Math.max(0, p.shove - dt); p.twirl = Math.max(0, p.twirl - dt); if (p.gone) return; if (p.out) { p.out -= dt; if (p.out <= 0) { p.out = 0; this.comeBack(p); } return; }
    const press = k.jump && !p.held, fire = !!k.act, act = fire && !p.ranHeld; p.held = k.jump; const spin = !!k.spin && !p.spinHeld; p.spinHeld = !!k.spin; p.ranHeld = fire; p.buf = press ? 0.12 : Math.max(0, p.buf - dt); p.lock = Math.max(0, p.lock - dt);
    if (k.down && !p.downHeld && !p.ground) p.dive = true; if (!k.down || p.ground) p.dive = false; p.downHeld = k.down; p.kick = Math.max(0, p.kick - dt); p.wallT = p.ground || p.swim ? 0 : Math.max(0, p.wallT - dt);
    const pal = this.pal(p); if (p.drift) { const by = this.p.find((q) => q !== p && !down(q) && this.popping(q, p)); if (by) { this.popOut(p, by); return; } }
    if (p.drift) { // in a puff: float to the friend, who has to pop you. Tapping jump hurries it.
      if (pal) { const dx = pal.x - p.x, dy = pal.y + 1.1 + Math.sin(this.t * 2) * 0.5 - p.y, d = Math.hypot(dx, dy) || 1, v = d > 12 ? 13 : d > 3 ? 5 : 3.2; if (press) { p.vx += (dx / d) * 7; p.vy += (dy / d) * 7; } p.vx += ((dx / d) * v + k.x * 2.5 - p.vx) * 2.2 * dt; p.vy += ((dy / d) * v - p.vy) * 2.2 * dt; } else { p.vx *= 1 - dt; p.vy *= 1 - dt; }
      p.x = Math.max(HW, Math.min(this.lv.w - HW, p.x + p.vx * dt)); p.y = Math.max(1, Math.min(this.lv.h + 2, p.y + p.vy * dt)); return;
    }
    if (k.puff && pal && !p.up && !p.carry) { p.drift = true; p.vx = 0; p.vy = 5; p.slam = 0; p.duck = false; p.lift = -1; p.ground = false; this.say("puff", p.x, p.y + 0.5, p.id); return; }
    const wasWet = p.swim; p.swim = this.wet(p.x, p.y + 0.5) && !p.up; if (p.swim !== wasWet && Math.abs(p.vy) > 2) this.say("splash", p.x, p.y + 0.5, p.id, Math.abs(p.vy)); if (p.swim && !wasWet) { p.vy = Math.max(-7, p.vy); p.slam = 0; p.wall = 0; p.glide = false; if (p.carry) this.letGo(p, false); }
    const other = p.up ? this.p[p.by] : p.carry ? this.p[p.load] : undefined;
    if (p.up) { // carried: jump to wriggle free
      p.upT += dt; if (!other || down(other) || ((!other.carry || other.load !== p.id) && p.upT > this.patience)) { p.up = false; p.by = -1; p.vy = 4; } else { p.x = other.x; p.y = other.y + tallOf(other) + 0.02; p.vx = other.vx; p.vy = 0; p.face = other.face; p.ground = false; if (press && p.upT > 0.35) { p.up = false; p.by = -1; p.vy = 13; p.buf = 0; if (!this.free(p.x, p.y)) p.y = other.y; this.say("jump", p.x, p.y, p.id); } this.touch(p); return; }
    }
    let flung = false; if (p.carry) { p.upT += dt; if (!other || down(other) || ((!other.up || other.by !== p.id) && p.upT > this.patience)) { p.carry = false; p.load = -1; } else if (spin) { this.letGo(p, true); p.twirl = 0.45; flung = true; /* throwing is not also a spinning jump */ } else if (act) { this.letGo(p, false); return; } }
    const near = p.ground ? this.reach(p) : undefined;
    let used = false; if (act && !k.fire && near && !p.carry && p.cool <= 0) { p.carry = true; p.load = near.id; p.upT = 0; used = true; this.tell(p.id, "grab", near.id); }
    // Bodies are solid: walk into each other and you both get pushed.
    const pile = p.ground && !k.x && Math.abs(p.vx) < 0.5 && this.here.length > 2 ? 0.28 : 0; /* standing still in a group you may stand closer: otherwise, with every phone a moment behind, a pile of friends creeps along the floor */ if (!p.carry && p.inv <= 0 && this.scene < 0) for (const pal of this.p) { if (pal === p || down(pal) || pal.up || pal.inv > 0) continue; const dx = p.x - pal.x, ov = 0.64 - Math.abs(dx); if (ov > 0 && Math.abs(p.y - pal.y) < 0.8) { const sd = Math.sign(dx) || (p.id > pal.id ? 1 : -1); if (ov > pile) p.x += sd * (ov - pile) * 9 * dt; const hit = (pal.vx - p.vx) * sd; if (hit > 4 && p.lock <= 0) { p.vx += sd * hit * 0.9; p.lock = 0.13; if (hit > 9 && p.ground) { p.vy = 5.5; p.ground = false; p.lift = -1; } this.say("bump", p.x - sd * 0.3, p.y + 0.5, p.id); } } }
    // Ducking: small, and you slide.
    const want = k.down && p.ground && !p.carry; if (want) p.duck = true; else if (p.duck && this.free(p.x, p.y + 0.02, p.hearts > 1 ? TALL2 : TALL)) p.duck = false;
    const H = tallOf(p);
    const push = Math.abs(k.x) > 0.2 ? Math.sign(k.x) : 0; if (p.kick > 0 && (push !== p.kickD || p.ground || p.swim)) p.kick = 0;
    const fast = p.duck && p.ground && (p.slide || !!p.slope || Math.abs(p.vx) > CRAWL + 0.4), crawl = p.duck && p.ground && !fast, ice = p.ground && (this.lv.ice || fast), dir = p.lock > 0 || p.kick > 0 || fast ? 0 : push, hill = p.slope && dir ? (dir === p.slope ? 0.84 : 1.16) : 1, top = (crawl ? CRAWL : p.swim ? (k.run ? 6.6 : 4.8) : (k.run ? 9.4 : 6) * hill) * (dir ? Math.max(0.45, Math.min(1, Math.abs(k.x))) : 1);
    if (dir) p.face = dir as 1 | -1; const sk = p.ground && p.vx * dir < -4.5; if (sk && !p.skid) this.say("skid", p.x, p.y, p.id); p.skid = sk;
    // Along the ground.
    if (p.slam === 0) { const want = dir * top, turning = dir && p.vx * dir < 0, a = p.ground ? (dir ? (turning ? (Math.abs(p.vx) > 5 ? 34 : 46) : Math.abs(p.vx) > 6 ? 9.5 : 27) : Math.abs(p.vx) > 6 ? 15 : 21) * (ice ? 0.28 : 1) : dir ? (turning ? 31 : Math.abs(p.vx) > 6 ? 12 : 23) : 4; if (k.halt && !push && p.lock <= 0 && !p.slide && !p.carry && !p.jet && (!fast || !p.slope)) p.vx = p.ground ? 0 : p.vx * Math.max(0, 1 - 22 * dt); else if (p.lock <= 0 || p.ground) p.vx += Math.max(-a * dt, Math.min(a * dt, want - p.vx)); }
    // Down on a hill: a belly slide. It keeps going on the flat until it runs out.
    if (p.duck && p.ground && p.slope && !p.swim) { p.vx += Math.max(-34 * dt, Math.min(34 * dt, -p.slope * 14.5 - p.vx)); if (!p.slide && p.vx * -p.slope > 2) { p.slide = true; this.say("slide", p.x, p.y, p.id); } if (p.slide) p.face = -p.slope as 1 | -1; } if (p.slide && (!k.down || p.swim || Math.abs(p.vx) < 3)) p.slide = false;
    // Swimming: every tap is a stroke; down dives; at the top a tap jumps you out.
    if (p.swim) {
      p.hops = 0; p.hopped = false; p.chain = 0; p.wall = 0; if (press) { const top = !this.wet(p.x, p.y + 1.25); p.vy = top ? 15.5 : 6.4; p.ground = false; p.buf = 0; this.say(top ? "splash" : "stroke", p.x, p.y + 0.4, p.id, 6); }
      const want = k.down ? -8.5 : -3; if (!press) p.vy += Math.max(-(k.down ? 40 : 15) * dt, Math.min(30 * dt, want - p.vy)); p.coyote = 0;
    }
    // Jumps.
    if (!p.ground) p.landT = this.t; p.coyote = p.ground ? 0.09 : Math.max(0, p.coyote - dt); if (p.ground) { p.hops = 0; p.hopped = p.whirl = p.flown = false; } if (p.wall) p.hopped = p.whirl = false;
    if (p.buf > 0 && p.slam === 0 && !p.swim) {
      if (p.coyote > 0) { p.chain = this.t - p.landT < 0.2 && Math.abs(p.vx) > 5 && p.chain < 2 ? p.chain + 1 : 0; p.vy = (17.9 + Math.min(1, Math.abs(p.vx) / 9.4) * 1.9 + p.chain * 0.85 - (p.carry ? 1.5 : 0)) * (this.high ? HIGH : 1); if (p.chain === 2) p.twirl = 0.5; p.buf = p.coyote = 0; p.ground = false; p.lift = -1; this.say("jump", p.x, p.y, p.id); }
      else if (p.wall || (p.wallT > 0 && !p.whirl)) { const s = (p.wall || p.wallS) as 1 | -1; p.vy = 16.2; p.vx = -s * 8.4; p.face = -s as 1 | -1; p.lock = 0.16; p.kick = push === s ? WALL_KICK : 0; p.kickD = s; p.buf = 0; p.wall = 0; p.wallT = 0; p.hopped = p.whirl = false; this.say("wall", p.x + HW * -p.face, p.y + 0.5, p.id); }
      else if (press && p.power === "hopper" && !p.hopped && !p.carry) { p.hopped = true; p.vy = 16.4; p.buf = 0; this.say("hop", p.x, p.y, p.id); }
      else if (press && p.twirl <= 0 && p.vy < 9 && p.power !== "kite") { p.twirl = 0.42; p.vy = Math.max(p.vy, p.vy < -4 ? -1 : 2.5); this.say("twirl", p.x, p.y + 0.5, p.id); }
    }
    // Spin: a spinning jump from the ground, one more lift in the air, and with wings, straight up.
    if (spin && !flung && !p.carry && p.slam === 0 && !p.duck) {
      if (p.swim) { if (p.twirl <= 0) { p.twirl = 0.4; p.vy = Math.max(p.vy, 5); this.say("stroke", p.x, p.y + 0.4, p.id, 6); this.lv.foes.forEach((f, i) => { const q = this.foe(i); if (f.kind === "fin" && !this.deadAt.has(i) && Math.hypot(q.x - p.x, q.y - p.y) < 1.6) this.mark("f" + i); }); } }
      else if (p.power === "wing" && !p.flown) { p.flown = true; p.whirl = true; p.vy = 24; p.twirl = 0.9; p.ground = false; p.lift = -1; p.coyote = 0; p.landT = this.t; this.say("fly", p.x, p.y + 0.5, p.id); }
      else if (p.ground) { p.vy = 15.5; p.twirl = 0.6; p.whirl = true; p.ground = false; p.lift = -1; p.coyote = 0; this.say("twirl", p.x, p.y + 0.5, p.id); }
      else if (p.twirl <= 0) { p.twirl = 0.42; p.whirl = true; p.vy = Math.max(p.vy, p.vy < -4 ? -1 : 2.5); this.say("twirl", p.x, p.y + 0.5, p.id); }
    }
    // Slam.
    if (p.dive && !p.swim && !p.slide && !p.ground && p.slam === 0 && p.coyote <= 0 && p.vy < 13 && !p.wall) { p.slam = 0.17; p.vx = 0; p.vy = 0; p.glide = false; }
    if (p.slam > 0) { p.slam -= dt; p.vy = 0; if (p.slam <= 0) { p.slam = -1; p.vy = -27; } }
    else if (p.slam < 0) p.vy = -27;
    else if (!p.swim) { if (p.vy <= 0) p.loft = false; const g = p.vy > 0 ? (k.jump || p.loft ? (p.vy < 3 ? 31 : 37) : 72) : 54; p.vy -= g * dt; p.glide = (p.power === "kite" || p.power === "wing") && k.jump && p.vy < 0 && this.scene < 0; if (p.glide && p.vy < -2.6) p.vy = -2.6; if (p.wall && p.vy < -4.5) p.vy = -4.5; if (p.vy < -21) p.vy = -21; if (this.wind(p.x, p.y + 0.4) && !(p.ground && p.duck)) { // crouch and it cannot lift you
      const up = p.glide || k.jump ? 9 : 6.5; if (p.vy < up) p.vy = Math.min(up, p.vy + (g + 46) * dt); } this.ride(p, k, dir, g, dt); }
    if (act && !used && !p.carry && p.power === "sling" && p.cool <= 0) { p.cool = 0.32; p.throws++; this.leaf(p.x, p.y, p.face, true); this.say("throw", p.x, p.y + 0.6, p.id); }
    // The chilli coat: two quick seeds, then a breather.
    if (act && !used && !p.carry && p.power === "chilli" && p.cool <= 0) { p.shots = p.shots % 2 + 1; p.cool = p.shots === 2 ? 0.85 : 0.2; p.throws++; this.leaf(p.x, p.y, p.face, true, true); this.say("throw", p.x, p.y + 0.9, p.id); }
    // Moving belts carry you.
    if (p.ground && !p.slope) { const c = this.tile(Math.floor(p.x), Math.floor(p.y - 0.3)); if ((c === ">" || c === "<") && (this.lv.power === undefined || this.pulled(this.lv.power))) { const d = (c === ">" ? 4.2 : -4.2) * dt, nx = p.x + d + Math.sign(d) * HW; if (!this.solid(Math.floor(nx), Math.floor(p.y + 0.1)) && !this.solid(Math.floor(nx), Math.floor(p.y + 0.9))) p.x += d; } }
    // Riding a lift. Jump off a ride and you keep its speed.
    let ride = 0, on = -1; if (p.lift < 0 && p.rode) { p.vx += p.rode; } p.rode = 0;
    if (p.lift >= 0) { const l = this.lv.lifts[p.lift], a = liftAt(l, t0), b = liftAt(l, this.t); const far = Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > 0.6; if (far) p.lift = -1; else { p.x += b.x - a.x; p.y = b.y; if (l.path || l.hang) { ride = (b.x - a.x) / (this.t - t0 || dt); on = p.lift; } } }
    // Sideways.
    const wasAir = !p.ground, vy0 = p.vy; p.x += (p.vx + this.gust(p.x, p.y + 0.6) * (p.ground ? (p.duck ? 0 : 0.35) : p.slam ? 0 : 1)) * dt; p.wall = 0; const onHill = p.slope !== 0, y0 = Math.floor(p.y + (onHill || this.surf(p.x, p.y) ? 0.6 : 0.02)), y1 = Math.floor(p.y + H - 0.02);
    for (const s of [-1, 1] as const) { const ex = Math.floor(p.x + s * HW); let hit = false, slide = false; for (let ty = y0; ty <= y1; ty++) if (this.solid(ex, ty)) { if (p.slide && Math.abs(p.vx) > 7 && this.tile(ex, ty) === "x") { this.mark(`p${ex},${ty}`); continue; } hit = true; if (ty > 0) slide = true; } if (hit) { p.x = s > 0 ? ex - HW - 0.0005 : ex + 1 + HW + 0.0005; if (p.vx * s > 0) p.vx = 0; if (p.ground && dir === s && !p.duck) p.shove = 0.15; if (slide && !p.ground && p.vy < 6 && dir === s && this.solid(ex, Math.floor(p.y + 0.6))) p.wall = s; } }
    if (!p.ground && !p.swim && p.slam === 0) for (const s of [-1, 1] as const) { const ex = Math.floor(p.x + s * (HW + WALL_NEAR)); if (this.solid(ex, Math.floor(p.y + 0.15)) && this.solid(ex, Math.floor(p.y + 0.6))) { p.wallS = s; p.wallT = WALL_LATE; if (p.wall === s) break; } }
    // Up and down.
    const feet = p.y; if (onHill && p.vy <= 0 && p.slam === 0 && !p.swim) p.vy = Math.min(p.vy, -12); p.y += p.vy * dt; p.slope = 0; p.ground = false; const xa = Math.floor(p.x - HW + 0.03), xb = Math.floor(p.x + HW - 0.03);
    if (p.vy > 0) { const ty = Math.floor(p.y + H); let best = -1, bd = 9; for (let tx = xa; tx <= xb; tx++) if (this.solid(tx, ty)) { const d = Math.abs(tx + 0.5 - p.x); if (d < bd) { bd = d; best = tx; } } if (best >= 0) { // a little forgiveness at the corner
        const side = p.x - (best + 0.5); if (xa !== xb && bd > 0.62 && !this.solid(best + Math.sign(side), ty)) p.x = side > 0 ? best + 1 + HW : best - HW; else { p.y = ty - H - 0.001; p.vy = -1; this.hit(best, ty, p); this.say("thud", p.x, p.y + H); } } }
    else {
      const ty = Math.floor(p.y), hill = this.surf(p.x, feet); let land = false, broke = false, sat = false;
      if (hill && (p.y <= hill.h + (wasAir ? 0 : 0.3)) && feet > hill.h - 0.9) { p.y = hill.h; p.ground = sat = true; p.slope = hill.up; }
      if (!sat) for (let tx = xa; tx <= xb; tx++) { const c = this.tile(tx, ty); if (SOLID.has(c)) { if (p.slam < 0 && (isPot(c) || c === "x")) { this.hit(tx, ty, p); broke = true; } else land = true; } else if (c === "=" && feet >= ty + 1 - 0.02) land = true; }
      if ((land || sat) && !broke) for (let tx = xa; tx <= xb; tx++) if (this.tile(tx, ty) === "c" && this.t - (this.crumbs.get(`${tx},${ty}`) ?? -99) > CRUMB_BACK) this.mark(`k${tx},${ty},${Math.round(this.t * 100)}`);
      if (land && !broke) { p.y = ty + 1; p.ground = true; } else if (broke) { p.slam = 0; p.vy = 11; }
      p.lift = -1; if (!sat && !p.ground) for (let i = 0; i < this.lv.lifts.length; i++) { const l = this.lv.lifts[i], b = liftAt(l, this.t), a = liftAt(l, t0); if (p.x > b.x - HW + 0.05 && p.x < b.x + l.n + HW - 0.05 && p.y <= b.y + 0.03 && feet >= a.y - 0.12) { p.y = b.y; p.ground = true; p.lift = i; if (l.hang) { const v = (b.x - a.x) / (this.t - t0 || dt); if (on !== i) p.vx -= v * 0.6; ride = v; } if (l.path) { const v = (b.x - a.x) / (this.t - t0 || dt); if (on !== i) p.vx -= v; ride = v; const s = this.rides[i]; if (this.t - s.t0 > rideSecs(l) + REST_END) this.mark(`j${Math.min(i, l.with ?? i)}@${s.n + 1}@${this.t.toFixed(2)}`); } break; } }
      if (!p.ground && !wasAir && p.slide && Math.abs(p.vx) > 9 && !this.under(p.x, p.y - 1)) { p.vy = 11; p.loft = true; this.say("ride", p.x, p.y, p.id); } // off the lip of a slide
      if (p.ground) { if (p.slam < 0) { this.say("slam", p.x, p.y, p.id); p.slam = 0; this.pound(p.x, p.y, false); p.slamT = this.t; if (this.p.length > 1) this.tell(p.id, "slam", -1, p.x, p.y); } else if (wasAir && vy0 < -7) this.say("land", p.x, p.y, p.id, -vy0); p.vy = 0; p.glide = false; }
    }
    if (p.lift >= 0 && (this.lv.lifts[p.lift].path || this.lv.lifts[p.lift].hang)) p.rode = ride;
    // One screen for everybody: you cannot run off and leave the others behind; whoever drops too far below all of them floats back up.
    if (this.tether && pal && !p.up) {
      const up = this.p.filter((q) => q !== p && !down(q)), dir = Math.sign(p.vx), far = dir > 0 ? Math.min(...up.map((q) => q.x)) : Math.max(...up.map((q) => q.x)), d = p.x - far;
      if (Math.abs(d) > this.tether && dir === Math.sign(d)) { p.x = far + dir * Math.max(this.tether, Math.abs(d) - Math.abs(p.vx) * dt); p.vx = 0; }
      if (!p.ground && up.every((q) => q.y - p.y > this.tether * 0.85 && (q.ground || q.swim || q.up))) { p.drift = true; p.vx = 0; p.vy = 6; if (p.carry) this.letGo(p, false); this.say("puff", p.x, p.y + 0.5, p.id); return; }
    }
    if (p.y < this.deep) return this.knock(p);
    for (const h of this.lv.hots ?? []) if (p.x > h.x && p.x < h.x + h.w && p.y > h.y - 4) { const top = hotAt(h, this.t); if (p.y < top - 0.25 && !(h.sea && top < h.y + 0.05 && p.ground)) { this.say("burn", p.x, top, p.id); return this.knock(p); } }
    this.touch(p);
  }
  private hit(tx: number, ty: number, p?: Player) { const c = this.tile(tx, ty); if (p && c in POT) { const d = tx + 0.5 - p.x; this.mark(`v${tx},${ty},${Math.abs(d) < 0.08 ? p.face : d > 0 ? 1 : -1},${p.y > ty ? 1 : 0},${Math.round(this.t * 100)}`); } if (isPot(c) || c === "x") this.mark(`p${tx},${ty}`); }
  /** Move everything that came out of a pot up to now. Each phone works it out for itself from the same word; who picks it up is decided by who touches it. */
  private roll() {
    for (const [id, o] of Array.from(this.rolling)) {
      const kind = this.items.get(id); if (!kind) continue; const r = ROLL[kind]; let n = 0;
      while (o.at < this.t && n++ < 9000) {
        o.at += STEP; const ox = o.x, feet = o.y; o.x += o.vx * STEP; const s = Math.sign(o.vx), ex = Math.floor(o.x + s * 0.34), slope = !!this.surf(o.x, o.y); if (this.solid(ex, Math.floor(o.y + (slope ? 0.75 : 0.12))) || this.solid(ex, Math.floor(o.y + 0.7))) { o.x = ox; o.vx = -o.vx; }
        o.vy = Math.max(r.g < 20 ? -2.4 : -17, o.vy - r.g * STEP); o.y += o.vy * STEP; o.ground = false; const a = Math.floor(o.x - 0.28), b = Math.floor(o.x + 0.28);
        if (o.vy > 0) { const ty = Math.floor(o.y + 0.8); if (this.solid(a, ty) || this.solid(b, ty)) { o.y = ty - 0.801; o.vy = 0; } }
        else { const ty = Math.floor(o.y), h = this.surf(o.x, feet); let on = -99; if (h && o.y <= h.h + 0.12 && feet > h.h - 0.7) on = h.h; else for (const tx of [a, b]) { const c = this.tile(tx, ty); if (SOLID.has(c) || (c === "=" && feet >= ty + 0.98)) on = ty + 1; } if (on > -99) { o.y = on; o.vy = r.hop; o.ground = !r.hop; } }
        if (o.y < -4) { this.items.delete(id); this.rolling.delete(id); break; }
      }
    }
  }

  private take(p: Player, id: string) { const it = this.items.get(id); if (!it || this.t <= 0 || this.marks.has(`${id},${p.id}`)) return; this.mark(`${id},${p.id}`); if (it === "clover") this.life(p); else if (p.hearts < 2) { this.grow(p); if (it !== "heart") { p.power = it; this.say("power", p.x, p.y + 1, p.id, undefined, it); } } else if (it === "heart") { this.mark(`m${++this.seq},5`); this.say("heart", p.x, p.y + 1, p.id); } else { p.power = it; this.say("power", p.x, p.y + 1, p.id, undefined, it); } }

  private touch(p: Player) {
    const x0 = Math.floor(p.x - REACH_W), x1 = Math.floor(p.x + REACH_W), y0 = Math.floor(p.y), T = tallOf(p), y1 = Math.floor(p.y + T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const c = this.tile(tx, ty); if (c === "d") this.mark(`d${tx},${ty}`, p.id);
      else if (c === "^" && p.power !== "pebble" && Math.abs(tx + 0.5 - p.x) < 0.62 && p.y < ty + 0.55) this.hurt(p, tx + 0.5 + (p.vx > 0 ? 0.2 : -0.2));
      else if (c === "S" && p.vy <= 0 && p.y < ty + 0.6 && Math.abs(tx + 0.5 - p.x) < 0.75) { p.vy = 27; p.slam = 0; p.ground = false; p.coyote = 0; p.held = true; this.say("spring", tx + 0.5, ty, p.id); }
      if (this.items.size) { const ids = THINGS.slice(0, this.share).map((n) => `${n}${tx},${ty}`); if (!ids.some((id) => this.rolling.has(id) || this.marks.has(`${id},${p.id}`))) { const id = ids.find((q) => this.items.has(q)); if (id) this.take(p, id); } }
    }
    for (const [id, o] of Array.from(this.rolling)) if (this.t - o.t0 > 0.32 && Math.abs(o.x - p.x) < 0.78 && o.y < p.y + T && o.y + 0.85 > p.y) this.take(p, id);
    this.lv.seeds.forEach((s, i) => { if (!(this.seeds & (1 << i)) && Math.abs(s.x + 0.5 - p.x) < 0.85 && s.y + 0.5 > p.y - 0.3 && s.y + 0.5 < p.y + T + 0.4) this.mark("s" + i); });
    this.lv.lamps.forEach((l, i) => { if (Math.abs(l.x - p.x) < 0.9 && p.y >= l.y - 0.5 && p.y < l.y + 4 && !this.marks.has("l" + i)) { if (this.mark("l" + i) && p.hearts < 2) this.grow(p); } });
    this.lv.rushes.forEach((r, i) => { const s = this.rush[i]; if (s.done) return; if (this.live(i)) r.drops.forEach((d, j) => { if (!s.got.has(j) && Math.abs(d.x + 0.5 - p.x) < 0.8 && d.y + 0.5 > p.y - 0.3 && d.y + 0.5 < p.y + T + 0.3) this.mark(`e${i},${j},${s.n}`, p.id); }); else if (Math.abs(r.x + 0.5 - p.x) < 0.8 && p.y < r.y + 1.6 && p.y > r.y - 1) this.mark(`c${i},${s.n + 1},${Math.round(this.t * 100)}`); });
    if (this.here.length > 1) this.lv.duets?.forEach((d, i) => { const o = this.duet[i], u = this.t - o.t0; if (o.t0 < 0) { const k = this.onPad(d, p); if (k >= 0) for (const q of this.p) if (q.id > p.id && !down(q) && this.onPad(d, q) === 1 - k) { this.mark(`a${i},0,${Math.round(this.t * 100)}`); break; } } else if (u < RAIN_SECS) for (let j = 0; j < RAIN; j++) if (!o.got.has(j)) { const q = rainAt(d, j, u); if (q && Math.abs(q.x - p.x) < 0.75 && q.y + 0.8 > p.y && q.y < p.y + T) this.mark(`u${i},${j},${p.id}`, p.id); } });
    for (let i = 0; i < (this.lv.plates?.length ?? 0); i++) { const q = this.lv.plates![i]; if (Math.abs(q.x + 0.5 - p.x) < 0.85 && p.y < q.y + 0.35 && p.y > q.y - 0.2 && this.plate(i) < this.lv.plates![i].secs - 1) this.mark(`t${i},${Math.round(this.t * 100)}`); }
    for (let i = 0; i < (this.lv.tides?.length ?? 0); i++) { const d = this.lv.tides![i], y = this.tide(i); if (y === -99) { const b = d.on; if (this.t - this.tides[i].t0 > d.secs + 3.5 && p.x > b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h) this.mark(`h${i},${this.tides[i].n + 1},${Math.round(this.t * 100)}`); } else if (p.x > d.x && p.x < d.x + d.w && p.y < y - 0.1 && p.y > d.y - 1) { this.say("burn", p.x, y, p.id); this.hurt(p, p.x); if (!p.out) { p.vy = 19; p.ground = false; p.lift = -1; } return; } }
    for (const j of this.lv.jets ?? []) if (j.kind === "burn" && p.x > j.x - 0.15 && p.x < j.x + j.w + 0.15 && p.y < j.y + j.h && p.y + T > j.y && jetOn(j, this.t) > 0.5) this.hurt(p, j.x + j.w / 2);
    for (const q of this.lv.swings ?? []) if (Math.abs(q.x - p.x) < q.len + 2) { const o = swingAt(q, this.t); if (Math.abs(o.x - p.x) < 0.8 && o.y + 0.5 > p.y && o.y - 0.5 < p.y + T) this.hurt(p, o.x); }
    for (const b of this.lv.bumps ?? []) { const dx = p.x - b.x, dy = p.y + 0.5 - b.y, d = Math.hypot(dx, dy); if (d > b.r + 0.42 || p.up) continue; const nx = d > 0.05 ? dx / d : 0, ny = d > 0.05 ? dy / d : 1; p.vx = nx * 12; p.vy = ny > 0.25 ? (p.held ? 21 : 16) : ny > -0.5 ? 9 : -6; p.ground = false; p.slam = 0; p.lift = -1; p.coyote = 0; p.duck = false; if (Math.abs(nx) > 0.5) p.lock = 0.14; this.say("bounce", b.x + nx * b.r, b.y + ny * b.r, p.id); }
    for (const s of this.lv.stamps ?? []) if (p.x > s.x - 0.25 && p.x < s.x + s.w + 0.25) { const o = stampAt(s, this.t); if (p.y < o.y + s.h && p.y + T > o.y) { if (p.vy <= 0 && p.y > o.y + s.h - 0.7) { p.vy = p.held ? 20 : 13; p.slam = 0; this.say("bounce", p.x, p.y, p.id); } else this.hurt(p, s.x + s.w / 2); } }
    for (let i = 0; i < (this.lv.rollers?.length ?? 0); i++) { const d = this.lv.rollers![i], o = this.roller(i), b = d.on; if (!o) { if (p.x > b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h) this.mark(`w${i},${this.rolls[i].n + 1},${Math.round(this.t * 100)}`); } else if (!o.hide && Math.abs(o.x - p.x) < d.r * 0.86 && p.y < o.y + d.r * 1.9 && p.y + T > o.y) return this.knock(p); }
    (this.lv.pulls ?? []).forEach((q, i) => { if ((q.how === "touch" || (q.look === "plug" && p.swim)) && this.pullAt[i] < 0 && p.x > q.x - 0.4 && p.x < q.x + q.w + 0.4 && p.y > q.y - 0.5 && p.y < q.y + 1.8) this.mark(`n${i},3,${Math.round(this.t * 100)}`); });
    for (let i = 0; i < (this.lv.chases?.length ?? 0); i++) { const d = this.lv.chases![i], o = this.run_(i), b = d.on; if (!o) { if (this.t - this.runs[i].t0 > (d.to - d.x) / d.speed + 9 && p.x > b.x && p.x < b.x + b.w && p.y >= b.y && p.y < b.y + b.h) this.mark(`y${i}@${this.runs[i].n + 1}@${this.t.toFixed(2)}`); } else if (o.go && p.x < o.x - 0.4 && p.x > d.x - 8) return this.knock(p); }
    const S = this.lv.sly; if (S && !this.won && !p.rang && Math.abs(S.x - p.x) < 1.1 && p.y < S.y + 6 && p.y > S.y - 1) this.mark(`g${p.id},3,1`, p.id);
    const g = this.lv.goal; if (!this.won && !p.rang && Math.abs(g.x - p.x) < 1.1 && p.y < g.y + (g.tall ? BELL_TOP + 5 : 6) && p.y > g.y - 1) this.mark(`g${p.id},${p.y - g.y > (g.tall ? BELL_TOP : 3) ? 3 : p.y - g.y > (g.tall ? BELL_MID : 1.4) ? 2 : 1}`, p.id);
    // Your friend's head is a springboard.
    if (this.scene < 0) for (const q of this.p) if (q !== p && !down(q) && !p.up && !p.carry && !q.up && Math.abs(q.x - p.x) < 0.7 && p.vy < 0 && p.y > q.y + 0.65 && p.y < q.y + tallOf(q) + 0.15 && p.slam === 0) { p.vy = p.held ? 21 : 13; p.y = q.y + tallOf(q) + 0.16; this.say("friend", p.x, p.y, p.id); this.tell(p.id, "head", q.id); }
    if (!down(p)) for (const q of this.p) if (q !== p && this.popping(p, q)) { q.puffT = 0; this.tell(p.id, "pop", q.id); }
    for (let i = 0; i < this.lv.foes.length; i++) {
      const f = this.lv.foes[i]; if (p.x < f.a - 14 || p.x > f.b + 14 || this.deadAt.has(i)) continue;
      if (f.kind === "toad") { const m = mudAt(f, this.t); if (m && Math.abs(m.x - p.x) < 0.5 && m.y > p.y - 0.15 && m.y < p.y + T + 0.1) this.hurt(p, m.x); }
      const q = this.foe(i); if (SEES.has(f.kind) && !f.ys && f.b - f.a > 1.5 && p.ground && !p.duck && p.inv <= 0 && Math.abs(p.y - q.y) < 1.2 && Math.abs(p.x - q.x) < 5 && Math.abs(p.x - q.x) > 1.6 && this.t - (this.spots.get(i)?.t0 ?? -99) > SPOT_ALL + 2.5) this.mark(`o${i}@${this.t.toFixed(2)}@${q.x.toFixed(2)}@${q.y.toFixed(2)}@${p.x > q.x ? 1 : -1}`); if (q.hide || Math.abs(q.x - p.x) > 0.72 || p.y > q.y + 0.85 || p.y + T < q.y + 0.1) continue;
      if (p.slide && Math.abs(p.vx) > 4) { this.mark("f" + i); if (++p.hops === HOPS_A_LIFE) this.life(p); continue; }
      if ((q as { dry?: boolean }).dry && !p.swim) { if (p.slam < 0 || (p.vy < 1 && !p.ground && p.y > q.y + 0.22)) { this.mark("f" + i); p.vy = p.held ? 17.5 : 11; } else this.hurt(p, q.x); continue; }
      if (f.kind === "jelly" || (f.kind === "fin" && p.swim)) { if (f.kind === "fin" && p.vy < -5 && p.y > q.y + 0.1) { this.mark("f" + i); p.vy = 5; } else this.hurt(p, q.x); continue; }
      const spiky = PRICKLY(f, this.t); if (f.kind === "spud" && p.power === "pebble") continue;
      if (p.slam < 0 && (!spiky || (f.kind === "burr" && p.power === "pebble"))) { this.mark("f" + i); continue; }
      if (spiky && p.whirl && p.vy < 1 && !p.ground && p.y > q.y + 0.2) { p.vy = p.held ? 17.5 : 12; this.say("bounce", p.x, p.y, p.id); continue; }
      if (!spiky && p.vy < 1 && !p.ground && p.y > q.y + 0.22) { this.mark("f" + i); p.vy = p.held ? 17.5 : 11; p.hopped = false; if (++p.hops === HOPS_A_LIFE) this.life(p); } else if (f.kind === "burr" && p.power === "pebble") continue; else this.hurt(p, q.x);
    }
    if (this.boss && this.lv.boss!.kind === "magpie") { const A = this.lv.boss!, b = this.boss, u = pilferButton(A, b, this.t);
      if (u && u.up > 0.7 && Math.abs(u.x - p.x) < 1.15 && p.vy < 0 && !p.ground && p.y < u.y + 0.8) { p.vy = 20; p.slam = 0; p.held = true; this.say("spring", u.x, u.y, p.id); this.hitBoss((A.a + A.b) / 2 + (partOf(b.hp - 1) === 3 ? p.x - (A.a + A.b) / 2 : 0)); } }
    if (this.boss && this.boss.hp > 0) {
      const q = bossAt(this.lv, this.boss, this.t); if (Math.abs(q.x - p.x) < BOSS_W * 0.8 && p.y < q.y + BOSS_H && p.y + T > q.y) {
        const any = anytime(this.lv), head = !p.ground && (any ? p.vy < 2 && p.y > q.y + BOSS_H * 0.42 : p.vy < 0 && p.y > q.y + BOSS_H * 0.5); if (any && p.ground && p.y > q.y + BOSS_H * 0.6) { /* he goes by under the ledge you stand on */ } else if (head && !p.swim) { // You are always thrown off to the side, so nobody can keep bouncing on a head (Mikey, 28 Dec 2026). The two of the castles are hurt by every jump on the head but for the moment they are still tumbling from the last one.
          const A = this.lv.boss!, mid = (A.a + A.b) / 2, s = any /* he tumbles to the near end, you to the middle */ || Math.min(q.x - A.a, A.b - q.x) < 5 ? (q.x < mid ? 1 : -1) : p.x < q.x ? -1 : 1; const hit = this.soft; p.vy = hit ? 15 : 12; p.vx = s * 8.5; p.lock = 0.35; p.ground = false; p.whirl = p.whirl && !hit; if (p.slam < 0) p.slam = 0;
          if (hit) { p.inv = Math.max(p.inv, 0.9); this.hitBoss(q.x); } else this.say("bounce", p.x, p.y, p.id); } else if (q.mode !== "spin" && q.mode !== "dazed") this.hurt(p, q.x);
      }
      for (const o of bossShots(this.lv, this.boss, this.t)) if (Math.abs(o.x - p.x) < (o.k === 1 ? 0.72 : 0.66) && o.y + (o.k === 2 ? 0.2 : 0.35) > p.y && o.y - 0.35 < p.y + T) { if (o.k === 1 && p.vy < 1 && !p.ground && p.y > o.y - 0.15) { p.vy = p.held ? 17.5 : 12; this.say("bounce", p.x, p.y, p.id); } else this.hurt(p, o.x); }
    }
  }
}
