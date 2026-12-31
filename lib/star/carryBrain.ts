/**
 * HOW EVERYBODY ELSE THINKS while you run with the ball (31 Dec 2026; Harry: "the football logic of the defenders and your
 * players needs to be top"). carry.ts moves you and the ball; this moves their ten, your nine and the keeper.
 *
 * THEM, as one team: the nearest man goes to you and holds you up, a second covers behind and inside him, four keep a line
 * that slides, drops and steps up together, the others get back in front of it. Beaten, he runs to get goalside again and the
 * cover comes across. How well each does it is his level: a weak man bites, turns late and is caught square; a top man waits.
 * YOU: one short, one behind you, one on each side line, one or two who run at the gap in their line, two who stay back.
 *
 * They think about eight times a second (who does what, and where) and move every step, by legs that cannot jump.
 * Pure, off the run's own seed. Metres. Test: tests/star/carryBrain.mts. Pictures and numbers: scripts/carry-brain.mts.
 */
import type { Vec2 } from "./canvasEngine";
import { CARRY, type Carry, type CarryMan } from "./carry";

/** The grass, in one place: a bigger pitch for the dribble changes these four and nothing else here. */
export const FIELD = { left: 0, right: 68, mid: 34, /** The front of the penalty area. */ box: 16.5 };

export const BRAIN = {
  think: 0.12,
  /** How hard their legs can push (m/s each second): setting off, and stopping or cutting. */
  push: 6.5, cut: 8.5, pressPush: 9,
  /** The man on you: how far to the inside of you he stands (m), leaving you the way he wants you to go; how long he keeps to it (s). */
  inside: 0.55, showS: 1.1, wide: 6, odd: 0.4,
  /** The cover: this far behind the first man (m) and this far to the side he shows you. */
  behind: 6.4, across: 1.2,
  /** Their line: this far in front of you as a rule, when you run at it free, and when you turn back (m); never nearer the goal than `deep`, further out than `high`; how fast it goes back and up (m/s). */
  gap: 12, gapRun: 17, gapBack: 9, deep: 9.5, high: 38, drop: 6.2, up: 2.6,
  /** Between two men of the line (m), out on the pitch and in front of the goal; how much of the way across it goes with the ball. */
  apart: [8.6, 5.4] as const, slide: 0.62,
  /** A man looks after an attacker this near his place (m), standing this far goalside of him; nobody but the first man comes nearer you than `room` (m). */
  zone: 8.5, goalside: 1.7, room: 5, own: 4.5, keep: 5, elbow: 3.2,
  /** You have dawdled this long (s) slower than this (m/s): a second one may come. */
  dawdleS: 1.1, dawdleV: 2.4,
  /** Beaten, how long before he has turned round (s, weak and top men). */
  turn: [0.42, 0.14] as const,
  /** Why he goes in: the ball this far off you (m); you stopped (m/s); you straight at him (cos). */
  /** How long till he sees it (s, weak and top men), and how much longer against a man with feet like yours at their best. */
  sees: [0.18, -0.06] as const, unsure: 0.12,
  /** How often he goes for it at once, and how often he only holds you up (weak and top men); the others wait to nick it as you go by. */
  goes: [0.45, 0.5] as const, holds: [0.15, 0.4] as const,
  /** Nobody goes in on you before this (s), whatever you do: he gets to you first, then holds you up. (Run right into him and it is his.) */
  first: 1.4,
  /** The more he is above you (his level less your technique, 0 .. 1), the longer he stays in front: this much more room (m), this much quicker across (share), and this much less when it is you who is better. */
  edge: [2.6, 0.7, 0.1] as const,
  /** You are past one: the rest do not come one after another, they drop off in front of you this far (m) and shut the way, till you are this near goal (m, and more for the bold ones) or you slow down (m/s). There is the next duel. */
  offs: 6.4, till: 22, bold: 5, slows: 4.2, roomOff: 6.2,
  /** Walked into, he is moved no faster than this (m/s). */
  gives: 2.5,
  /** The next man across sets himself first (s): he does not arrive and dive in one go. */
  sets: 0.6,
  loose: 1.45, stopped: 1.7, straight: 0.95,
  /** Your men: never nearer each other than this (m), never this near the way you are going (m, up to `lane` m ahead). */
  /** The man on the ball: this much room from his own (m), seen this far ahead (s), and how hard they get out of it (m/s). */
  yours: 3.2, seesYou: 1.4, givesWay: 6,
  spread: 7.5, clear: 4, lane: 14, free: 3,
  /** The keeper: how fast he shuffles and comes out (m/s), how far he leaves between you and him when he does (m). */
  shuffle: 2.6, rush: 5.4, stand: 3.2,
} as const;

export type ManJob = "press" | "cover" | "line" | "screen" | "recover" | "high";
export type MateJob = "short" | "behind" | "left" | "right" | "runs" | "pins" | "link" | "rest" | "restB" | "cutback" | "near" | "far";
export interface CarryBrain {
  t: number; man: ManJob[]; at: Vec2[]; /** Each man's row to begin with: 0 the back line, 1 the middle, 2 up front. */ row: number[]; marks: number[];
  press: number; cover: number; /** Which side he leaves you: -1 left, 1 right. */ show: 1 | -1; showT: number;
  line: number; seen: number; slowT: number; /** What the man on you has in mind: hold you up, nick it as you go by, or go for it at once. */ mind: "holds" | "nicks" | "goes"; bite: { i: number; t: number; x: number; how: MoveIs } | null; /** How many times a man has bought one. */ fell: number; turnT: number[]; straightT: number; shakyT: number;
  mate: MateJob[]; to: Vec2[]; go: { who: number; t: number; x: number; on: boolean } ; wait: number; out: boolean; outT: number; sideS: 1 | -1; pastN: number;
  k: Vec2; kv: Vec2; /** Till your men think again (s). */ nextM: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mix = (r: readonly [number, number], u: number) => r[0] + (r[1] - r[0]) * u;
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

export function newBrain(c: { men: { o: Vec2 }[]; mates: { o: Vec2 }[]; keeper: Vec2; p: Vec2 }): CarryBrain {
  const deep = c.men.map((m, i) => ({ i, y: m.o.y })).sort((a, b) => a.y - b.y), row = c.men.map(() => 2);
  deep.forEach((d, n) => { row[d.i] = n < 4 ? 0 : n < 8 ? 1 : 2; });
  return {
    t: 0, man: c.men.map(() => "line"), at: c.men.map((m) => ({ ...m.o })), row, marks: c.men.map(() => -1), press: -1, cover: -1, show: c.p.x < FIELD.mid ? -1 : 1, showT: 0,
    line: deep.length ? deep.slice(0, 4).reduce((s, d) => s + d.y, 0) / Math.min(4, deep.length) : 12, seen: 0, slowT: 0, mind: "nicks", bite: null, fell: 0, turnT: c.men.map(() => 0), straightT: 0, shakyT: 0,
    mate: c.mates.map(() => "rest"), to: c.mates.map((m) => ({ ...m.o })), go: { who: -1, t: 0, x: FIELD.mid, on: false }, wait: 0.5, out: false, outT: 0, sideS: 1, pastN: 0, k: { ...c.keeper }, kv: { x: 0, y: 0 }, nextM: 0,
  };
}

/** From you to the middle of their goal. */
const goalWay = (p: Vec2): Vec2 => { const x = FIELD.mid - p.x, y = -p.y - 0.5, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l }; };
/** The last man but one, or the ball: nobody of yours may be past it. */
export const offsideAt = (c: Pick<Carry, "men" | "keeper" | "ball">): number => {
  let a = c.keeper.y, b = Infinity;
  for (const m of c.men) { const y = m.o.y; if (y < a) { b = a; a = y; } else if (y < b) b = y; }
  return Math.min(Number.isFinite(b) ? b : 0, c.ball.y);
};

/** A man's legs: they push so hard and no harder, less to set off than to stop; he slows in time to be still where he is going. */
function legs(o: Vec2, v: Vec2, to: Vec2, top: number, push: number, cut: number, dt: number, with_?: Vec2): void {
  const x = to.x - o.x, y = to.y - o.y, l = Math.hypot(x, y), sp = Math.min(top, Math.sqrt(2 * push * 0.7 * l), l * 3.2), k = l > 1e-6 ? sp / l : 0;
  let wx = x * k + (with_?.x ?? 0), wy = y * k + (with_?.y ?? 0); const w = Math.hypot(wx, wy); if (w > top) { wx *= top / w; wy *= top / w; }
  const dx = wx - v.x, dy = wy - v.y, d = Math.hypot(dx, dy); if (d < 1e-6) return;
  const most = (dx * v.x + dy * v.y < 0 ? cut : push) * dt, q = d > most ? most / d : 1; v.x += dx * q; v.y += dy * q;
}

// ───────────────────────────── them ─────────────────────────────

/** Who does what, and where. */
function thinkMen(c: Carry, b: CarryBrain): void {
  const B = BRAIN, g = goalWay(c.p), n = c.men.length, up = (o: Vec2) => (o.x - c.p.x) * g.x + (o.y - c.p.y) * g.y, sp = Math.hypot(c.v.x, c.v.y);
  // THE FIRST MAN: who gets in front of you soonest. The man on you keeps you till he is beaten.
  let best = -1, cost = Infinity; const px = c.p.x + c.v.x * 0.5, py = c.p.y + c.v.y * 0.5;
  for (let i = 0; i < n; i++) {
    const m = c.men[i], u = up(m.o); if (m.phase === "down") continue;
    const s = Math.hypot(m.o.x - px - g.x * 2, m.o.y - py - g.y * 2) / m.pace + (u < 0.2 ? 1.6 - Math.min(0, u) * 0.12 : 0) - (i === b.press && u > 0.2 ? 0.7 : 0) - (i === b.cover && u > 0.2 ? 0.25 : 0);
    if (s < cost) { cost = s; best = i; }
  }
  const was = b.press; b.press = best;
  if (best >= 0 && b.showT <= 0) {
    // to the side line when you are out wide, or to where his cover is
    const off = c.p.x - FIELD.mid, other = b.cover >= 0 && b.cover !== best ? c.men[b.cover].o.x - c.p.x : -off || 1;
    // (in the middle there is no right side to show: every man has his own idea of it)
    b.show = ((Math.abs(off) > B.wide ? Math.sign(off) : Math.sign(other)) || 1) as 1 | -1; if (Math.abs(off) <= B.wide * 1.8 && c.rng() < B.odd) b.show = -b.show as 1 | -1; b.showT = B.showS;
  }
  if (was !== best) { const r = c.rng(), q = c.opp; b.mind = r < mix(B.goes, q) ? "goes" : r < mix(B.goes, q) + mix(B.holds, q) ? "holds" : "nicks"; b.straightT = 0; b.shakyT = 0; if (c.beaten && best >= 0) c.men[best].wait = Math.max(c.men[best].wait, 0.35 + B.sets); }
  // THE COVER: the one soonest behind him
  const f = best >= 0 ? c.men[best].o : c.p, fu = Math.max(1.5, up(f)), spot = { x: c.p.x + g.x * (fu + B.behind) + b.show * B.across, y: Math.max(3, c.p.y + g.y * (fu + B.behind)) };
  let cb = -1; cost = Infinity;
  for (let i = 0; i < n; i++) { const m = c.men[i]; if (i === best || m.phase === "down") continue; const s = gap(m.o, spot) / m.pace + (up(m.o) < 0.5 ? 0.8 : 0) - (i === b.cover ? 0.5 : 0); if (s < cost) { cost = s; cb = i; } }
  b.cover = cb; if (cb >= 0) b.at[cb] = spot;
  // THE LINE: how far out it stands. It goes as one: back when you come at it free, up when you turn away or they have you held.
  const held = best >= 0 && gap(f, c.p) < 4.5, back = c.head.y > 0.25, want = clamp(c.p.y - (back ? B.gapBack : c.v.y < (held ? -5 : -3.5) ? B.gapRun : B.gap), B.deep, B.high);
  b.line += clamp(want - b.line, -B.drop * B.think, B.up * (back ? 1.3 : 1) * B.think);
  if (c.p.y < b.line + 4) b.line = Math.max(B.deep * 0.6, c.p.y - 4);
  // who is in it: the back row first, then whoever is nearest to help
  const rest = c.men.map((_, i) => i).filter((i) => i !== best && i !== cb), inLine = rest.filter((i) => b.row[i] === 0); // (three or four of them)
  if (inLine.length < 4) { const more = rest.filter((i) => b.row[i] === 1).sort((p, q) => Math.abs(c.men[p].o.y - b.line) - Math.abs(c.men[q].o.y - b.line)); while (inLine.length < 4 && more.length && (inLine.length < 3 || c.p.y < 34)) inLine.push(more.shift()!); }
  const near = clamp((c.p.y - 12) / 26, 0, 1), put = (who: number[], y: number, apart: number, slide: number, job: ManJob) => {
    who.sort((p, q) => c.men[p].o.x - c.men[q].o.x);
    const mid = clamp(FIELD.mid + (c.p.x - FIELD.mid) * slide, FIELD.left + 6 + apart * 1.2, FIELD.right - 6 - apart * 1.2);
    who.forEach((i, k) => { b.man[i] = job; b.at[i] = { x: mid + (k - (who.length - 1) / 2) * apart, y }; });
  };
  put(inLine, b.line, mix([B.apart[1], B.apart[0]], near) * (inLine.length < 4 ? 1.15 : 1), B.slide, "line");
  const left = rest.filter((i) => !inLine.includes(i)), mids = left.filter((i) => b.row[i] < 2), tops = left.filter((i) => b.row[i] === 2);
  put(mids, Math.max(b.line + 5, Math.min(c.p.y - 4.5, b.line + 9)), 9.5, 0.6, "screen");
  put(tops, Math.max(c.p.y + 9, b.line + 20), 17, 0.35, "high");
  // THEIR MEN: each attacker is the business of the nearest place, and he is handed on when he runs out of it
  b.marks.fill(-1); const ln = offsideAt(c); let runs = false;
  const ask = c.mates.map((m, j) => ({ j, y: m.o.y })).filter((m) => m.y < c.p.y + 3).sort((p, q) => p.y - q.y);
  for (const { j } of ask) {
    const a = c.mates[j]; let who = -1, far = B.zone as number;
    for (const i of [...inLine, ...mids]) { if (b.marks[i] >= 0) continue; const d = Math.hypot(b.at[i].x - a.o.x, (b.at[i].y - a.o.y) * 0.8) + gap(c.men[i].o, a.o) * 0.25; if (d < far) { far = d; who = i; } }
    if (who < 0) continue;
    b.marks[who] = j; const h = goalWay(a.o), line = b.man[who] === "line", w = line ? 0.7 : 0.8, ax = a.o.x + a.v.x * 0.25 + h.x * B.goalside + Math.sign(c.p.x - a.o.x) * 0.5, ay = a.o.y + a.v.y * 0.25 + h.y * B.goalside;
    // the line keeps its line, all of them on one: he only goes across with him, and a run at their back takes them all back
    if (line && a.v.y < -3.5 && a.o.y < ln + 4) runs = true;
    b.at[who] = { x: b.at[who].x + (ax - b.at[who].x) * w, y: line ? b.at[who].y : b.at[who].y + (ay - b.at[who].y) * w };
  }
  if (runs) b.line = Math.max(B.deep * 0.6, b.line - 2.2 * B.think);
  if (cb >= 0) b.at[cb].y = Math.max(b.at[cb].y, b.line - 0.5);                    // (a man deeper than the rest plays everybody onside)
  if (best >= 0) b.man[best] = "press"; if (cb >= 0) b.man[cb] = "cover";
  // BEATEN: goalside again, not after your heels
  let back_ = 0;
  for (let i = 0; i < n; i++) if (i !== best && i !== cb && b.row[i] < 2 && up(c.men[i].o) < 0.5 && c.men[i].near) {
    const s = c.men[i].o.x < c.p.x ? -1 : 1, far = 7 + 3 * back_++; b.man[i] = "recover"; // (the first of them between you and the goal, the next ones deeper and wider)
    b.at[i] = { x: c.p.x + g.x * far + s * (2 + 1.6 * back_), y: Math.max(4, c.p.y + g.y * far - Math.max(0, sp - 5) * 0.4) };
  }
  // never two of them on one blade of grass
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const p = b.at[i], q = b.at[j], x = q.x - p.x, y = q.y - p.y, d = Math.hypot(x, y) || 0.01; if (d >= B.own || i === best || j === best) continue;
    const k = (B.own - d) / d, wi = i === cb ? 0 : j === cb ? 1 : 0.5; p.x -= x * k * wi; p.y -= y * k * wi; q.x += x * k * (1 - wi); q.y += y * k * (1 - wi);
  }
  // ROOM: one man takes you on; the others keep off till he is beaten or you have stood about
  const two = b.slowT > B.dawdleS;
  for (let i = 0; i < n; i++) if (i !== best) {
    const a = b.at[i], x = a.x - c.p.x, y = a.y - c.p.y, d = Math.hypot(x, y) || 1, r = i === cb && two ? 2.2 : c.beaten && c.men[i].o.y < c.p.y ? B.roomOff : B.room;
    if (d < r) { a.x = c.p.x + (x / d) * r; a.y = c.p.y + (y / d) * r; }
    a.x = clamp(a.x, FIELD.left + 1, FIELD.right - 1); a.y = Math.max(2.5, a.y);
  }
}

/** Where he thinks the ball will be when he gets there: your way as he sees it, and more of it the better he is and the plainer you run. */
function guess(c: Carry, m: CarryMan, wind: number, db: number): Vec2 {
  const C = CARRY, on = (wind + clamp((db - 0.6) / C.lungeV + 0.08, 0.05, C.lungeS)) * mix(C.reads, clamp(c.opp * 0.7 + c.plain * 0.3, 0, 1));
  return { x: c.p.x + c.head.x * 0.8 + m.sees.x * on, y: c.p.y + c.head.y * 0.8 + m.sees.y * on };
}

export function stepMen(c: Carry, dt: number): void {
  const C = CARRY, B = BRAIN, b = c.brain, q = c.opp, sp0 = Math.hypot(c.v.x, c.v.y), g = goalWay(c.p);
  b.t -= dt; b.showT -= dt; b.slowT = sp0 < B.dawdleV && !c.move ? b.slowT + dt : Math.max(0, b.slowT - dt * 3);
  const first = b.press >= 0 ? c.men[b.press] : null;
  if (b.t <= 0 || !first || first.phase === "down" || (first.o.x - c.p.x) * g.x + (first.o.y - c.p.y) * g.y < 0.1) { if (b.t <= 0 || b.t < B.think - 0.05) { thinkMen(c, b); b.t = B.think; } }
  // A TRICK: does the man on you buy it? The better you are the more he does; the better he is the less.
  if (c.did.length !== b.seen) {
    const i = b.press, m = c.men[i], id = c.did[c.did.length - 1]; b.seen = c.did.length;
    if (m && !c.move?.turn && gap(m.o, c.p) < 5 && c.rng() < fallsFor(c, m, id)) {
      const how = MOVE_IS[id] ?? "feint", t = 0.25 + 0.3 * (1 - q) + c.rng() * 0.15, to = c.move?.to ?? c.head, from = c.move?.from ?? c.head;
      b.bite = { i, t, how, x: how === "feint" ? -Math.sign(to.x - from.x) || 1 : 0 }; b.fell++;
      if (how === "feint" && (m.phase === "wind" || m.phase === "lunge")) { m.to.x += b.bite.x * 1.2; if (m.phase === "wind") m.at = -9; } // (already on his way: he goes where you showed him)
      if (how === "push") b.turnT[i] = Math.max(b.turnT[i], t);
    }
  }
  if (b.bite && (b.bite.t -= dt) <= 0) b.bite = null;
  const won = C.wins[0] + (C.wins[1] - C.wins[0]) * (c.tech / 100) + mix(C.winsOpp, q), wins = clamp(won, 0.35, 1.45);
  for (let i = 0; i < c.men.length; i++) {
    const m = c.men[i]; m.t += dt;
    const e = 1 - Math.exp(-dt / m.react);
    m.sees.x += (c.v.x - m.sees.x) * e; m.sees.y += (c.v.y - m.sees.y) * e;
    m.eyes.x += (c.p.x + c.v.x * 0.12 - m.eyes.x) * e; m.eyes.y += (c.p.y + c.v.y * 0.12 - m.eyes.y) * e;
    const rx = m.o.x - c.p.x, ry = m.o.y - c.p.y, d = Math.hypot(rx, ry) || 1e-3, db = gap(m.o, c.ball) + (c.air && c.air.z > (m.phase === "lunge" ? C.shin : C.tall) ? 9 : 0), front = m.o.y < c.p.y - 0.3, on = i === b.press;
    if (front && d < (c.live ? 4.5 : 6)) m.near = true;
    if (m.near && !m.past && m.o.y > c.p.y + 0.6) { m.past = true; c.beaten++; c.pastT ??= c.t; b.turnT[i] = mix(B.turn, q); }
    b.turnT[i] = Math.max(0, b.turnT[i] - dt);
    if (!c.live && m.near && front) {
      // you have not touched the screen yet: he backs off in front of you at your own pace, and waits
      const wx = rx / d, wy = ry / d, sp = Math.max(0, c.v.x * wx + c.v.y * wy) + (C.offM - d) * 3;
      m.phase = "holds"; pushTo(m.v, wx * sp, wy * sp, 30 * dt);
    } else if (m.phase === "wind") {
      // he plants, and drops: he has made up his mind where it will be
      pushTo(m.v, 0, 0, 16 * dt);
      const w = mix(C.windS, q), t = guess(c, m, Math.max(0, w - m.t), db), k = clamp(q * 1.6 - 0.5, 0, 1); // a good one is still reading you; a poor one is not
      m.to.x += (t.x - m.to.x) * k; m.to.y += (t.y - m.to.y) * k;
      if (m.t > w) { m.phase = "lunge"; m.t = 0; }
    } else if (m.phase === "lunge") {
      const x = m.to.x - m.o.x, y = m.to.y - m.o.y, l = Math.hypot(x, y) || 1;
      pushTo(m.v, (x / l) * C.lungeV, (y / l) * C.lungeV, 40 * dt);
      if (db < wins) { c.end = { by: i }; return; }
      if (m.t > C.lungeS) { m.phase = "down"; m.t = 0; }
    } else if (m.phase === "down") {
      pushTo(m.v, 0, 0, 14 * dt);
      if (m.t > C.downS) { m.phase = "chase"; m.t = 0; m.wait = 0.4; }
    } else {
      const job = b.man[i], a = b.at[i]; let top = m.pace;
      m.phase = !front && m.near ? "chase" : on || job === "cover" ? "holds" : "shape";
      if (on && d < m.close + 3) {
        // THE MAN ON YOU. Quick to you, then slow and side on, a little to the inside, going back with you.
        const h = goalWay(m.eyes), over = clamp(q - c.tech / 100, 0, 1), under = clamp(c.tech / 100 - q, 0, 1), drops = c.beaten > 0 && c.p.y > B.till + ((m.close - 7) / 9) * B.bold && sp0 > B.slows && front, near = drops ? B.offs : clamp(m.gap + (c.t < B.first ? 0.8 : b.mind === "goes" ? -0.7 : b.mind === "holds" ? 0.5 : 0) + over * B.edge[0], 1.2, 4), off = !drops && d > near + 2.4 ? Math.min(d * 0.45, 4.2) : near, side = -b.show * B.inside * (0.6 + 0.8 * q), bite = b.bite?.i === i ? b.bite : null, bit = (bite?.x ?? 0) * 1.7;
        if (front && !drops && d < m.gap + 1.5) top *= mix(C.heels, q);                                       // going back on his heels he is slower than you
        else if (front) top *= 1 + over * B.edge[1] - under * B.edge[2];
        if (!front) top *= b.turnT[i] > 0 ? 0.35 : 1;
        // (he was running with you and you stopped: his legs take him on)
        if (bite?.how === "stop") pushTo(m.v, m.v.x * 0.9, m.v.y * 0.9, 3 * dt);
        else legs(m.o, m.v, { x: m.eyes.x + h.x * off + (side + bit), y: m.eyes.y + h.y * off }, top, B.pressPush, B.pressPush, dt);
      } else {
        // EVERYBODY ELSE: to his place, as hard as it is far
        const l = gap(m.o, a), back = m.o.y > a.y + 0.8 && (c.v.y < -3.5 || m.o.y > c.p.y - 3), run = job === "recover" || job === "cover" || (back && job === "line") ? 1 : back && job === "screen" ? 0.9 : job === "high" ? 0.55 : clamp(0.45 + l * 0.09, 0.45, 0.95);
        top *= b.turnT[i] > 0 ? 0.35 : run;
        // on his toes, never a statue: a step this way and that, square to the ball
        const s = Math.sin(c.t * 1.7 + i * 1.9) * 0.4, bx = (c.ball.x - m.o.x) / (db || 1), by = (c.ball.y - m.o.y) / (db || 1);
        // and round you, not through you: the first man has you
        const k = i !== b.cover || b.slowT < B.dawdleS ? clamp((B.keep - d) / B.keep, 0, 1) * 7 : 0;
        const w = { x: (rx / d) * k, y: (ry / d) * k * 0.6 }; apart(c.men, i, w);
        legs(m.o, m.v, { x: a.x - by * s, y: a.y + bx * s }, top, B.push, B.cut, dt, w);
      }
      if (c.live && (on || (i === b.cover && b.slowT > B.dawdleS)) && goesIn(c, b, m, db, d, front, sp0, dt)) { m.phase = "wind"; m.t = 0; m.at = c.t; m.to = guess(c, m, mix(C.windS, q), db); m.wait = 0.8; }
      // (early on only if it is you who runs into him, not him who arrives)
      const into = c.t > B.first || (front && (rx * c.v.x + ry * c.v.y) / (d * (sp0 || 1)) > 0.93 && sp0 > 3);
      m.touch = c.live && into && db < C.stands ? m.touch + dt : 0;
      if (m.touch > C.standsS) { c.end = { by: i }; return; }                     // run into him
    }
    m.o.x += m.v.x * dt; m.o.y = Math.max(0.6, m.o.y + m.v.y * dt);
    const x = m.o.x - c.p.x, y = m.o.y - c.p.y, n = Math.hypot(x, y) || 1e-3;
    if (n < C.body) { const lack = C.body - n, his = Math.min(lack, B.gives * dt), k = lack - his; m.o.x += (x / n) * his; m.o.y += (y / n) * his; c.p.x -= (x / n) * k; c.p.y -= (y / n) * k; // (you walk into him: he gives a step, you are held up for the rest)
      const into = (c.v.x * x + c.v.y * y) / n; if (into > 0) { c.v.x -= (x / n) * into * 0.5; c.v.y -= (y / n) * into * 0.5; } }
  }
}
/** Two of a side who run together open out before they touch. */
function apart(all: readonly { o: Vec2 }[], i: number, w: Vec2): void {
  const o = all[i].o; for (let j = 0; j < all.length; j++) if (j !== i) { const x = o.x - all[j].o.x, y = o.y - all[j].o.y, d = Math.hypot(x, y) || 1e-3; if (d < BRAIN.elbow) { const k = ((BRAIN.elbow - d) / BRAIN.elbow) * 4 / d; w.x += x * k; w.y += y * k; } }
}
/** What a move is to the man in front of you: it shows him something, it stops or turns, or it goes past him. */
export type MoveIs = "feint" | "stop" | "push";
export const MOVE_IS: Record<string, MoveIs> = {
  bodyfeint: "feint", stepover: "feint", elastico: "feint", fakeshot: "feint", fakeflick: "feint", stepburst: "feint",
  stopgo: "stop", chop: "stop", heelchop: "stop", dragback: "stop", cruyff: "stop",
  knock: "push", ballroll: "push", croqueta: "push", roulette: "push", rainbow: "push",
};
/** What he is doing now, so what would beat him: diving in (a feint), running with you (a stop and turn), flat on his feet (a push past), or none of them (null: he is set, side on). */
export function beatenBy(c: Pick<Carry, "p" | "v" | "brain" | "men">, m: CarryMan): MoveIs | null {
  const x = c.p.x - m.o.x, y = c.p.y - m.o.y, d = Math.hypot(x, y) || 1e-3, v = Math.hypot(m.v.x, m.v.y), sp = Math.hypot(c.v.x, c.v.y), at = (m.v.x * x + m.v.y * y) / d;
  if (m.phase === "wind" || m.phase === "lunge" || at > 1.8) return "feint";
  if (v > 3 && sp > 3 && (m.v.x * c.v.x + m.v.y * c.v.y) / (v * sp) > 0.6) return "stop";
  return v < 1.8 ? "push" : null;
}
/** The chance he buys this move (0 .. 1): more the better you are and the weaker he is; much more if it is the right one for what he is doing, hardly at all if it is the wrong one. `id`: skillMoves.ts, or "knock". */
export function fallsFor(c: Pick<Carry, "p" | "v" | "brain" | "men" | "opp" | "tech">, m: CarryMan, id: string): number {
  const base = clamp(0.62 - 0.55 * c.opp + 0.4 * (c.tech / 100), 0.08, 0.9), want = beatenBy(c, m), is = MOVE_IS[id] ?? "feint";
  return clamp(want === null ? base * 0.8 : is === want ? base + 0.3 : base * 0.35, 0.03, 0.95);
}
const pushTo = (v: Vec2, x: number, y: number, a: number) => { const dx = x - v.x, dy = y - v.y, l = Math.hypot(dx, dy), k = l > a ? a / l : 1; v.x += dx * k; v.y += dy * k; };

/** Does he go in? He holds you up till you give him a reason; how good he is decides how long he can wait without one, and how quickly he sees it. */
function goesIn(c: Carry, b: CarryBrain, m: CarryMan, db: number, d: number, front: boolean, sp: number, dt: number): boolean {
  const B = BRAIN, q = c.opp, near = db < m.reach + 1.2;
  if (near) m.wait -= dt;
  const at = sp > 1 ? ((m.o.x - c.p.x) * c.v.x + (m.o.y - c.p.y) * c.v.y) / (d * sp) : 0;
  b.straightT = near && front && at > B.straight ? b.straightT + dt : Math.max(0, b.straightT - dt * 2);
  if (c.men.some((o) => o !== m && (o.phase === "wind" || o.phase === "lunge"))) return false;
  if (b.bite || c.t < B.first || db > m.reach + 0.5) { b.shakyT = 0; return false; }
  const g = goalWay(c.p), loose = gap(c.ball, c.p) > B.loose, turned = c.head.x * g.x + c.head.y * g.y < -0.2, slow = sp < B.stopped && !c.move, by = front && at < 0.75 && at > -0.2 && sp > 3 && (b.mind !== "holds" || db < 1.5);
  const why = b.mind === "goes" || loose || turned || slow || b.straightT > 0.12 || by || c.p.y < FIELD.box + 2;
  b.shakyT = why ? b.shakyT + dt : 0;
  return (why && b.shakyT > mix(B.sees, q) + B.unsure * (c.tech / 100) && m.wait < 0.35 && db < m.reach + (loose ? 0.5 : 0.15)) || (m.wait <= -0.9 * q && db < m.reach);
}

/** THE KEEPER: across with you, on the line from the ball to the middle of his goal, a step off it; out only when nobody is left between you. */
export function stepKeeperRun(c: Carry, dt: number): void {
  const B = BRAIN, b = c.brain, k = c.keeper as Vec2 & { startX?: number; targetX?: number }, bx = c.ball.x - FIELD.mid, by = Math.max(0.5, c.ball.y), d = Math.hypot(bx, by);
  const free = d < 24 && !c.men.some((m) => { if (m.phase === "down") return false; const u = ((m.o.x - c.p.x) * -bx + (m.o.y - c.p.y) * -by) / d, s = Math.abs((m.o.x - c.p.x) * by - (m.o.y - c.p.y) * bx) / d; return u > 0.6 && s < 3.2; });
  // (he makes up his mind once: out after a moment of it, back only when somebody has really got across)
  b.outT = free ? Math.max(0, b.outT) + dt : Math.min(0, b.outT) - dt; b.out = b.out ? b.outT > -0.6 || d < 12 : b.outT > 0.12;
  const loose = gap(c.ball, c.p) > 1.8, off = b.out && !c.aiming ? Math.min(d - (loose ? 0.5 : B.stand), 8.5) : clamp(d * 0.1, 0.9, 3.2), to = { x: FIELD.mid + (bx / d) * off, y: clamp((by / d) * off, 0.5, 8.5) };
  if (!b.out) to.x = clamp(to.x, FIELD.mid - 2.7, FIELD.mid + 2.7);
  // (planted when your leg goes back: a keeper on the move is easy to beat)
  legs(b.k, b.kv, to, c.aiming ? 0.6 : b.out ? B.rush : B.shuffle, 5, 8, dt);
  b.k.x += b.kv.x * dt; b.k.y = Math.max(0.4, b.k.y + b.kv.y * dt);
  k.x = b.k.x; k.y = b.k.y; if (k.startX !== undefined) k.startX = k.targetX = k.x; // (his dive is measured from where he stands)
}

// ───────────────────────────── yours ─────────────────────────────

/** How good a place is to be given the ball: nobody on its way, nobody near him, room round him. */
function worth(c: Carry, at: Vec2): number {
  const x = at.x - c.ball.x, y = at.y - c.ball.y, l2 = x * x + y * y || 1; let way = 4, near = 6;
  for (const m of c.men) {
    const u = clamp(((m.o.x - c.ball.x) * x + (m.o.y - c.ball.y) * y) / l2, 0, 1), d = Math.hypot(c.ball.x + x * u - m.o.x, c.ball.y + y * u - m.o.y); if (d < way && u > 0.05) way = d;
    const n = gap(m.o, at); if (n < near) near = n;
  }
  return Math.min(way, 2.5) * 1.6 + near * 0.6;
}

function thinkMates(c: Carry, b: CarryBrain, live: number): void {
  const B = BRAIN, n = c.mates.length; if (!n) return;
  const g = goalWay(c.p), off = offsideAt(c) + 1.1, side = c.p.x < FIELD.mid ? -1 : 1, wide = Math.abs(c.p.x - FIELD.mid) > 12, slow = b.slowT > 0.5, cx = (x: number) => clamp(x, FIELD.left + 2.5, FIELD.right - 2.5);
  const box = c.p.y < 27 && (c.beaten > 0 || c.p.y < 22) || c.p.y < 19;
  /** The best of a few places. */
  const pick = (list: Vec2[], had: Vec2 | null) => { let best = list[0], w = -Infinity; for (const p of list) { p.x = cx(p.x); p.y = Math.max(off, p.y); const s = worth(c, p) - (had ? Math.min(4, gap(p, had) * 0.3) : 0); if (s > w) { w = s; best = p; } } return best; };
  const had = (j: MateJob) => { const i = b.mate.indexOf(j); return i < 0 ? null : c.mates[i].o; };
  // THE RUN: at the widest hole in their line, from a few metres in front of it so he is at pace when he gets there, along it, then back out to go again
  const xs = c.men.filter((m) => m.o.y < off + 6 && m.o.y < c.p.y - 2).map((m) => m.o.x).concat(FIELD.left + 6, FIELD.right - 6).sort((p, q) => p - q);
  let hole = FIELD.mid, wideHole = 0; for (let i = 1; i < xs.length; i++) { const w = xs[i] - xs[i - 1], m = (xs[i] + xs[i - 1]) / 2, s = w - Math.abs(m - FIELD.mid) * 0.22 - Math.max(0, 7 - Math.abs(m - c.p.x)) * 0.7; if (s > wideHole) { wideHole = s; hole = m; } }
  b.wait -= live; b.go.t -= live;
  if (b.go.on && b.go.t <= 0) { b.go.on = false; b.wait = 0.7 + c.rng() * 0.9; }
  else if (!b.go.on && b.wait <= 0 && (wideHole > 8 || c.beaten > b.pastN || slow || b.wait < -0.8)) { b.go = { who: b.go.who, t: 1.5 + c.rng() * 0.7, x: hole, on: true }; }
  b.pastN = c.beaten;
  const jobs: [MateJob, Vec2, number][] = [], y = c.p.y, s2 = b.sideS;
  const near = slow ? 7 : 9;
  if (!box) {
    jobs.push(["behind", pick([-5, 0, 5].map((x) => ({ x: c.p.x - g.x * 9 + x, y: y + 9.5 - Math.abs(x) * 0.2 })), had("behind")), 1]);
    const s = Math.abs(c.p.x - FIELD.mid) > 24 ? -side : s2;
    jobs.push(["short", pick([[near, -1], [near, 2.5], [near + 2, -4], [near - 1, 4]].flatMap(([x, u]) => [{ x: c.p.x + s * x, y: y + u }, { x: c.p.x - s * x, y: y + u }]), had("short")), 1]);
    jobs.push(["left", { x: FIELD.left + (side < 0 ? 4.5 : 9), y: Math.max(off + (side < 0 ? 1 : 2), y - (side < 0 ? 9 : 7)) }, 0.8]);
    jobs.push(["right", { x: FIELD.right - (side > 0 ? 4.5 : 9), y: Math.max(off + (side > 0 ? 1 : 2), y - (side > 0 ? 9 : 7)) }, 0.8]);
    jobs.push(["runs", b.go.on ? { x: b.go.x, y: off } : { x: b.go.x + (b.go.x > FIELD.mid ? -4 : 4), y: off + 5 }, 1.1]);
    const far = b.go.x > c.p.x ? -1 : 1;
    jobs.push(["pins", b.go.on && slow ? pick([{ x: c.p.x + far * 7, y: off + 7 }, { x: c.p.x + far * 10, y: off + 5 }], had("pins")) : { x: clamp(c.p.x + far * 11, FIELD.left + 14, FIELD.right - 14), y: off + 0.6 }, 1]);
    jobs.push(["link", pick([{ x: c.p.x - s * 14, y: y + 3 }, { x: c.p.x - s * 16, y: y - 2 }, { x: c.p.x - s * 12, y: y + 6 }], had("link")), 0.7]);
  } else {
    // near their goal: one across the near post, one late to the pull-back, one to the far post, one at the edge of the area, one behind you
    const up = Math.max(off, Math.min(y - 1, 7)), away = wide ? -side : (b.sideS as number), px = FIELD.mid + (wide ? side * 2.5 : -away * 5);
    jobs.push(["cutback", pick([{ x: FIELD.mid + away * 1, y: Math.max(off, y + 3, 10.5) }, { x: FIELD.mid + away * 5, y: Math.max(off, y + 1.5, 11) }, { x: FIELD.mid + away * 4, y: Math.max(off, y + 5, 13) }], had("cutback")), 1.2]);
    jobs.push(["near", { x: px, y: up }, 1.1]);
    jobs.push(["far", { x: FIELD.mid + away * 10, y: up }, 1.1]);
    jobs.push(["short", pick([{ x: c.p.x + away * 8, y: y + 5 }, { x: c.p.x + away * 9, y: y + 1 }, { x: c.p.x - away * 7, y: y + 5 }], had("short")), 1]);
    jobs.push(["behind", pick([-4, 2, 6].map((x) => ({ x: c.p.x + away * x, y: y + 10.5 })), had("behind")), 1]);
    jobs.push([side < 0 ? "right" : "left", { x: side < 0 ? FIELD.right - 8 : FIELD.left + 8, y: Math.max(off, y + 1) }, 0.8]);
    jobs.push([side < 0 ? "left" : "right", { x: c.p.x + side * 9 > FIELD.left + 3 && c.p.x + side * 9 < FIELD.right - 3 ? c.p.x + side * 9 : c.p.x - side * 9, y: Math.max(off, y + 4) }, 0.7]);
  }
  jobs.push(["rest", { x: FIELD.mid + (c.p.x - FIELD.mid) * 0.4 - 8, y: Math.max(y + 17, 34) }, 0.5], ["restB", { x: FIELD.mid + (c.p.x - FIELD.mid) * 0.4 + 8, y: Math.max(y + 18, 35) }, 0.5]);
  // who: the most useful places first, each to the man who is there soonest; a man keeps his job unless another is much nearer
  const used = new Array(n).fill(false) as boolean[], next: MateJob[] = b.mate.slice();
  for (const [job, at] of jobs) {
    let who = -1, cost = Infinity;
    for (let i = 0; i < n; i++) if (!used[i]) { const s = gap(c.mates[i].o, at) / c.mates[i].pace - (b.mate[i] === job ? 1.5 : 0); if (s < cost) { cost = s; who = i; } }
    if (who < 0) break; used[who] = true; next[who] = job; b.to[who] = at; if (job === "runs") b.go.who = who;
  }
  b.mate = next;
  // two whose ways would cross change places instead
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (gap(c.mates[i].o, b.to[i]) + gap(c.mates[j].o, b.to[j]) > gap(c.mates[i].o, b.to[j]) + gap(c.mates[j].o, b.to[i]) + 1.5) {
    const t = b.to[i], q = next[i]; b.to[i] = b.to[j]; b.to[j] = t; next[i] = next[j]; next[j] = q; if (next[i] === "runs") b.go.who = i; else if (next[j] === "runs") b.go.who = j;
  }
  // out of your way, and out of each other's
  const h = c.head;
  for (let i = 0; i < n; i++) {
    const t = b.to[i], x = t.x - c.p.x, yy = t.y - c.p.y, on = x * h.x + yy * h.y, lat = x * -h.y + yy * h.x, lim = B.clear;
    if (on > -1 && on < B.lane && Math.abs(lat) < lim) { const o = c.mates[i].o, s = Math.sign((o.x - c.p.x) * -h.y + (o.y - c.p.y) * h.x) || 1, k = s * lim - lat; t.x += -h.y * k; t.y += h.x * k; }
  }
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const p = b.to[i], q = b.to[j], x = q.x - p.x, yy = q.y - p.y, d = Math.hypot(x, yy) || 0.01; if (d >= B.spread) continue;
    const k = (B.spread - d) / 2 / d; p.x -= x * k; p.y -= yy * k; q.x += x * k; q.y += yy * k;
  }
  // and never in one of their pockets: a step away from the man beside him, to where he can be found
  for (const t of b.to) for (const m of c.men) { const x = t.x - m.o.x, yy = t.y - m.o.y, d = Math.hypot(x, yy) || 0.01; if (d < B.free) { const k = (B.free - d) / d; t.x += x * k; t.y += yy * k; } }
  for (const t of b.to) { t.x = cx(t.x); t.y = Math.max(off, t.y); }
}

/** THE MAN ON THE BALL HAS HIS ROOM: nobody of his own comes nearer than `yours` m or runs over the ball. Seen `sees` s ahead; whose way goes through you goes round behind you. Changes `t` (where he goes) and `w` (out of it, m/s). */
function roundYou(c: Carry, m: { o: Vec2; v: Vec2 }, t: Vec2, w: Vec2): void {
  const B = BRAIN, R = B.yours, sp = Math.hypot(c.v.x, c.v.y), hx = sp > 1.5 ? c.v.x / sp : c.head.x, hy = sp > 1.5 ? c.v.y / sp : c.head.y;
  const rx = m.o.x - c.p.x, ry = m.o.y - c.p.y, d = Math.hypot(rx, ry) || 1e-3, on = rx * hx + ry * hy, out = rx * -hy + ry * hx;
  // his way there, with you going on: does it come through your room?
  const x = t.x - m.o.x, y = t.y - m.o.y, l = Math.hypot(x, y) || 1e-3, pace = Math.min(6, l * 1.5), vx = (x / l) * pace - c.v.x, vy = (y / l) * pace - c.v.y, v2 = vx * vx + vy * vy || 1e-3, k = clamp(-(rx * vx + ry * vy) / v2, 0, B.seesYou), near = Math.hypot(rx + vx * k, ry + vy * k);
  const tx = t.x - c.p.x, ty = t.y - c.p.y, over = Math.sign(tx * -hy + ty * hx) !== Math.sign(out);
  if (near < R + 0.6 && d < 14 && (over || on < 0)) {
    // behind you, on the side he is on till he is behind, then across
    const side = Math.sign(out) || 1, back = on > -R * 0.7, wide = back ? side * (R + 0.8) : over ? -side * R : side * (R + 0.8);
    t.x = c.p.x + c.v.x * 0.4 - hx * (R + 1) - hy * wide; t.y = c.p.y + c.v.y * 0.4 - hy * (R + 1) + hx * wide;
  }
  // and out of it: away from where the two of you will be nearest, harder the nearer it is
  const ux = m.v.x - c.v.x, uy = m.v.y - c.v.y, u2 = ux * ux + uy * uy || 1e-3, j = clamp(-(rx * ux + ry * uy) / u2, 0, 0.9), nx = rx + ux * j, ny = ry + uy * j, n = Math.hypot(nx, ny), q = clamp((R + 0.9 - Math.min(n, d)) / 1.6, 0, 1.6);
  if (q > 0) { let ax = nx + rx * 0.35, ay = ny + ry * 0.35; const e = Math.hypot(ax, ay); if (e < 0.3) { ax = -hx; ay = -hy; } else { ax /= e; ay /= e; } w.x += ax * q * B.givesWay; w.y += ay * q * B.givesWay; }
}
export function stepMates(c: Carry, dt: number): void {
  const b = c.brain, B = BRAIN; b.nextM -= dt;
  if (b.nextM <= 0) { thinkMates(c, b, B.think * 1.3); b.nextM = B.think * 1.3; }
  const off = offsideAt(c) + 0.6;
  for (let i = 0; i < c.mates.length; i++) {
    const m = c.mates[i], job = b.mate[i], w = { x: 0, y: 0 }, t = { ...b.to[i] }; roundYou(c, m, t, w); const l = gap(m.o, t), run = (job === "runs" && b.go.on) || job === "cutback" || job === "near" || job === "far" ? 1.08 : job === "rest" || job === "restB" ? clamp(0.3 + l * 0.05, 0.3, 0.75) : clamp(0.45 + l * 0.09, 0.45, 1);
    apart(c.mates, i, w);
    const past = m.o.y < off, s = Math.sin(c.t * 1.1 + i * 2.3) * 0.5;
    legs(m.o, m.v, { x: t.x + s, y: past ? Math.max(t.y, off + 1.2) : t.y }, m.pace * (past ? 1 : run), B.push, B.cut, dt, w);
    m.o.x = clamp(m.o.x + m.v.x * dt, FIELD.left + 0.6, FIELD.right - 0.6); m.o.y += m.v.y * dt;
  }
}
