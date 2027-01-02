/** What stands between the rules and the screen: what is picked, what is open, the timing of an attack, sound and saving. */
import { readMove, type Card, type MoveId } from "@/lib/cuprun/cards";
import { DECK, DECKS, goalsFor, PRIZES, SIDE_KITS } from "@/lib/cuprun/cup";
import { linksOf, MANAGER, MANAGERS, type Gain } from "@/lib/cuprun/managers";
import { sizeOf } from "@/lib/cuprun/name";
import { daySeed } from "@/lib/cuprun/rng";
import * as R from "@/lib/cuprun/run";
import { fresh, levelFor, load, note, open, store, type Meta } from "@/lib/cuprun/meta";
import { Sound } from "./sound";
import type { Stage } from "./night/stage";
import type { Act } from "@/lib/cuprun/party";

export type Sheet = null | { is: "deck" } | { is: "moves" } | { is: "menu" } | { is: "who"; key: number } | { is: "people" } | { is: "decks" } | { is: "person"; id: string } | { is: "rule" };
export interface Show { name: string; id: MoveId; power: number; mult: number; pulse: number; hot: "power" | "mult" | ""; total: number | null; dead?: boolean }
export interface View {
  meta: Meta; run: R.Run | null; page: "front" | "run" | "online"; sheet: Sheet; sel: number[]; sort: "num" | "kind"; busy: boolean; show: Show | null; score: number; goals: number; stamp: { text: string; small?: string; n: number; tone: string } | null; hop: { key: number; words: string; tone: string; n: number; /** who fed him */ from?: number[] } | null; bump: { id: number; n: number } | null; gone: number[]; good: number; fresh: string[]; shake: number; pack: boolean; out: number[]; toast: { text: string; n: number } | null; before: { best: number } | null;
  /** the cards out on the table, the one scoring now, and those that were cut out */ live: number | null; pop: { id: number; words: string; tone: string; n: number } | null; cuts: number[]; spare: number[]; order: number[]; fire: number; finale: boolean;
}
const say = (g: Gain): [string, "power" | "mult" | "cash"] => (g.times ? [`×${+g.times.toFixed(2)}`, "mult"] : g.mult ? [`+${+g.mult.toFixed(1)}`, "mult"] : g.power ? [`+${g.power}`, "power"] : g.cash ? [`£${g.cash}m`, "cash"] : ["", "power"]);
export class Game {
  private subs = new Set<() => void>(); stage: Stage | null = null; sound = new Sound(); private n = 0; hurry = false; /** set while an online cup is on: every move goes here as well, and the run comes back from it */ online: { send(a: Act): void; run(): R.Run } | null = null; solo: R.Run | null = null;
  v: View;
  constructor(private keep: Storage | null, private now = () => new Date()) { const s = load(keep); this.sound.off = s.meta.muted; this.v = { meta: s.meta, run: s.run, page: "front", sheet: null, sel: [], sort: "num", busy: false, show: null, score: s.run?.m.score ?? 0, goals: 0, stamp: null, hop: null, bump: null, gone: [], good: 0, fresh: [], shake: 0, pack: false, out: [], toast: null, before: null, live: null, pop: null, cuts: [], spare: [], order: [], fire: 0, finale: false }; if (!s.meta.runs && !s.run) this.start({ first: true }); else if (s.run?.first && s.run.phase === "match") this.v.page = "run"; }
  get = () => this.v; subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  set(p: Partial<View>) { this.v = { ...this.v, ...p }; this.subs.forEach((f) => f()); }
  private save() { store(this.keep, { meta: this.v.meta, run: this.online ? this.solo : this.v.run }); }
  /** Puts a new state of the run in place, counts it towards what opens between runs, and saves. */
  private put(run: R.Run | null, more: Partial<View> = {}) { const { meta, got } = this.online ? { meta: this.v.meta, got: [] as string[] } : note(this.v.meta, this.v.run, run); this.set({ run, meta, fresh: got.length ? [...this.v.fresh, ...got] : this.v.fresh, ...more }); this.save(); }
  tap(n: Parameters<Sound["play"]>[0] = "tap", gain = 0.4, rate = 1) { this.sound.wake(); this.sound.play(n, gain, rate); }
  toast(text: string) { this.set({ toast: { text, n: ++this.n } }); }

  /** The online cup went on: show where it is now, unless an attack is still being played out. */
  sync() { if (!this.online || this.v.busy) return; const run = this.online.run(), was = this.v.run; if (run === was) return; const fresh = !was || was.seed !== run.seed || was.round !== run.round || (was.phase !== run.phase && run.phase === "match"); this.set({ run, ...(fresh ? { sel: [], show: null, score: 0, goals: 0, gone: [], out: [], cuts: [], order: [], sheet: null, good: 0, fire: 0 } : {}) }); if (fresh) this.stage?.clear(); }
  leaveOnline() { this.online = null; this.stage?.clear(); this.set({ run: this.solo, page: "front", sheet: null, sel: [], show: null, busy: false, gone: [], fire: 0, score: this.solo?.m.score ?? 0 }); this.solo = null; }

  /* ---------- runs ---------- */
  start(o: { first?: boolean; daily?: boolean; deck?: string } = {}) {
    const seed = o.daily ? daySeed(this.now()) : o.first ? "first-1" : `r${this.now().getTime().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`, deck = o.daily ? DECKS[0].id : o.deck ?? this.v.meta.deck, pool = o.daily ? R.POOL_ALL : MANAGERS.filter((m) => open(this.v.meta, m.lock)).map((m) => m.id);
    let run = R.newRun(seed, deck, pool, { daily: o.daily, first: o.first, level: o.daily || o.first ? 1 : levelFor(this.v.meta, deck) }); if (o.first) run = R.kickOff(run); const meta = { ...this.v.meta, runs: this.v.meta.runs + 1 }; this.v = { ...this.v, meta, run, fresh: [], before: { best: meta.best } }; this.set({ page: "run", sheet: null, sel: [], show: null, stamp: null, score: 0, goals: 0, gone: [], out: [], cuts: [], order: [], fire: 0 }); this.save();
  }
  front() { this.tap(); this.set({ page: "front", sheet: null, sel: [], show: null }); }
  resume() { this.tap("open"); this.set({ page: "run", sheet: null, score: this.v.run?.m.score ?? 0, sel: [], show: null, stamp: null, gone: [], out: [], cuts: [], order: [], fire: 0 }); }
  giveUp() { this.tap(); const r = this.v.run; if (r) this.put({ ...r, phase: "lost" }, { sheet: null, sel: [], show: null }); }
  kickOff() { this.tap("start", 0.35); const r = R.kickOff(this.v.run!); this.put(r, { score: 0, goals: 0, sel: [], show: null, stamp: null, gone: [], out: [], cuts: [], order: [], fire: 0 }); this.sound.crowd(0.1); }
  mute() { const m = !this.v.meta.muted; this.sound.wake(); this.sound.mute(m); this.set({ meta: { ...this.v.meta, muted: m } }); this.save(); }
  sheet(s: Sheet) { this.tap(); if (s?.is === "moves" || s?.is === "rule") { this.lesson(s.is); this.save(); } this.set({ sheet: s }); }
  chooseDeck(id: string) { this.tap("open"); this.set({ meta: { ...this.v.meta, deck: id } }); this.save(); }
  chooseLevel(n: number) { this.tap("open", 0.4, 0.9 + n * 0.06); const m = this.v.meta; this.set({ meta: { ...m, level: { ...m.level, [m.deck]: n } } }); this.save(); }
  /** On after the Final, for as long as it lasts. */
  playOn() { if (this.online) return; this.tap("start", 0.4); this.put(R.playOn(this.v.run!), { good: 0, sheet: null, fresh: [] }); }
  walkPast() { const r = this.v.run!, p = R.skipFor(r), n = R.skipMatch(r); if (!p || !n) return; this.sound.wake(); this.sound.whoosh(); this.sound.play("coin", 0.5, 1.1); this.put(n, { sheet: null, score: 0, goals: 0 }); this.toast(PRIZES[p].name); }

  /* ---------- the hand ---------- */
  hand(): Card[] { const r = this.v.run!, K = { pass: 0, dribble: 1, cross: 2, shot: 3 }; const o = this.v.order, at = (c: Card) => { const i = o.indexOf(c.id); return i < 0 ? 99 : i; }; return r.m.hand.map((i) => R.cardOf(r, i)).sort((a, b) => (o.length ? at(a) - at(b) : 0) || (this.v.sort === "num" ? b.num - a.num || K[a.kind] - K[b.kind] : K[a.kind] - K[b.kind] || b.num - a.num)); }
  sort(to?: "num" | "kind") { this.tap("pass", 0.3, 1.3); this.set({ sort: to ?? (this.v.sort === "num" ? "kind" : "num"), order: [] }); }
  /** Carried by hand to another place in the row. */
  carry(id: number, to: number) { const now = this.hand().map((c) => c.id), from = now.indexOf(id); if (from < 0 || from === to) return; now.splice(from, 1); now.splice(Math.max(0, Math.min(now.length, to)), 0, id); this.sound.play("tap", 0.16, 1.5); this.set({ order: now }); }
  pick(id: number) {
    const { sel, run, busy } = this.v; if (busy || run?.phase !== "match") return; const on = sel.includes(id); if (!on && sel.length >= R.MOST) { this.sound.play("tap", 0.25, 0.7); return this.toast("Five cards at most"); }
    const next = on ? sel.filter((x) => x !== id) : [...sel, id]; this.tap("tap", 0.45, on ? 0.85 : 1 + next.length * 0.09); this.set({ sel: next, stamp: null }); this.preview(); this.stage?.glowAt(id, "#ffffff");
  }
  preview() { const { sel, run } = this.v; if (!run) return; if (!sel.length) { this.stage?.clear(); return this.set({ show: null }); } const m = R.named(run, sel), b = R.baseOf(run, m.move), all = run.managers.some((o) => MANAGER[o.id].all); this.set({ show: { name: m.name, id: m.move, power: b.power, mult: b.mult, pulse: 0, hot: "", total: null, dead: R.seenIt(run, m.move) } }); this.stage?.line(sel.map((i) => R.cardOf(run, i)), all ? sel : m.ids); }
  swap() { const { run, sel, busy } = this.v; if (busy || !run || !sel.length) return; const r = R.swap(run, sel); if (!r) return; this.tap("pass", 0.5, 1.2); this.online?.send(["swap", sel]); const out = sel; this.stage?.clear(); this.set({ out, sel: [], show: null }); setTimeout(() => this.put(r, { out: [] }), 170); this.lesson("swap"); }
  lesson(k: string) { if (this.v.meta.known.includes(k)) return; this.v = { ...this.v, meta: { ...this.v.meta, known: [...this.v.meta.known, k] } }; }

  /* ---------- an attack, acted out ---------- */
  async attack() {
    const { run, sel, busy } = this.v; if (busy || !run || !sel.length) return; if (R.blocked(run, sel)) { this.sound.play("tap", 0.4, 0.6); return this.toast("Pick five: they make you"); }
    const res = R.attack(run, sel); if (!res) return; const { run: next, tally, goals } = res, stage = this.stage, s = this.sound, rest = (ms: number, keep = 0) => (stage ? stage.rest(ms, keep) : new Promise<void>((r) => setTimeout(r, ms))); s.wake(); stage?.calmDown(); this.lesson("attack"); this.online?.send(["attack", sel]);
    const all = run.managers.some((o) => MANAGER[o.id].all), inMove = sel.filter((i) => all || tally.read.ids.includes(i)), b = tally.base, target = run.m.target, dead = R.seenIt(run, tally.read.move); let show: Show = { name: tally.read.name, id: tally.read.move, power: b.power, mult: b.mult, pulse: 0, hot: "", total: null, dead };
    const { meta, got } = this.online ? { meta: this.v.meta, got: [] as string[] } : note(this.v.meta, run, next); this.set({ busy: true, gone: [...sel], spare: sel.filter((i) => !inMove.includes(i)), cuts: [], sel: [], show, meta, fresh: [...this.v.fresh, ...got], live: null, pop: null, sheet: null, finale: false }); store(this.keep, { meta, run: this.online ? this.solo : next });
    s.play("kick", 0.5); s.crowd(0.16); stage?.line(sel.map((i) => R.cardOf(run, i)), inMove); stage?.begin(inMove[0]); await rest(260);
    const many = tally.beats.length, quick = many > 14 ? 0.72 : 1; const links = linksOf(next.managers.length ? run.managers : []), feeders = (key: number) => links.filter((l) => l.to === key).map((l) => l.from); let pace = 255 * quick, step = 0, at = inMove[0], alight = 0; const big = (p: number, m: number) => { const k = dead ? 0 : Math.min(1.25, (p * m) / target), f = k < 0.45 ? 0 : 0.35 + (k - 0.45) * 0.9; if (f > 0 && alight === 0) s.whoosh(); alight = f; stage?.heat(Math.min(1, f)); return f; };
    for (const x of tally.beats) {
      const hot = x.t === "grow" ? "" : x.add.mult || x.add.times ? "mult" : "power"; if (x.t !== "grow") show = { ...show, power: x.power, mult: x.mult, pulse: ++this.n, hot };
      if (x.t === "card") {
        if (x.id !== at) { const from = R.cardOf(run, at).kind; this.set({ live: x.id }); s.play(from === "cross" || from === "shot" ? "hit" : from === "dribble" ? "kick" : "pass", 0.4, from === "dribble" ? 1.3 : 1); await (stage ? stage.send(at, x.id, from, pace * 0.8) : rest(pace * 0.8)); at = x.id; }
        if (x.cut) { this.set({ live: x.id, cuts: [...this.v.cuts, x.id], pop: { id: x.id, words: "Cut out", tone: "low", n: ++this.n } }); stage?.glowAt(x.id, "#ff3344"); stage?.shake(0.12); s.play("save", 0.5, 0.8); await rest(pace); continue; }
        const [w, t] = say(x.add), words = x.add.power && t !== "power" ? `+${x.add.power}` : w; this.set({ show, live: x.id, pop: { id: x.id, words: x.again ? `Again! ${words}` : words, tone: "power", n: ++this.n }, fire: big(x.power, x.mult) }); stage?.glowAt(x.id, "#ffd24a"); s.climb(step++); await rest(pace * 0.62);
        if (x.by !== undefined) this.set({ hop: { key: x.by, words: "Again!", tone: "cash", n: ++this.n } });
        if (x.add.times || x.add.cash) { this.set({ pop: { id: x.id, words: x.add.times ? `×${x.add.times}` : `+£${x.add.cash}m`, tone: x.add.times ? "mult" : "cash", n: ++this.n } }); s.play(x.add.times ? "good" : "coin", 0.4, 1.2); await rest(pace * 0.55); }
      } else if (x.t === "grow") { this.set({ hop: { key: x.key, words: "Grows", tone: "cash", n: ++this.n } }); s.play("good", 0.3, 1.3); await rest(pace * 0.8); }
      else { const [w, t] = say(x.add); this.set({ show, hop: { key: x.key, words: w, tone: t, n: ++this.n, from: x.from !== undefined ? [x.from] : feeders(x.key) }, live: x.t === "held" ? x.id : x.on ?? this.v.live, fire: big(x.power, x.mult) }); if (x.add.times) { s.thump(0.35 + Math.min(0.4, alight * 0.3)); stage?.shake(0.1 + alight * 0.16); } s.climb(step++); await rest(pace * (x.add.times ? 1.05 : 0.85)); }
      pace = Math.max(85, pace * 0.93);
    }
    const heat = Math.min(1, tally.score / target), goal = goals[1] > goals[0], score = next.m.score, per = target / goalsFor(run.match), near = !goal && (score / per) % 1 > 0.8, wins = next.phase === "won" || next.phase === "champion"; await rest(110);
    show = { ...show, total: tally.score, pulse: ++this.n, hot: "" }; this.set({ show, shake: ++this.n, live: null, pop: null, fire: dead ? 0 : heat > 0.45 ? 0.5 + heat * 0.9 : heat * 0.6, finale: goal }); stage?.heat(heat); stage?.shake(0.15 + heat * 0.55); s.thump(0.45 + heat * 0.5); s.play("good", 0.35 + heat * 0.25, 0.8 + heat * 0.4); await rest(280 + heat * 200, 220);
    const last = inMove[inMove.length - 1]; s.play("hit", 0.9, 1.05 - heat * 0.2); await (stage ? stage.shoot(last, goal ? "goal" : near ? "post" : "save", heat, wins && goal, R.cardOf(run, last).kind, () => { this.set({ score }); if (goal) { s.play("net", 0.95); s.thump(0.6); s.play(heat > 0.5 || wins ? "cheer" : "few", 0.7); this.set({ goals: goals[0] + 1, stamp: { text: "Goal!", n: ++this.n, tone: "goal" } }); } }) : rest(300));
    this.set({ score }); if (!goal) { s.play(tally.score ? "save" : "groan", 0.6); if (near) s.play("groan", 0.4); this.set({ stamp: { text: near ? "Off the post" : tally.score ? "Saved" : "No use", n: ++this.n, tone: "low" } }); await rest(400, 260); }
    else { if (!stage) this.set({ goals: goals[0] + 1, stamp: { text: "Goal!", n: ++this.n, tone: "goal" } }); const k = goals[1] - goals[0]; for (let i = 1; i <= k; i++) { if (i > 1) { this.set({ goals: goals[0] + i, stamp: { text: `${i} goals!`, n: ++this.n, tone: "huge" } }); s.play("net", 0.7, 1 + i * 0.08); stage?.shake(0.25); stage?.confetti(i % 2 ? -2 : 2, 1, 3); } await rest(i < k ? 190 : wins ? 900 : 480, i < k ? 0 : 320); } }
    for (const d of tally.did ?? []) { this.set({ hop: { key: d.key, words: d.words, tone: d.words === "Gone" ? "low" : "cash", n: ++this.n } }); s.play("good", 0.35, 1.3); await rest(300); }
    if (next.saved) { s.play("star", 0.6); this.toast("The Lawyer got you through. He has left"); }
    if (next.phase !== "match") { s.play("full", 0.4); if (next.phase === "lost") { s.play("groan", 0.6); await rest(350); } }
    stage?.clear(); this.set({ run: this.online ? this.online.run() : next, busy: false, gone: [], spare: [], cuts: [], show: null, live: null, pop: null, fire: 0, finale: false, stamp: next.phase === "match" ? this.v.stamp : null, hop: null, score: next.m.score, goals: R.goalsNow(next) }); stage?.heat(0); this.save(); if (this.v.stamp) { const n = this.v.stamp.n; setTimeout(() => this.v.stamp?.n === n && this.set({ stamp: null }), 420); } s.crowd(next.phase === "match" ? 0.1 : 0.05); if (this.online) this.sync();
  }
  faster() { if (this.v.busy) this.stage?.hurry(); }

  /* ---------- the window ---------- */
  collect() { if (this.online) return; this.tap("coin", 0.5); this.put(R.toShop(this.v.run!), { good: 0, sheet: null }); }
  look(i: number) { this.tap("tap", 0.4, 1 + i * 0.05); this.set({ good: i }); }
  private act(r: R.Run | null, n: Parameters<Sound["play"]>[0] = "coin", a?: Act) { if (!r) return false; this.tap(n, 0.5); if (this.online) { if (a) this.online.send(a); this.set({ run: this.online.run() }); return true; } this.put(r); return true; }
  buy(i: number) { const r = this.v.run!; if (i === 20) { const o = r.offer; if (!o?.id) return; if (r.cash < o.price) { this.sound.play("tap", 0.4, 0.6); return this.toast("Not enough money"); } if (this.act(R.upgrade(r), "star", ["club"])) { this.set({ good: 0 }); this.toast("Built: yours for the whole cup"); } return; } const g = i < 10 ? r.shop?.goods[i] : r.shop?.packs[i - 10]; if (!g) return; const why = i < 10 ? R.whyNot(r, g as R.Good) : r.cash < g.price ? "cash" : null; if (why) { this.sound.play("tap", 0.4, 0.6); return this.toast(why === "cash" ? "Not enough money" : "No seat left. Sell someone first"); } if (this.act(i < 10 ? R.buy(r, i) : R.buyPack(r, i - 10), "coin", i < 10 ? ["buy", i] : ["pack", i - 10])) { this.lesson("buy"); const s = this.v.run!.shop!; const next = [0, 1, 2, 3].find((k) => s.goods[k]) ?? [10, 11].find((k) => s.packs[k - 10]) ?? 0; this.set({ good: next }); if ("is" in g && g.is === "training") this.toast("Trained: worth more from now on"); } }
  reroll() { const r = R.lookAgain(this.v.run!); if (!r) { this.sound.play("tap", 0.4, 0.6); return this.toast("Not enough money"); } this.act(r, "pass", ["roll"]); this.set({ good: 0 }); }
  take(i?: number) { const r = this.v.run!, o = i === undefined || r.open?.from !== "pack" ? null : r.open.options[i]; if (o?.is === "manager" && !R.room(r, o.fin)) return this.toast("No seat left. Sell someone first"); this.act(R.take(r, i), i === undefined ? "tap" : "good", ["take", i ?? -1]); }
  talk(ids: number[]) { this.act(R.talk(this.v.run!, ids), "good", ["talk", ids]); } skip() { this.act(R.skipTalk(this.v.run!), "tap", ["skip"]); }
  sell(key: number) { const r = R.sell(this.v.run!, key); if (r) { this.act(r, "coin", ["sell", key]); this.set({ sheet: null }); this.preview(); } else this.toast("On loan: he goes home after the match"); }
  seat(key: number, to: number) { if (this.v.busy) return; this.tap("tap", 0.4, 0.9); this.act(R.seat(this.v.run!, key, to), "tap", ["seat", key, to]); }
  onward() { this.tap("open"); this.put(R.onward(this.v.run!), { sheet: null }); if (this.v.run!.match > 0) return this.kickOff(); }
  private say(n: number, same: Card[], sel: number[]) { const some = same.some((c) => sel.includes(c.id)); return !sel.length ? `Tap ${n === 8 || n === 11 ? "an" : "a"} ${n}` : !some ? (same.length > 1 ? `Now all the ${n}s` : `Now the ${n}`) : same.length === 2 ? `And the other ${n}` : "And the next"; }
  /** The hand that points, and only on the first run: one idea at a time. */
  hint(): { at: string; text: string } | null {
    const { run: r, meta, sel, busy, page, sheet } = this.v, knows = (k: string) => meta.known.includes(k); if (!r?.first || busy || page !== "run" || sheet || r.round > 1) return null; const hand = r.phase === "match" ? this.hand() : [];
    if (r.phase === "match" && r.match === 0 && r.m.made === 0) { const m = readMove(hand), want = m.ids.map((i) => hand.find((c) => c.id === i)!).sort((a, b) => b.num - a.num).find((c) => !sel.includes(c.id)), wrong = sel.find((i) => !m.ids.includes(i)); if (wrong !== undefined) return { at: `card-${wrong}`, text: "Not him: put him back" }; return want ? { at: `card-${want.id}`, text: this.say(want.num, hand.filter((c) => m.ids.includes(c.id) && c.num === want.num), sel) } : { at: "attack", text: "Now attack!" }; }
    if (r.phase === "match" && r.match === 1) { if (!knows("swap") && r.m.swaps > 0) { const best = readMove(hand).ids, junk = [...hand].reverse().find((c) => !best.includes(c.id) && !sel.includes(c.id)); return sel.length >= 2 ? { at: "swap", text: "Swap them for new ones" } : junk ? { at: `card-${junk.id}`, text: sel.length ? "And one more" : "Tap a card you do not need" } : null; } if (!knows("moves") && !sel.length) return { at: "moves", text: "Every move and its worth" }; return null; }
    if (r.phase === "match" && r.match === 2 && !knows("rule")) return sel.length ? null : { at: "rule", text: "A big side has a trick. Read it" };
    if (r.phase === "shop" && r.match === 0 && !r.open) return r.managers.length || knows("buy") ? { at: "next", text: "Play the next match" } : { at: "buy", text: "Sign him: he adds to every attack" }; return null;
  }
  /* dressing for the pitch */
  dress() { const r = this.v.run, s = this.stage; if (!r || !s) return; const k = R.kitOf(r), mine = DECK[r.deckId].kit[0], theirs = SIDE_KITS[k][0] === mine ? SIDE_KITS[(k + 1) % 8] : SIDE_KITS[k]; s.size(sizeOf(r.round, r.match), r.round % 8 === 0 && r.match === 2); s.dress(DECK[r.deckId].kit, r.match === 2 ? ["#15121f", "#e0203a"] : theirs); s.tint(r.match === 2 ? ["#8a1fd0", "#d01f4a", "#b04a10", "#0f8a7a"][r.round % 4] : ["#2a4cff", "#1f7ad0", "#4a3ae0"][(r.round + r.match) % 3]); }
  wipe() { this.v = { ...this.v, meta: fresh(), run: null }; this.save(); }
}
