/**
 * Playing somebody else. The lobby is lib/party; here is what a game of chess needs on top: which side you are, each move sent once with its number,
 * the whole list sent again to anybody who lost his place, and both phones checking every move with the same rules. No picture, no buttons.
 */
import { Finder, Party, cleanCode, newCode, type MakeWire, type PartyView, type Start } from "@/lib/party/party";
import { type Side } from "@/lib/footballchess/rules";
import { dealOf, idOf } from "@/lib/footballchess/rated";
import { SAY } from "./talk";

const GAME = "footballchess", VERSION = 1, KEY = "kib-footballchess-net";
/** a turn lasts this long; the last of it is shown */ export const TURN = 60;
interface Kept { code: string; id: string; made: boolean; at: number; round: number; seed: number; moves: number[]; /** this table came from Find a match */ found?: boolean }
export interface Seat { /** the match, and the number it was dealt from: the same on both phones */ id: string; seed: number; round: number; side: Side; first: Side; deal: number; name: string; look: number }
export interface Hooks { changed: () => void; begin: (s: Seat, moves: number[]) => void; move: (n: number, m: number) => void; list: (moves: number[]) => void; asked: () => number[]; said: (i: number) => void; gaveUp: () => void; /** he says you have been away too long */ late: () => void; /** his phone has gone quiet for good, or (left) he walked away */ gone: (left: boolean) => void }
const read = (): Kept | null => { try { const k = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Kept | null; return k && typeof k.code === "string" && cleanCode(k.code) === k.code && Date.now() - k.at < 15 * 60_000 && Array.isArray(k.moves) ? k : null; } catch { return null; } };
const whole = (v: unknown, hi: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < hi;

export class Net {
  party: Party | null = null; private finder: Finder | null = null; seekAt = 0; seat: Seat | null = null; ready = false; found = false; /** you pressed Ready yourself, or Find a match did it */ private kept: Kept | null = null; private lastSaid = 0; private hisLast = 0; private wasLost = false; ended = false; /** he wants another game */ closed = false;
  constructor(private make: MakeWire, private me: { name: string; look: number }, private h: Hooks) {}
  get view(): PartyView | null { return this.party?.get() ?? null; }
  get him() { return this.view?.mates.find((m) => !m.me) ?? null; }
  get seeking() { return this.finder !== null; }
  /** a game you were in a moment ago, if the page was closed by mistake */
  static left(): { code: string } | null { const k = read(); return k && k.round > 0 ? { code: k.code } : null; }
  static forget() { try { sessionStorage.removeItem(KEY); } catch { /* nothing kept */ } }
  rename(name: string, look: number) { this.me = { name, look }; this.party?.setMe(name, look); this.h.changed(); }

  open() { this.found = false; this.enter(newCode(), true); }
  join(code: string) { this.found = false; this.enter(cleanCode(code), false); }
  back() { const k = read(); if (!k) return; this.kept = k; this.found = !!k.found; this.enter(k.code, k.made, k.id); }
  seek() { this.leave(); this.closed = false; this.seekAt = Date.now(); this.finder = new Finder(this.make("FINDM", GAME), { version: VERSION, want: 2, found: (code, made) => { this.finder = null; this.found = true; this.enter(code, made); this.h.changed(); }, changed: () => this.h.changed() }); this.h.changed(); }
  private enter(code: string, made: boolean, id?: string) {
    this.finder?.close(); this.finder = null; this.party?.close(); this.ready = false; this.seat = null; this.ended = false; this.closed = false; this.wasLost = false; const p = (this.party = new Party(this.make(code, GAME), { game: GAME, version: VERSION, max: 2, min: 2, code, name: this.me.name, look: this.me.look, made, id }));
    if (!id || !this.kept) this.kept = { code, id: p.id, made, at: Date.now(), round: 0, seed: 0, moves: [], found: this.found }; p.onStart = (s) => this.start(s); p.onSay = (f, m) => this.hear(f, m); p.onGone = (w) => { if (this.seat && w !== p.id) this.h.gone(!this.wasLost); }; p.subscribe(() => { const q = this.him; if (q) this.wasLost = q.lost; this.tryStart(); this.h.changed(); }); this.write();
  }
  setReady(on: boolean) { this.ready = on; this.party?.setReady(on); this.tryStart(); this.h.changed(); }
  private tryStart() { if (this.ready && this.party?.canStart) this.party.start(); }
  private start(s: Start) {
    const me = s.ids.indexOf(this.party!.id), him = 1 - me; if (me < 0 || s.ids.length !== 2) return; this.ready = false; this.ended = false; this.seat = { id: idOf(this.view!.code, s.round, s.seed), seed: s.seed, round: s.round, side: ((me + s.round) % 2) as Side, ...dealOf(s.seed), name: s.names[him], look: s.looks[him] % 8 };
    const k = this.kept, same = k?.round === s.round && k.seed === s.seed, moves = k && same ? k.moves : []; if (k && !same) { k.round = s.round; k.seed = s.seed; k.moves = []; } this.write(); this.h.begin(this.seat, moves); this.party!.say({ t: "ask", r: s.round });
  }
  private hear(from: string, raw: unknown) {
    const s = this.seat; if (!raw || typeof raw !== "object" || !s || from === this.party?.id) return; const m = raw as { t?: unknown; r?: unknown; n?: unknown; m?: unknown; i?: unknown; l?: unknown };
    if (m.t === "e") { const t = Date.now(); if (whole(m.i, SAY.length) && t - this.hisLast > 900) { this.hisLast = t; this.h.said(m.i); } return; } if (m.r !== s.round) return;
    if (m.t === "m" && whole(m.n, 3000) && whole(m.m, 128 * 128)) this.h.move(m.n, m.m); else if (m.t === "ask") { const l = this.h.asked(); if (l.length) this.party!.say({ t: "all", r: s.round, l }, from); } else if (m.t === "all" && Array.isArray(m.l) && m.l.length < 3000 && m.l.every((q) => whole(q, 128 * 128))) this.h.list(m.l as number[]); else if (m.t === "up") this.h.gaveUp(); else if (m.t === "late") this.h.late();
  }
  /** your move, and the list so far kept in case this page is closed */
  played(n: number, m: number) { this.party?.say({ t: "m", r: this.seat?.round, n, m }); }
  keep(moves: number[]) { if (this.kept) { this.kept.moves = moves.slice(); this.kept.at = Date.now(); this.write(); } }
  ask() { this.party?.say({ t: "ask", r: this.seat?.round }); }
  giveUp() { this.party?.say({ t: "up", r: this.seat?.round }); }
  /** you take the win because he has not moved */ claim() { this.party?.say({ t: "late", r: this.seat?.round }); }
  say(i: number) { const t = Date.now(); if (t - this.lastSaid < 1500 || !this.party) return false; this.lastSaid = t; this.party.say({ t: "e", i }); return true; }
  /** the game is over: back to the lobby together. Ready = you want another. */
  over() { this.ended = true; if (this.kept) { this.kept.round = 0; this.kept.moves = []; this.write(); } }
  again() { this.party?.again(); this.setReady(true); }
  get hisReady() { return this.him?.ready ?? false; }
  /** the phone was asleep */ wake() { this.party?.tick(); if (this.seat && !this.ended) this.ask(); }
  leave() { this.finder?.close(); this.finder = null; this.party?.close(); this.party = null; this.seat = null; this.ready = false; this.found = false; this.closed = true; this.kept = null; Net.forget(); this.h.changed(); }
  /** the page is being closed: say nothing, so you can come back */ drop() { this.finder?.close(); }
  private write() { try { if (this.kept) sessionStorage.setItem(KEY, JSON.stringify(this.kept)); } catch { /* then a closed page cannot come back */ } }
}
