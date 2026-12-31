/** What stands between the rules and the screen: what is picked, what is open, the timing of an attack, sound and saving. */
import { readMove, type Card, type MoveId } from "@/lib/cuprun/cards";
import { DECK, DECKS, goalsFor, SIDE_KITS } from "@/lib/cuprun/cup";
import { MANAGER, MANAGERS, type Gain } from "@/lib/cuprun/managers";
import { daySeed } from "@/lib/cuprun/rng";
import * as R from "@/lib/cuprun/run";
import { fresh, load, note, open, store, type Meta } from "@/lib/cuprun/meta";
import { Sound } from "./sound";
import type { Stage } from "./stage";

export type Sheet = null | { is: "deck" } | { is: "moves" } | { is: "menu" } | { is: "who"; key: number } | { is: "people" } | { is: "decks" } | { is: "person"; id: string };
export interface Show { name: string; id: MoveId; power: number; mult: number; pulse: number; hot: "power" | "mult" | ""; total: number | null; dead?: boolean }
export interface View {
  meta: Meta; run: R.Run | null; page: "front" | "run"; sheet: Sheet; sel: number[]; sort: "num" | "kind"; busy: boolean; show: Show | null; score: number; goals: number; stamp: { text: string; small?: string; n: number; tone: string } | null; hop: { key: number; words: string; tone: string; n: number } | null; bump: { id: number; n: number } | null; gone: number[]; good: number; fresh: string[]; shake: number; pack: boolean; out: number[]; toast: { text: string; n: number } | null; before: { best: number } | null;
}
const say = (g: Gain): [string, "power" | "mult" | "cash"] => (g.times ? [`×${+g.times.toFixed(2)}`, "mult"] : g.mult ? [`+${+g.mult.toFixed(1)}`, "mult"] : g.power ? [`+${g.power}`, "power"] : g.cash ? [`£${g.cash}m`, "cash"] : ["", "power"]);
export class Game {
  private subs = new Set<() => void>(); stage: Stage | null = null; sound = new Sound(); private n = 0; hurry = false;
  v: View;
  constructor(private keep: Storage | null, private now = () => new Date()) { const s = load(keep); this.sound.off = s.meta.muted; this.v = { meta: s.meta, run: s.run, page: "front", sheet: null, sel: [], sort: "num", busy: false, show: null, score: s.run?.m.score ?? 0, goals: 0, stamp: null, hop: null, bump: null, gone: [], good: 0, fresh: [], shake: 0, pack: false, out: [], toast: null, before: null }; if (!s.meta.runs && !s.run) this.start({ first: true }); else if (s.run?.first && s.run.phase === "match") this.v.page = "run"; }
  get = () => this.v; subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  set(p: Partial<View>) { this.v = { ...this.v, ...p }; this.subs.forEach((f) => f()); }
  private save() { store(this.keep, { meta: this.v.meta, run: this.v.run }); }
  /** Puts a new state of the run in place, counts it towards what opens between runs, and saves. */
  private put(run: R.Run | null, more: Partial<View> = {}) { const { meta, got } = note(this.v.meta, this.v.run, run); this.set({ run, meta, fresh: got.length ? [...this.v.fresh, ...got] : this.v.fresh, ...more }); this.save(); }
  tap(n: Parameters<Sound["play"]>[0] = "tap", gain = 0.4, rate = 1) { this.sound.wake(); this.sound.play(n, gain, rate); }
  toast(text: string) { this.set({ toast: { text, n: ++this.n } }); }

  /* ---------- runs ---------- */
  start(o: { first?: boolean; daily?: boolean; deck?: string } = {}) {
    const seed = o.daily ? daySeed(this.now()) : o.first ? "first-1" : `r${this.now().getTime().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`, deck = o.daily ? DECKS[0].id : o.deck ?? this.v.meta.deck, pool = o.daily ? R.POOL_ALL : MANAGERS.filter((m) => open(this.v.meta, m.lock)).map((m) => m.id);
    let run = R.newRun(seed, deck, pool, { daily: o.daily, first: o.first }); if (o.first) run = R.kickOff(run); const meta = { ...this.v.meta, runs: this.v.meta.runs + 1 }; this.v = { ...this.v, meta, run, fresh: [], before: { best: meta.best } }; this.set({ page: "run", sheet: null, sel: [], show: null, stamp: null, score: 0, goals: 0, gone: [], out: [] }); this.save();
  }
  front() { this.tap(); this.set({ page: "front", sheet: null, sel: [], show: null }); }
  resume() { this.tap("open"); this.set({ page: "run", sheet: null, score: this.v.run?.m.score ?? 0, sel: [], show: null, stamp: null, gone: [], out: [] }); }
  giveUp() { this.tap(); const r = this.v.run; if (r) this.put({ ...r, phase: "lost" }, { sheet: null, sel: [], show: null }); }
  kickOff() { this.tap("start", 0.35); const r = R.kickOff(this.v.run!); this.put(r, { score: 0, goals: 0, sel: [], show: null, stamp: null, gone: [], out: [] }); this.sound.crowd(0.1); }
  mute() { const m = !this.v.meta.muted; this.sound.wake(); this.sound.mute(m); this.set({ meta: { ...this.v.meta, muted: m } }); this.save(); }
  sheet(s: Sheet) { this.tap(); this.set({ sheet: s }); }
  chooseDeck(id: string) { this.tap("open"); this.set({ meta: { ...this.v.meta, deck: id }, sheet: null }); this.save(); }

  /* ---------- the hand ---------- */
  hand(): Card[] { const r = this.v.run!, K = { pass: 0, dribble: 1, cross: 2, shot: 3 }; return r.m.hand.map((i) => R.cardOf(r, i)).sort((a, b) => (this.v.sort === "num" ? b.num - a.num || K[a.kind] - K[b.kind] : K[a.kind] - K[b.kind] || b.num - a.num)); }
  sort() { this.tap(); this.set({ sort: this.v.sort === "num" ? "kind" : "num" }); }
  pick(id: number) {
    const { sel, run, busy } = this.v; if (busy || run?.phase !== "match") return; const on = sel.includes(id); if (!on && sel.length >= R.MOST) { this.sound.play("tap", 0.25, 0.7); return this.toast("Five cards at most"); }
    const next = on ? sel.filter((x) => x !== id) : [...sel, id]; this.tap("tap", 0.45, on ? 0.85 : 1 + next.length * 0.09); this.set({ sel: next, stamp: null }); this.preview();
  }
  preview() { const { sel, run } = this.v; if (!run) return; if (!sel.length) { this.stage?.clear(); return this.set({ show: null }); } const m = R.named(run, sel), b = R.baseOf(run, m.move), all = run.managers.some((o) => MANAGER[o.id].all); this.set({ show: { name: m.name, id: m.move, power: b.power, mult: b.mult, pulse: 0, hot: "", total: null, dead: R.seenIt(run, m.move) } }); this.stage?.line(sel.map((i) => R.cardOf(run, i)), all ? sel : m.ids); }
  swap() { const { run, sel, busy } = this.v; if (busy || !run || !sel.length) return; const r = R.swap(run, sel); if (!r) return; this.tap("pass", 0.5, 1.2); const out = sel; this.stage?.clear(); this.set({ out, sel: [], show: null }); setTimeout(() => this.put(r, { out: [] }), 170); this.lesson("swap"); }
  lesson(k: string) { if (this.v.meta.known.includes(k)) return; this.v = { ...this.v, meta: { ...this.v.meta, known: [...this.v.meta.known, k] } }; }

  /* ---------- an attack, acted out ---------- */
  async attack() {
    const { run, sel, busy } = this.v; if (busy || !run || !sel.length) return; if (R.blocked(run, sel)) { this.sound.play("tap", 0.4, 0.6); return this.toast("Pick five: they make you"); }
    const res = R.attack(run, sel); if (!res) return; const { run: next, tally, goals } = res, stage = this.stage, s = this.sound; s.wake(); this.hurry = false; if (stage) stage.fast = false; this.lesson("attack");
    const all = run.managers.some((o) => MANAGER[o.id].all), inMove = sel.filter((i) => all || tally.read.ids.includes(i)), b = tally.base; let show: Show = { name: tally.read.name, id: tally.read.move, power: b.power, mult: b.mult, pulse: 0, hot: "", total: null }; const { meta, got } = note(this.v.meta, run, next); this.set({ busy: true, gone: [...sel], sel: [], show, meta, fresh: [...this.v.fresh, ...got] }); store(this.keep, { meta, run: next }); s.play("kick", 0.6);
    stage?.line(sel.map((i) => R.cardOf(run, i)), inMove); await stage?.rest(130); await stage?.begin(inMove[0]);
    const many = tally.beats.filter((x) => x.t !== "card").length; let pace = Math.max(70, Math.min(200, 1250 / (inMove.length + many * 0.7 + 1))), step = 0, at = inMove[0];
    for (const x of tally.beats) {
      const hot = x.t === "grow" ? "" : x.add.mult || x.add.times ? "mult" : "power"; if (x.t !== "grow") show = { ...show, power: x.power, mult: x.mult, pulse: ++this.n, hot };
      if (x.t === "card") { if (x.id !== at) { const k = R.cardOf(run, at).kind; s.play(k === "cross" || k === "shot" ? "hit" : k === "dribble" ? "kick" : "pass", 0.35, k === "dribble" ? 1.3 : 1); await stage?.send(at, x.id, pace * (k === "cross" ? 1.35 : 1)); at = x.id; } if (x.cut) { stage?.bump(x.id, "CUT OUT", "cut"); s.play("save", 0.4, 0.8); await stage?.rest(pace * 0.8); continue; } const [w, t] = say(x.add); stage?.bump(x.id, x.add.power && t !== "power" ? `+${x.add.power}` : w, "power"); if (x.add.times || x.add.cash) setTimeout(() => stage?.bump(x.id, x.add.times ? `×${x.add.times}` : `£${x.add.cash}m`, x.add.times ? "mult" : "cash"), 90); s.climb(step++); this.set({ show }); await stage?.rest(x.again ? pace * 0.9 : pace * 0.55); }
      else if (x.t === "grow") { this.set({ hop: { key: x.key, words: "Grows", tone: "cash", n: ++this.n } }); await stage?.rest(pace * 0.6); }
      else { const [w, t] = say(x.add); this.set({ show, hop: { key: x.key, words: w, tone: t, n: ++this.n }, bump: x.t === "held" ? { id: x.id, n: this.n } : this.v.bump }); s.climb(step++); await stage?.rest(pace); }
      pace = Math.max(45, pace * 0.95);
    }
    const heat = Math.min(1, tally.score / run.m.target), goal = goals[1] > goals[0], score = next.m.score, near = !goal && ((score / run.m.target) * goalsFor(run.match)) % 1 > 0.8; show = { ...show, total: tally.score, pulse: ++this.n, hot: "" }; this.set({ show, shake: heat > 0.95 ? 2 : heat > 0.6 ? 1 : 0 }); s.play("good", 0.35 + heat * 0.25, 0.8 + heat * 0.4); await stage?.rest(190 + heat * 170);
    s.play("hit", 0.9, 1.05 - heat * 0.2); await stage?.shoot(inMove[inMove.length - 1], goal ? "goal" : near ? "post" : "save", heat);
    this.set({ score, shake: 0 }); if (!goal) { s.play(tally.score ? "save" : "groan", 0.6); if (near) s.play("groan", 0.4); this.set({ stamp: { text: near ? "Off the post" : tally.score ? "Saved" : "No use", small: "", n: ++this.n, tone: "low" } }); await stage?.rest(380); }
    else { s.play("net", 0.8); s.play(heat > 0.5 ? "cheer" : "few", 0.5); const k = goals[1] - goals[0]; for (let i = 1; i <= k; i++) { this.set({ goals: goals[0] + i, stamp: { text: k > 1 && i > 1 ? `${i} goals!` : "Goal!", n: ++this.n, tone: i > 1 ? "huge" : "goal" } }); if (i > 1) { s.play("net", 0.7, 1 + i * 0.08); } await stage?.rest(i < k ? 210 : 480); } }
    if (next.phase !== "match") { s.play("full", 0.4); this.stage?.beaten(); await stage?.rest(next.phase === "lost" ? 700 : 350); if (next.phase === "lost") s.play("groan", 0.6); }
    this.stage?.clear(); this.set({ run: next, busy: false, gone: [], show: null, stamp: next.phase === "match" ? this.v.stamp : null, hop: null, score: next.m.score, goals: R.goalsNow(next) }); this.save(); if (this.v.stamp) { const n = this.v.stamp.n; setTimeout(() => this.v.stamp?.n === n && this.set({ stamp: null }), 420); } if (next.phase !== "match") this.sound.crowd(0.03);
  }
  faster() { if (this.v.busy && this.stage) this.stage.fast = true; }

  /* ---------- the window ---------- */
  collect() { this.tap("coin", 0.5); this.put(R.toShop(this.v.run!), { good: 0, sheet: null }); }
  look(i: number) { this.tap("tap", 0.4, 1 + i * 0.05); this.set({ good: i }); }
  private act(r: R.Run | null, n: Parameters<Sound["play"]>[0] = "coin") { if (!r) return false; this.tap(n, 0.5); this.put(r); return true; }
  buy(i: number) { const r = this.v.run!, g = i < 10 ? r.shop?.goods[i] : r.shop?.packs[i - 10]; if (!g) return; const why = i < 10 ? R.whyNot(r, g as R.Good) : r.cash < g.price ? "cash" : null; if (why) { this.sound.play("tap", 0.4, 0.6); return this.toast(why === "cash" ? "Not enough money" : "No seat left. Sell someone first"); } if (this.act(i < 10 ? R.buy(r, i) : R.buyPack(r, i - 10))) { this.lesson("buy"); const s = this.v.run!.shop!; const next = [0, 1, 2].find((k) => s.goods[k]) ?? [10, 11].find((k) => s.packs[k - 10]) ?? 0; this.set({ good: next }); if ("is" in g && g.is === "training") this.toast("Trained: worth more from now on"); } }
  reroll() { const r = R.lookAgain(this.v.run!); if (!r) { this.sound.play("tap", 0.4, 0.6); return this.toast("Not enough money"); } this.act(r, "pass"); this.set({ good: 0 }); }
  take(i?: number) { const r = this.v.run!, o = i === undefined || r.open?.from !== "pack" ? null : r.open.options[i]; if (o?.is === "manager" && r.managers.length >= R.seatsOf(r)) return this.toast("No seat left. Sell someone first"); this.act(R.take(r, i), i === undefined ? "tap" : "good"); }
  talk(ids: number[]) { this.act(R.talk(this.v.run!, ids), "good"); } skip() { this.act(R.skipTalk(this.v.run!), "tap"); }
  sell(key: number) { const r = R.sell(this.v.run!, key); if (r) { this.act(r); this.set({ sheet: null }); this.preview(); } }
  seat(key: number, to: number) { if (this.v.busy) return; this.tap("tap", 0.4, 0.9); this.put(R.seat(this.v.run!, key, to)); }
  onward() { this.tap("open"); this.put(R.onward(this.v.run!), { sheet: null }); if (this.v.run!.match > 0) return this.kickOff(); }
  /** The hand that points, and only on the first run. */
  hint(): { at: string; text: string } | null {
    const { run: r, meta, sel, busy, page, sheet } = this.v; if (!r?.first || busy || page !== "run" || sheet || meta.known.includes("done")) return null;
    if (r.phase === "match" && r.round === 1 && r.match === 0) { if (r.m.made === 0) { const m = readMove(this.hand()), two = m.pair ? m.ids.slice(0, 2) : [], want = two.find((i) => !sel.includes(i)); return want !== undefined && sel.length < 5 ? { at: `card-${want}`, text: sel.length ? "And the other 9" : "Tap a 9" } : { at: "attack", text: "Now attack" }; } if (r.m.made === 1 && !meta.known.includes("swap") && r.m.swaps > 0) return sel.length ? { at: "swap", text: "Swap them for new cards" } : { at: `card-${this.hand().slice(-1)[0].id}`, text: "Pick cards you do not want" }; return null; }
    if (r.phase === "shop" && r.round === 1 && r.match === 0 && !r.open) return r.managers.length || meta.known.includes("buy") ? { at: "next", text: "Play the next match" } : { at: "buy", text: "Sign him: he changes the rules" }; return null;
  }
  /* dressing for the pitch */
  dress() { const r = this.v.run, s = this.stage; if (!r || !s) return; s.setKit(DECK[r.deckId].kit); const k = R.kitOf(r), mine = DECK[r.deckId].kit[0], theirs = SIDE_KITS[k][0] === mine ? SIDE_KITS[(k + 1) % 8] : SIDE_KITS[k]; s.match(`${r.seed}${r.round}.${r.match}.${r.m.target}`, r.round * 3 + r.match, theirs, r.rules[r.round - 1] === "wall" && r.match === 2 || r.match === 2 && r.round > 5); }
  wipe() { this.v = { ...this.v, meta: fresh(), run: null }; this.save(); }
}
