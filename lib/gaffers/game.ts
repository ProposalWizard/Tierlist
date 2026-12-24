/**
 * lib/gaffers/game.ts — runs one match: the engine twenty times a second, the
 * other gaffer, the picture and the sound (Leo, 24 Dec 2026). The screen only
 * asks to play a card and reads `m`.
 */
import { CARDS, type CardId } from "./cards";
import { botThink, newBot, type Bot } from "./bot";
import { DT, HALF_L, carrier, newMatch, snapPlace, step, type Ev, type Match, type Order, type Side } from "./sim";
import type { MatchView } from "./view/scene";
import type { Sound } from "./view/audio";

export interface GameSetup { seed: number; decks: [CardId[], CardId[]]; levels: [number[], number[]]; skill: number }
export type Say = "play" | "wait" | "no";
export class Game {
  readonly me: Side = 0; m: Match; paused = false;
  /** The screen can hold the clock (first-match lessons). */
  hold = false;
  private bot: Bot; private acc = 0; private queue: (Order & { left: number })[] = []; private slow = 0;
  onEvent: (e: Ev) => void = () => {};
  constructor(readonly set: GameSetup, readonly view: MatchView, readonly sound: Sound) { this.m = newMatch(set); this.bot = newBot(1, set.skill, set.seed ^ 0x5bd1e995); view.reset(); view.warm(set.decks); view.sync(this.m); }
  can(card: CardId) { return this.m.teams[this.me].tempo >= CARDS[card].cost; }
  waiting(card: CardId) { return this.queue.some((q) => q.card === card); }
  waits(): readonly Order[] { return this.queue; }
  /** Tempo already promised to cards on their way. */
  private promised() { return this.queue.reduce((s, q) => s + CARDS[q.card].cost, 0); }
  /** Play a card. A touch short of tempo? He warms up on the spot and comes on the moment you can pay. */
  play(card: CardId, x: number, y: number): Say {
    const t = this.m.teams[this.me]; if (this.m.phase === "over" || !t.hand.includes(card) || this.waiting(card)) return "no"; const spare = t.tempo - this.promised(), c = CARDS[card].cost; if (spare < c - 1) return "no";
    const p = snapPlace(this.m, this.me, card, x, y); this.queue.push({ side: this.me, card, x: p.x, y: p.y, left: 3.2 }); return spare >= c ? "play" : "wait";
  }
  private once() {
    const m = this.m, orders: Order[] = [], open = m.phase === "play" || (m.phase === "kickoff" && m.phaseT < 1.1); let spare = m.teams[this.me].tempo; if (m.phase === "goal" || m.phase === "over") this.queue = [];
    this.queue = this.queue.filter((q) => { if (!open) return true; if (spare >= CARDS[q.card].cost) { spare -= CARDS[q.card].cost; const p = snapPlace(m, this.me, q.card, q.x, q.y); orders.push({ side: q.side, card: q.card, x: p.x, y: p.y }); return false; } q.left -= DT; return q.left > 0; });
    const b = botThink(this.bot, m, DT); if (b) orders.push(b);
    const ev = [...step(m, orders)]; this.view.sync(m); for (const e of ev) { this.view.event(e, m); this.sound.event(e, m, this.me); if (e.e === "goal") this.slow = 0.75; this.onEvent(e); }
    if (m.tick % 6 === 0 && m.phase === "play") { const c = carrier(m), y = (c ?? m.ball).y; this.sound.excite(Math.max(0, Math.abs(y) / HALF_L - 0.35)); this.sound.heat(m.press > 1 || m.extra ? 2 : c && Math.abs(y) < 4 ? 1 : m.t > 12 ? 1 : 0); }
  }
  /** Call every frame with the real time since the last. */
  frame(real: number) {
    const dt = Math.min(0.1, real); if (this.paused) { this.view.render(this.m, 1, 0); return; }
    this.slow = Math.max(0, this.slow - dt); if (!this.hold) this.acc += dt * (this.slow > 0 ? 0.45 : 1);
    while (this.acc >= DT) { this.acc -= DT; this.once(); }
    this.view.render(this.m, this.acc / DT, dt);
  }
}
