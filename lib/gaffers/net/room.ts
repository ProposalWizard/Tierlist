/**
 * lib/gaffers/net/room.ts — meeting a friend (Leo, 25 Dec 2026).
 *
 * A room is only a five-letter code: a live channel both phones listen to. No
 * table, nothing stored. Neither phone is "the host", so either can drop out
 * and come back. They say hello every second; once both are ready the lower id
 * calls the match on. From then on lockstep.ts does the talking.
 *
 * Friendlies are fair: every sticker plays at the same level for both.
 */
import { CARDS, DECK_SIZE, STARTER_DECK, type CardId } from "../cards";
import { digest, newMatch, step, type Match, type Order, type Side } from "../sim";
import { BOT_DECKS, botThink, newBot } from "../bot";
import { BEAT_MS, Lockstep, type Beat, type Copy } from "./lockstep";

export const LETTERS = "BCDFGHJKLMNPQRSTVWXZ", CODE_LEN = 5;
/** Quiet this long and the match is over. */
export const GONE_MS = 30_000;
const HELLO_MS = 1000, LOST_MS = 7000;
export const newCode = () => Array.from({ length: CODE_LEN }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join("");
export const cleanCode = (t: string) => t.toUpperCase().split("").filter((c) => LETTERS.includes(c)).join("").slice(0, CODE_LEN);
export const cleanName = (t: unknown) => (typeof t === "string" ? t.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 14) : "");
const goodDeck = (d: unknown): d is CardId[] => Array.isArray(d) && d.length === DECK_SIZE && new Set(d).size === DECK_SIZE && d.every((c) => typeof c === "string" && Object.prototype.hasOwnProperty.call(CARDS, c));

export type WireState = "joining" | "on" | "lost";
export interface Wire { send(m: unknown): void; onMessage: (m: unknown) => void; onState: (s: WireState) => void; /** The phone woke up: check the line. */ wake(): void; close(): void }

export interface Setup { r: number; seed: number; ids: [string, string]; names: [string, string]; decks: [CardId[], CardId[]] }
interface Hello { k: "hi"; f: string; to: string | null; v: number; name: string; deck: CardId[]; ready: boolean; done: number }
type Msg = Hello | { k: "go"; f: string; to: string; set: Setup } | { k: "b"; f: string; to: string; r: number; b: Beat } | { k: "need"; f: string; to: string; r: number }
  | { k: "copy"; f: string; to: string; set: Setup; c: Copy } | { k: "say"; f: string; to: string; i: number } | { k: "out"; f: string; to: string; r: number; why: "quit" | "gone" } | { k: "full"; f: string; to: string } | { k: "bye"; f: string; to: string };
export interface Peer { id: string; name: string; deck: CardId[]; ready: boolean; same: boolean; done: number; mutual: boolean }
/** How a match stopped early, from this phone's side. */
export type Early = "they-quit" | "they-went" | "i-went";
/** The running game, once it is up. */
export interface Board { m: Match; adopt(m: Match): void; away(now: number): void }

let print = 0;
/** A number that changes when the rules do: two phones on different versions must not play. */
export function rulesPrint(): number {
  if (print) return print; const m = newMatch({ seed: 7, decks: [STARTER_DECK, BOT_DECKS[3].deck] }), a = newBot(0, 0.9, 1), b = newBot(1, 0.9, 2);
  while (m.tick < 900 && m.phase !== "over") step(m, [botThink(a, m, 0.05), botThink(b, m, 0.05)].filter(Boolean) as Order[]); return (print = digest(m) || 1);
}
const hash = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); h ^= h >>> 15; return Math.imul(h, 2246822519) >>> 0; };

export class Room {
  peer: Peer | null = null; state: WireState = "joining"; full = false; ready = false; playing: Setup | null = null; lock: Lockstep | null = null; board: Board | null = null;
  /** The last match, for the score when it stops early. */
  last: Match | null = null; lastSide: Side = 0; lastName = "";
  /** Matches won by me, by them, drawn: this sitting. */
  tally: [number, number, number] = [0, 0, 0];
  private done = 0; private lastHello = -1e9; private lastBeat = -1e9; private heard = 0; private fullAt = 0; private asked = 0; private lastCopy = -1e9; private lastNeed = -1e9; private over: { r: number; why: "quit" | "gone" } | null = null; private closed = false; private lastPulse = 0;
  onChange: () => void = () => {}; onStart: (set: Setup, side: Side, m: Match | null) => void = () => {}; onSay: (i: number) => void = () => {}; onEarly: (e: Early) => void = () => {};
  constructor(readonly code: string, readonly id: string, private wire: Wire, public name: string, public deck: CardId[], private clock: () => number = () => performance.now()) {
    wire.onMessage = (m) => { if (!this.closed) this.hear(m as Msg); }; wire.onState = (s) => { if (this.closed || s === this.state) return; this.state = s; if (s === "on") { if (this.lock) this.grace(this.clock()); this.hello(true); } this.onChange(); };
  }
  get side(): Side { const s = this.playing; return s ? (s.ids[0] === this.id ? 0 : 1) : 0; }
  /** Seconds since the friend was last heard, while playing. */
  quiet() { return this.lock ? (this.clock() - this.lock.lastIn) / 1000 : 0; }
  /** Six more seconds before the other phone counts as gone. */
  private grace(now: number) { const L = this.lock!; L.lastIn = Math.max(L.lastIn, now - GONE_MS + 6000); }
  private post(m: Msg) { if (this.state === "on" && !this.closed) this.wire.send(m); }

  /* ── what the screen does ── */
  set(p: { name?: string; deck?: CardId[]; ready?: boolean }) { if (p.name !== undefined) this.name = p.name; if (p.deck && p.deck.join() !== this.deck.join()) { this.deck = p.deck; this.ready = false; } if (p.ready !== undefined) this.ready = p.ready; this.hello(true); this.kick(); this.onChange(); }
  say(i: number) { if (this.peer) this.post({ k: "say", f: this.id, to: this.peer.id, i }); }
  /** The match ran to its end. */
  finish(w: "win" | "loss" | "draw") { if (!this.playing) return; this.tally[w === "win" ? 0 : w === "loss" ? 1 : 2]++; this.stop(); this.hello(true); this.onChange(); }
  /** Give up. */
  quit() { if (!this.playing) return; this.end("quit"); this.tally[1]++; this.onChange(); }
  leave() { if (this.closed) return; if (this.playing) this.end("quit"); if (this.peer) this.post({ k: "bye", f: this.id, to: this.peer.id }); this.closed = true; this.wire.close(); }
  wake() { this.wire.wake(); this.hello(true); }
  /** Our match differs from theirs: side 1 takes side 0's. */
  differ() { if (this.side === 1) this.need(); }
  /** An order was given: tell them now, not at the next beat. */
  flush() { this.lastBeat = -1e9; this.pulse(); }

  /** Call four times a second or more. */
  pulse(away = false) {
    if (this.closed) return; const now = this.clock(), slept = now - this.lastPulse > 3000; this.lastPulse = now;
    if (slept && this.lock) this.grace(now); // our phone was asleep: that silence was ours, not theirs
    if (this.playing && this.lock) {
      if (away) this.board?.away(now);
      if (now - this.lastBeat >= BEAT_MS - 15 && this.peer) { this.lastBeat = now; this.post({ k: "b", f: this.id, to: this.peer.id, r: this.playing.r, b: this.lock.beat(this.board?.m ?? null, now, away) }); }
      if (now - this.lock.lastIn > GONE_MS && this.state === "on" && !away) { this.end("gone"); this.tally[0]++; this.peer = null; this.onEarly("they-went"); this.onChange(); }
      return;
    }
    if (now - this.lastHello >= HELLO_MS) this.hello(); if (this.peer && now - this.heard > LOST_MS) { this.peer = null; this.onChange(); }
    if (this.full && now - this.fullAt > 3500) { this.full = false; this.onChange(); }
  }

  private hello(soon = false) { const now = this.clock(); if (this.playing || (soon && now - this.lastHello < 120)) return; this.lastHello = now; this.post({ k: "hi", f: this.id, to: this.peer?.id ?? null, v: rulesPrint(), name: this.name, deck: this.deck, ready: this.ready, done: this.done }); }
  private stop() { this.last = this.board?.m ?? null; this.lastSide = this.side; this.lastName = this.peer?.name ?? this.lastName; this.done = this.playing?.r ?? this.done; this.playing = null; this.lock = null; this.board = null; this.ready = false; this.heard = this.clock(); if (this.peer) this.peer.ready = false; }
  private end(why: "quit" | "gone") { const r = this.playing!.r; this.over = { r, why }; if (this.peer) this.post({ k: "out", f: this.id, to: this.peer.id, r, why }); this.stop(); }
  private begin(set: Setup, m: Copy | null) {
    if (!goodDeck(set?.decks?.[0]) || !goodDeck(set?.decks?.[1]) || !set.ids?.includes(this.id)) return; set = { ...set, names: [cleanName(set.names?.[0]) || "Gaffer", cleanName(set.names?.[1]) || "Gaffer"] };
    this.playing = set; this.over = null; this.lock = new Lockstep(this.side, this.clock()); this.asked = 0; const you = this.side === 0 ? 1 : 0; if (this.peer?.id !== set.ids[you]) this.peer = { id: set.ids[you], name: set.names[you], deck: set.decks[you], ready: false, same: true, done: 0, mutual: true };
    this.onStart(set, this.side, m ? this.lock.load(m, this.clock()) : null); this.lastBeat = -1e9; this.pulse(); this.onChange();
  }
  /** Both ready? The lower id calls it on. */
  private kick() { const p = this.peer; if (!p || this.playing || !this.ready || !p.ready || !p.mutual || !p.same || this.id > p.id) return; const r = Math.max(this.done, p.done) + 1, set: Setup = { r, seed: hash(`${this.code}/${this.id}/${p.id}/${r}`), ids: [this.id, p.id], names: [this.name, p.name], decks: [this.deck, p.deck] }; this.post({ k: "go", f: this.id, to: p.id, set }); this.begin(set, null); }
  private need() { const now = this.clock(); if (!this.peer || now - this.lastNeed < 700) return; this.lastNeed = now; this.asked = now; this.post({ k: "need", f: this.id, to: this.peer.id, r: this.playing?.r ?? 0 }); }
  private give() { const now = this.clock(); if (!this.playing || !this.board || !this.lock || !this.peer || now - this.lastCopy < 600) return; this.lastCopy = now; this.post({ k: "copy", f: this.id, to: this.peer.id, set: this.playing, c: this.lock.copy(this.board.m) }); }

  private hear(m: Msg) {
    if (!m || typeof m !== "object" || typeof m.f !== "string" || m.f === this.id || m.f.length > 40) return; const now = this.clock();
    if (m.k === "hi") return this.hi(m, now);
    if (m.to !== this.id) return; if (m.k === "full") { if (!this.peer) { this.full = true; this.fullAt = now; this.onChange(); } return; }
    if (m.k === "go" || m.k === "copy") { // a match is on
      if (this.peer && this.peer.id !== m.f) return; if (!m.set || !(m.set.r > this.done)) return;
      if (m.k === "go") { if (!this.playing) this.begin(m.set, null); return; }
      if (!m.c?.m?.teams) return; if (!this.playing) return this.begin(m.set, m.c);
      if (this.asked && m.set.r === this.playing.r && this.board && this.lock) { this.asked = 0; this.board.adopt(this.lock.load(m.c, now)); } return;
    }
    if (m.k === "b" && !this.playing) { if (this.over?.r === m.r) this.post({ k: "out", f: this.id, to: m.f, r: m.r, why: this.over.why }); else if (m.r > this.done && this.peer?.id === m.f) this.need(); else this.hello(); return; }
    if (this.peer?.id !== m.f) return;
    if (m.k === "b") { if (this.playing!.r === m.r && this.lock && !this.lock.hear(m.b, now) && this.side === 1) this.need(); }
    else if (m.k === "need") this.give();
    else if (m.k === "say") { if (Number.isInteger(m.i)) this.onSay(m.i); }
    else if (m.k === "out") { if (this.playing?.r !== m.r) return; const won = m.why === "quit"; this.tally[won ? 0 : 1]++; this.stop(); this.onEarly(won ? "they-quit" : "i-went"); this.onChange(); }
    else if (m.k === "bye") { if (this.playing) return; this.peer = null; this.onChange(); }
  }
  private hi(m: Hello, now: number) {
    if (this.playing) { // they are not in the match: finished before us, or their phone lost it
      if (m.f !== this.peer?.id) { this.post({ k: "full", f: this.id, to: m.f }); return; } if (m.done >= this.playing.r) { if (this.lock) { this.lock.theirs = 1e9; this.lock.lastIn = now; } } else { if (this.lock) this.lock.lastIn = now; this.give(); } return;
    }
    if (this.peer && this.peer.id !== m.f) { this.post({ k: "full", f: this.id, to: m.f }); return; } if (m.to && m.to !== this.id) return; if (!goodDeck(m.deck)) return;
    const was = this.peer, p: Peer = { id: m.f, name: cleanName(m.name) || "Gaffer", deck: m.deck, ready: !!m.ready && m.to === this.id, same: m.v === rulesPrint(), done: Number.isFinite(m.done) ? m.done : 0, mutual: m.to === this.id }; this.peer = p; this.heard = now; this.full = false;
    if (!was || !p.mutual) this.hello(true); if (!was || JSON.stringify(was) !== JSON.stringify(p)) this.onChange(); this.kick();
  }
}
