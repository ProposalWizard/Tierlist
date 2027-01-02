/**
 * THE PARTY CUP ON THE LINE (no screen). Everybody keeps the same Book of moves (lib/cuprun/party.ts).
 * A player's move goes to the host; the host writes it down and sends it round. The host's book is the one that counts:
 * once a second he says how long each list is and what it adds up to, and whoever differs asks for the rest.
 * Against the computer there is no line at all: the same Book, with three careful players on a clock.
 */
import { Finder, newCode, Party, type MakeWire, type Start } from "@/lib/party/party";
import { bestAttack } from "@/lib/cuprun/bot";
import { alive, Book, PLAY_S, SHOP_S, type Act, type Entry, type Sab } from "@/lib/cuprun/party";
import * as R from "@/lib/cuprun/run";
export const GAME = "cuprun", VERSION = 1, MAX = 4, FACES = ["professor", "gaffer", "ten", "street", "metronome", "thunder", "keeper", "stylist", "ghost", "scout", "veteran", "showman"];
const BOTS: [string, string][] = [["Marge", "scout"], ["Big Col", "gaffer"], ["Nifty", "street"]], GRACE = 7;
type Msg = { k: "a"; i: number; e: Entry } | { k: "l"; s: number; i: number; e: Entry } | { k: "n"; n: [number, number][]; t: number; at: string } | { k: "q"; s: number; i: number } | { k: "b"; s: number; i: number; es: Entry[] };
const sum = (l: Entry[], n = l.length) => { let h = 7; for (const c of JSON.stringify(l.slice(0, n))) h = (h * 31 + c.charCodeAt(0)) | 0; return h; };
const good = (e: unknown): e is Entry => Array.isArray(e) && e.length === 3 && Array.isArray(e[2]) && typeof e[2][0] === "string" && JSON.stringify(e).length < 90, whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 500;
export type Where = "door" | "finding" | "room" | "play";
export class Online {
  where: Where = "door"; party: Party | null = null; finder: Finder | null = null; waiting = 1; book: Book | null = null; me = 0; names: string[] = []; faces: number[] = []; solo = false; /** seconds left in this round or window */ left = PLAY_S; n = 0; quiet = 0;
  private subs = new Set<() => void>(); private timer: ReturnType<typeof setInterval>; private ids: string[] = []; private key = ""; private hostFor = 0; private tries = 0; private bots: { at: number }[] = []; private back = false; private shut = false; private told = 0;
  constructor(private makeWire: MakeWire | undefined, private changed: () => void) { this.timer = setInterval(() => this.tick(), 1000); }
  get can() { return !!this.makeWire; } get = () => this.n; subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  private draw() { this.n++; this.changed(); this.subs.forEach((f) => f()); }
  get host() { return this.solo || !!this.party?.get().host; }
  close() { if (this.shut) return; this.shut = true; clearInterval(this.timer); this.party?.close(); this.finder?.close(); }
  leave() { this.party?.close(); this.finder?.close(); this.party = null; this.finder = null; this.book = null; this.solo = false; this.where = "door"; this.quiet = 0; remember(null); this.draw(); }

  /* ---------- getting together ---------- */
  room(code: string, made: boolean, name: string, face: number, id?: string) {
    if (!this.makeWire) return; this.finder?.close(); this.finder = null; this.party?.close(); this.back = !!id; const p = (this.party = new Party(this.makeWire(code, GAME), { game: GAME, version: VERSION, max: MAX, code, made, name, look: face, id })); this.where = "room"; this.quiet = 0; remember({ code, id: p.id });
    p.onStart = (s) => this.begin(s); p.onSay = (from, m) => this.hear(from, m); p.onGone = () => this.draw(); p.subscribe(() => this.draw()); this.draw();
  }
  find(name: string, face: number) { if (!this.makeWire) return; this.party?.close(); this.party = null; this.where = "finding"; this.quiet = 0; this.waiting = 1; this.finder = new Finder(this.makeWire("FIND", GAME), { version: VERSION, want: 2, changed: (n) => { this.waiting = n; this.draw(); }, found: (code, made) => { this.finder = null; this.room(code, made, name, face); this.party?.setReady(true); this.auto = true; } }); this.draw(); }
  private auto = false;
  computer(name: string, face: number) { this.party?.close(); this.finder?.close(); this.party = null; this.finder = null; remember(null); this.solo = true; this.me = 0; this.names = [name || "You", ...BOTS.map((b) => b[0])]; this.faces = [face, ...BOTS.map((b) => FACES.indexOf(b[1]))]; this.open(`solo-${Date.now().toString(36)}`, 4); this.bots = BOTS.map(() => ({ at: 6 + Math.random() * 5 })); }
  begin(s: Start) { this.solo = false; this.auto = false; this.ids = s.ids; this.names = s.names; this.faces = s.looks.map((l) => l % FACES.length); this.me = s.ids.indexOf(this.party!.id); this.open(`party-${s.seed}`, s.ids.length); }
  private open(seed: string, n: number) { this.book = new Book(seed, n); this.key = ""; this.hostFor = 0; this.tries = 0; this.left = PLAY_S; this.where = "play"; this.draw(); }
  again() { if (this.solo) { this.computer(this.names[0], this.faces[0]); return; } this.party?.again(); this.book = null; this.where = "room"; this.draw(); }

  /* ---------- the game ---------- */
  get seat() { return this.book!.cup.seats[this.me]; }
  run = () => this.seat.run;
  send = (a: Act) => { const b = this.book; if (!b || b.cup.phase === 2) return; this.write(this.me, [b.cup.tie, b.cup.phase as 0 | 1, a]); };
  sab(what: Sab, to: number) { this.send(["sab", what, to]); }
  /** Puts an entry in a list here and sends it on its way. */
  private write(s: number, e: Entry) { const b = this.book!, i = b.lists[s].length; if (!b.add(s, i, e)) return; if (!this.solo) this.party!.say(this.host ? { k: "l", s, i, e } : { k: "a", i, e }); this.draw(); }
  private hear(from: string, raw: unknown) {
    const b = this.book, p = this.party; if (!b || !p || !raw || typeof raw !== "object") return; const m = raw as Msg, seat = this.ids.indexOf(from), boss = p.get().mates.find((x) => x.host)?.id === from, host = this.host; if (seat < 0) return;
    if (m.k === "a" && host && whole(m.i) && good(m.e)) { const l = b.lists[seat]; if (m.i === l.length && m.e[2][0] !== "left") { if (b.add(seat, m.i, m.e)) { p.say({ k: "l", s: seat, i: m.i, e: m.e }); this.draw(); } } else if (m.i < l.length) p.say({ k: "b", s: seat, i: m.i, es: l.slice(m.i, m.i + 30) }, from); return; }
    if (m.k === "q" && whole(m.s) && whole(m.i) && b.lists[m.s]) { const es = b.lists[m.s].slice(m.i, m.i + 30); if (es.length) p.say({ k: "b", s: m.s, i: m.i, es }, from); return; }
    if ((m.k === "l" && boss && good(m.e)) || (m.k === "b" && (boss || (host && this.hostFor < 15)) && Array.isArray(m.es) && m.es.length <= 30 && m.es.every(good))) {
      if (!whole(m.s) || !whole(m.i) || !b.lists[m.s]) return; const es = m.k === "l" ? [m.e] : m.es, l = b.lists[m.s]; if (m.i > l.length) { p.say({ k: "q", s: m.s, i: l.length }, from); return; } let hit = false;
      es.forEach((e, k) => { const i = m.i + k; if (i < b.lists[m.s].length) { if (!host && JSON.stringify(b.lists[m.s][i]) !== JSON.stringify(e)) { b.redo(m.s, [...b.lists[m.s].slice(0, i), e]); hit = true; } } else if (b.add(m.s, i, e)) hit = true; }); if (hit) this.draw(); return;
    }
    if (m.k === "n" && boss && !host && Array.isArray(m.n) && m.n.length === b.n) {
      const at = `${b.cup.tie}.${b.cup.phase}`; if (m.at === at && typeof m.t === "number" && m.t >= 0 && m.t <= 300) this.left = m.t; let behind = false;
      m.n.forEach((x, s) => { if (!Array.isArray(x) || !whole(x[0])) return; const l = b.lists[s], [n, h] = x; if (l.length < n) return p.say({ k: "q", s, i: l.length }, from); if (sum(l, n) !== h) return p.say({ k: "q", s, i: 0 }, from); if (l.length > n) { if (s === this.me) l.slice(n, n + 6).forEach((e, k) => p.say({ k: "a", i: n + k, e }, from)); else { behind = true; if (this.tries < 5) p.say({ k: "b", s, i: n, es: l.slice(n, n + 30) }, from); else { b.redo(s, l.slice(0, n)); this.draw(); } } } }); this.tries = behind ? this.tries + 1 : 0;
    }
  }
  /** Once a second: the clock, the host's count, and the computer's players. */
  private tick() {
    if (this.shut) return; if (this.party) remember({ code: this.party.get().code, id: this.party.id }); if (this.where === "finding" || (this.where === "room" && (this.party?.get().mates.length ?? 1) < 2)) this.quiet++; else this.quiet = 0;
    if (this.where === "room" && this.auto && this.party) { const v = this.party.get(); if (v.mates.length > 1 && this.party.canStart) this.party.start(); } const b = this.book; if (this.where !== "play" || !b) return this.draw();
    const c = b.cup, key = `${c.tie}.${c.phase}`; if (key !== this.key) { this.key = key; this.left = c.phase === 1 ? SHOP_S : PLAY_S; this.told = 0; this.bots.forEach((x) => (x.at = c.phase === 1 ? 4 + Math.random() * 6 : 7 + Math.random() * 7)); } else this.left = Math.max(-GRACE, this.left - 1);
    if (c.phase === 2) { this.hostFor = this.host ? this.hostFor + 1 : 0; if (this.host && !this.solo) this.count(); return this.draw(); }
    if (this.solo) { this.play(b); if (this.left <= -GRACE + 1) this.write(0, [c.tie, c.phase, ["auto"]]); return this.draw(); }
    if (this.host) {
      this.hostFor++; const here = new Set(this.party!.get().mates.map((m) => m.id)), sure = this.hostFor > (this.back ? 22 : 4);
      if (this.hostFor === 1) for (let s = 0; s < b.n; s++) this.party!.say({ k: "q", s, i: b.lists[s].length });
      if (sure) this.ids.forEach((id, s) => { if (!here.has(id) && !b.cup.seats[s].out && b.cup.phase !== 2) this.write(s, [b.cup.tie, b.cup.phase as 0 | 1, ["left"]]); });
      if (this.left <= -GRACE && !this.told && (!this.back || sure || here.size > 1)) { this.told = 1; for (const s of alive(b.cup)) if (!b.cup.seats[s].done && `${b.cup.tie}.${b.cup.phase}` === key) this.write(s, [c.tie, c.phase as 0 | 1, ["auto"]]); } this.count();
    } else this.hostFor = 0; this.draw();
  }
  private count() { const b = this.book!; this.party!.say({ k: "n", n: b.lists.map((l) => [l.length, sum(l)]), t: Math.max(0, this.left), at: `${b.cup.tie}.${b.cup.phase}` }); }
  private play(b: Book) {
    this.bots.forEach((x, k) => {
      const s = k + 1, c = b.cup, q = c.seats[s]; if (q.out || q.done || c.phase === 2) return; x.at -= this.seat.done || this.seat.out ? 4 : 1; if (x.at > 0) return; const say = (a: Act) => this.write(s, [c.tie, c.phase as 0 | 1, a]), r = q.run;
      if (c.phase === 0) { const a = bestAttack(r, 6 + k * 4); x.at = 8 + Math.random() * 9; const hand = r.m.hand.map((i) => R.cardOf(r, i)); if (r.m.swaps > 1 && a.score < r.m.target * 0.3) return say(["swap", hand.filter((h) => !a.ids.includes(h.id)).sort((p, o) => p.num - o.num).slice(0, 4).map((h) => h.id)]); if (Math.random() < 0.15 + k * 0.15) { /* not everybody sees the best one */ const top = [...hand].sort((p, o) => o.num - p.num), pair = top.filter((h) => top.some((t) => t.id !== h.id && t.num === h.num)).slice(0, 2), plain = (pair.length ? pair : top.slice(0, 3)).map((h) => h.id); if (!R.blocked(r, plain)) return say(["attack", plain]); } return say(["attack", a.ids]); }
      x.at = 2 + Math.random() * 2; if (r.open) return say(r.open.from === "talk" ? ["skip"] : ["take", 0]); const i = r.shop!.goods.findIndex((g) => g && g.is !== "talk" && !R.whyNot(r, g)); if (i >= 0) return say(["buy", i]); if (!q.used && Math.random() < 0.3) { const to = alive(c).filter((t) => t !== s && !c.seats[t].due.length); if (to.length) say(["sab", Math.random() < 0.5 ? "kick" : "hush", to[Math.floor(Math.random() * to.length)]]); } say(["ready"]);
    });
  }
}
/** For a refresh: the room and who you were in it, good for a minute and a half. Gone when the tab is. */
const KEY = "cuprun-room";
export const remember = (r: { code: string; id: string } | null) => { try { if (r) sessionStorage.setItem(KEY, JSON.stringify({ ...r, t: Date.now() })); else sessionStorage.removeItem(KEY); } catch { /* private window */ } };
export const recall = (): { code: string; id: string } | null => { try { const r = JSON.parse(sessionStorage.getItem(KEY) ?? "null"); return r && Date.now() - r.t < 90000 && typeof r.code === "string" && /^[a-z0-9]{6,16}$/.test(r.id) ? r : null; } catch { return null; } };
export { newCode };
