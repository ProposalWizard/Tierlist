/**
 * lib/gaffers/bot.ts — the other gaffer (Leo, 24 Dec 2026). Reads the same
 * match you see, thinks every so often, and gives ordinary orders through
 * play(): no extra tempo, no peeking at your hand. Skill 0..1 sets how fast he
 * thinks, how well he places and how often he picks the best idea.
 */
import { CARDS, type CardId, type PlayerStats } from "./cards";
import { HALF_L, HALF_W, canPlace, carrier, snapPlace, up, type Match, type Order, type Side, type Unit } from "./sim";

export interface Bot { side: Side; skill: number; wait: number; rng: number }
export const newBot = (side: Side, skill: number, seed: number): Bot => ({ side, skill, wait: 0.6 + (1 - skill) * 1.6, rng: seed >>> 0 });

function rnd(b: Bot): number {
  b.rng = (b.rng + 0x6d2b79f5) >>> 0; let t = b.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const dist = (ax: number, ay: number, bx: number, by: number) => Math.sqrt((ax - bx) * (ax - bx) + (ay - by) * (ay - by));
const man = (u: Unit) => u.s.role !== "static";

/** Dials found with tests/gaffers/lab.mts. */
export const BOT_TUNE = { bar: 3.4, full: 7, ease: 0.8 };

interface Idea { card: CardId; x: number; y: number; score: number }

/** Every idea worth a thought right now, best first. */
export function ideas(m: Match, side: Side): Idea[] {
  const t = m.teams[side], d = up(side), out: Idea[] = [];
  const mine = m.units.filter((u) => u.side === side), theirs = m.units.filter((u) => u.side !== side);
  const c = carrier(m), b = m.ball;
  const by = b.y * d; // ball, seen from my end: negative is my half
  const iHave = (c && c.side === side) || b.keeper === side, theyHave = (c && c.side !== side) || (b.keeper >= 0 && b.keeper !== side);
  const danger = theyHave && by < 3 ? 1 + (3 - by) / 10 : theirs.filter((u) => u.y * d < 0 && man(u)).length * 0.25;
  const myMen = mine.filter(man), myBack = myMen.filter((u) => u.y * d < 1).length;
  const worth = (l: Unit[]) => l.reduce((s, u) => s + (CARDS[u.card].cost / u.s.count) * (u.hp / u.maxHp), 0);
  const edge = worth(mine) - worth(theirs);
  const rich = t.tempo >= 9 ? 1.4 : t.tempo >= 7 ? 0.7 : 0;

  for (const card of t.hand) {
    const C = CARDS[card];
    if (t.tempo < C.cost) continue;
    const add = (x: number, y: number, score: number) => { if (score > 0) { const p = snapPlace(m, side, card, x, y); out.push({ card, x: p.x, y: p.y, score }); } };
    if (C.stats.kind === "player") {
      const s = C.stats as PlayerStats;
      const power = Math.min(1.5, (s.hp * s.count) / 1100);
      if (danger > 0.8) {
        // Get somebody between the ball and my keeper.
        const gx = b.x * 0.75, gy = Math.max(-HALF_L + 2.4, by - 3.2) * d;
        const fit = s.role === "defend" ? 2.2 : s.role === "static" ? (s.dmg ? 1.5 : 1.7) : s.count > 1 ? 1.6 : s.role === "decoy" ? 1.1 : s.role === "poach" ? 0.4 : s.role === "support" ? 0.3 : 1 + power * 0.4;
        add(gx, gy, danger * fit * 1.6 + (myBack === 0 ? 1 : 0) - C.cost * 0.18);
      }
      if (!theyHave && !b.owner && b.keeper < 0) {
        // A loose ball: somebody quick, close to it.
        const nearMine = Math.min(9, ...myMen.map((u) => dist(u.x, u.y, b.x, b.y)));
        const quick = s.role === "static" || s.role === "decoy" ? 0 : s.speed / 3.4;
        add(b.x, Math.min(by - 1, t.line - 0.5) * d, quick * (nearMine > 5 ? 2.2 : 0.7) - C.cost * 0.12 + rich * 0.6);
      }
      if (iHave && c) {
        // Join the attack: just behind the line, the other side from the carrier.
        const wide = c.x > 0 ? -3.4 : 3.4;
        const go = s.role === "attack" ? 1.7 : s.role === "poach" ? 2 : s.role === "ranged" ? 1.5 : s.role === "support" ? (c.maxHp > 1500 ? 1.8 : 0.9) : s.role === "defend" ? (card === "skipper" ? 1.4 : 0.35) : 0;
        add(s.role === "support" || s.role === "ranged" ? c.x * 0.6 : wide, (t.line - 0.6) * d, go * (0.7 + Math.max(0, by) / 12) + rich - C.cost * 0.05 + power * 0.35 + (edge > 0 ? 0.3 : 0));
      }
      // Nothing on: build from the back when the tank is full.
      if (rich > 0) add((b.x > 0 ? -1 : 1) * 3, (s.hp > 1500 ? -9 : -4) * d, rich * (s.role === "static" || s.role === "decoy" || s.role === "support" ? 0.5 : 1.1) + power * 0.8);
      continue;
    }
    const s = C.stats;
    const cluster = (pool: Unit[], r: number, ok: (u: Unit) => boolean, w: (u: Unit) => number) => {
      let best = { x: 0, y: 0, v: 0 };
      for (const a of pool) if (ok(a)) { let v = 0; for (const u of pool) if (ok(u) && dist(a.x, a.y, u.x, u.y) <= r) v += w(u); if (v > best.v) best = { x: a.x, y: a.y, v }; }
      return best;
    };
    if (s.effect === "booking" && c && c.side !== side) {
      const close = HALF_L + by; // metres from my goal
      if (close < c.s.shotRange + 4) add(c.x + c.fx * 0.6, c.y + c.fy * 0.6, 2.6 + (c.shot > 250 ? 0.8 : 0));
    } else if (s.effect === "crunch") {
      const k = cluster(theirs, s.radius, (u) => u.y * d < 9, (u) => Math.min(u.hp, s.amount) / 190 + (b.owner === u.id ? 1 : 0));
      if (k.v > 3) add(k.x, k.y, k.v * 0.62);
    } else if (s.effect === "flare") {
      const k = cluster(theirs, s.radius, (u) => man(u) && u.y * d < 4, (u) => Math.min(u.hp, 325) / 260 + (b.owner === u.id ? 0.8 : 0));
      if (k.v > 2) add(k.x, k.y, k.v * 0.75);
    } else if (s.effect === "bottles") {
      const k = cluster(mine, s.radius, (u) => man(u) && u.maxHp - u.hp > 120, (u) => Math.min(u.maxHp - u.hp, s.amount) / 260);
      if (k.v > 1.1) add(k.x, k.y, k.v * 0.9 + (iHave ? 0.3 : 0));
    } else if (s.effect === "roar") {
      const k = cluster(mine, s.radius, man, (u) => CARDS[u.card].cost / u.s.count / 3);
      if (k.v > 2 && (iHave || theyHave)) add(k.x, k.y, k.v * 0.8 + (iHave && by > 0 ? 0.8 : 0));
    } else if (s.effect === "hoof") {
      const loose = !b.owner && b.keeper < 0 && b.kind !== "shot";
      const target = myMen.filter((u) => u.y * d > by + 4 && u.s.role !== "decoy" && u.s.role !== "support" && u.deploy <= 0).sort((p, q) => q.shot - p.shot)[0];
      const press = c && c.side === side ? theirs.some((u) => man(u) && dist(u.x, u.y, c.x, c.y) < 1.8) : false;
      if (target && (loose || press)) add(target.x, target.y + d * 0.8, 1.9 + (by < -6 ? 0.8 : 0));
      else if (loose && by < -8) add(b.x > 0 ? 5 : -5, 2 * d, 1.6);
    }
  }
  return out.filter((i) => canPlace(m, side, i.card, i.x, i.y)).sort((a, b) => b.score - a.score);
}

/** Call once a step. Usually null; now and then, an order. */
export function botThink(b: Bot, m: Match, dt: number): Order | null {
  if (m.phase !== "play") return null;
  b.wait -= dt;
  if (b.wait > 0) return null;
  b.wait = (0.35 + (1 - b.skill) * 1.5) * (0.7 + rnd(b) * 0.7);
  const all = ideas(m, b.side);
  if (!all.length) return null;
  // Not worth the tempo yet: a good gaffer waits, a poor one can't help himself.
  const T = m.teams[b.side].tempo;
  const bar = BOT_TUNE.bar * (0.35 + b.skill * 0.65) - (m.press - 1) * 0.3 - Math.max(0, T - BOT_TUNE.full) * BOT_TUNE.ease;
  const pick = rnd(b) < b.skill ? all[0] : all[Math.floor(rnd(b) * all.length)];
  if (pick.score < bar) return null;
  const off = (1 - b.skill) * 5;
  const p = snapPlace(m, b.side, pick.card, pick.x + (rnd(b) - 0.5) * 2 * off, pick.y + (rnd(b) - 0.5) * 2 * off);
  return { side: b.side, card: pick.card, x: Math.max(-HALF_W, Math.min(HALF_W, p.x)), y: p.y };
}

/** Decks the other gaffers turn up with, weakest division first. */
export const BOT_DECKS: { name: string; line: string; deck: CardId[] }[] = [
  { name: "Sunday Best", line: "Turns up. Mostly.", deck: ["engine", "hatchet", "whippet", "nippers", "bigunit", "dummies", "bottles", "hoof"] },
  { name: "Route One", line: "Big man up top, ball in the air.", deck: ["bigunit", "hoof", "physio", "nippers", "hatchet", "bottles", "whippet", "poacher"] },
  { name: "Tiki Taker", line: "Passes you to sleep.", deck: ["metronome", "engine", "twins", "poacher", "hatchet", "hoof", "booking", "whippet"] },
  { name: "The Long Ranger", line: "Shoots on sight.", deck: ["screamer", "metronome", "dummies", "hatchet", "booking", "nippers", "engine", "flare"] },
  { name: "Dark Arts", line: "Loves a tactical foul.", deck: ["hatchet", "crunch", "booking", "flare", "bigunit", "whippet", "nippers", "ballmachine"] },
  { name: "Showboat FC", line: "Flicks, tricks, no tracking back.", deck: ["magician", "whippet", "poacher", "roar", "skipper", "nippers", "hoof", "engine"] },
  { name: "The Invincible", line: "Has seen it all before.", deck: ["skipper", "bigunit", "magician", "physio", "crunch", "nippers", "booking", "whippet"] },
  { name: "Chaos Theory", line: "Nobody knows. Not even him.", deck: ["invader", "ballmachine", "twins", "roar", "screamer", "nippers", "flare", "hoof"] },
];
