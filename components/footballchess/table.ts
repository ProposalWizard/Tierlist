/** The game at the table: whose turn it is, what a tap means, the rival, the puzzles, undo and what is kept. No drawing here. */
import { GOAL, NAMES, OFF, copy, from, kindOf, legal, move, newGame, play, sideOf, targets, to, what, type Game, type Side } from "@/lib/footballchess/rules";
import { PASSES } from "@/lib/footballchess/rules";
import { chance, chancePath } from "@/lib/footballchess/think";
import { RIVALS } from "@/lib/footballchess/ladder";
import type { Answer, Ask } from "@/lib/footballchess/worker";
import { dayNumber, holds, read, stubborn, turns, write } from "@/lib/footballchess/puzzle";
import { DAYS, PACK } from "@/lib/footballchess/puzzles";
import { View, type Mark } from "./view";
import { Sound } from "./sound";
import { load, store, type Save } from "./save";

export const HOW = ["", "One step, any way.", "One step, any way.", "Straight, as far as he likes.", "Diagonal, as far as he likes.", "Two and one, over heads.", "Any way, as far as he likes."];
const PLURAL = ["", "keepers", "stoppers", "wingers", "playmakers", "tricksters"];
/** the first minute: three taps to a goal */
const LESSON = "K03S10T15P22F46s52k59w42t3322";
export type Page = "table" | "menu" | "rivals" | "puzzles" | "men";
export interface Puzzle { n: number; p: string; s: number[]; day: string | null; i: number }
export interface Over { win: boolean | null; title: string; line: string }
const parse = (s: string): { n: number; p: string; s: number[] } => { const [n, p, m] = s.split("|"); return { n: Number(n), p, s: m.split(",").map(Number) }; };
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

const who1 = (t: Table) => (t.mode === "cpu" ? RIVALS[t.rival].name : "Red");
export class Table {
  save: Save = load(); view: View | null = null; sound = new Sound(); mode: "learn" | "cpu" | "two" | "puzzle" = "learn"; g: Game = newGame(0); rival = 0; page: Page = "table"; ready = false; broken = false; version = 0;
  chosen = -1; busy = false; thinking = false; over: Over | null = null; shout = ""; scorer: Side = 0; step = 0; puzzle: Puzzle | null = null; left = 0; fails = 0; wrong = false; done = false; hand: { x: number; y: number } | null = null; tip = ""; faces: string[] = [];
  private base: Game = newGame(0); private last: number[] = []; private w: Worker | null = null; private ask = 0; private wait: ((m: number) => void) | null = null; private run = 0; private ears = new Set<() => void>(); private size = { w: 0, h: 0, top: 0, bottom: 0 }; private dead = false;
  hear = (f: () => void) => { this.ears.add(f); return () => { this.ears.delete(f); }; };
  private tell() { this.version++; this.ears.forEach((f) => f()); }

  async start(canvas: HTMLCanvasElement) {
    this.sound.on = this.save.sound; try { const v = (this.view = new View(canvas)); v.lost = () => { this.broken = true; this.tell(); }; await v.load(); if (this.dead) return; this.fit(); this.faces = [1, 2, 3, 4, 5, 6].map((k) => v.picture(1, k)).concat([1, 2, 3, 4, 5, 6].map((k) => v.picture(0, k))); } catch (e) { console.error(e); this.broken = true; this.tell(); return; }
    this.ready = true; const s = this.save.game; if (!this.save.learnt) this.learn(); else if (s && s.moves.length) this.resume(); else this.meet(Math.min(this.save.beat + 1, RIVALS.length - 1));
  }
  fit(w = this.size.w, h = this.size.h, top = this.size.top, bottom = this.size.bottom) { this.size = { w, h, top, bottom }; if (!w || !this.view) return; this.view.fit(w, h, top, bottom); this.point(); this.tell(); }
  dispose() { this.dead = true; this.run++; this.w?.terminate(); this.view?.dispose(); this.sound.dispose(); }

  /* ---------- sitting down ---------- */
  private begin(g: Game) { this.run++; this.wait = null; this.base = copy(g); this.g = g; this.chosen = -1; this.busy = this.thinking = false; this.over = null; this.shout = ""; this.last = []; this.wrong = this.done = false; this.tip = ""; this.page = "table"; this.view?.place(g, this.mode === "learn" || this.mode === "puzzle"); }
  learn() { this.mode = "learn"; this.step = 0; const p = read(LESSON); this.begin({ ...p, score: [0, 0], first: 0, deal: 0, moves: [], over: false }); this.refresh(); }
  meet(rival: number) { this.mode = "cpu"; this.rival = rival; this.puzzle = null; const first = (this.save.next[rival] ?? 0) as Side; this.begin(newGame(first, this.save.deal++)); this.keep(); this.refresh(); void this.reply(); }
  two() { this.mode = "two"; this.puzzle = null; this.begin(newGame((this.save.deal & 1) as Side, this.save.deal++)); this.keep(); this.refresh(); }
  resume() { const s = this.save.game; if (!s) return; this.mode = s.mode; this.rival = Math.min(s.rival, RIVALS.length - 1); this.puzzle = null; this.begin(newGame(s.first, s.deal)); for (const m of s.moves) { if (this.g.over || !legal(this.g).includes(m)) break; play(this.g, m); } if (this.g.over) { this.meet(this.rival); return; } this.view?.place(this.g); const m = this.g.moves[this.g.moves.length - 1]; if (m !== undefined && to(m) < GOAL && this.g.clock + this.g.passed > 0) this.last = [from(m), to(m)]; this.refresh(); void this.reply(); }
  again() { if (this.mode === "puzzle" && this.puzzle) this.solve(this.puzzle, true); else if (this.mode === "two") this.two(); else if (this.mode === "learn") this.learn(); else this.meet(this.rival); }
  daily() { const i = ((dayNumber() % DAYS.length) + DAYS.length) % DAYS.length; this.solve({ ...parse(DAYS[i]), day: today(), i }); }
  book(i: number) { this.solve({ ...parse(PACK[i]), day: null, i }); }
  solve(q: Puzzle, same = false) { this.mode = "puzzle"; this.puzzle = q; this.left = q.n; if (!same) this.fails = 0; this.begin({ ...read(q.p), score: [0, 0], first: 0, deal: 0, moves: [], over: false }); this.refresh(); }
  open(p: Page) { this.page = p; this.sound.play("pick"); this.tell(); }
  back() { this.page = "table"; this.tell(); if (this.mode === "cpu" && !this.busy && this.g.turn === 1 && !this.over) void this.reply(); }
  mute() { this.save.sound = this.sound.on = !this.save.sound; store(this.save); this.sound.play("set"); this.tell(); }
  private keep() { this.save.game = this.mode === "cpu" || this.mode === "two" ? { mode: this.mode, rival: this.rival, first: this.base.first, deal: this.base.deal, moves: this.g.moves.slice() } : this.save.game; store(this.save); }
  private once(k: string) { if (this.save.told.includes(k)) return false; this.save.told.push(k); store(this.save); return true; }

  /* ---------- what is on the board ---------- */
  get mine() { return !this.busy && !this.thinking && !this.over && !this.wrong && !this.done && (this.mode === "two" || this.g.turn === 0); }
  /** a goal is on for the other side */
  get danger() { const { g } = this; return this.mine && this.mode !== "learn" && !g.passed && sideOf(g.men[g.ball]) !== g.turn && chance(g.men, g.ball); }
  /** the way to a goal for whoever has the ball, when one is on */
  goalPath() { return sideOf(this.g.men[this.g.ball]) === this.g.turn ? chancePath(this.g.men, this.g.ball, PASSES - this.g.passed) : null; }
  private aims() { return this.chosen < 0 || !this.mine ? [] : targets(this.g, this.chosen); }
  /** the lesson lets you do one thing at a time */
  private lesson(): { s: number; go: boolean } | null { if (this.mode !== "learn" || this.over) return null; return [{ s: 22, go: false }, { s: 46, go: true }, { s: GOAL + 4, go: true }][this.step] ?? null; }
  refresh() {
    const { g, view: v } = this; if (!v) return; const danger = this.danger, path = danger ? chancePath(g.men, g.ball) : null, le = this.lesson(); let aims = this.aims(); if (le && le.go) aims = aims.filter((t) => t === le.s);
    v.mark({ chosen: this.mine ? this.chosen : -1, last: this.last, to: aims.map((s) => ({ s, k: what(g.men, move(this.chosen, s)) as Mark })), threat: path ?? undefined, threatBy: danger ? ((1 - g.turn) as Side) : undefined, point: le && this.mine ? le.s : undefined }); this.point(); this.tell();
  }
  private point() { const le = this.lesson(); this.hand = le && this.view && this.mine ? this.view.spot(le.s, le.s < GOAL ? 0.35 : 0) : null; }

  /** what the plate at the bottom says */
  get words(): [string, string] {
    const { g } = this, who = this.mode === "cpu" ? RIVALS[this.rival].name : g.turn ? "Red" : "Pale", c = g.men[this.chosen] ?? 0; if (this.over) return [this.over.title, this.over.line]; if (this.shout) return this.mode === "learn" ? ["That is all there is to it", "Move a man, or play the ball."] : this.mode === "puzzle" ? ["Solved", ""] : [this.mode === "cpu" && !this.scorer ? "You score!" : `${this.scorer ? who1(this) : "Pale"} scores`, "Everybody back for the kick-off."];
    if (this.mode === "learn") return [["Tap the man on the ball", "Pass to your striker", "Pass, and you go again. Shoot!"][this.step] ?? "", ["", "The marks show where he can play it.", ""][this.step] ?? ""];
    if (this.mode === "puzzle") { if (this.done) return ["Solved", this.puzzle?.day ? "Back tomorrow for the next one." : "On to the next."]; if (this.wrong) return ["He gets out of it", "Look again. There is only one way."]; if (c) return [NAMES[kindOf(c)], this.chosen === g.ball ? (g.passed >= PASSES ? "No more passes this turn." : "On the ball: a step, a pass or a shot.") : HOW[kindOf(c)]]; if (this.left <= 1) return ["Now score", ""]; return [`Score in ${["", "one", "two", "three"][this.left]}`, g.passed ? "Passed. You go again." : "Whatever red does."]; }
    if (this.thinking) return [`${who} is thinking`, this.off]; if (this.danger && !c) return ["A goal is on!", this.mode === "two" ? `${who}: block it, or take the man on the ball.` : "Block it, or take the man on the ball."];
    if (c) return [NAMES[kindOf(c)], this.chosen === g.ball ? (g.passed >= PASSES ? "Two passes made. A step or a shot." : "On the ball: a step, a pass or a shot.") : HOW[kindOf(c)]];
    if (g.passed) return ["You go again", "Move any man, or shoot."]; return [this.mode === "two" ? `${who} to play` : "Your turn", this.tip || this.off || "Tap a man."];
  }
  private get off() { const { clock, gone } = this.g; if (this.mode === "puzzle" || gone >= OFF.length) return ""; if (!clock && !this.g.passed) return this.mode === "cpu" ? (this.g.turn ? "You have the ball." : `${RIVALS[this.rival].name} has the ball. You move first.`) : `${this.g.turn ? "Pale has" : "Red has"} the ball.`; const l = Math.ceil((OFF[gone][0] - clock) / 2); return l > 4 ? "" : l < 1 ? `The ${PLURAL[gone + 1]} are about to go off.` : `No goal in ${l} ${l === 1 ? "turn" : "turns"}: ${PLURAL[gone + 1]} go off.`; }
  get canUndo() { return !this.busy && !this.thinking && !this.done && this.mode !== "learn" && this.g.moves.length > 0 && !(this.over && this.mode !== "cpu" && this.mode !== "two") && this.marksBefore() >= 0; }
  /** how many moves were made when you last had a turn to begin */
  private marksBefore(): number { if (this.mode === "two") return this.g.moves.length - 1; if (this.mode === "puzzle" && !this.g.passed) return -1; const q = copy(this.base); let at = -1; for (let i = 0; i < this.g.moves.length; i++) { if (q.turn === 0 && !q.passed) at = i; play(q, this.g.moves[i]); } return at; }
  undo() { if (!this.canUndo) return; const n = this.marksBefore(), moves = this.g.moves.slice(0, n); const q = copy(this.base); for (const m of moves) play(q, m); this.run++; this.g = q; this.chosen = -1; this.over = null; this.wrong = false; const m = moves[moves.length - 1]; this.last = m !== undefined && to(m) < GOAL && q.clock + q.passed > 0 ? [from(m), to(m)] : [];  this.view?.place(this.g, this.mode === "puzzle"); this.sound.play("set"); this.keep(); this.refresh(); }

  /* ---------- your finger ---------- */
  tap(x: number, y: number) {
    this.sound.wake(); if (!this.view || !this.mine || this.page !== "table") return; const { g } = this, le = this.lesson(), aims = this.aims(), men: number[] = []; g.men.forEach((m, s) => { if (m && sideOf(m) === g.turn) men.push(s); });
    if (le) { const s = this.view.pick(x, y, [le.s], g.turn); if (s !== le.s) return; if (le.go) { this.step++; void this.make(move(this.chosen, le.s)); } else { this.chosen = le.s; this.step++; this.sound.play("pick"); this.refresh(); } return; }
    const s = this.view.pick(x, y, [...aims, ...men.filter((q) => !aims.includes(q))], g.turn);
    if (s >= 0 && s !== this.chosen && aims.includes(s)) { void this.make(move(this.chosen, s)); return; }
    if (s >= 0 && s < GOAL && men.includes(s) && s !== this.chosen) { if (!targets(g, s).length) { this.view.shake(s); this.sound.play("no"); return; } this.chosen = s; this.sound.play("pick"); } else { if (this.chosen >= 0) this.sound.play("pick"); this.chosen = -1; } this.refresh();
  }

  /* ---------- moves ---------- */
  /** plays it, shows it, and says who is next */
  private async make(m: number, by: "you" | "him" = "you"): Promise<boolean> {
    const run = this.run, v = this.view!, side = this.g.turn; this.busy = true; this.chosen = -1; this.tip = ""; v.mark({}); this.hand = null; const h = play(this.g, m); this.keep(); this.tell();
    const cheer = () => { this.shout = "GOAL"; this.scorer = side; this.sound.play(this.mode !== "cpu" || side === 0 ? "win" : "lose"); this.tell(); };
    await v.act(h, this.g, side, (n) => { this.sound.play(n); if (n === "net") cheer(); }); if (run !== this.run || this.dead) return false; this.shout = "";
    if (h.what === "goal") {
      this.last = []; if (this.mode === "learn") { this.save.learnt = true; store(this.save); this.busy = false; this.mode = "cpu"; this.rival = 0; this.g = newGame(0); this.base = copy(this.g); await v.regroup(this.g, () => this.sound.play("back")); if (run !== this.run) return false; this.tip = "First to two goals. You are the pale wood."; this.keep(); this.refresh(); return true; }
      if (this.mode === "puzzle") { this.busy = false; this.solved(); return true; } if (h.over) { this.busy = false; this.finish(side); return true; }
      await v.regroup(this.g, () => this.sound.play("back")); if (run !== this.run) return false; this.last = [];
    } else { this.last = [h.from, h.to]; if (h.what === "pass") { this.busy = false; if (by === "you" && this.mode === "learn") { this.chosen = targets(this.g, h.to).length ? h.to : -1; } } }
    this.busy = false; if (h.offKind) this.tip = `The ${PLURAL[h.offKind]} are off.`;
    if (h.what === "take" && by === "you" && this.mode === "cpu" && this.once("take")) this.tip = "He is off until the next goal."; if (by === "you" && this.mode === "puzzle" && h.what !== "pass") { void this.judge(); return true; }
    this.refresh(); if (this.mine && this.danger) { this.sound.play("warn"); } if (this.mode === "cpu") void this.reply(); return true;
  }
  private async reply() {
    if (this.mode !== "cpu" || this.g.turn !== 1 || this.over || this.busy || this.thinking) return; const run = this.run; this.thinking = true; this.refresh(); const t0 = Date.now(), m = await this.think(); if (run !== this.run || this.dead) return; await new Promise((r) => setTimeout(r, Math.max(0, (this.g.passed ? 260 : 620) - (Date.now() - t0)))); if (run !== this.run || this.dead) return; this.thinking = false; await this.make(m, "him");
  }
  /** He thinks beside the picture. If the phone will not allow that, he thinks less, here. */
  private think(): Promise<number> {
    const q: Ask = { id: ++this.ask, first: this.base.first, deal: this.base.deal, moves: this.g.moves.slice(), rival: this.rival, ms: 700 }, here = () => import("@/lib/footballchess/worker").then((w) => w.answer({ ...q, ms: 130 }).m);
    if (!this.w) { try { const own = (globalThis as { __KIB_ASSETS?: string }).__KIB_ASSETS; this.w = own !== undefined ? new Worker(`${own}/js/think.js`) : new Worker(new URL("../../lib/footballchess/worker.ts", import.meta.url)); } catch { return here(); } }
    const w = this.w; return new Promise((done) => { const end = (m: number) => { clearTimeout(late); w.removeEventListener("message", got); w.removeEventListener("error", bad); done(m); }, got = (e: MessageEvent<Answer>) => { if (e.data.id === q.id) end(e.data.m); }, bad = () => { this.w = null; void here().then(end); }, late = setTimeout(() => { w.terminate(); bad(); }, 4000); w.addEventListener("message", got); w.addEventListener("error", bad); w.postMessage(q); });
  }
  private finish(side: Side) {
    const won = side === 0, s = this.g.score, line = `${Math.max(...s)}\u2013${Math.min(...s)}`; if (this.mode === "two") this.over = { win: null, title: won ? "Pale wins" : "Red wins", line };
    else { this.save.next[this.rival] = 1 - this.base.first; if (won) { const first = this.rival > this.save.beat; this.save.beat = Math.max(this.save.beat, this.rival); this.save.wins[this.rival] = (this.save.wins[this.rival] ?? 0) + 1; this.over = { win: true, title: `You win ${line}`, line: first && RIVALS[this.rival + 1] ? `${RIVALS[this.rival + 1].name} wants a game.` : first ? "Nobody left at the table to beat." : `${RIVALS[this.rival].name} sets them up again.` }; } else this.over = { win: false, title: `${RIVALS[this.rival].name} wins ${line}`, line: "Sit down again?" }; }
    this.save.game = null; store(this.save); this.refresh();
  }

  /* ---------- puzzles ---------- */
  private async judge() {
    const run = this.run, p = this.puzzle!, q = { ...this.g, passed: 0 }; this.left--; const start = read(p.p); let good: boolean; if (this.left === p.n - 1) { let e = { ...start, score: [0, 0] as [number, number], first: 0 as Side, deal: 0, moves: [], over: false } as Game; e = copy(e); for (const m of p.s) play(e, m); good = write(e) === write(q); } else good = this.left > 0 && holds(q, this.left);
    this.busy = true; this.refresh(); await new Promise((r) => setTimeout(r, 480)); if (run !== this.run) return; this.busy = false;
    const all = turns(q), t = good ? stubborn(q, this.left) : (chance(q.men, q.ball) && sideOf(q.men[q.ball]) === 1 ? null : all.find((r) => sideOf(r.end.men[r.end.ball]) === 1) ?? all.find((r) => !chance(r.end.men, r.end.ball)) ?? all[0]);
    if (t) for (const m of t.moves) { if (!(await this.step1(m, run))) return; } if (good && this.left > 0) { this.refresh(); return; } this.wrong = true; this.fails++; this.sound.play("no"); this.refresh();
  }
  private async step1(m: number, run: number) { const v = this.view!, side = this.g.turn, h = play(this.g, m); this.busy = true; v.mark({}); await v.act(h, this.g, side, (n) => this.sound.play(n)); if (run !== this.run) return false; this.busy = false; this.last = [h.from, h.to]; return true; }
  /** after two misses: the answer, played for you */
  async show() { const p = this.puzzle; if (!p) return; this.solve(p, true); const run = this.run; for (const m of p.s) { this.busy = true; await new Promise((r) => setTimeout(r, 500)); if (run !== this.run) return; if (!(await this.step1(m, run))) return; } this.save.days = p.day ? { ...this.save.days, [p.day]: this.save.days[p.day] ?? 2 } : this.save.days; store(this.save); this.busy = false; void this.judge(); }
  private solved() { const p = this.puzzle!; this.done = true; if (p.day) { if (this.save.days[p.day] !== 2) this.save.days[p.day] = 1; } else if (!this.save.solved.includes(p.i)) this.save.solved.push(p.i); store(this.save); this.refresh(); }
}
