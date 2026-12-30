/** Two phones, one match: bad signal, dropped messages, a refresh, a walk-off. Virtual time, so it is quick. */
import assert from "node:assert/strict";
import { STARTER_DECK, type CardId } from "../../lib/gaffers/cards";
import { DT, digest, newMatch, step, type Match } from "../../lib/gaffers/sim";
import { BOT_DECKS, botThink, newBot, type Bot } from "../../lib/gaffers/bot";
import { GONE_MS, Room, cleanCode, newCode, type Early, type Setup, type Wire } from "../../lib/gaffers/net/room";

let T = 0, seed = 1; const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed / 4294967296; };
interface Line { lag: number; jit: number; drop: number }
class Air { q: { at: number; to: Tin; m: string }[] = []; tins: Tin[] = []; bytes = 0; sent = 0; cut = false; constructor(public line: Line) {}
  run() { const due = this.q.filter((x) => x.at <= T).sort((a, b) => a.at - b.at); this.q = this.q.filter((x) => x.at > T); for (const x of due) if (this.tins.includes(x.to)) x.to.onMessage(JSON.parse(x.m)); } }
class Tin implements Wire { onMessage = (_: unknown) => {}; onState: Wire["onState"] = () => {}; mute = false; constructor(private air: Air) { air.tins.push(this); }
  send(m: unknown) { const t = JSON.stringify(m); this.air.sent++; this.air.bytes += t.length; if (this.mute || this.air.cut) return; for (const o of this.air.tins) if (o !== this && !o.mute && rnd() >= this.air.line.drop) this.air.q.push({ at: T + this.air.line.lag + rnd() * this.air.line.jit, to: o, m: t }); }
  wake() {} close() { this.air.tins = this.air.tins.filter((x) => x !== this); } }
/** A phone: its room, its match, a gaffer giving orders the way the screen does. */
class Phone {
  room: Room; tin: Tin; m: Match | null = null; bot: Bot | null = null; acc = 0; set: Setup | null = null; early: Early | null = null; stall = 0; steps = 0; copies = 0; sent = 0; marks = new Map<number, number>(); over = false; frozen = false; said: number[] = [];
  constructor(air: Air, public id: string, deck: CardId[], readonly fps = 60) {
    this.tin = new Tin(air); this.room = new Room("BCDFG", id, this.tin, id, deck, () => T);
    this.room.onStart = (s, side, m) => { this.set = s; this.over = false; this.m = m ?? newMatch({ seed: s.seed, decks: s.decks }); if (m) this.copies++; this.bot = newBot(side, 0.8, 5 + side); const me = this; this.room.board = { get m() { return me.m!; }, adopt(x) { me.m = x; me.copies++; }, away() {} }; };
    this.room.onEarly = (e) => (this.early = e); this.room.onSay = (i) => this.said.push(i); this.tin.onState("on");
  }
  frame(dt: number) {
    if (this.frozen) return; this.room.pulse(); const L = this.room.lock, m = this.m; if (!L || !m || this.over) return;
    this.acc += dt * L.speed(m.tick, T); let n = 0;
    while (this.acc >= DT && n++ < 12) { const k = this.m!; if (!L.ready(k.tick)) { this.acc = Math.min(this.acc, DT); this.stall += dt; break; } this.acc -= DT;
      const o = botThink(this.bot!, k, DT); if (o) { L.order(k.tick, o.card, o.x, o.y); this.sent++; this.room.flush(); }
      step(k, L.take(k)); this.steps++; if (!L.mark(k)) this.room.differ(); if (k.tick % 50 === 0) this.marks.set(k.tick, digest(k)); }
    if (this.m!.phase === "over" && !this.over) { this.over = true; this.end = T; }
  }
  end = 0;
  settle() { if (this.over && this.room.playing && T - this.end > 2400) { const w = this.m!.winner; this.room.finish(w === 2 ? "draw" : w === this.room.side ? "win" : "loss"); } }
}
const run = (ph: Phone[], air: Air, ms: number, until?: () => boolean, each?: () => void) => { const end = T + ms; while (T < end) { T += 8; air.run(); for (const p of ph) if (Math.floor(T / (1000 / p.fps)) !== Math.floor((T - 8) / (1000 / p.fps))) { p.frame(1 / p.fps); p.settle(); } each?.(); if (until?.()) return true; } return !until; };
const pair = (l: Line, fps: [number, number] = [60, 60]) => { const air = new Air(l), a = new Phone(air, "aaa", STARTER_DECK, fps[0]), b = new Phone(air, "bbb", BOT_DECKS[3].deck, fps[1]); assert.ok(run([a, b], air, 9000, () => !!a.room.peer?.mutual && !!b.room.peer?.mutual), "they find each other"); return { air, a, b }; };
const same = (a: Phone, b: Phone) => { let n = 0; for (const [k, v] of a.marks) if (b.marks.has(k)) { assert.equal(b.marks.get(k), v, `step ${k}`); n++; } return n; };
const start = (a: Phone, b: Phone, air: Air) => { a.room.set({ ready: true }); run([a, b], air, 400); assert.ok(!a.m, "waits for both"); b.room.set({ ready: true }); assert.ok(run([a, b], air, 9000, () => !!a.m && !!b.m), "both start"); assert.equal(a.set!.seed, b.set!.seed); };

// 1. Whole matches, from a good line to an awful one.
for (const [name, line, fps, most] of [["wifi", { lag: 35, jit: 15, drop: 0 }, [60, 60], 0.01], ["4G", { lag: 80, jit: 60, drop: 0 }, [60, 45], 0.03], ["bad", { lag: 160, jit: 160, drop: 0.08 }, [60, 30], 0.2]] as [string, Line, [number, number], number][]) {
  const { air, a, b } = pair(line, fps); start(a, b, air); const t0 = T; let gap = 0; air.sent = air.bytes = 0;
  assert.ok(run([a, b], air, 420_000, () => a.over && b.over, () => { if (a.m && b.m && !a.over && !b.over) gap = Math.max(gap, Math.abs(a.m.tick - b.m.tick)); }), name + " finishes"); const secs = (T - t0) / 1000;
  assert.ok(same(a, b) > 40); assert.equal(digest(a.m!), digest(b.m!)); assert.equal(a.copies + b.copies, 0, "never differed"); assert.ok(a.sent + b.sent > 25 && a.m!.teams[1].cardsPlayed > 8, "both gaffers played cards");
  const st = Math.max(a.stall, b.stall) / secs; assert.ok(st < most, `${name}: waited ${(st * 100).toFixed(1)}%`);
  console.log(`  ${name}: same match · waited ${(st * 100).toFixed(1)}% of the time · ${gap} steps apart at most · orders land after ${Math.max(a.room.lock!.ahead, b.room.lock!.ahead) * 50} ms · ${(air.sent / secs).toFixed(1)} messages a second`);
  assert.ok(run([a, b], air, 9000, () => !a.room.playing && !b.room.playing && !!a.room.peer && !!b.room.peer)); assert.equal(a.room.tally[0], b.room.tally[1]); assert.equal(a.room.tally[1], b.room.tally[0]);
  a.m = b.m = null; a.marks.clear(); b.marks.clear(); a.over = b.over = false; start(a, b, air); assert.equal(a.set!.r, 2, "rematch"); run([a, b], air, 8000); assert.ok(same(a, b) > 1);
}
// 2. One phone is refreshed mid-match and comes back to the same match.
{ const { air, a, b } = pair({ lag: 60, jit: 30, drop: 0.02 }); start(a, b, air); run([a, b], air, 40_000); b.tin.close(); run([a], air, 4000); const at = a.m!.tick; run([a], air, 1000); assert.ok(a.m!.tick - at < 3, "the other waits");
  const c = new Phone(air, "bbb", BOT_DECKS[3].deck); assert.ok(run([a, c], air, 8000, () => !!c.m), "gets the match back"); assert.equal(c.copies, 1); assert.ok(run([a, c], air, 420_000, () => a.over && c.over)); assert.ok(same(a, c) > 20); assert.equal(digest(a.m!), digest(c.m!)); }
// 3. The two are pushed apart on purpose: side 1 is put right.
{ const { air, a, b } = pair({ lag: 60, jit: 30, drop: 0 }); start(a, b, air); run([a, b], air, 20_000); b.m!.ball.x += 0.5; b.m!.teams[0].tempo = 1; run([a, b], air, 14_000); assert.equal(b.copies, 1); a.marks.clear(); b.marks.clear(); assert.ok(run([a, b], air, 420_000, () => a.over && b.over)); assert.ok(same(a, b) > 20); assert.equal(digest(a.m!), digest(b.m!)); }
// 4. Signal gone for 12 seconds, then back.
{ const { air, a, b } = pair({ lag: 60, jit: 30, drop: 0 }); start(a, b, air); run([a, b], air, 30_000); air.cut = true; run([a, b], air, 12_000); air.cut = false; assert.ok(run([a, b], air, 420_000, () => a.over && b.over)); same(a, b); assert.equal(digest(a.m!), digest(b.m!)); }
// 5. Gives up; walks off for good; comes back too late.
{ const { air, a, b } = pair({ lag: 60, jit: 30, drop: 0 }); start(a, b, air); run([a, b], air, 9000); a.room.quit(); run([a, b], air, 500); assert.equal(b.early, "they-quit"); assert.deepEqual([a.room.tally, b.room.tally], [[0, 1, 0], [1, 0, 0]]);
  start(Object.assign(a, { m: null }), Object.assign(b, { m: null }), air); run([a, b], air, 9000); b.frozen = true; b.tin.mute = true; run([a, b], air, GONE_MS + 1500); assert.equal(a.early, "they-went"); b.frozen = b.tin.mute = false; run([a, b], air, 3000); assert.equal(b.early, "i-went"); assert.deepEqual([a.room.tally, b.room.tally], [[1, 1, 0], [1, 1, 0]]); assert.ok(run([a, b], air, 4000, () => !!a.room.peer && !!b.room.peer), "and can go again"); }
// 6. A third gaffer is turned away; rubbish does nothing; a different version can't start.
{ const { air, a, b } = pair({ lag: 40, jit: 10, drop: 0 }), c = new Phone(air, "ccc", STARTER_DECK); run([a, b, c], air, 3000); assert.ok(c.room.full && !c.room.peer); assert.equal(a.room.peer!.id, "bbb");
  for (const x of [null, 3, "x", {}, { f: "bbb" }, { f: "bbb", to: "aaa", k: "go" }, { f: "bbb", to: "aaa", k: "copy", set: { r: 9 }, c: {} }, { f: "bbb", to: "aaa", k: "b", r: 1 }, { f: "bbb", to: null, k: "hi", deck: ["nope"] }]) a.tin.onMessage(x); assert.ok(!a.room.playing);
  a.room.say(2); run([a, b, c], air, 200); assert.deepEqual(b.said, [2]); assert.deepEqual(c.said, []);
  }
{ const { air, a, b } = pair({ lag: 40, jit: 10, drop: 0 }); const s = b.tin.send.bind(b.tin); b.tin.send = (m) => s({ ...(m as object), ...((m as { k: string }).k === "hi" ? { v: 1 } : {}) }); run([a, b], air, 1500); a.room.set({ ready: true }); b.room.set({ ready: true }); run([a, b], air, 3000); assert.ok(!a.m && !b.m && a.room.peer!.same === false); }
for (let i = 0; i < 50; i++) { const c = newCode(); assert.equal(cleanCode(c.toLowerCase() + " "), c); }
console.log("gaffers net: ok");
