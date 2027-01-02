/** The game at the table: whose turn it is, what a touch means, the rival, school, the puzzles, somebody online, take back and what is kept. No drawing here. */
import { GOAL, NAMES, OFF, PASSES, copy, from, kindOf, legal, move, newGame, play, sideOf, targets, to, what, type Game, type Happened, type Kind, type Side } from "@/lib/footballchess/rules";
import { chance, chancePath } from "@/lib/footballchess/think";
import { RIVALS } from "@/lib/footballchess/ladder";
import { LESSONS } from "@/lib/footballchess/lessons";
import type { Answer, Ask } from "@/lib/footballchess/worker";
import { dayNumber, holds, read, stubborn, turns, write } from "@/lib/footballchess/puzzle";
import { DAYS, PACK } from "@/lib/footballchess/puzzles";
import type { MakeWire } from "@/lib/party/party";
import type { Answer as Told, Desk } from "@/lib/footballchess/rated";
import { View, type Mark, type Room } from "./view";
import { Sound } from "./sound";
import { Net, TURN, type Seat } from "./net";
import { SAY, TALK, type Cue } from "./talk";
import { load, store, type Save } from "./save";

export const HOW = ["", "One step, any way.", "One step, any way.", "Straight, as far as he likes.", "Diagonal, as far as he likes.", "Two and one, over heads.", "Any way, as far as he likes."];
const PLURAL = ["", "keepers", "stoppers", "wingers", "playmakers", "tricksters"];
export type Page = "front" | "table" | "menu" | "rivals" | "puzzles" | "men" | "online";
export type Mode = "learn" | "cpu" | "two" | "puzzle" | "net";
export interface Puzzle { n: number; p: string; s: number[]; day: string | null; i: number }
export interface Over { win: boolean | null; title: string; line: string; facts: [string, string][] }
/** one line of the move list */
export interface Line { /** moves made once this is done */ n: number; side: Side; kind: Kind; what: Happened["what"]; to: number; hit: number; score: [number, number]; /** passes before it in the same turn */ pass: boolean }
const parse = (s: string): { n: number; p: string; s: number[] } => { const [n, p, m] = s.split("|"); return { n: Number(n), p, s: m.split(",").map(Number) }; };
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class Table {
  save: Save = load(); view: View | null = null; sound = new Sound(); mode: Mode = "cpu"; g: Game = newGame(0); rival = 0; page: Page = "table"; ready = false; broken = false; version = 0; net: Net | null = null;
  chosen = -1; busy = false; thinking = false; over: Over | null = null; shout = ""; scorer: Side = 0; step = 0; lesson = 0; puzzle: Puzzle | null = null; left = 0; fails = 0; wrong = false; done = false; hand: { x: number; y: number } | null = null; tip = ""; faces: string[] = []; busts: string[] = [];
  /** what the other one has just said */ said = ""; private saidAt = 0; /** looking back: how many moves are shown, or null for now */ past: number | null = null; hint: [number, number] | null = null; asking = false; /** seconds left online */ clock = TURN; away = false; left2 = false; /** what is on the score board and who is moving: they wait for the ball to go in */ score: [number, number] = [0, 0]; mover: Side | -1 = -1; private doing = ""; private idle = 0; private turnAt = 0; private beat: ReturnType<typeof setInterval> | undefined; private inbox: number[] = [];
  private base: Game = newGame(0); private last: number[] = []; private w: Worker | null = null; private ask = 0; private run = 0; private ears = new Set<() => void>(); private size = { w: 0, h: 0, room: { top: 0, bottom: 0, left: 0, right: 0 } as Room }; private dead = false; private began = 0; private hot = -1; private grip: { s: number; x: number; y: number; was: boolean; moved: boolean } | null = null; private goalFrom = -1; private log: { n: number; list: Line[] } = { n: -1, list: [] };
  constructor(private makeWire?: MakeWire, private desk?: Desk) {}
  hear = (f: () => void) => { this.ears.add(f); return () => { this.ears.delete(f); }; };
  private tell() { this.version++; this.ears.forEach((f) => f()); }
  /** the side you sit on */ get me(): Side { return this.mode === "net" && this.net?.seat ? this.net.seat.side : 0; }

  async start(canvas: HTMLCanvasElement, code = "") {
    this.sound.on = this.save.sound; try { const v = (this.view = new View(canvas)); v.lost = () => { this.broken = true; this.tell(); }; if (new URLSearchParams(location.search).has("test")) v.govern = false; await v.load(); if (this.dead) return; this.fit(); this.faces = ([0, 1] as Side[]).flatMap((side) => [1, 2, 3, 4, 5, 6].map((k) => v.picture({ side, k }))); } catch (e) { console.error(e); this.broken = true; this.tell(); return; }
    this.ready = true; if (this.makeWire) void this.desk?.mine().then((a) => this.heard(a)); void this.view.loadRivals().then(() => { if (this.dead) return; this.busts = RIVALS.map((_, rival) => this.view!.picture({ rival }, 440)); this.seatGuest(); this.tell(); }).catch((e) => console.error(e));
    if (code) { this.home(); this.lobby(); this.net?.join(code); } else if (this.makeWire && Net.left()) { this.home(); this.lobby(); this.net?.back(); } else if (!this.save.learnt) this.learn(); else this.home();
  }
  fit(w = this.size.w, h = this.size.h, room = this.size.room) { this.size = { w, h, room }; if (!w || !this.view) return; this.view.fit(w, h, room); this.point(); this.tell(); }
  dispose() { this.dead = true; this.run++; clearInterval(this.beat); this.net?.drop(); this.net?.party?.close(); this.w?.terminate(); this.view?.dispose(); this.sound.dispose(); }

  /* ---------- sitting down ---------- */
  private begin(g: Game) {
    this.run++; this.base = copy(g); this.g = g; this.chosen = -1; this.busy = this.thinking = this.asking = false; this.over = null; this.shout = this.said = ""; this.last = []; this.wrong = this.done = false; this.tip = ""; this.past = null; this.hint = null; this.hot = -1; this.grip = null; this.goalFrom = -1; this.mover = -1; this.doing = ""; this.score = [...g.score]; this.log = { n: -1, list: [] }; this.began = Date.now(); this.show("table"); this.view?.turnTable(this.me); this.view?.place(g, this.mode === "learn" || this.mode === "puzzle"); this.seatGuest(); if (this.view) this.view.speed = 1;
  }
  private seatGuest() { const v = this.view; if (!v || !this.busts.length) return; const i = this.page === "front" ? Math.min(this.save.beat + 1, RIVALS.length - 1) : this.mode === "cpu" ? this.rival : this.mode === "net" ? this.net?.seat?.look ?? null : null; v.guest(i); }
  private show(p: Page) { const cover = p !== "table" && p !== "front"; if (this.page === "front" && p !== "front" && !cover) this.view?.opening(false); this.page = p; this.view?.pause(cover); }
  /** the first page: the board, the men, and what there is to play */
  home() { if (this.mode === "net" && this.net?.seat && !this.over) { this.net.giveUp(); this.report((1 - this.me) as Side); } if (this.mode === "net") { this.net?.leave(); this.net = null; clearInterval(this.beat); } this.mode = "cpu"; this.puzzle = null; this.begin(newGame(0, this.save.deal)); this.page = "front"; this.view?.pause(false); this.view?.mark({}); this.view?.opening(true); this.seatGuest(); this.hand = null; this.tell(); }
  learn(n = 0) { this.mode = "learn"; this.lesson = n; this.step = 0; this.puzzle = null; this.begin({ ...read(LESSONS[n].p), score: [0, 0], first: 0, deal: 0, moves: [], over: false }); this.refresh(); }
  skip() { this.save.learnt = true; this.save.men = 6; store(this.save); this.home(); }
  meet(rival: number) { this.mode = "cpu"; this.rival = rival; this.puzzle = null; const first = (this.save.next[rival] ?? 0) as Side; this.begin(newGame(first, this.save.deal++)); this.keep(); this.refresh(); this.sound.play("whistle"); this.talk("hi"); void this.reply(); }
  two() { this.mode = "two"; this.puzzle = null; this.begin(newGame((this.save.deal & 1) as Side, this.save.deal++)); this.keep(); this.refresh(); this.sound.play("whistle"); }
  resume() { const s = this.save.game; if (!s) return; this.mode = s.mode; this.rival = Math.min(s.rival, RIVALS.length - 1); this.puzzle = null; this.begin(newGame(s.first, s.deal)); this.catchUp(s.moves); this.score = [...this.g.score]; if (this.g.over) { this.meet(this.rival); return; } this.refresh(); void this.reply(); }
  /** puts the board where these moves leave it, with no show */
  private catchUp(moves: number[]) { for (const m of moves) { if (this.g.over || !legal(this.g).includes(m)) break; if (to(m) >= GOAL) this.goalFrom = this.g.moves.length; play(this.g, m); } this.score = [...this.g.score]; this.view?.place(this.g); this.lastOf(this.g); }
  private lastOf(g: Game) { const m = g.moves[g.moves.length - 1]; this.last = m !== undefined && to(m) < GOAL && g.clock + g.passed > 0 ? [from(m), to(m)] : []; }
  get underFront() { return this.came === "front"; }
  again() { if (this.mode === "puzzle" && this.puzzle) this.solve(this.puzzle, true); else if (this.mode === "two") this.two(); else if (this.mode === "learn") this.learn(this.lesson); else if (this.mode === "net") { this.net?.again(); this.tell(); } else this.meet(this.rival); }
  daily() { const i = ((dayNumber() % DAYS.length) + DAYS.length) % DAYS.length; this.solve({ ...parse(DAYS[i]), day: today(), i }); }
  book(i: number) { this.solve({ ...parse(PACK[i]), day: null, i }); }
  solve(q: Puzzle, same = false) { this.mode = "puzzle"; this.puzzle = q; this.left = q.n; if (!same) this.fails = 0; this.begin({ ...read(q.p), score: [0, 0], first: 0, deal: 0, moves: [], over: false }); this.refresh(); }
  private came: Page = "front"; /** a page over the board; closing it goes back to where you were */
  open(p: Page) { this.sound.wake(); if (this.page === "front" || this.page === "table") this.came = this.page; this.show(p); this.sound.play("pick"); this.tell(); }
  back() { const p = this.came; if (this.page === "online" && this.net && !this.net.seat) { this.net.leave(); this.net = null; } this.page = p; this.view?.pause(false); this.sound.play("pick"); this.tell(); if (p === "table" && this.mode === "cpu" && !this.busy && this.g.turn === 1 && !this.over) void this.reply(); }
  mute() { this.save.sound = this.sound.on = !this.save.sound; store(this.save); this.sound.wake(); this.sound.play("set"); this.sound.hush(!this.sound.on); this.tell(); }
  private keep() { if (this.mode === "net") { this.net?.keep(this.g.moves); return; } this.save.game = this.mode === "cpu" || this.mode === "two" ? { mode: this.mode, rival: this.rival, first: this.base.first, deal: this.base.deal, moves: this.g.moves.slice() } : this.save.game; store(this.save); }
  private once(k: string) { if (this.save.told.includes(k)) return false; this.save.told.push(k); store(this.save); return true; }
  talk(c: Cue) { if (this.mode === "cpu") this.hearHim(TALK[this.rival][c]); }
  private hearHim(s: string) { this.said = s; const at = (this.saidAt = Date.now()); setTimeout(() => { if (this.saidAt === at && !this.dead) { this.said = ""; this.tell(); } }, 2800); this.tell(); }

  /* ---------- what is on the board ---------- */
  get mine() { return !this.busy && !this.thinking && !this.over && !this.wrong && !this.done && this.past === null && (this.mode === "two" || this.g.turn === this.me); }
  /** a goal is on for the other side */
  get danger() { const { g } = this; return this.mine && !g.passed && sideOf(g.men[g.ball]) !== g.turn && chance(g.men, g.ball); }
  /** the way to a goal for whoever has the ball, when one is on */
  goalPath() { return sideOf(this.g.men[this.g.ball]) === this.g.turn ? chancePath(this.g.men, this.g.ball, PASSES - this.g.passed) : null; }
  aims() { return this.chosen < 0 || !this.mine ? [] : targets(this.g, this.chosen); }
  /** who is off, until the next goal; men the clock took off are not counted */
  taken(side: Side): Kind[] { const on = new Set<number>(); this.g.men.forEach((m) => { if (m) on.add(m); }); const gone = OFF.slice(0, this.g.gone).map((o) => o[1]); return ([6, 3, 4, 5, 2, 1] as Kind[]).filter((k) => !on.has(side * 8 + k) && !gone.includes(k)); }
  /** school lets you do one thing at a time */
  private task(): { s: number; go: boolean } | null { if (this.mode !== "learn" || this.over) return null; const l = LESSONS[this.lesson]; return this.step === 0 ? { s: from(l.go[0]), go: false } : l.go[this.step - 1] !== undefined ? { s: to(l.go[this.step - 1]), go: true } : null; }
  refresh() {
    const { g, view: v } = this; if (!v) return; if (this.past !== null) { const q = this.at(this.past), m = q.moves[q.moves.length - 1]; v.mark({ last: m !== undefined && to(m) < GOAL && q.clock + q.passed > 0 ? [from(m), to(m)] : [], ball: q.ball }); this.hand = null; this.tell(); return; }
    const danger = this.danger, path = danger ? chancePath(g.men, g.ball) : null, le = this.task(); let aims = this.aims(); if (le?.go) aims = aims.filter((t) => t === le.s);
    v.mark({ chosen: this.mine ? this.chosen : -1, last: this.last, ball: g.ball, to: aims.map((s) => ({ s, k: what(g.men, move(this.chosen, s)) as Mark })), threat: path ?? undefined, threatBy: danger ? ((1 - g.turn) as Side) : undefined, point: le && this.mine ? le.s : undefined, hint: this.hint && this.chosen < 0 ? this.hint : undefined }); if (this.mode === "cpu" || this.mode === "net") v.feel(this.thinking || (this.mode === "net" && g.turn !== this.me && !this.over) ? "think" : this.over ? (this.over.win ? "sad" : "happy") : "calm"); this.point(); this.tell();
  }
  private point() { const le = this.task(); this.hand = le && this.view && this.mine ? this.view.spot(le.s, le.s < GOAL && this.g.men[le.s] ? 0.4 : 0) : null; }

  /** what the plate says: a short line, and a smaller one */
  get words(): [string, string] {
    const { g } = this, who = this.name(g.turn), c = g.men[this.chosen] ?? 0; if (this.over) return [this.over.title, this.over.line];
    if (this.mode === "learn") { const l = LESSONS[this.lesson]; return this.shout ? [l.done, ""] : [l.say[this.step] ?? l.done, ""]; }
    if (this.past !== null) return [`Move ${this.past} of ${g.moves.length}`, "Looking back."]; if (this.shout) return [this.mode === "puzzle" ? "Solved" : this.mode !== "two" && this.scorer === this.me ? "You score!" : `${this.name(this.scorer)} ${this.name(this.scorer) === "The Twins" ? "score" : "scores"}`, ""];
    if (this.doing) return [this.doing, ""]; if (this.mode === "puzzle") { if (this.done) return ["Solved", this.puzzle?.day ? "Back tomorrow for the next one." : "On to the next."]; if (this.wrong) return ["He gets out of it", "Look again. There is only one way."]; if (c) return [NAMES[kindOf(c)], this.chosen === g.ball ? (g.passed >= PASSES ? "No more passes this turn." : "A step, a pass or a shot.") : HOW[kindOf(c)]]; if (this.left <= 1) return ["Now score", ""]; return [`Score in ${["", "one", "two", "three"][this.left]}`, g.passed ? "Passed. You go again." : "Whatever red does."]; }
    if (this.asking) return ["Looking for a good move", ""]; if (this.hint && !c) return ["Try this", ""]; if (this.mode === "net" && this.away && g.turn !== this.me) return [`${who} has lost the line`, "Waiting for him to come back."];
    if (this.thinking || (this.mode === "net" && g.turn !== this.me)) return [this.mode === "net" ? `${who} to move` : `${who} is thinking`, this.off]; if (this.danger && !c) return ["A goal is on!", this.mode === "two" ? `${who}: block it, or take the ball.` : "Block it, or take the ball."];
    if (c) return [NAMES[kindOf(c)], this.chosen === g.ball ? (g.passed >= PASSES ? "Two passes made. A step or a shot." : "A step, a pass or a shot.") : HOW[kindOf(c)]];
    if (g.passed) return ["You go again", "Move any man, or shoot."]; return [this.mode === "two" ? `${who} to play` : "Your turn", this.tip || this.off || "Pick a man."];
  }
  name(s: Side): string { return this.mode === "cpu" ? (s ? RIVALS[this.rival].name : "You") : this.mode === "net" ? (s === this.me ? "You" : this.net?.seat?.name ?? "Player") : s ? "Red" : this.mode === "two" ? "White" : "You"; }
  private get off() { const { clock, gone } = this.g; if (this.mode === "puzzle" || gone >= OFF.length) return ""; const b = sideOf(this.g.men[this.g.ball]); if (!clock && !this.g.passed) return b === this.g.turn ? (this.mode === "two" || b === this.me ? "You have the ball." : "") : this.mode === "two" || this.g.turn === this.me ? "Win the ball." : ""; const l = Math.ceil((OFF[gone][0] - clock) / 2); return l > 4 ? "" : l < 1 ? `The ${PLURAL[gone + 1]} are about to go off.` : `No goal in ${l} ${l === 1 ? "turn" : "turns"}: ${PLURAL[gone + 1]} go off.`; }

  /* ---------- looking back, taking back ---------- */
  /** the board after the first n moves */
  private at(n: number): Game { const q = copy(this.base); for (const m of this.g.moves.slice(0, n)) play(q, m); return q; }
  get lines(): Line[] { const n = this.g.moves.length; if (this.log.n !== n) { const q = copy(this.base), list: Line[] = []; for (const m of this.g.moves) { const side = q.turn, kind = kindOf(q.men[from(m)]), pass = q.passed > 0, h = play(q, m); list.push({ n: list.length + 1, side, kind, what: h.what, to: h.to, hit: h.hit ? kindOf(h.hit) : 0, score: h.score, pass }); } this.log = { n, list }; } return this.log.list; }
  get canLook() { return this.mode !== "learn" && this.g.moves.length > 0 && !this.busy; }
  lookAt(n: number | null) { if (!this.canLook) return; const all = this.g.moves.length, k = n === null || n >= all ? null : Math.max(0, n); if (k === this.past) return; this.past = k; this.chosen = -1; this.hint = null; this.view?.place(k === null ? this.g : this.at(k), this.mode === "puzzle"); this.sound.play("set"); if (k === null) this.lastOf(this.g); this.refresh(); if (k === null) { void this.reply(); this.pump(); } }
  lookBy(d: number) { this.lookAt((this.past ?? this.g.moves.length) + d); }
  get canUndo() { return !this.busy && !this.thinking && !this.done && this.past === null && this.mode !== "learn" && this.mode !== "net" && this.g.moves.length > 0 && !(this.over && this.mode !== "cpu" && this.mode !== "two") && this.marksBefore() >= 0; }
  /** how many moves were made when you last had a turn to begin */
  private marksBefore(): number { if (this.mode === "two") return this.g.moves.length - 1; if (this.mode === "puzzle" && !this.g.passed) return -1; const q = copy(this.base); let at = -1; for (let i = 0; i < this.g.moves.length; i++) { if (q.turn === 0 && !q.passed) at = i; play(q, this.g.moves[i]); } return at; }
  undo() { if (!this.canUndo) return; const n = this.marksBefore(), q = this.at(n); this.run++; this.g = q; this.score = [...q.score]; this.chosen = -1; this.over = null; this.wrong = false; this.hint = null; this.log.n = -1; this.lastOf(q); this.view?.place(this.g, this.mode === "puzzle"); this.sound.play("set"); this.keep(); this.refresh(); }
  get canHint() { return this.mode === "cpu" && this.mine && !this.asking; }
  async help() { if (!this.canHint) return; const run = this.run, n = this.g.moves.length; this.asking = true; this.chosen = -1; this.refresh(); const m = await this.think(7); if (run !== this.run || this.g.moves.length !== n || this.dead) return; this.asking = false; this.hint = [from(m), to(m)]; this.sound.play("pick"); this.refresh(); }

  /* ---------- your finger, or your mouse ---------- */
  press(x: number, y: number) {
    this.sound.wake(); const v = this.view; if (!v || this.page !== "table") return; if (this.busy && v.busy) { v.speed = 2.6; return; } if (this.past !== null) { this.lookAt(null); return; } if (!this.mine) return; const { g } = this, le = this.task(), aims = this.aims(), men: number[] = []; g.men.forEach((m, s) => { if (m && sideOf(m) === g.turn) men.push(s); });
    if (le) { const s = v.pick(x, y, [le.s], g.turn); if (s !== le.s) return; if (le.go) void this.make(move(this.chosen, le.s)); else { this.chosen = le.s; this.step++; this.grip = { s, x, y, was: false, moved: false }; this.sound.play("pick"); this.refresh(); } return; }
    const s = v.pick(x, y, [...aims, ...men.filter((q) => !aims.includes(q))], g.turn); if (s >= 0 && s !== this.chosen && aims.includes(s)) { void this.make(move(this.chosen, s)); return; }
    if (s >= 0 && s < GOAL && men.includes(s)) { if (!targets(g, s).length) { v.refuse(s); this.sound.play("no"); return; } const was = s === this.chosen; this.grip = { s, x, y, was, moved: false }; if (!was) { this.chosen = s; this.sound.play("pick"); this.refresh(); } } else if (this.chosen >= 0) { this.chosen = -1; this.sound.play("pick"); this.refresh(); }
  }
  /** moving with him in your hand, or only looking */
  slide(x: number, y: number, mouse: boolean) {
    const v = this.view; if (!v || this.page !== "table") return; const q = this.grip; if (q && this.mine) { if (!q.moved && Math.hypot(x - q.x, y - q.y) < 9) return; q.moved = true; v.drag(q.s, x, y); const le = this.task(), aims = this.aims().filter((t) => !le || t === le.s), s = v.under(x, y), on = aims.includes(s) ? s : -1; if (on !== this.hot) { this.hot = on; v.hover(on, this.chosen, this.g.turn, true); } this.hand = null; return; }
    if (!mouse) return; if (!this.mine || this.mode === "learn") { if (this.hot !== -1) { this.hot = -1; v.hover(-1, -1, 0, false); this.point(); } return; } const { g } = this, aims = this.aims(), men: number[] = []; g.men.forEach((m, s) => { if (m && sideOf(m) === g.turn) men.push(s); }); const s = v.pick(x, y, [...aims, ...men], g.turn), lit = aims.includes(s), own = s >= 0 && men.includes(s) && s !== this.chosen, k = lit || own ? s : -1; if (k === this.hot) return; this.hot = k; v.hover(k, this.chosen, g.turn, lit, own && !lit && this.chosen < 0 ? targets(g, s) : []);
  }
  get pointing() { return this.hot >= 0; }
  lift(x: number, y: number) {
    const q = this.grip, v = this.view; this.grip = null; if (!q || !v) return; if (!q.moved) { if (q.was && this.mode !== "learn") { this.chosen = -1; this.sound.play("pick"); this.refresh(); } return; }
    this.hot = -1; v.hover(-1, -1, 0, false); const le = this.task(), aims = this.aims().filter((t) => !le || t === le.s); let s = v.under(x, y); if (!aims.includes(s)) { const near = v.pick(x, y, aims, this.g.turn); s = aims.includes(near) && near !== q.s ? near : -1; } if (s >= 0 && this.mine) { if (what(this.g.men, move(q.s, s)) === "pass" || s >= GOAL) v.drop(); void this.make(move(q.s, s)); } else { v.drop(); this.sound.play("set"); this.point(); this.tell(); }
  }
  letGo() { if (this.grip?.moved) this.view?.drop(); this.grip = null; }

  /* ---------- moves ---------- */
  /** plays it, shows it, and says who is next */
  private async make(m: number, by: "you" | "him" = "you"): Promise<boolean> {
    const run = this.run, v = this.view!, side = this.g.turn; this.busy = true; this.chosen = -1; this.tip = ""; this.hint = null; this.hot = -1; this.grip = null; v.mark({}); this.hand = null; if (this.mode === "learn") this.step++; if (to(m) >= GOAL) this.goalFrom = this.g.moves.length; const kind = kindOf(this.g.men[from(m)]), h = play(this.g, m); this.mover = side; this.doing = `${NAMES[kind]} ${h.what === "goal" ? "shoots" : h.what === "pass" ? "passes" : h.what === "take" ? `takes the ${NAMES[kindOf(h.hit)].toLowerCase()}` : "moves"}`; if (this.mode === "net" && by === "you") this.net?.played(this.g.moves.length - 1, m); this.keep(); this.turnAt = Date.now(); this.tell();
    await v.act(h, this.g, side, (n) => { this.sound.play(n); if (n === "net") { this.score = [...h.score]; this.shout = "GOAL"; this.scorer = side; this.sound.play(this.mode === "two" || this.mode === "learn" || this.mode === "puzzle" || side === this.me ? "win" : "lose"); this.talk(side === this.me ? "concede" : "score"); this.tell(); } }); if (run !== this.run || this.dead) return false; v.speed = 1; this.score = [...this.g.score];
    if (this.mode === "learn") { await this.taught(h, run); return true; }
    if (h.what === "goal") {
      this.last = []; if (this.mode === "puzzle") { this.shout = this.doing = ""; this.mover = -1; this.busy = false; this.solved(); return true; } if (h.over) { this.shout = this.doing = ""; this.mover = -1; this.busy = false; this.finish(side); return true; }
      this.shout = ""; this.tell(); await v.regroup(this.g, () => this.sound.play("back")); if (run !== this.run) return false; this.sound.play("whistle");
    } else this.last = [h.from, h.to];
    this.busy = false; this.mover = -1; this.doing = ""; if (h.offKind) this.tip = `The ${PLURAL[h.offKind]} are off.`; else if (h.what === "take" && by === "you" && this.mode === "cpu" && this.once("take")) this.tip = "He is off until the next goal."; if (h.what === "take" && by === "him" && this.g.moves.length % 2) this.talk("take");
    if (by === "you" && this.mode === "puzzle" && h.what !== "pass") { void this.judge(); return true; }
    if (h.what === "pass" && by === "you" && targets(this.g, h.to).some((t) => t >= GOAL)) this.chosen = h.to; this.refresh(); if (this.mine && this.danger) this.sound.play("warn"); if (this.mode === "cpu") void this.reply(); this.pump(); return true;
  }
  /** the next thing to learn, or the next man */
  private async taught(h: Happened, run: number) {
    const l = LESSONS[this.lesson]; if (l.go[this.step - 1] !== undefined) { if (h.what !== "pass") { this.g.turn = 0; this.g.passed = 0; } this.chosen = h.to; this.last = []; this.busy = false; this.refresh(); return; }
    if (l.win === "BLOCKED") { this.shout = l.win; this.scorer = 0; this.sound.play("win"); this.view?.ground?.noise(1, 0.05); this.tell(); await wait(1500); if (run !== this.run) return; }
    this.save.learnt = true; this.save.men = Math.max(this.save.men, this.lesson + 1); store(this.save); await wait(350); if (run !== this.run || this.dead) return; if (LESSONS[this.lesson + 1]) this.learn(this.lesson + 1); else this.meet(Math.min(this.save.beat + 1, RIVALS.length - 1));
  }
  private async reply() {
    if (this.mode !== "cpu" || this.g.turn !== 1 || this.over || this.busy || this.thinking || this.past !== null || this.page === "front") return; const run = this.run; this.thinking = true; this.refresh(); const t0 = Date.now(), m = await this.think(this.rival); if (run !== this.run || this.dead) return; await wait(Math.max(0, (this.g.passed ? 260 : 620) - (Date.now() - t0))); if (run !== this.run || this.dead) return; this.thinking = false; if (this.past !== null) return; await this.make(m, "him");
  }
  /** He thinks beside the picture. If the phone will not allow that, he thinks less, here. */
  private think(rival: number): Promise<number> {
    const q: Ask = { id: ++this.ask, first: this.base.first, deal: this.base.deal, moves: this.g.moves.slice(), rival, ms: 700 }, here = () => import("@/lib/footballchess/worker").then((w) => w.answer({ ...q, ms: 130 }).m);
    if (!this.w) { try { const own = (globalThis as { __KIB_ASSETS?: string }).__KIB_ASSETS; this.w = own !== undefined ? new Worker(`${own}/js/think.js`) : new Worker(new URL("../../lib/footballchess/worker.ts", import.meta.url)); } catch { return here(); } }
    const w = this.w; return new Promise((done) => { const end = (m: number) => { clearTimeout(late); w.removeEventListener("message", got); w.removeEventListener("error", bad); done(m); }, got = (e: MessageEvent<Answer>) => { if (e.data.id === q.id) end(e.data.m); }, bad = () => { this.w = null; void here().then(end); }, late = setTimeout(() => { w.terminate(); bad(); }, 4000); w.addEventListener("message", got); w.addEventListener("error", bad); w.postMessage(q); });
  }
  private facts(): [string, string][] { const l = this.lines, me = this.mode === "two" ? 0 : this.me, n = (f: (x: Line) => boolean) => l.filter(f).length, turnsMade = n((x) => x.side === me && x.what !== "pass"), s = Math.round((Date.now() - this.began) / 1000); return this.mode === "two" ? [["Turns", String(n((x) => x.what !== "pass"))], ["Men taken", String(n((x) => x.what === "take"))], ["Passes", String(n((x) => x.what === "pass"))]] : [["Turns", String(turnsMade)], ["Men taken", String(n((x) => x.side === me && x.what === "take"))], ["Time", `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`]]; }
  private finish(side: Side) {
    const won = side === this.me, s = this.g.score, line = `${Math.max(...s)}-${Math.min(...s)}`, facts = this.facts(); this.view?.feel(won ? "sad" : "happy"); if (this.mode === "two") this.over = { win: null, title: side ? "Red wins" : "White wins", line, facts };
    else if (this.mode === "net") { const him = this.net?.seat?.name ?? "Player"; this.save.met[won ? 0 : 1]++; this.over = { win: won, title: won ? "You win" : `${him} wins`, line, facts }; this.net?.over(); this.report(side); }
    else { this.save.next[this.rival] = 1 - this.base.first; this.save.run = won ? this.save.run + 1 : 0; if (won) { this.save.beat = Math.max(this.save.beat, this.rival); this.save.wins[this.rival] = (this.save.wins[this.rival] ?? 0) + 1; } this.over = { win: won, title: won ? "You win" : `${RIVALS[this.rival].name} ${this.rival === 5 ? "win" : "wins"}`, line, facts }; this.talk(won ? "lose" : "win"); }
    if (this.mode !== "net") this.save.game = null; store(this.save); this.sound.play("full"); this.refresh();
  }
  /** the winning goal again, slower and from the side */
  async replay() { if (!this.over || this.goalFrom < 0 || this.busy) return; const run = this.run, q = this.at(this.goalFrom), m = this.g.moves[this.goalFrom]; this.busy = true; this.view!.place(q); this.view!.mark({}); this.tell(); await wait(250); if (run !== this.run) return; const side = q.turn, h = play(q, m); this.view!.speed = 0.6; await this.view!.act(h, q, side, (n) => this.sound.play(n), true); if (run !== this.run) return; this.view!.speed = 1; await wait(500); if (run !== this.run) return; this.busy = false; this.refresh(); }

  /* ---------- puzzles ---------- */
  private async judge() {
    const run = this.run, p = this.puzzle!, q = { ...this.g, passed: 0 }; this.left--; const start = read(p.p); let good: boolean; if (this.left === p.n - 1) { let e = { ...start, score: [0, 0] as [number, number], first: 0 as Side, deal: 0, moves: [], over: false } as Game; e = copy(e); for (const m of p.s) play(e, m); good = write(e) === write(q); } else good = this.left > 0 && holds(q, this.left);
    this.busy = true; this.refresh(); await wait(480); if (run !== this.run) return; this.busy = false;
    const all = turns(q), t = good ? stubborn(q, this.left) : (chance(q.men, q.ball) && sideOf(q.men[q.ball]) === 1 ? null : all.find((r) => sideOf(r.end.men[r.end.ball]) === 1) ?? all.find((r) => !chance(r.end.men, r.end.ball)) ?? all[0]);
    if (t) for (const m of t.moves) { if (!(await this.step1(m, run))) return; } if (good && this.left > 0) { this.refresh(); return; } this.wrong = true; this.fails++; this.sound.play("no"); this.refresh();
  }
  private async step1(m: number, run: number) { const v = this.view!, side = this.g.turn, h = play(this.g, m); this.busy = true; v.mark({}); await v.act(h, this.g, side, (n) => this.sound.play(n)); if (run !== this.run) return false; this.busy = false; this.last = [h.from, h.to]; return true; }
  /** after two misses: the answer, played for you */
  async answer() { const p = this.puzzle; if (!p) return; this.solve(p, true); const run = this.run; for (const m of p.s) { this.busy = true; await wait(500); if (run !== this.run) return; if (!(await this.step1(m, run))) return; } this.save.days = p.day ? { ...this.save.days, [p.day]: this.save.days[p.day] ?? 2 } : this.save.days; store(this.save); this.busy = false; void this.judge(); }
  private solved() { const p = this.puzzle!; this.done = true; if (p.day) { if (this.save.days[p.day] !== 2) this.save.days[p.day] = 1; } else if (!this.save.solved.includes(p.i)) this.save.solved.push(p.i); store(this.save); this.refresh(); }

  /* ---------- somebody online ---------- */
  get canOnline() { return !!this.makeWire; }
  /** the page where you meet; the line itself opens when you pick something there */
  lobby() { this.open("online"); if (!this.makeWire || this.net) return; if (!this.save.name) { this.save.name = `Player ${10 + Math.floor(Math.random() * 90)}`; store(this.save); }
    const net = (this.net = new Net(this.makeWire, { name: this.save.name, look: this.save.look }, { changed: () => { if (this.net !== net) return; const q = net.him; this.away = !!net.seat && (!q || q.lost); if (net.found && !net.ready && !net.seat && this.page === "online") net.setReady(true); this.tell(); }, begin: (s, moves) => this.sit(s, moves), move: (n, m) => this.his(n, m), list: (l) => this.list(l), asked: () => this.g.moves.slice(), said: (i) => this.hearHim(SAY[i]), gaveUp: () => this.byDefault("gave up"), /* believed only if this phone agrees that your time was up */ late: () => { if (this.mode === "net" && !this.over && this.g.turn === this.me && Date.now() - this.turnAt > TURN * 1000) this.byDefault("", false); }, gone: (left) => { if (left) this.byDefault("has left"); else { this.left2 = true; this.tell(); } } })); this.tell(); }
  /** somebody has turned up while you were playing something else */
  get calling() { return this.page !== "online" && this.net && !this.net.seat && this.net.him ? this.net.him.name : ""; }
  answerCall() { this.open("online"); this.net?.setReady(true); }
  iAm(name: string, look: number) { this.save.name = name; this.save.look = look; store(this.save); this.net?.rename(name || "Player", look); this.tell(); }
  private sit(s: Seat, moves: number[]) { this.mode = "net"; this.puzzle = null; this.inbox = []; this.away = this.left2 = false; this.idle = 0; this.came = "table"; this.begin(newGame(s.first, s.deal)); this.sitRated(s); if (moves.length) { this.catchUp(moves); if (this.g.over) { this.finish(this.g.score[0] > this.g.score[1] ? 0 : 1); return; } } this.turnAt = Date.now(); this.refresh(); this.sound.play("whistle"); clearInterval(this.beat); this.beat = setInterval(() => this.second(), 500); }
  /* ---------- the rating: only for two strangers from Find a match, and only when the site says so ---------- */
  /** what the site last said about you; null until it has */ standing: Told | null = null; /** his number, once he has sat down to a rated match too */ hisRating: number | null = null; /** what this match did to your number */ swing: { before: number; after: number } | "waiting" | "void" | "friendly" | null = null; private rated = "";
  get rating(): number | null { const s = this.standing; return s?.on && s.signedIn ? s.me.rating : null; }
  /** ratings are open, and you are not signed in */ get couldSignIn() { const s = this.standing; return !!s?.on && !s.signedIn; }
  signIn() { this.desk?.signIn(); }
  private heard(a: Told | null) { if (!a || this.dead) return; this.standing = a; this.tell(); }
  /** tells the site you are here; asks again until he is too */
  private sitRated(s: Seat) {
    this.hisRating = this.swing = null; this.rated = ""; if (!this.desk || !this.net?.found || this.rating === null) { this.swing = "friendly"; return; } const id = (this.rated = s.id); let tries = 0;
    const ask = async () => { const a = await this.desk!.sit(s.id, s.seed, s.side); if (this.rated !== id || this.dead) return; this.heard(a); if (a?.on && a.signedIn) { if (a.him) { this.hisRating = a.him.rating; this.tell(); return; } if (a.match === "friendly") { this.rated = ""; this.swing = "friendly"; this.tell(); return; } } if (++tries < 12 && !this.over) setTimeout(() => void ask(), 1000 + tries * 400); else if (this.hisRating === null && !this.over) { this.rated = ""; this.swing = "friendly"; this.tell(); } }; void ask();
  }
  private report(winner: Side) {
    const id = this.rated; if (!id || !this.desk) { if (this.mode === "net") this.swing = "friendly"; return; } this.rated = ""; if (this.hisRating === null) { this.swing = "friendly"; return; } this.swing = "waiting"; const seat = this.net?.seat; let tries = 0;
    const got = (a: Told | null) => { if (this.dead || (this.net?.seat && this.net.seat !== seat)) return; if (a?.on && a.signedIn) { this.standing = a; if (a.match === "counted") { this.swing = { before: a.before!, after: a.after! }; this.hisRating = a.him?.rating ?? this.hisRating; } else if (a.match === "void" || a.match === "friendly") this.swing = a.match; this.tell(); } if (this.swing === "waiting" && ++tries < 40) setTimeout(() => void (a ? this.desk!.look(id) : this.desk!.report(id, winner, moves)).then(got), tries < 10 ? 1200 : 15000); }, moves = this.g.moves.slice(); void this.desk.report(id, winner, moves).then(got);
  }
  /** his move has come: it must be the next one, his to make, and allowed */
  private his(n: number, m: number) { if (this.mode !== "net" || this.over) return; const due = this.g.moves.length + this.inbox.length; if (n < due) return; if (n > due) { this.net?.ask(); return; } this.inbox.push(m); this.pump(); }
  private pump() { if (this.mode !== "net" || this.busy || this.over || !this.inbox.length) return; if (this.past !== null) { this.past = null; this.view?.place(this.g); } const m = this.inbox.shift()!; if (this.g.turn === this.me || !legal(this.g).includes(m)) { this.inbox = []; this.net?.ask(); return; } this.left2 = false; void this.make(m, "him"); }
  /** the whole game so far, after one of you lost his place: believed only if it goes on from what is here, by the rules, and only his side moved (or this phone has just come back) */
  private list(l: number[]) {
    if (this.mode !== "net" || this.over || l.length <= this.g.moves.length + this.inbox.length) return; const mine = this.g.moves, q = copy(this.base); if (mine.some((m, i) => l[i] !== m)) return; for (let i = 0; i < l.length; i++) { if (q.over || !legal(q).includes(l[i])) return; if (i >= mine.length && q.turn === this.me && mine.length) return; play(q, l[i]); }
    if (!mine.length && !this.busy) { this.run++; this.g = copy(this.base); this.catchUp(l); this.keep(); this.turnAt = Date.now(); this.log.n = -1; if (this.g.over) this.finish(this.g.score[0] > this.g.score[1] ? 0 : 1); else this.refresh(); } else { this.inbox = l.slice(mine.length); this.pump(); }
  }
  /** twice a second: the clock. It is gentle: when it runs out your men make a plain move for you, and only three in a row gives the game away */
  private second() {
    if (this.mode !== "net" || this.over) return; if (this.busy || this.away) { this.turnAt += 500; return; } const c = Math.max(0, TURN - Math.floor((Date.now() - this.turnAt) / 1000)); if (c !== this.clock) { this.clock = c; if (c <= 10 && c > 0 && this.g.turn === this.me) this.sound.play("tick"); this.tell(); }
    if (c === 0 && this.g.turn === this.me && !this.thinking) { const run = this.run, n = this.g.moves.length; this.past = null; this.thinking = true; if (++this.idle >= 3) { this.net?.giveUp(); this.thinking = false; this.byDefault("", false); return; } void this.think(2).then((m) => { if (run !== this.run || this.g.moves.length !== n) return; this.thinking = false; this.turnAt = Date.now(); void this.make(m); }); }
  }
  /** he may be asleep: after this long you may take the win */
  get canClaim() { return this.mode === "net" && !this.over && (this.left2 || (this.g.turn !== this.me && !this.away && Date.now() - this.turnAt > (TURN + 15) * 1000)); }
  claim() { if (this.canClaim) { this.net?.claim(); this.byDefault("did not come back"); } }
  private byDefault(how: string, won = true) { if (this.mode !== "net" || this.over) return; this.run++; const him = this.net?.seat?.name ?? "Player"; this.busy = this.thinking = false; this.shout = this.doing = ""; this.mover = -1; this.past = null; this.view?.place(this.g); this.save.met[won ? 0 : 1]++; store(this.save); this.over = { win: won, title: won ? "You win" : `${him} wins`, line: won ? `${him} ${how}.` : "You ran out of time.", facts: this.facts() }; this.net?.over(); this.report((won ? this.me : 1 - this.me) as Side); this.sound.play(won ? "win" : "lose"); this.refresh(); }
  giveUp() { if (this.mode !== "net") return; this.net?.giveUp(); this.byDefault("", false); if (this.over) { this.over.line = "You gave up."; } this.page = "table"; this.view?.pause(false); this.tell(); }
  say(i: number) { if (this.net?.say(i)) { this.mySaid = SAY[i]; const at = (this.mySaidAt = Date.now()); setTimeout(() => { if (at === this.mySaidAt) { this.mySaid = ""; this.tell(); } }, 2200); this.sound.play("pick"); this.tell(); } }
  mySaid = ""; private mySaidAt = 0;
  wake() { this.net?.wake(); }
}
