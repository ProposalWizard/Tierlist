/**
 * lib/mb/duo.ts — two phones in one level (Leo, 25 Dec 2026).
 *
 * A room is a five-letter code over a live channel (lib/gaffers/net/wire.ts);
 * nothing is stored. Ten times a second each phone says where its own player
 * is, plus any marks (sim.ts) the other has not confirmed yet, so a lost
 * message mends itself. If a phone was refreshed, the other hands it the level
 * as it stands. No clocks in here: `now` is passed in (tests/mb/duo.mts).
 */
import type { Wire, WireState } from "../gaffers/net/room";
import { LEVELS } from "./levels"; import { tidyCast, tidyChar, type Char } from "./save";
import { join, later, newTrip, tidyMoves, tidyTrip, type Game, type Trip } from "./map";
import { LIVES, POWERS, tallOf, World, type Player, type Power } from "./sim";

export const VERSION = 13;
const BEAT = 100, HELLO = 1000, LOST = 9000, AWAY = 3500; /** how long nobody waits for a phone that will not finish loading */ const SLOW = 15000;
/** After a stop both count down this long, so nobody is caught out. */ export const COUNT = 1800;
/** The game stands still for both: [how often this changed in this place, on, who (0 Mo, 1 Barry), 1 = their phone went to another screen]. */
export type Hold = [number, number, number, number];
interface State { x: number; y: number; a: number; b: number; f: number; h: number; p: Power; n: number; l: number; c: number; g: number }
type Msg = { k: "hi"; f: string; to: string; v: number; name: string; open: number; q: number; on: number; l: number; c: number; /** ready to set off */ rdy: number; /** on the world map */ map: number; /** one picture for both: [how often it was changed, on] */ one: [number, number]; hd: Hold; tr: Trip; gm: Game | null; /** who they play as, with everything they have */ ch: Char | null; /** everybody in this world, while choosing */ cs?: Char[] } | { k: "zero"; f: string; to: string } | { k: "go"; f: string; to: string; q: number; lv: number; all?: string[]; t?: number; n?: number; me?: State } | { k: "s"; f: string; to: string; q: number; t: number; s: State; i: number; m: string[]; g: number; z: number; hd: Hold; /** this place is loaded */ ld: number } | { k: "map"; f: string; to: string; q: number } | { k: "need"; f: string; to: string } | { k: "cl"; f: string; to: string; x: number; y: number; /** 0 on the floor, 1 in the air, 2 holding on */ s: number } | { /** walking about on the map: where, in which world, and the stop they are ready to go into (-1 = none) */ k: "mp"; f: string; to: string; x: number; z: number; w: number; r: number; /** what they are wearing: map.ts formNo */ o: number } | { k: "full"; f: string; to: string } | { k: "bye"; f: string; to: string } | { k: "v"; f: string; to: string; d: unknown };
export interface Pal { id: string; name: string; open: number; same: boolean; mutual: boolean; heard: number; lives: number; conts: number; ready: boolean; map: boolean; char: Char | null }
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v), r2 = (v: number) => Math.round(v * 100) / 100;

const pack = (p: Player): State => ({ x: r2(p.x), y: r2(p.y), a: r2(p.vx), b: r2(p.vy), f: (p.ground ? 1 : 0) | (p.face > 0 ? 2 : 0) | (p.glide ? 4 : 0) | (p.drift ? 8 : 0) | (p.out > 0 ? 16 : 0) | (p.slam !== 0 ? 32 : 0) | (p.wall > 0 ? 64 : p.wall < 0 ? 128 : 0) | (p.inv > 0 ? 256 : 0) | (p.gone ? 512 : 0) | (p.duck ? 1024 : 0) | (p.carry ? 2048 : 0) | (p.up ? 4096 : 0) | (p.twirl > 0 ? 8192 : 0) | (p.dizzy > 0 ? 16384 : 0) | (p.slide ? 32768 : 0), h: p.hearts, p: p.power, n: p.throws, l: p.lives, c: p.conts, g: p.got });

const tidyGame = (g: unknown): Game | null => { const q = g as Game; return q && (q.kind === "gift" || q.kind === "pairs") && num(q.seed) && Array.isArray(q.moves) ? { kind: q.kind, seed: q.seed, moves: tidyMoves(q.moves.slice(0, 60).filter((m) => num(m) && Number.isInteger(m) && m >= 0 && m < 99999)) } : null; };
export class Duo {
  pal: Pal | null = null; state: WireState = "joining"; full = false; /** which match of this room, 0 = none yet */ q = 0; lv = -1; w: World | null = null; private out: string[] = []; private acked = 0; private got = 0; private lastHi = -1e9; private lastBeat = -1e9; private fullAt = 0; private closed = false; private tgt: { s: State; at: number } | null = null; private hostT: { t: number; at: number } | null = null; rate = 1; private lastGo = -1e9; private lastNeed = -1e9;
  /** our own lives and continues, carried from place to place */ tally: { lives: number; conts: number; bank: number; h: number; p: Power } = { lives: LIVES, conts: 0, bank: 0, h: 1, p: "" }; /** the world the two of you share */ trip: Trip = newTrip(); /** the hut game going on now */ game: Game | null = null; ready = false; onMap = false; /** one picture for both */ one: [number, number] = [0, 0]; onTrip: (t: Trip) => void = () => {}; private trs = ""; /** the friend started the count again */ onZero: () => void = () => {};
  /** the voice call sets itself up over the same line (voice.ts) */ onVoice: (d: unknown) => void = () => {}; voice(d: unknown) { if (this.pal) this.post({ k: "v", f: this.id, to: this.pal.id, d }); }
  /** where the friend is on the gate */ onClimb: (x: number, y: number, s: number) => void = () => {}; climb(x: number, y: number, s: number) { if (this.pal?.mutual) this.post({ k: "cl", f: this.id, to: this.pal.id, x: r2(x), y: r2(y), s }); }
  /** where the friend is on the map */ onRoam: (x: number, z: number, w: number, r: number, o: number) => void = () => {}; roam(x: number, z: number, w: number, r: number, o: number) { if (this.pal?.mutual) this.post({ k: "mp", f: this.id, to: this.pal.id, x: r2(x), z: r2(z), w, r, o }); }
  /** The two of you are locked together: a level only runs while both can play it. */
  hold: Hold = [0, 0, 0, 0]; loaded = false; private palLoaded = false; private began = 0; private stopAt = -1e9; /** chose to play on after the friend dropped out */ alone = false;
  pause(on: boolean, why = 0) { if (!this.w || this.w.won || !!this.hold[1] === on) return; this.stopAt = this.clock(); this.hold = [this.hold[0] + 1, on ? 1 : 0, this.me, why]; this.lastBeat = -1e9; this.hi(true); this.onChange(); }
  /** Play on although the friend is gone, also when the last thing they did was stop the game. */
  playOn() { this.pause(false); this.alone = true; this.onChange(); }
  private heardHold(h: unknown) { if (!Array.isArray(h) || h.length !== 4 || !h.every(num)) return; const m = this.hold; if (h[0] < m[0] || (h[0] === m[0] && h[1] <= m[1]) || h[0] > 1e6) return; if (m[1]) this.stopAt = this.clock(); /* both pressed at once: stopping wins */ this.hold = [h[0], h[1] ? 1 : 0, h[2] ? 1 : 0, h[3] ? 1 : 0]; this.onChange(); }
  /** The friend cannot be heard, and we have not said we play on. */
  get lost() { return !!this.w && !this.w.won && !this.alone && (!this.pal || this.quiet() * 1000 > AWAY); }
  /** One of the two phones is still getting the place ready. */
  get loading() { return !!this.w && !this.w.won && !this.alone && (!this.loaded || !this.palLoaded) && this.clock() - this.began < SLOW; }
  private get stopped() { return !!this.w && !this.w.won && (!!this.hold[1] || this.lost || this.loading); }
  /** Milliseconds left of the count before both move again. */
  get count() { return this.w && !this.w.won && this.w.t > 1 && !this.stopped ? Math.max(0, COUNT - (this.clock() - this.stopAt)) : 0; }
  get frozen() { return this.stopped || this.count > 0; }
  /** who we play as here */ char: Char | null = null; /** everybody in this world */ cast: () => Char[] = () => []; /** the friend told us about these */ onCast: (l: Char[]) => void = () => {}; private seenCast = ""; /** they said who is in this world, so it is known who can be chosen */ told = false;
  setChar(c: Char | null) { this.char = c; if (c) this.tally = { ...c.t }; this.hi(true); }
  onChange: () => void = () => {}; /** a level began (or the map: null) */ onLevel: (w: World | null, lv: number) => void = () => {};
  constructor(readonly code: string, readonly id: string, private wire: Wire, public name: string, public open: number, private clock: () => number = () => performance.now()) { wire.onMessage = (m) => { if (!this.closed) this.hear(m as Msg); }; wire.onState = (s) => { if (this.closed || s === this.state) return; this.state = s; if (s === "on") this.hi(true); this.onChange(); }; }
  /** 0 = Mo, 1 = Barry. The lower id is Mo on both phones. */
  get me(): 0 | 1 { return this.pal && this.id > this.pal.id ? 1 : 0; }
  get unlocked() { return Math.max(this.open, this.pal?.open ?? 0); }
  quiet() { return this.pal ? (this.clock() - this.pal.heard) / 1000 : 0; }
  private post(m: Msg) { if (this.state === "on" && !this.closed) this.wire.send(m); }
  private hi(soon = false) { const n = this.clock(); if (soon && n - this.lastHi < 120) return; this.lastHi = n; this.post({ k: "hi", f: this.id, to: this.pal?.id ?? "", v: VERSION, name: this.name, open: this.open, q: this.q, on: this.lv, l: this.tally.lives, c: this.tally.conts, rdy: this.ready ? 1 : 0, map: this.onMap ? 1 : 0, one: this.one, hd: this.hold, tr: this.trip, gm: this.game, ch: this.char, ...((this.onMap || this.w) && this.pal?.char ? {} : { cs: this.cast() }) }); }
  set(o: { name?: string; open?: number }) { if (o.name !== undefined) this.name = o.name; if (o.open !== undefined) this.open = o.open; this.hi(true); }
  /** Something on the map moved on: tell the friend now. */
  setTrip(t: Trip) { this.trip = t; this.trs = JSON.stringify(t); this.hi(true); }
  private past = new Set<number>(); setGame(g: Game | null) { if (!g && this.game) this.past.add(this.game.seed); this.game = g; this.hi(true); }
  setReady(on: boolean) { this.ready = on; this.hi(true); this.onChange(); }
  setMap(on: boolean) { if (this.onMap === on) return; this.onMap = on; this.hi(true); }
  setOne(on: boolean) { this.one = [this.one[0] + 1, on ? 1 : 0]; this.hi(true); this.onChange(); }
  wake() { this.wire.wake(); this.hi(true); }
  leave() { if (this.closed) return; if (this.pal) this.post({ k: "bye", f: this.id, to: this.pal.id }); this.closed = true; this.wire.close(); }

  /** Both counts back to five lives and no continues. */
  zero() { if (this.pal) this.post({ k: "zero", f: this.id, to: this.pal.id }); this.hi(true); }
  /** Start a level for both. */
  play(lv: number) { const p = this.pal; if (!p || !p.mutual || !p.same || !LEVELS[lv]) return; this.begin(this.q + 1, lv); this.go(); }
  toMap() { if (!this.pal) return; this.q++; this.lv = -1; this.w = null; this.post({ k: "map", f: this.id, to: this.pal.id, q: this.q }); this.onLevel(null, -1); }
  private go(all = false) { const p = this.pal; if (!p) return; this.lastGo = this.clock(); if (this.lv < 0) return this.post({ k: "map", f: this.id, to: p.id, q: this.q }); if (all && this.w) this.got = 0; this.post({ k: "go", f: this.id, to: p.id, q: this.q, lv: this.lv, ...(all && this.w ? { all: this.w.all(), t: r2(this.w.t), n: this.out.length, me: pack(this.w.p[this.me]) } : {}) }); if (all) this.acked = this.out.length; }
  private begin(q: number, lv: number, m?: Extract<Msg, { k: "go" }>) {
    this.q = q; this.lv = lv; this.out = []; this.acked = 0; this.got = 0; this.tgt = null; this.hostT = null; this.rate = 1; this.hold = [0, 0, 0, 0]; this.loaded = this.palLoaded = this.alone = false; this.began = this.clock(); this.stopAt = -1e9; const w = new World(LEVELS[lv], [this.me], 2); w.seq = Math.floor(Math.random() * 9e6) * 100; this.w = w; const own = w.p[this.me]; own.lives = this.tally.lives; own.conts = this.tally.conts; w.bank = this.tally.bank; if (!m?.all || own.lives) { own.hearts = this.tally.h; own.power = this.tally.p; } if (!own.lives) { if (m?.all) own.gone = true; else own.lives = LIVES; } if (this.pal) { w.p[1 - this.me].lives = this.pal.lives || LIVES; w.p[1 - this.me].conts = this.pal.conts; }
    if (m?.all) { w.t = num(m.t) ? m.t : 0; w.replay = true; for (const a of m.all) if (typeof a === "string") w.mark(a); w.replay = false; this.got = m.n ?? 0; w.takeNews(); w.takeFx(); const s = m.me, p = w.p[this.me]; if (!p.gone && s && num(s.x) && num(s.y)) { p.x = s.x; p.y = s.y + 4; p.drift = true; p.inv = 2; } } this.onLevel(w, lv);
  }
  /** Every frame, before the world runs. */
  tick(dt: number, hidden = false) {
    if (this.closed) return; const n = this.clock(), p = this.pal; if (n - this.lastHi >= (this.onMap || !this.w ? 420 : HELLO)) this.hi(); if (this.full && n - this.fullAt > 3500) { this.full = false; this.onChange(); }
    if (p && n - p.heard > LOST && !this.w) { this.pal = null; this.onChange(); } const w = this.w; if (this.stopped) { this.stopAt = n; this.hostT = null; this.rate = 1; } if (!w || !p) return;
    const q = w.p[1 - this.me]; q.away = n - p.heard > AWAY; const news = w.takeNews(); if (news.length) { this.out.push(...news); this.lastBeat = -1e9; }
    if (n - this.lastBeat >= BEAT - 4) { this.lastBeat = n; this.post({ k: "s", f: this.id, to: p.id, q: this.q, t: r2(w.t), s: pack(w.p[this.me]), i: this.acked, m: this.out.slice(this.acked, this.acked + 40), g: this.got, z: hidden ? 1 : 0, hd: this.hold, ld: this.loaded ? 1 : 0 }); }
    const g = this.tgt; if (g) { const age = this.frozen ? 0 : Math.min(0.22, (n - g.at) / 1000 + 0.03), s = g.s, x = s.x + s.a * age, y = s.y + (s.f & 1 ? 0 : s.b * age - ((s.f & 8 || s.f & 4 || q.swim ? 0 : 27) * age * age)), k = Math.abs(x - q.x) + Math.abs(y - q.y) > 5 ? 1 : 1 - Math.exp(-16 * dt); q.x += (x - q.x) * k; q.y += (y - q.y) * k; const o = w.p[this.me]; if (o.carry && q.up) { q.x = o.x; q.y = o.y + tallOf(o) + 0.02; } }
    if (this.hostT && !this.frozen) { const d = this.hostT.t + (n - this.hostT.at) / 1000 + 0.05 - w.t; if (d > 0.7) { w.t += d; this.rate = 1; } /* whoever is behind jumps ahead; nobody is taken back */ else if (d < -0.7 || this.me === 0) this.rate = 1; else this.rate = 1 + Math.max(-0.06, Math.min(0.06, d * 0.6)); }
  }
  private hear(m: Msg) {
    if (!m || typeof m !== "object" || typeof m.f !== "string" || m.f === this.id || m.f.length > 40) return; const n = this.clock();
    if (m.k === "hi") {
      if (this.pal && this.pal.id !== m.f) { if (n - this.pal.heard < LOST) return this.post({ k: "full", f: this.id, to: m.f }); this.pal = null; } if (m.to && m.to !== this.id) return; const was = this.pal; if (!was) { this.alone = false; this.sideFix(m.f); }
      this.pal = { id: m.f, name: String(m.name ?? "").replace(/[<>\u0000-\u001f]/g, "").slice(0, 14) || "Friend", open: num(m.open) ? Math.max(0, Math.min(LEVELS.length - 1, m.open)) : 0, same: m.v === VERSION, mutual: m.to === this.id, heard: n, lives: num(m.l) ? Math.max(0, Math.min(99, m.l)) : LIVES, conts: num(m.c) ? Math.max(0, Math.min(9999, m.c)) : 0, ready: m.rdy === 1, map: m.map === 1, char: tidyChar(m.ch) }; this.full = false;
      if (this.pal.mutual && this.pal.same) { if (Array.isArray(m.cs) && !this.told) { this.told = true; queueMicrotask(() => this.onChange()); } const l = [...tidyCast(m.cs), ...(this.pal.char ? [this.pal.char] : [])], k = JSON.stringify(l); if (l.length && k !== this.seenCast) { this.seenCast = k; this.onCast(l); } }
      if (this.pal.mutual && this.pal.same && this.w && m.q === this.q) this.heardHold(m.hd); if (this.pal.mutual && this.pal.same) { let ch = false; if (m.tr) { const t = join(this.trip, tidyTrip(m.tr)), k = JSON.stringify(t); if (k !== this.trs) { this.trs = k; this.trip = t; this.onTrip(t); ch = true; } } let g = tidyGame(m.gm); if (g && this.past.has(g.seed)) g = null; const z = g && this.game && g.seed !== this.game.seed ? (this.me === 1 ? g : this.game) : later(this.game, g); if (JSON.stringify(z) !== JSON.stringify(this.game)) { this.game = z; ch = true; } if (Array.isArray(m.one) && num(m.one[0]) && (m.one[0] > this.one[0] || (m.one[0] === this.one[0] && this.me === 1 && m.one[1] !== this.one[1]))) { this.one = [m.one[0], m.one[1] ? 1 : 0]; ch = true; } if (ch || was?.ready !== this.pal.ready || was?.map !== this.pal.map) this.onChange(); }
      const sat = !!this.pal.char || !this.char; /* they choose who they are first, then the level they missed is handed over */ if (!was || !this.pal.mutual || !sat) this.hi(true); if (sat && this.pal.mutual && m.q === this.q && m.on !== this.lv && this.id < m.f && n - this.lastGo > 500) this.go(); // both picked at once: the lower id's pick stands
      else if (sat && this.pal.mutual && this.pal.same && num(m.q) && m.q < this.q && n - this.lastGo > 500) this.go(m.q === 0 || this.lv < 0 || (this.w?.t ?? 0) > 2); if (!was || was.name !== this.pal.name || was.open !== this.pal.open || was.conts !== this.pal.conts || was.lives !== this.pal.lives || was.mutual !== this.pal.mutual || was.char?.id !== this.pal.char?.id) this.onChange(); return;
    }
    if (m.to !== this.id) return; if (m.k === "full") { if (!this.pal) { this.full = true; this.fullAt = n; this.onChange(); } return; } const p = this.pal; if (!p || p.id !== m.f) return; if (n - p.heard > AWAY) this.alone = false; p.heard = n;
    if (m.k === "bye") { this.pal = null; if (this.w) this.w.p[1 - this.me].away = true; this.onChange(); return; }
    if (m.k === "zero") { this.onZero(); return; }
    if (m.k === "v") { this.onVoice(m.d); return; }
    if (m.k === "cl") { if (num(m.x) && num(m.y)) this.onClimb(Math.max(-12, Math.min(12, m.x)), Math.max(-2, Math.min(12, m.y)), m.s === 2 ? 2 : m.s === 1 ? 1 : 0); return; }
    if (m.k === "mp") { if (num(m.x) && num(m.z) && num(m.r) && (m.w === 0 || m.w === 1)) this.onRoam(Math.max(-99, Math.min(199, m.x)), Math.max(-99, Math.min(99, m.z)), m.w, Math.max(-1, Math.min(40, Math.round(m.r))), num(m.o) ? Math.max(0, Math.min(POWERS.length + 1, Math.round(m.o))) : 0); return; }
    if (m.k === "need") return this.go(true);
    if ((m.k === "go" || m.k === "map") && p.char && !this.char) return; /* nobody goes in before they have chosen who they are: it is sent again the moment they have */
    if (m.k === "go") { if (!num(m.q) || !LEVELS[m.lv]) return; if (m.q > this.q || (m.q === this.q && m.lv !== this.lv && m.f < this.id)) { if (m.all && m.q !== this.q) { this.begin(m.q, m.lv, m); } else this.begin(m.q, m.lv); } return; }
    if (m.k === "map") { if (num(m.q) && m.q > this.q) { this.q = m.q; this.lv = -1; this.w = null; this.onLevel(null, -1); } return; }
    if (m.k !== "s" || !num(m.q)) return; const w = this.w; if (m.q > this.q) { if (n - this.lastNeed > 600) { this.lastNeed = n; this.post({ k: "need", f: this.id, to: p.id }); } return; } if (!w || m.q !== this.q) return; this.palLoaded = m.ld === 1; this.heardHold(m.hd);
    if (num(m.g)) this.acked = Math.max(0, Math.min(m.g, this.out.length)); // go back if he has less than we thought: words can repeat, but must never be skipped
    if (Array.isArray(m.m) && num(m.i) && m.i <= this.got) { const keep = w.takeNews(); for (const a of m.m.slice(this.got - m.i)) { this.got++; if (typeof a === "string" && a.length < 40) w.mark(a, 1 - this.me); } w.takeNews(); w.news = keep; }
    const s = m.s; if (!s || !num(s.x) || !num(s.y) || !num(s.a) || !num(s.b) || !num(s.f)) return; const q = w.p[1 - this.me], out = !!(s.f & 16); this.hostT = { t: m.t, at: n };
    if (out && !q.out) w.fx.push({ e: "out", x: q.x, y: q.y + 0.5, id: q.id }); if (!out && q.out) { q.x = s.x; q.y = s.y; } if (!(s.f & 1) && q.ground && s.b > 5) w.fx.push({ e: "jump", x: q.x, y: q.y, id: q.id }); if (s.h < q.hearts && !out) w.fx.push({ e: "hurt", x: q.x, y: q.y + 0.6, id: q.id });
    q.ground = !!(s.f & 1); q.face = s.f & 2 ? 1 : -1; q.glide = !!(s.f & 4); q.drift = !!(s.f & 8); q.out = out ? 1 : 0; q.slam = s.f & 32 ? -1 : 0; q.wall = s.f & 64 ? 1 : s.f & 128 ? -1 : 0; q.inv = s.f & 256 ? 1 : 0; const goneNow = !!(s.f & 512); if (goneNow && !q.gone) w.fx.push({ e: "gone", x: q.x, y: q.y, id: q.id }); q.gone = goneNow; q.duck = !!(s.f & 1024); q.carry = !!(s.f & 2048); q.up = !!(s.f & 4096); if (s.f & 8192) { if (q.twirl <= 0) q.twirl = 0.42; } else q.twirl = 0; q.dizzy = s.f & 16384 ? 0.2 : 0; q.slide = !!(s.f & 32768); if (num(s.l)) p.lives = q.lives = Math.max(0, Math.min(99, s.l)); if (num(s.c)) p.conts = q.conts = Math.max(0, Math.min(9999, s.c)); if (num(s.g)) q.got = s.g; q.vx = s.a; q.vy = s.b; if (num(s.h) && s.h > q.hearts) w.fx.push({ e: "grow", x: q.x, y: q.y + 0.8, id: q.id }); q.hearts = num(s.h) ? s.h : 1; q.power = POWERS.includes(s.p) ? s.p : "";
    if (num(s.n)) { if (s.n > q.throws && q.throws >= 0) { w.leaf(s.x, s.y, q.face, false, s.p === "chilli"); q.cool = 0.32; w.fx.push({ e: "throw", x: s.x, y: s.y, id: q.id }); } q.throws = s.n; } q.cool = Math.max(0, q.cool - 0.1); this.tgt = { s, at: n };
  }
  /** A different friend came in while a level was on: keep our own player ours. */
  private sideFix(other: string) { const side = this.id > other ? 1 : 0; if (this.w && this.w.mine[0] !== side) { const lv = this.lv; this.begin(this.q + 1, lv); } }
}
