/**
 * PARTY: the online lobby every small game shares (Harry, 2 Jan 2027).
 *
 * A party is a five-letter code and a live line (lib/gaffers/net/wire.ts);
 * nothing is stored and there is no table. Everybody says hello once a second.
 * The one who has been here longest is the host: he starts the game, and if he
 * goes the next one takes over. What the games send each other goes through
 * `say` and comes out of `onSay`; this file never looks inside it, so a game
 * must check every message itself before it believes it.
 *
 * Nothing here imports next or Supabase: the page gives the line (`makeWire`).
 */
export type WireState = "joining" | "on" | "lost";
export interface Wire { send(m: unknown): void; onMessage: (m: unknown) => void; onState: (s: WireState) => void; wake(): void; close(): void }
export type MakeWire = (code: string, game: string) => Wire;

export const LETTERS = "BCDFGHJKLMNPQRSTVWXZ", CODE_LEN = 5;
export const newCode = () => Array.from({ length: CODE_LEN }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join("");
export const cleanCode = (t: string) => t.toUpperCase().split("").filter((c) => LETTERS.includes(c)).join("").slice(0, CODE_LEN);
export const cleanName = (t: unknown) => (typeof t === "string" ? t.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 14) : "") || "Player";
const newId = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
const isId = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9]{6,16}$/.test(v), num = (v: unknown, lo: number, hi: number) => typeof v === "number" && Number.isFinite(v) && v >= lo && v <= hi;

export const HELLO_MS = 1000, LOST_MS = 6000, GONE_MS = 20_000;
export interface Mate { id: string; name: string; /** a small number the game uses for a shirt, a scarf or a face */ look: number; ready: boolean; /** quiet for a few seconds: show it, do not throw them out yet */ lost: boolean; me: boolean; host: boolean }
export interface Start { /** counts up: every game played in this party */ round: number; seed: number; /** who plays, in seat order: the same on every screen */ ids: string[]; names: string[]; looks: number[]; /** whatever the host chose. Check it before you use it */ options: unknown }
export type Phase = "joining" | "lobby" | "playing" | "full" | "old" | "closed";
export interface PartyView { code: string; phase: Phase; line: WireState; mates: Mate[]; host: boolean; start: Start | null }
export interface PartyOptions { game: string; /** one up whenever the rules change: an old page and a new one must not play */ version: number; max: number; /** how many it takes to start */ min?: number; code: string; name: string; look?: number; /** false when you came in with a code: then the one already there hosts */ made: boolean; now?: () => number; id?: string }

interface Seen { id: string; name: string; look: number; ready: boolean; age: number; last: number; round: number }
type Msg = { k: "hi"; f: string; v: number; n: string; l: number; r: boolean; a: number; g: number } | { k: "go"; f: string; s: Start } | { k: "say"; f: string; to?: string; m: unknown } | { k: "bye"; f: string } | { k: "no"; f: string; to: string; why: "full" | "old" };

export class Party {
  readonly id: string; private seen = new Map<string, Seen>(); private ready = false; private born: number; private now: () => number; private view: PartyView; private subs = new Set<() => void>(); private timer: ReturnType<typeof setInterval> | undefined;
  /** a message from somebody else in the game. Believe nothing in it until you have checked it */
  onSay: (from: string, m: unknown) => void = () => {}; onStart: (s: Start) => void = () => {}; /** gone for good: the game goes on without them */ onGone: (id: string) => void = () => {};
  constructor(private wire: Wire, private o: PartyOptions) {
    this.now = o.now ?? (() => Date.now()); this.id = o.id ?? newId(); this.born = this.now() - (o.made ? 5000 : 0);
    this.view = { code: o.code, phase: "joining", line: "joining", mates: [], host: false, start: null };
    wire.onState = (s) => { this.view = { ...this.view, line: s }; if (s === "on") { if (this.view.phase === "joining") this.view.phase = "lobby"; this.hello(); } this.draw(); };
    wire.onMessage = (m) => this.hear(m); this.timer = setInterval(() => this.tick(), HELLO_MS);
  }
  get = () => this.view; subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  setReady(r: boolean) { this.ready = r; this.hello(); this.draw(); }
  setMe(name: string, look: number) { this.o.name = name; this.o.look = look; this.hello(); this.draw(); }
  /** The host only, with enough people here and everybody else ready. */
  get canStart() { const v = this.view, here = v.mates.filter((m) => !m.lost); return v.host && v.phase === "lobby" && here.length >= (this.o.min ?? 2) && here.every((m) => m.me || m.ready); }
  start(options: unknown = null) {
    if (!this.canStart) return false; const here = this.view.mates.filter((m) => !m.lost).slice(0, this.o.max);
    const s: Start = { round: (this.view.start?.round ?? 0) + 1, seed: Math.floor(Math.random() * 2147483647), ids: here.map((m) => m.id), names: here.map((m) => m.name), looks: here.map((m) => m.look), options };
    this.send({ k: "go", f: this.id, s }); this.begin(s); return true;
  }
  /** To everybody in the game, or to one. */
  say(m: unknown, to?: string) { this.send({ k: "say", f: this.id, ...(to ? { to } : {}), m }); }
  /** The game is over: back to the lobby together, nobody ready yet. */
  again() { if (this.view.phase !== "playing") return; this.ready = false; for (const q of Array.from(this.seen.values())) q.ready = false; this.view = { ...this.view, phase: "lobby" }; this.hello(); this.draw(); }
  close() { if (this.view.phase === "closed") return; this.send({ k: "bye", f: this.id }); clearInterval(this.timer); this.view = { ...this.view, phase: "closed" }; this.wire.close(); this.draw(); }

  private send(m: Msg) { this.wire.send(m); }
  private hello() { this.send({ k: "hi", f: this.id, v: this.o.version, n: cleanName(this.o.name), l: this.o.look ?? 0, r: this.ready, a: this.now() - this.born, g: this.view.phase === "playing" ? this.view.start!.round : 0 }); }
  private begin(s: Start) { this.ready = false; for (const q of Array.from(this.seen.values())) q.ready = false; this.view = { ...this.view, phase: "playing", start: s }; this.draw(); this.onStart(s); }
  /** Once a second. Tests call it themselves. */
  tick() {
    if (this.view.phase === "closed" || this.view.phase === "full" || this.view.phase === "old") return; const t = this.now(); let gone = false;
    for (const q of Array.from(this.seen.values())) if (t - q.last > GONE_MS) { this.seen.delete(q.id); gone = true; this.left(q.id); }
    // the phone slept: everybody looks gone, and it is the line that has to be checked
    if (gone && !this.seen.size) this.wire.wake(); this.hello(); this.draw();
  }
  private left(id: string) { if (this.view.start?.ids.includes(id)) this.onGone(id); }
  private order() { const t = this.now(); return [{ id: this.id, name: cleanName(this.o.name), look: this.o.look ?? 0, ready: this.ready, at: this.born, lost: false }, ...Array.from(this.seen.values()).map((q) => ({ id: q.id, name: q.name, look: q.look, ready: q.ready, at: q.last - q.age, lost: t - q.last > LOST_MS }))].sort((a, b) => (Math.abs(a.at - b.at) > 1500 ? a.at - b.at : a.id < b.id ? -1 : 1)); }
  private draw() {
    const all = this.order(), host = all.find((q) => !q.lost)?.id; const mates = all.map((q) => ({ id: q.id, name: q.name, look: q.look, ready: q.ready, lost: q.lost, me: q.id === this.id, host: q.id === host }));
    this.view = { ...this.view, mates, host: host === this.id }; this.subs.forEach((f) => f());
  }
  private hear(raw: unknown) {
    if (!raw || typeof raw !== "object" || this.view.phase === "closed") return; const m = raw as Msg; if (!isId(m.f) || m.f === this.id) return;
    if (m.k === "hi") {
      if (!num(m.a, 0, 1e9)) return; const old = m.v !== this.o.version, known = this.seen.get(m.f);
      // Each side works it out for itself as well, so a stranger cannot throw anybody out
      if (!known && (old || this.seen.size + 1 >= this.o.max)) { if (this.view.host) this.send({ k: "no", f: this.id, to: m.f, why: old ? "old" : "full" }); return; }
      this.seen.set(m.f, { id: m.f, name: cleanName(m.n), look: num(m.l, 0, 999) ? Math.floor(m.l) : 0, ready: m.r === true, age: m.a, last: this.now(), round: num(m.g, 0, 1e6) ? m.g : 0 }); if (!known) this.hello();
      // he never heard the start: say it again, to everybody, and those who have it take no notice
      const s = this.view.start; if (s && this.view.phase === "playing" && this.view.host && s.ids.includes(m.f) && m.g < s.round) this.send({ k: "go", f: this.id, s }); this.draw(); return;
    }
    if (m.k === "no") { if (m.to === this.id && !this.seen.size && this.view.phase === "lobby") { clearInterval(this.timer); this.view = { ...this.view, phase: m.why === "old" ? "old" : "full" }; this.draw(); } return; }
    if (!this.seen.has(m.f)) return;
    if (m.k === "go") { const s = m.s, n = s?.ids?.length; if (!s || !num(s.round, 1, 1e6) || !num(s.seed, 0, 2147483647) || !Array.isArray(s.ids) || n > this.o.max || !s.ids.every(isId) || !s.ids.includes(this.id) || s.round <= (this.view.start?.round ?? 0) || !this.order().some((q) => q.id === m.f)) return; this.begin({ round: s.round, seed: Math.floor(s.seed), ids: s.ids, names: s.ids.map((_, i) => cleanName(s.names?.[i])), looks: s.ids.map((_, i) => (num(s.looks?.[i], 0, 999) ? Math.floor(s.looks[i]) : 0)), options: s.options ?? null }); return; }
    if (m.k === "say") { if (m.to === undefined || m.to === this.id) this.onSay(m.f, m.m); return; }
    if (m.k === "bye") { this.seen.delete(m.f); this.left(m.f); this.draw(); }
  }
}

/**
 * FIND A MATCH: everybody looking stands on one shared line and says so once a
 * second. Once enough are there, the one with the lowest id names a party and
 * who is in it. `found` gives the code and whether you made it. Offer the
 * computer after about ten quiet seconds: most of the time nobody is looking.
 */
export class Finder {
  private id = newId(); private seen = new Map<string, number>(); private timer: ReturnType<typeof setInterval> | undefined; private done = false; waiting = 1;
  constructor(private wire: Wire, private o: { version: number; want: number; found: (code: string, made: boolean) => void; changed?: (waiting: number) => void; now?: () => number }) { wire.onState = (s) => { if (s === "on") this.tick(); }; wire.onMessage = (m) => this.hear(m); this.timer = setInterval(() => this.tick(), HELLO_MS); }
  tick() { if (this.done) return; const t = (this.o.now ?? Date.now)(); for (const [k, at] of Array.from(this.seen)) if (t - at > 3500) this.seen.delete(k); this.count(); this.wire.send({ k: "seek", f: this.id, v: this.o.version }); const all = [this.id, ...Array.from(this.seen.keys())].sort(); if (all.length >= this.o.want && all[0] === this.id) { const ids = all.slice(0, this.o.want), code = newCode(); this.wire.send({ k: "pair", f: this.id, v: this.o.version, ids, code }); this.end(); this.o.found(code, true); } }
  close() { if (!this.done) this.end(); }
  private end() { this.done = true; clearInterval(this.timer); this.wire.close(); }
  private count() { const n = this.seen.size + 1; if (n !== this.waiting) { this.waiting = n; this.o.changed?.(n); } }
  private hear(raw: unknown) { if (this.done || !raw || typeof raw !== "object") return; const m = raw as { k: string; f: string; v: number; ids?: unknown; code?: unknown }; if (!isId(m.f) || m.f === this.id || m.v !== this.o.version) return; if (m.k === "seek") { this.seen.set(m.f, (this.o.now ?? Date.now)()); this.count(); } else if (m.k === "pair" && Array.isArray(m.ids) && m.ids.includes(this.id) && typeof m.code === "string" && cleanCode(m.code) === m.code && m.code.length === CODE_LEN) { const c = m.code; this.end(); this.o.found(c, false); } }
}
