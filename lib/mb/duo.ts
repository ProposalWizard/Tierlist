/**
 * lib/mb/duo.ts — up to four phones in one level (Leo, 25 Dec 2026; four of them: Mikey, 27 Dec 2026).
 *
 * A room is a five-letter code over a live channel (lib/gaffers/net/wire.ts);
 * nothing is stored. Many times a second each phone says where its own player
 * is, plus any marks (sim.ts) that somebody has not confirmed yet, so a lost
 * message mends itself. If a phone was refreshed or comes late, one of the
 * others hands it the level as it stands. That goes straight from phone to
 * phone where it can (direct.ts), and over the channel where it cannot.
 *
 * Who is who: everybody has a seat, 0 to 3, given out by whoever leads (the
 * lowest id; the one who made the world has an id that sorts first). A seat
 * stays with its phone, so a refresh or a friend leaving moves nobody.
 * No clocks in here: `now` is passed in (tests/mb/duo.mts, tests/mb/four.mts).
 */
import type { Wire, WireState } from "../gaffers/net/room";
import { LEVELS } from "./levels"; import { tidyCast, tidyChar, type Char } from "./save";
import { join, later, newTrip, tidyMoves, tidyTrip, type Game, type Trip } from "./map";
import { LIVES, POWERS, SEATS, tallOf, World, type Player, type Power, type Seat } from "./sim";

export const VERSION = 17;
const HELLO = 1000, /** phone to phone */ FAST = 50, /** over the channel, for 2, 3 and 4 of us: it carries about 100 messages a second for everybody together, and each one counts once for every phone */ BEAT = [100, 100, 100, 145, 240], LOST = 9000, AWAY = 3500; /** how long nobody waits for a phone that will not finish loading */ const SLOW = 15000;
/** After a stop both count down this long, so nobody is caught out. */ export const COUNT = 1800;
/** The game stands still for everybody: [how often this changed in this place, on, who (their seat), 1 = their phone went to another screen]. */
export type Hold = [number, number, number, number];
interface State { x: number; y: number; a: number; b: number; f: number; h: number; p: Power; n: number; l: number; c: number; g: number; /** who they carry, or who carries them; -1 = nobody */ o: number }
/** The seats: [how often they changed, the id in each]. */ type Table = [number, string[]]; /** How many of somebody's marks have come in: [which list, how many]. */ type Got = [number, number];
type Msg = { k: "hi"; f: string; to: string; v: number; /** everybody this phone hears */ hr: string[]; /** who has just said goodbye, for anybody who missed it */ gn: string[]; se: Table; name: string; open: number; q: number; on: number; l: number; c: number; /** ready to set off */ rdy: number; /** on the world map */ map: number; /** one picture for both: [how often it was changed, on] */ one: [number, number]; hd: Hold; tr: Trip; gm: Game | null; /** who they play as, with everything they have */ ch: Char | null; /** the last thing this phone took out of the team's bag: [how many so far, which] */ wr?: [number, number]; /** everybody in this world, while choosing */ cs?: Char[] } | { k: "zero"; f: string; to: string } | { k: "go"; f: string; to: string; q: number; lv: number; se: Table; /** things in a pot */ sh: number; all?: string[]; t?: number; n?: Got[]; me?: State } | { k: "s"; f: string; to: string; q: number; t: number; s: State; /** counts up, so an older one that arrives late is not believed */ b: number; /** which list of marks: a new one each time a level is joined */ e: number; i: number; m: string[]; g: Got[]; z: number; hd: Hold; /** seats we play on without, one bit each */ sk: number; /** this place is loaded */ ld: number } | { k: "map"; f: string; to: string; q: number } | { k: "need"; f: string; to: string } | { k: "cl"; f: string; to: string; x: number; y: number; /** 0 on the floor, 1 in the air, 2 holding on */ s: number } | { /** walking about on the map: where, in which world, and the stop they are ready to go into (-1 = none) */ k: "mp"; f: string; to: string; x: number; z: number; w: number; r: number; /** what they are wearing: map.ts formNo */ o: number } | { k: "full"; f: string; to: string } | { k: "bye"; f: string; to: string } | { k: "v" | "r"; f: string; to: string; d: unknown };
export interface Pal { id: string; name: string; open: number; same: boolean; mutual: boolean; heard: number; lives: number; conts: number; ready: boolean; map: boolean; char: Char | null; /** which place they are in */ q: number; on: number; loaded: boolean; /** our marks they have */ acked: number; /** their marks we have, and of which list */ got: number; ep: number; /** who they hear */ hears: string[]; /** what they said lately, and when: if they go, somebody may have missed it */ said: [string, number][]; beat: number; tgt: { s: State; /** when it was true, by our clock */ at: number } | null; /** our clock less theirs, by the quickest messages: a late one must not make them jump */ off: number; offs: number[]; hostT: { t: number; at: number } | null; /** when we last fetched them in */ /** how far it had got with the bag, -1 = not said yet */ wore: number; went: number }
/** Straight from phone to phone (direct.ts). */ export interface Direct { up(id: string): boolean; send(id: string, m: object): void }
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v), r2 = (v: number) => Math.round(v * 100) / 100;

const pack = (p: Player): State => ({ x: r2(p.x), y: r2(p.y), a: r2(p.vx), b: r2(p.vy), f: (p.ground ? 1 : 0) | (p.face > 0 ? 2 : 0) | (p.glide ? 4 : 0) | (p.drift ? 8 : 0) | (p.out > 0 ? 16 : 0) | (p.slam !== 0 ? 32 : 0) | (p.wall > 0 ? 64 : p.wall < 0 ? 128 : 0) | (p.inv > 0 ? 256 : 0) | (p.gone ? 512 : 0) | (p.duck ? 1024 : 0) | (p.carry ? 2048 : 0) | (p.up ? 4096 : 0) | (p.twirl > 0 ? 8192 : 0) | (p.dizzy > 0 ? 16384 : 0) | (p.slide ? 32768 : 0), h: p.hearts, p: p.power, n: p.throws, l: p.lives, c: p.conts, g: p.got, o: p.carry ? p.load : p.up ? p.by : -1 });

const tidyGame = (g: unknown): Game | null => { const q = g as Game; return q && (q.kind === "gift" || q.kind === "pairs") && num(q.seed) && Array.isArray(q.moves) ? { kind: q.kind, seed: q.seed, moves: tidyMoves(q.moves.slice(0, 60).filter((m) => num(m) && Number.isInteger(m) && m >= 0 && m < 99999)) } : null; };
export class Duo {
  /** everybody else, by seat */ pals: Pal[] = []; /** the first of them */ get pal(): Pal | null { return this.pals[0] ?? null; }
  state: WireState = "joining"; full = false; /** which match of this room, 0 = none yet */ q = 0; lv = -1; w: World | null = null; private out: string[] = []; private ep = 0; private beatNo = 0; private lastHi = -1e9; private lastBeat = -1e9; private lastWire = -1e9; private fullAt = 0; private closed = false; rate = 1; private lastNeed = -1e9;
  /** phone to phone, when it works */ direct: Direct | null = null; /** a word for setting that up */ onLink: (d: unknown, from: string) => void = () => {}; link(d: unknown, to: string) { this.post({ k: "r", f: this.id, to, d }); }
  private table: Table = [0, []]; private left = new Map<string, number>();
  /** Which seat somebody has; -1 = none yet. */
  seat(id: string): number { const i = this.table[1].indexOf(id); if (i >= 0 || this.table[1].length) return i; return [this.id, ...this.pals.filter((p) => p.same).map((p) => p.id)].sort().indexOf(id); }
  /** Our own seat. */
  get me(): Seat { const i = this.seat(this.id); if (i >= 0) return i as Seat; const f = this.table[1].indexOf(""); return Math.min(SEATS - 1, f >= 0 ? f : this.table[1].length) as Seat; }
  at(seat: number): Pal | null { return this.pals.find((p) => this.seat(p.id) === seat) ?? null; }
  /** Everybody who can really play with us now. */
  get mates() { return this.pals.filter((p) => p.mutual && p.same); }
  /** We say when to go in. */
  get leads() { return this.mates.every((p) => this.gone(p) || (this.id < p.id && p.hears.every((q) => this.id <= q || this.pals.some((o) => o.id === q)))); }
  private gone(p: Pal) { return this.clock() - p.heard > AWAY; }
  /** Somebody we cannot hear just now. */
  get missing() { return this.pals.filter((p) => this.gone(p) && (!this.w || !!this.w.p[this.seat(p.id)] && !this.w.p[this.seat(p.id)].off)); }
  private order() { this.pals.sort((a, b) => { const x = this.seat(a.id), y = this.seat(b.id); return (x < 0 ? 9 : x) - (y < 0 ? 9 : y) || (a.id < b.id ? -1 : 1); }); }
  /** Whoever leads gives a seat to everybody who has none. */
  private place() { const all = this.mates; if (!all.length || !this.leads) return; const l = this.table[1].slice(); let ch = false; for (const id of [this.id, ...all.map((p) => p.id).sort()]) { if (l.includes(id)) continue; let i = l.findIndex((q) => !q); if (i < 0 && l.length < SEATS) i = l.length; if (i < 0) i = l.findIndex((q) => q !== this.id && !this.pals.some((p) => p.id === q || p.hears.includes(q))); if (i < 0) continue; l[i] = id; ch = true; } if (!ch) return; this.table = [this.table[0] + 1, l]; this.moved(); this.hi(true, true); }
  private heardTable(t: unknown) { if (!Array.isArray(t) || !num(t[0]) || !Array.isArray(t[1]) || t[1].length > SEATS || !t[1].every((q: unknown) => typeof q === "string" && q.length <= 40)) return; const [n, l] = this.table, m = t[1] as string[]; if (t[0] < n || (t[0] === n && (!n || JSON.stringify(m) >= JSON.stringify(l)))) return; this.table = [t[0], m.slice()]; this.moved(); }
  /** The seats changed. Our own only ever does before anybody has played, or when two groups meet: then we are handed the place again. */
  private moved() { this.order(); if (this.w && this.w.mine[0] !== this.me) { if (this.mates.some((p) => p.q === this.q && !this.gone(p))) { this.q = 0; this.lv = -1; this.w = null; } else this.begin(this.q + 1, this.lv); } this.onChange(); }
  /** our own lives and continues, carried from place to place */ tally: { lives: number; conts: number; bank: number; h: number; p: Power } = { lives: LIVES, conts: 0, bank: 0, h: 1, p: "" }; /** the world the two of you share */ trip: Trip = newTrip(); /** the hut game going on now */ game: Game | null = null; ready = false; onMap = false; /** one picture for both */ one: [number, number] = [0, 0]; onTrip: (t: Trip) => void = () => {}; private trs = ""; /** the friend started the count again */ onZero: () => void = () => {};
  /** the voice call sets itself up over the same line (voice.ts) */ onVoice: (d: unknown, from: string) => void = () => {}; voice(d: unknown, to = this.pal?.id) { if (to) this.post({ k: "v", f: this.id, to, d }); }
  /** where a friend is on the gate, and which one */ onClimb: (x: number, y: number, s: number, seat: number) => void = () => {}; climb(x: number, y: number, s: number) { this.stream({ k: "cl", f: this.id, to: "", x: r2(x), y: r2(y), s }); }
  /** where a friend is on the map, and which one */ onRoam: (x: number, z: number, w: number, r: number, o: number, seat: number) => void = () => {}; private roamed = -1; roam(x: number, z: number, w: number, r: number, o: number) { const now = r !== this.roamed; this.roamed = r; this.stream({ k: "mp", f: this.id, to: "", x: r2(x), z: r2(z), w, r, o }, now); }
  /** Said over and over, to everybody: straight to the phones we have a line to, and over the channel, less often, if there is one we have not. */
  private stream(m: Msg, now = false) { const all = this.mates.filter((p) => !this.gone(p)); if (!all.length) return; let miss = false; for (const p of all) if (this.direct?.up(p.id)) this.direct.send(p.id, m); else miss = true; const n = this.clock(); if (miss && (now || n - this.lastWire >= BEAT[Math.min(SEATS, all.length + 1)] - 4)) { this.lastWire = n; this.post(m); } }
  /** You are locked together: a level only runs while everybody can play it. */
  hold: Hold = [0, 0, 0, 0]; loaded = false; private began = 0; private stopAt = -1e9; /** chose to play on after somebody dropped out: which seats we do not wait for */ private skip = new Set<number>(); /** and when nobody is left at all */ private lone = false;
  get alone() { return this.pals.length ? this.missing.length > 0 && !this.lost : this.lone; }
  pause(on: boolean, why = 0) { if (!this.w || this.w.won || !!this.hold[1] === on) return; this.stopAt = this.clock(); this.hold = [this.hold[0] + 1, on ? 1 : 0, this.me, why]; this.lastBeat = -1e9; this.hi(true); this.onChange(); }
  /** Play on although the friend is gone, also when the last thing they did was stop the game. */
  playOn() { this.pause(false); this.lone = true; for (const p of this.missing) this.skip.add(this.seat(p.id)); this.lastBeat = -1e9; this.onChange(); }
  private heardHold(h: unknown) { if (!Array.isArray(h) || h.length !== 4 || !h.every(num)) return; const m = this.hold; if (h[0] < m[0] || (h[0] === m[0] && h[1] <= m[1]) || h[0] > 1e6) return; if (m[1]) this.stopAt = this.clock(); /* both pressed at once: stopping wins */ this.hold = [h[0], h[1] ? 1 : 0, Math.max(0, Math.min(SEATS - 1, Math.floor(h[2]))), h[3] ? 1 : 0]; this.onChange(); }
  /** A friend cannot be heard, and nobody has said we play on. */
  get lost() { return !!this.w && !this.w.won && (this.pals.length ? this.missing.some((p) => !this.skip.has(this.seat(p.id))) : !this.lone); }
  /** Those who still have to get the place ready. */
  get slow() { return this.pals.filter((p) => { const q = this.w?.p[this.seat(p.id)]; return !!q && !q.off && !p.loaded && !this.gone(p); }); }
  get loading() { return !!this.w && !this.w.won && (!this.loaded || this.slow.length > 0) && this.clock() - this.began < SLOW; }
  private get stopped() { return !!this.w && !this.w.won && (!!this.hold[1] || this.lost || this.loading); }
  /** Milliseconds left of the count before both move again. */
  get count() { return this.w && !this.w.won && this.w.t > 1 && !this.stopped ? Math.max(0, COUNT - (this.clock() - this.stopAt)) : 0; }
  get frozen() { return this.stopped || this.count > 0; }
  /** Something out of the team's bag goes on everybody who is here at that moment (Mikey, 28 Dec 2026). Whoever comes later never hears of it: the first hello of a phone only says how far it had got. */
  onWear: (kind: number) => void = () => {}; /* the number starts from the time, so old news is never taken for new, also after a refresh */ private wore: [number, number] = [Math.floor(Date.now() / 1000) * 100, 0]; wearAll(kind: number) { this.wore = [this.wore[0] + 1, kind]; this.hi(true, true); }
  /** who we play as here */ char: Char | null = null; /** everybody in this world */ cast: () => Char[] = () => []; /** the friend told us about these */ onCast: (l: Char[]) => void = () => {}; private seenCast = new Map<string, string>(); /** they said who is in this world, so it is known who can be chosen */ told = false;
  setChar(c: Char | null) { this.char = c; if (c) this.tally = { ...c.t }; this.hi(true); }
  onChange: () => void = () => {}; /** a level began (or the map: null) */ onLevel: (w: World | null, lv: number) => void = () => {};
  constructor(readonly code: string, readonly id: string, private wire: Wire, public name: string, public open: number, private clock: () => number = () => performance.now()) { wire.onMessage = (m) => { if (!this.closed) this.hear(m as Msg); }; wire.onState = (s) => { if (this.closed || s === this.state) return; this.state = s; if (s === "on") this.hi(true); this.onChange(); }; }
  get unlocked() { return Math.max(this.open, ...this.pals.map((p) => p.open)); }
  /** Seconds since we heard from the one we hear least. */
  quiet() { return this.pals.length ? (this.clock() - Math.min(...this.pals.map((p) => p.heard))) / 1000 : 0; }
  private post(m: Msg) { if (this.state === "on" && !this.closed) this.wire.send(m); }
  private hi(soon = false, must = false) { const n = this.clock(); if (soon && !must && n - this.lastHi < 120) return; this.lastHi = n; this.post({ k: "hi", f: this.id, to: "", v: VERSION, hr: this.pals.map((p) => p.id), gn: Array.from(this.left).filter(([, t]) => n - t < 12_000).map(([id]) => id), se: this.table, name: this.name, open: this.open, q: this.q, on: this.lv, l: this.tally.lives, c: this.tally.conts, rdy: this.ready ? 1 : 0, map: this.onMap ? 1 : 0, one: this.one, hd: this.hold, tr: this.trip, gm: this.game, ch: this.char, wr: this.wore, ...((this.onMap || this.w) && this.pals.length && this.pals.every((p) => p.char) ? {} : { cs: this.cast() }) }); }
  set(o: { name?: string; open?: number }) { if (o.name !== undefined) this.name = o.name; if (o.open !== undefined) this.open = o.open; this.hi(true); }
  /** Something on the map moved on: tell the friend now. */
  setTrip(t: Trip) { this.trip = t; this.trs = JSON.stringify(t); this.hi(true); }
  private past = new Set<number>(); setGame(g: Game | null) { if (!g && this.game) this.past.add(this.game.seed); this.game = g; this.hi(true); }
  setReady(on: boolean) { this.ready = on; this.hi(true); this.onChange(); }
  setMap(on: boolean) { if (this.onMap === on) return; this.onMap = on; this.hi(true); }
  setOne(on: boolean) { this.one = [this.one[0] + 1, on ? 1 : 0]; this.hi(true); this.onChange(); }
  wake() { this.wire.wake(); this.hi(true); }
  leave() { if (this.closed) return; if (this.pal) { const m: Msg = { k: "bye", f: this.id, to: "" }; this.post(m); this.post(m); for (const p of this.pals) if (this.direct?.up(p.id)) this.direct.send(p.id, m); } this.closed = true; this.wire.close(); }

  /** Everybody's count back to five lives and no continues. */
  zero() { if (this.pal) this.post({ k: "zero", f: this.id, to: "" }); this.hi(true); }
  /** Start a level for everybody. */
  play(lv: number) { if (!this.mates.length || !LEVELS[lv]) return; this.begin(this.q + 1, lv); this.go(); }
  toMap() { if (!this.pal) return; this.q++; this.lv = -1; this.w = null; this.post({ k: "map", f: this.id, to: "", q: this.q }); this.onLevel(null, -1); }
  /** Come along: to everybody, or to one phone; with `all`, everything that has happened there so far. */
  private go(all = false, to = "") { if (!this.pal) return; if (this.lv < 0) return this.post({ k: "map", f: this.id, to, q: this.q }); const w = this.w; this.post({ k: "go", f: this.id, to, q: this.q, lv: this.lv, se: this.table, sh: w?.share ?? 2, ...(all && w ? { all: w.all(), t: r2(w.t), n: this.gots([this.ep, this.out.length]), me: pack(w.p[this.me]) } : {}) }); }
  /** How far we are with everybody's marks, by seat. */
  private gots(own: Got): Got[] { return Array.from({ length: SEATS }, (_, i) => { if (i === this.me) return own; const p = this.at(i); return p ? [p.ep, p.got] : [0, 0]; }); }
  private begin(q: number, lv: number, m?: Extract<Msg, { k: "go" }>) {
    this.q = q; this.lv = lv; this.out = []; this.ep = 1 + Math.floor(Math.random() * 1e9); this.rate = 1; this.hold = [0, 0, 0, 0]; this.loaded = this.lone = false; this.skip.clear(); this.began = this.clock(); this.stopAt = -1e9;
    const in_ = this.mates.filter((p) => !this.gone(p) && (p.char || !this.char) && this.seat(p.id) >= 0); for (const p of this.pals) { p.acked = p.got = p.ep = 0; p.beat = -1; p.said = []; p.tgt = p.hostT = null; p.loaded = false; }
    const w = new World(LEVELS[lv], [this.me], 0, Math.max(1, Math.min(SEATS, num(m?.sh) ? Math.floor(m!.sh) : in_.length + 1))); for (const p of in_) { const o = w.sit(this.seat(p.id)); o.lives = p.lives || LIVES; o.conts = p.conts; } w.patience = w.share > 2 ? 1.2 : 0.6; w.seq = Math.floor(Math.random() * 9e6) * 100; this.w = w;
    const own = w.sit(this.me); own.lives = this.tally.lives; own.conts = this.tally.conts; w.bank = this.tally.bank; if (!m?.all || own.lives) { own.hearts = this.tally.h; own.power = this.tally.p; } if (!own.lives) { if (m?.all) own.gone = true; else own.lives = LIVES; }
    if (m?.all) { w.t = num(m.t) ? m.t : 0; w.replay = true; for (const a of m.all) if (typeof a === "string") w.mark(a); w.replay = false; if (Array.isArray(m.n)) for (const p of this.pals) { const g = m.n[this.seat(p.id)]; if (Array.isArray(g) && num(g[0]) && num(g[1])) { p.ep = g[0]; p.got = g[1]; } } w.takeNews(); w.takeFx(); const s = m.me, p = own; if (!p.gone && s && num(s.x) && num(s.y)) { p.x = s.x; p.y = s.y + 4; p.drift = true; p.inv = 2; } } this.onLevel(w, lv);
  }
  /** Every frame, before the world runs. */
  tick(dt: number, hidden = false) {
    if (this.closed) return; const n = this.clock(); if (n - this.lastHi >= (this.onMap || !this.w ? (this.pals.length > 1 ? 800 : 420) : HELLO)) this.hi(); if (this.full && n - this.fullAt > 3500) { this.full = false; this.onChange(); }
    if (!this.w && this.pals.some((p) => n - p.heard > LOST)) { this.pals = this.pals.filter((p) => n - p.heard <= LOST); this.onChange(); } const w = this.w; if (this.stopped) { this.stopAt = n; for (const p of this.pals) { p.hostT = null; p.off = NaN; p.offs = []; } this.rate = 1; } if (!w || !this.pals.length) return;
    const news = w.takeNews(); if (news.length) { this.out.push(...news); this.lastBeat = -1e9; }
    if (n - this.lastBeat >= FAST - 4) { this.lastBeat = n; const l = this.mates.filter((p) => p.q === this.q && !this.gone(p)), i = l.length ? Math.min(...l.map((p) => p.acked)) : this.out.length, me = this.me; let sk = 0; for (const k of Array.from(this.skip)) sk |= 1 << k; this.stream({ k: "s", f: this.id, to: "", q: this.q, t: Math.round(w.t * 1000) / 1000, s: pack(w.p[me]), b: ++this.beatNo, e: this.ep, i, m: this.out.slice(i, i + 40), g: this.gots([0, 0]), z: hidden ? 1 : 0, hd: this.hold, sk, ld: this.loaded ? 1 : 0 }, news.length > 0); }
    const o = w.p[this.me]; for (const p of this.pals) { const q = w.p[this.seat(p.id)]; if (!q || q === o || q.off) continue; q.away = n - p.heard > AWAY; if (q.away) this.retell(p);
      // Where they must be by now, from what they said last. They go on at their own speed in between, and only what was guessed wrong is made up for, softly.
      const g = p.tgt; if (g && !w.acting(q.id)) { const old = (n - g.at) / 1000 + 0.05, on = old < 0.25 ? 1 : Math.exp((0.25 - old) / 0.25), /* no word for a quarter of a second: they slow down softly instead of stopping dead */ age = this.frozen ? 0 : old < 0.25 ? old : 0.25 + (1 - on) * 0.25, s = g.s, fall = s.f & 1 ? 0 : s.f & 8 || s.f & 4 || q.swim ? 0 : 27, vx = s.a, vy = s.f & 1 ? 0 : s.b - 2 * fall * age, x = s.x + s.a * age, y = s.y + (s.f & 1 ? 0 : s.b * age - fall * age * age); if (!this.frozen && Math.abs(x - q.x) + Math.abs(y - q.y) < 5) { q.x += vx * dt * on; q.y += vy * dt * on; } const k = Math.abs(x - q.x) + Math.abs(y - q.y) > 5 ? 1 : 1 - Math.exp(-11 * dt); q.x += (x - q.x) * k; q.y += (y - q.y) * k; if (w.zone && !q.out) q.y = Math.max(w.zone.y, q.y); /* a boss room has a floor all the way: a guess never goes through it */ } }
    for (const q of w.p) { const c = q.up && q !== o ? w.p[q.by] : null; if (c && c.carry && c.load === q.id) { q.x = c.x; q.y = c.y + tallOf(c) + 0.02; } } // whoever is carried stands on whoever carries them
    if (!this.frozen) { let best: Pal | null = null; for (const p of this.pals) { if (!p.hostT || this.gone(p)) continue; const d = p.hostT.t + (n - p.hostT.at) / 1000 + 0.05 - w.t; if (d > 0.4) { w.t += d; this.rate = 1; } /* whoever is behind jumps ahead; nobody is taken back */ const k = this.seat(p.id); if (k >= 0 && k < this.me && (!best || k < this.seat(best.id))) best = p; }
      const d = best?.hostT ? best.hostT.t + (n - best.hostT.at) / 1000 + 0.05 - w.t : 0; const want = !best || d < -0.7 || Math.abs(d) < 0.045 ? 1 : 1 + Math.max(-0.06, Math.min(0.06, (d - Math.sign(d) * 0.045) * 0.6)); this.rate += (want - this.rate) * Math.min(1, dt * 2.5); /* softly: it is how fast you yourself run */ }
  }
  /** Somebody said something: over the channel, or straight (direct.ts). */
  hear(m: Msg) {
    if (!m || typeof m !== "object" || typeof m.f !== "string" || m.f === this.id || m.f.length > 40) return; const n = this.clock(); let p = this.pals.find((q) => q.id === m.f);
    if (m.k === "hi") {
      if (!p) { if (this.pals.length >= SEATS - 1) { const old = this.pals.find((q) => n - q.heard > LOST); if (!old) { if (this.leads) this.post({ k: "full", f: this.id, to: m.f }); return; } this.drop(old); } }
      const was = p ? { ...p } : null; if (!p) { this.lone = false; p = { id: m.f, name: "", open: 0, same: false, mutual: false, heard: n, lives: LIVES, conts: 0, ready: false, map: false, char: null, q: 0, on: -1, loaded: false, acked: 0, got: 0, ep: 0, hears: [], said: [], beat: -1, tgt: null, off: NaN, offs: [], hostT: null, went: -1e9, wore: -1 }; this.pals.push(p); }
      Object.assign(p, { name: String(m.name ?? "").replace(/[<>\u0000-\u001f]/g, "").slice(0, 14) || "Friend", open: num(m.open) ? Math.max(0, Math.min(LEVELS.length - 1, m.open)) : 0, same: m.v === VERSION, hears: Array.isArray(m.hr) ? m.hr.filter((q) => typeof q === "string").slice(0, SEATS) : [], mutual: Array.isArray(m.hr) && m.hr.includes(this.id), lives: num(m.l) ? Math.max(0, Math.min(99, m.l)) : LIVES, conts: num(m.c) ? Math.max(0, Math.min(9999, m.c)) : 0, ready: m.rdy === 1, map: m.map === 1, char: tidyChar(m.ch), q: num(m.q) ? m.q : 0, on: num(m.on) ? m.on : -1 }); this.heardFrom(p, n); this.order(); this.left.delete(p.id); const ok = p.mutual && p.same; if (ok) this.full = false; if (ok && Array.isArray(m.gn)) for (const o of this.pals.filter((z) => m.gn.includes(z.id) && n - z.heard > 1500)) { this.drop(o); this.onChange(); }
      if (Array.isArray(m.wr) && num(m.wr[0]) && num(m.wr[1])) { const old = p.wore; p.wore = Math.max(old, m.wr[0]); if (old >= 0 && m.wr[0] > old && m.wr[0] < old + 50 && ok && this.char) this.onWear(m.wr[1]); }
      if (ok) { this.heardTable(m.se); this.place(); if (Array.isArray(m.cs) && !this.told) { this.told = true; queueMicrotask(() => this.onChange()); } const l = [...tidyCast(m.cs), ...(p.char ? [p.char] : [])], k = JSON.stringify(l); if (l.length && k !== this.seenCast.get(p.id)) { this.seenCast.set(p.id, k); this.onCast(l); } }
      if (ok && this.w && m.q === this.q) this.heardHold(m.hd); if (ok) { const first = m.f < this.id; let ch = false; if (m.tr) { const t = join(this.trip, tidyTrip(m.tr)), k = JSON.stringify(t); if (k !== this.trs) { this.trs = k; this.trip = t; this.onTrip(t); ch = true; } } let g = tidyGame(m.gm); if (g && this.past.has(g.seed)) g = null; const z = g && this.game && g.seed !== this.game.seed ? (first ? g : this.game) : later(this.game, g); if (JSON.stringify(z) !== JSON.stringify(this.game)) { this.game = z; ch = true; } if (Array.isArray(m.one) && num(m.one[0]) && (m.one[0] > this.one[0] || (m.one[0] === this.one[0] && first && m.one[1] !== this.one[1]))) { this.one = [m.one[0], m.one[1] ? 1 : 0]; ch = true; } if (ch || was?.ready !== p.ready || was?.map !== p.map) this.onChange(); }
      const sat = (!!p.char || !this.char) && this.table[1].includes(m.f); /* they choose who they are first, then the level they missed is handed over */ if (!was || !p.mutual || !sat) this.hi(true);
      const helps = !this.mates.some((q) => q !== p && q.id < this.id && q.q === this.q && !this.gone(q)); /* one of us is enough */ if (sat && ok && helps && m.q === this.q && m.on !== this.lv && this.id < m.f && n - p.went > 500) { p.went = n; this.go(false, m.f); } // two picked at once: the lower id's pick stands
      else if (sat && ok && helps && num(m.q) && m.q < this.q && n - p.went > 500) { p.went = n; this.go(m.q === 0 || this.lv < 0 || (this.w?.t ?? 0) > 2, m.f); } if (!was || was.name !== p.name || was.open !== p.open || was.conts !== p.conts || was.lives !== p.lives || was.mutual !== p.mutual || was.char?.id !== p.char?.id) this.onChange(); return;
    }
    if (m.to && m.to !== this.id) return; if (m.k === "full") { if (!this.mates.length) { this.full = true; this.fullAt = n; this.onChange(); } return; } if (!p) return; this.heardFrom(p, n);
    if (m.k === "bye") { this.left.set(p.id, n); this.drop(p); this.onChange(); return; }
    if (m.k === "zero") { this.onZero(); return; }
    if (m.k === "v") { this.onVoice(m.d, m.f); return; }
    if (m.k === "r") { this.onLink(m.d, m.f); return; } const seat = this.seat(p.id);
    if (m.k === "cl") { if (seat >= 0 && num(m.x) && num(m.y)) this.onClimb(Math.max(-12, Math.min(12, m.x)), Math.max(-2, Math.min(12, m.y)), m.s === 2 ? 2 : m.s === 1 ? 1 : 0, seat); return; }
    if (m.k === "mp") { if (seat >= 0 && num(m.x) && num(m.z) && num(m.r) && (m.w === 0 || m.w === 1)) this.onRoam(Math.max(-99, Math.min(199, m.x)), Math.max(-99, Math.min(99, m.z)), m.w, Math.max(-1, Math.min(40, Math.round(m.r))), num(m.o) ? Math.max(0, Math.min(POWERS.length + 1, Math.round(m.o))) : 0, seat); return; }
    if (m.k === "need") return this.table[1].includes(m.f) ? this.go(true, m.f) : undefined;
    if ((m.k === "go" || m.k === "map") && p.char && !this.char) return; /* nobody goes in before they have chosen who they are: it is sent again the moment they have */
    if (m.k === "go") { if (!num(m.q) || !LEVELS[m.lv]) return; p.q = m.q; p.on = m.lv; if (m.q > this.q || (m.q === this.q && m.lv !== this.lv && m.f < this.id)) { this.w = null; this.heardTable(m.se); if (this.table[1].length && !this.table[1].includes(this.id)) return; if (m.all && m.q !== this.q) { this.begin(m.q, m.lv, m); } else this.begin(m.q, m.lv, { ...m, all: undefined }); } return; }
    if (m.k === "map") { if (num(m.q) && m.q > this.q) { this.q = m.q; this.lv = -1; this.w = null; this.onLevel(null, -1); } return; }
    if (m.k !== "s" || !num(m.q)) return; const w = this.w; p.q = m.q; if (m.q > this.q) { if (p.char && !this.char) return; if (n - this.lastNeed > 600) { this.lastNeed = n; this.post({ k: "need", f: this.id, to: p.id }); } return; } if (!w || m.q !== this.q || seat < 0 || seat === this.me) return; p.loaded = m.ld === 1; this.heardHold(m.hd);
    if (num(m.sk) && m.sk) for (const o of this.missing) { const k = this.seat(o.id); if (m.sk & (1 << k) && !this.skip.has(k)) { this.skip.add(k); this.onChange(); } } // one of us says "play on": the others do not have to say it too
    const mine = Array.isArray(m.g) ? m.g[this.me] : null; if (Array.isArray(mine) && num(mine[1])) p.acked = mine[0] === this.ep ? Math.max(0, Math.min(mine[1], this.out.length)) : 0; // go back if they have less than we thought: words can repeat, but must never be skipped
    if (num(m.e) && m.e !== p.ep) { this.retell(p); p.ep = m.e; p.got = 0; p.beat = -1; } /* they came back in and began a new list */ if (Array.isArray(m.m) && num(m.i) && m.i <= p.got) { const keep = w.takeNews(); for (const a of m.m.slice(p.got - m.i)) { p.got++; if (typeof a === "string" && a.length < 50) { w.mark(a, seat); p.said.push([a, n]); } } while (p.said.length && n - p.said[0][1] > 15_000) p.said.shift(); const told = new Set(m.m); w.news = keep.concat(w.takeNews().filter((a) => !told.has(a))); /* what followed from it here (two slams that shook the ground) is ours to tell */ }
    const s = m.s; if (!s || !num(s.x) || !num(s.y) || !num(s.a) || !num(s.b) || !num(s.f)) return; if (num(m.b)) { if (m.b < p.beat && p.beat - m.b < 60) return; p.beat = m.b; } const fresh = !w.p[seat] || w.p[seat].off, q = fresh ? w.sit(seat) : w.p[seat], out = !!(s.f & 16); if (fresh) { q.x = s.x; q.y = s.y; q.throws = num(s.n) ? s.n : 0; q.hearts = num(s.h) ? s.h : 1; q.rang = 0; for (const h of [1, 2, 3]) if (w.marks.has(`g${seat},${h}`)) q.rang = h; } 
    if (out && !q.out) w.fx.push({ e: "out", x: q.x, y: q.y + 0.5, id: q.id }); if (!out && q.out) { q.x = s.x; q.y = s.y; } if (!(s.f & 1) && q.ground && s.b > 5) w.fx.push({ e: "jump", x: q.x, y: q.y, id: q.id }); if (s.h < q.hearts && !out) w.fx.push({ e: "hurt", x: q.x, y: q.y + 0.6, id: q.id });
    q.ground = !!(s.f & 1); q.face = s.f & 2 ? 1 : -1; q.glide = !!(s.f & 4); q.drift = !!(s.f & 8); q.out = out ? 1 : 0; q.slam = s.f & 32 ? -1 : 0; q.wall = s.f & 64 ? 1 : s.f & 128 ? -1 : 0; q.inv = s.f & 256 ? 1 : 0; const goneNow = !!(s.f & 512); if (goneNow && !q.gone) w.fx.push({ e: "gone", x: q.x, y: q.y, id: q.id }); q.gone = goneNow; q.duck = !!(s.f & 1024); q.carry = !!(s.f & 2048); q.up = !!(s.f & 4096); const o = num(s.o) && w.p[s.o] ? s.o : -1; q.load = q.carry ? o : -1; q.by = q.up ? o : -1; if (s.f & 8192) { if (q.twirl <= 0) q.twirl = 0.42; } else q.twirl = 0; q.dizzy = s.f & 16384 ? 0.2 : 0; q.slide = !!(s.f & 32768); if (num(s.l)) p.lives = q.lives = Math.max(0, Math.min(99, s.l)); if (num(s.c)) p.conts = q.conts = Math.max(0, Math.min(9999, s.c)); if (num(s.g)) q.got = s.g; q.vx = s.a; q.vy = s.b; if (num(s.h) && s.h > q.hearts) w.fx.push({ e: "grow", x: q.x, y: q.y + 0.8, id: q.id }); q.hearts = num(s.h) ? s.h : 1; q.power = POWERS.includes(s.p) ? s.p : "";
    if (num(s.n)) { if (s.n > q.throws && q.throws >= 0) { w.leaf(s.x, s.y, q.face, false, s.p === "chilli"); q.cool = 0.32; w.fx.push({ e: "throw", x: s.x, y: s.y, id: q.id }); } q.throws = s.n; } q.cool = Math.max(0, q.cool - 0.1); { const o = num(m.t) ? n - m.t * 1000 : n; const l = p.offs; l.push(o); if (l.length > 14) l.shift(); const low = Math.min(...l), now = Math.min(...l.slice(-4)); if (!(Math.abs(now - p.off) < 60)) { p.off = now; l.splice(0, l.length - 4); } /* their clock was put right */ else p.off += (low - p.off) * 0.12; if (num(m.t)) p.hostT = { t: m.t, at: m.t * 1000 + p.off }; p.tgt = { s, at: num(m.t) ? Math.max(n - 260, Math.min(n, m.t * 1000 + p.off)) : n }; }
  }
  /** Their phone cannot say it again, so we do. */
  private retell(p: Pal) { if (this.w && p.said.length) this.out.push(...p.said.map(([a]) => a)); p.said = []; }
  private heardFrom(p: Pal, n: number) { if (n - p.heard > AWAY) { this.skip.delete(this.seat(p.id)); this.lone = false; } p.heard = n; }
  /** Somebody left, or has been gone so long that their seat is needed. */
  private drop(p: Pal) { this.retell(p); const q = this.w?.p[this.seat(p.id)]; if (q && q.id !== this.me) q.off = true; this.pals = this.pals.filter((o) => o !== p); this.seenCast.delete(p.id); }
}
