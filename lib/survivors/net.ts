/**
 * ONE MATCH ON SEVERAL SCREENS. One screen decides (the lead) and says how things stand nine times a second; everybody else runs the same rules
 * as a puppet, so men run and balls fly with no delay, and only the big things wait for word: who fell, who scored, how much stamina is left.
 * Snapshots and not lockstep: two browsers do not work out a sine to the same last digit, so the same match would drift apart in seconds.
 *
 * Everybody decides where they themselves stand. If the lead goes quiet for a moment the next one along takes over from what it has in front of it.
 * Nothing that comes in is believed until it has been measured: see `n`.
 */
import { AGAIN, KIND, KINDS, MORE, MOVE_IDS, PASSIVE_IDS, SLOTS, SQUAD, GROUNDS, TOP_MOVE, type GroundId, type MoreId, type MoveId } from "./data";
import { Do, Drop, type Hero, type Man, type Note, type Pick, type Run, type Shot } from "./run";

export const NET = 1, EVERY = 112, QUIET = 2600;
/** how long everybody waits for the slowest to choose */
export const CHOOSE = 9000, PEEK = 5000;
const MORE_IDS = Object.keys(MORE) as MoreId[], WHAT = ["move", "passive", "more", "orange", "coins"] as const, NEWS = ["boss", "captain", "goldenup", "stampede", "orange", "coin", "whistle", "goaldown", "golden", "goal"] as const;
const A = (() => { let s = ""; for (let i = 35; i < 127; i++) if (i !== 92) s += String.fromCharCode(i); return s; })(), Z = A.length, back = new Int16Array(128).fill(-1); for (let i = 0; i < Z; i++) back[A.charCodeAt(i)] = i;
const two = (v: number) => { const q = Math.max(0, Math.min(Z * Z - 1, Math.round(v))); return A[(q / Z) | 0] + A[q % Z]; };
const r2 = (v: number) => Math.round(v * 100) / 100;
/** a number, or what to use in its place */
const n = (v: unknown, lo: number, hi: number, or: number) => (typeof v === "number" && v >= lo && v <= hi ? v : or), whole = (v: unknown, lo: number, hi: number, or: number) => Math.round(n(v, lo, hi, or)), list = (v: unknown, most: number): unknown[] => (Array.isArray(v) ? v.slice(0, most) : []), FAR = 1e5;

const packPick = (p: Pick) => (p.what === "move" ? [0, MOVE_IDS.indexOf(p.id), p.lv, p.great ? 1 : 0] : p.what === "passive" ? [1, PASSIVE_IDS.indexOf(p.id), p.lv] : p.what === "more" ? [2, MORE_IDS.indexOf(p.id), p.lv] : p.what === "orange" ? [3] : [4, p.n]);
const readPick = (v: unknown): Pick | null => { const q = list(v, 4), w = WHAT[whole(q[0], 0, 4, 3)]; if (w === "move") return { what: w, id: MOVE_IDS[whole(q[1], 0, MOVE_IDS.length - 1, 0)], lv: whole(q[2], 1, TOP_MOVE, 1), ...(q[3] === 1 ? { great: true } : {}) }; if (w === "passive") return { what: w, id: PASSIVE_IDS[whole(q[1], 0, PASSIVE_IDS.length - 1, 0)], lv: whole(q[2], 1, 3, 1) }; if (w === "more") return { what: w, id: MORE_IDS[whole(q[1], 0, 2, 0)], lv: whole(q[2], 1, 999, 1) }; return w === "orange" ? { what: w } : { what: "coins", n: whole(q[1], 0, 999, 20) }; };

/** what the lead has to know about everybody before the first whistle */
export interface Setup { ground: GroundId; who: number[]; gifts: number[][] }
export const readSetup = (v: unknown, seats: number): Setup => { const o = (v ?? {}) as { ground?: unknown; who?: unknown; gifts?: unknown }; const who = list(o.who, 4), g = list(o.gifts, 4); return { ground: GROUNDS.find((q) => q.id === o.ground)?.id ?? "park", who: Array.from({ length: seats }, (_, i) => whole(who[i], 0, SQUAD.length - 1, i % SQUAD.length)), gifts: Array.from({ length: seats }, (_, i) => { const l = list(g[i], 8); return PASSIVE_IDS.map((_, k) => n(l[k], -0.2, 1.2, 0)); }) }; };

export class Link {
  /** which seat decides */ lead = 0; private epoch = 0; private seq = 0; private got = -1; private next = 0; private last = 0; private ev: unknown[] = []; private heard: number[]; private turn = 0; private since = 0; /** when the choosing began, by this page's own clock. Every page keeps it, so a new lead goes on with the same nine seconds and does not start them again */ private asked = 0; private ask = ""; private waitFor = 0; private answer = -1; private askedFor = -1; private sent = 0; /** nothing at all from the lead yet */ private blind: boolean; private bo = 0; /** events are said twice, so one lost message loses nothing */ private old: unknown[][] = []; private evAt = 0; private evGot = 0; /** how many bytes went out, for the tests */ bytes = 0;
  /** `late`: this page was opened again in the middle of a match, so it must listen first */
  constructor(readonly run: Run, readonly me: number, private say: (m: unknown) => void, now: number, late = false) {
    run.me = me; this.heard = run.heroes.map(() => now); run.heroes.forEach((h, i) => { h.remote = i !== me; }); this.blind = late; run.puppet = late || me !== 0; this.since = now; if (me === 0 && late) this.lead = -1; this.hook();
  }
  get decides() { return !this.run.puppet; }
  /** 1 to 0: how long is left to choose */
  get left() { return this.waitFor; }
  private hook() {
    const r = this.run; if (r.puppet) { r.onFell = null; r.onGoalShot = null; return; }
    r.onFell = (m, dx, dy, shove, drop) => { if (this.ev.length < 400) this.ev.push([0, m.id, Math.round(dx * 99), Math.round(dy * 99), Math.round(shove * 10), drop > 0 ? 1 : 0, r2(m.x), r2(m.y), m.kind]); };
    r.onGoalShot = (s, h) => { this.ev.push([1, h.i, r2(s.x), r2(s.y), r2(s.vx), r2(s.vy), r2(s.vz), r2(r.goal.keeper.t), r2(r.goal.keeper.to), r2(r.goal.keeper.tz)]); };
  }
  /** the lead passes on what it heard itself say */
  news(q: Note) { if (this.run.puppet) return; const i = (NEWS as readonly string[]).indexOf(q.what); if (i >= 0) this.ev.push([2, i, r2(q.x), r2(q.y), r2(q.k), q.h]); }

  /** Once a frame, whether the match is running or not. */
  frame(now: number) {
    const r = this.run, asleep = this.last ? now - this.last : 0; this.last = now; this.heard[this.me] = now;
    // this page was behind another one: others may have gone on without it, so it listens before it speaks
    if (asleep > 900 && r.phase !== "over") { this.since = now; this.heard.fill(now); if (!r.puppet && asleep > QUIET - 400 && r.team > 1) { r.puppet = true; this.hook(); this.lead = -1; this.blind = true; } }
    // nobody has said how things stand for a while: the first one still here takes over
    if (r.puppet && r.phase !== "over" && now - this.since > (this.blind ? 4200 : QUIET)) { const first = this.heard.findIndex((t, i) => i !== this.lead && !r.heroes[i].gone && (i === this.me || now - t < QUIET)); if (first === this.me) this.take(now); else if (first < 0) this.since = now; }
    const ask = r.phase + r.asks; if (ask !== this.ask) { this.ask = ask; this.asked = now; } if (!r.puppet) this.wait(now); if (now < this.next) return; this.next = now + EVERY; this.mine(); if (!r.puppet) this.state(now);
  }
  private take(now: number) { const r = this.run; this.epoch++; this.lead = this.me; this.blind = false; r.lead(); this.hook(); this.seq = 0; this.ev = []; this.old = []; this.evAt = 0; this.since = now; for (const h of r.heroes) if (h.i !== this.me && (r.phase === "level" || r.phase === "bag") && !h.choices.length) h.picked = true; if (r.phase === "level" && !r.hero.choices.length) r.allIn(); }
  /** Nobody is kept waiting for ever. */
  private wait(now: number) { const r = this.run; if (r.phase !== "level" && r.phase !== "bag") { this.waitFor = 0; return; } const long = r.phase === "level" ? CHOOSE : PEEK; this.waitFor = Math.max(0, 1 - (now - this.asked) / long); if (this.waitFor <= 0) for (const h of r.heroes) if (!h.gone && !h.picked) { if (r.phase === "level") r.take(0, h.i); else if (r.phase === "bag") r.carryOn(h.i); } }
  private out(m: Record<string, unknown>) { this.sent++; this.say(m); }
  /** me: where I am, which way I am going and what I have chosen */
  private mine() { const r = this.run, h = r.hero; if (r.phase === "over" && r.puppet) return; if (!r.puppet) return; this.out({ k: "p", x: r2(h.x), y: r2(h.y), vx: r2(h.vx), vy: r2(h.vy), f: r2(h.face), s: h.slides, sx: r2(h.sdx), sy: r2(h.sdy), v: [r2(h.view.w), r2(h.view.up), r2(h.view.down)], a: r.asks, c: h.picked && this.askedFor === r.asks ? this.answer : -1, u: AGAIN - h.again }); }
  /** chosen on this screen */
  chose(i: number) { this.answer = i; this.askedFor = this.run.asks; }

  private state(now: number) {
    const r = this.run, h0 = r.hero, ox = r2(h0.x), oy = r2(h0.y), g = r.goal, b = r.boss, live = r.phase === "play"; let m = ""; if (live) { const of = r.n > 150 ? 3 : r.n > 70 ? 2 : 1, t = this.seq % of; for (let i = t; i < r.n; i += of) { const q = r.men[i]; if (KINDS[q.kind].boss) continue; const x = (q.x - ox + 82) * 50, y = (q.y - oy + 82) * 50; if (x < 0 || y < 0 || x > 8200 || y > 8200) continue; const id = q.id % (Z * Z * Z); m += A[(id / (Z * Z)) | 0] + two(id % (Z * Z)) + A[q.kind] + two(x) + two(y); } }
    const bd: unknown[] = []; for (const h of r.heroes) if (!live || h.i === this.turn) bd.push(this.build(h)); this.turn = (this.turn + 1) % r.heroes.length; const l: number[][] = []; for (const q of r.loot) if (q.on && q.what >= Drop.Orange && l.length < 26) l.push([q.what, r2(q.x), r2(q.y), q.n]);
    this.out({ k: "s", e: this.epoch, n: this.seq++, t: r2(r.t), ph: ["play", "level", "bag", "over"].indexOf(r.phase), w: r.won ? 1 : 0, o: [ox, oy], h: r.heroes.map((h) => [r2(h.x), r2(h.y), r2(h.vx), r2(h.vy), r2(h.face), Math.ceil(Math.max(0, h.hp)), h.max, (h.out ? 1 : 0) + (h.gone ? 2 : 0) + (h.picked ? 4 : 0), r2(h.rise), h.slides, r2(h.sdx), r2(h.sdy)]), m, ...(b ? { b: [b.id, b.kind, r2(b.x), r2(b.y), b.act, r2(b.t), r2(b.tx), r2(b.ty), Math.round((b.hp / b.full) * 1000), r2(b.z), b.slid, r2(b.turn), r2(b.more)] } : {}), g: g.on ? [r2(g.x), r2(g.y), r2(g.left), g.by, g.n] : 0, l, xp: r.xp, q: r.need, lv: r.level, a: r.asks, c: [r.downs, r.goals, r.bosses, r.coins, r.bags], ev: this.twice(), en: this.evAt, bd, z: r2(this.waitFor) }); void now;
  }
  private twice() { const now = this.ev.splice(0, 90); this.evAt += now.length; this.old.push(now); if (this.old.length > 3) this.old.shift(); return this.old.flat(); }
  private build(h: Hero) { return [h.i, h.moves.map((m) => [MOVE_IDS.indexOf(m.id), m.lv, m.great ? 1 : 0]), h.passives.map((p) => [PASSIVE_IDS.indexOf(p.id), p.lv]), MORE_IDS.map((k) => h.more[k]), h.again, h.choices.map(packPick), h.found.map(packPick), h.cash, this.run.phase === "over" ? Object.entries(h.hits).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => [k, Math.round(v)]) : 0]; }

  /** `seat` comes from who sent it, never from the message. */
  hear(seat: number, raw: unknown, now: number) {
    const r = this.run; if (seat < 0 || seat >= r.heroes.length || seat === this.me || !raw || typeof raw !== "object") return; const m = raw as Record<string, unknown>; this.heard[seat] = now; if (m.k === "p") this.from(r.heroes[seat], m); else if (m.k === "s") this.told(seat, m, now);
  }
  private place(h: Hero, x: number, y: number, vx: number, vy: number, f: number) { const c = this.run.hero; if (Math.abs(x - c.x) > 110 || Math.abs(y - c.y) > 110) return; h.ex = x + vx * 0.09 - h.x; h.ey = y + vy * 0.09 - h.y; if (Math.hypot(h.ex, h.ey) > 7) { h.x += h.ex; h.y += h.ey; h.feet.x = h.x; h.feet.y = h.y; h.ex = h.ey = 0; } h.vx = vx; h.vy = vy; h.face = f; }
  private slid(h: Hero, s: number, x: number, y: number) { if (s > h.slides && h.slide <= 0) { const k = Math.hypot(x, y) || 1; this.run.slideNow(h, x / k, y / k); } h.slides = Math.max(h.slides, s); }
  private from(h: Hero, m: Record<string, unknown>) {
    const r = this.run; if (h.gone) return; if (!h.out) this.place(h, n(m.x, -FAR, FAR, h.x), n(m.y, -FAR, FAR, h.y), n(m.vx, -15, 15, 0), n(m.vy, -15, 15, 0), n(m.f, -99, 99, h.face)); this.slid(h, whole(m.s, 0, 1e5, h.slides), n(m.sx, -1, 1, 1), n(m.sy, -1, 1, 0)); const v = list(m.v, 3); h.view.w = n(v[0], 8, 30, h.view.w); h.view.up = n(v[1], 12, 36, h.view.up); h.view.down = n(v[2], 8, 24, h.view.down); if (r.puppet || m.a !== r.asks) return;
    const used = whole(m.u, 0, AGAIN, 0), c = whole(m.c, -1, 9, -1); if (r.phase === "level") { while (AGAIN - h.again < used && !h.picked) if (!r.reroll(h.i)) break; if (c >= 0 && c < 3 && AGAIN - h.again === used) r.take(c, h.i); } else if (r.phase === "bag" && c === 9) r.carryOn(h.i);
  }
  /** how things stand, from the one who decides */
  private told(seat: number, m: Record<string, unknown>, now: number) {
    const r = this.run, e = whole(m.e, 0, 1e4, -1), q = whole(m.n, 0, 1e7, -1); if (e < this.epoch || q < 0) return; if (e === this.epoch && !r.puppet && seat > this.me && !this.blind) return; if (e > this.epoch || this.lead !== seat) { this.got = -1; this.evGot = 0; this.epoch = e; this.lead = seat; if (!r.puppet) { r.puppet = true; this.hook(); } } if (q <= this.got) return; this.got = q; this.since = now; const first = this.blind; this.blind = false;
    const t = n(m.t, 0, 2000, r.t), off = t + 0.06 - r.t; if (Math.abs(off) > 0.7) { r.t = t; for (let i = 0; i < r.n; i++) r.men[i].heard = t; } else r.t += off * 0.12; r.xp = n(m.xp, 0, 1e6, r.xp); r.need = n(m.q, 1, 1e6, r.need); r.level = whole(m.lv, 1, 999, r.level); const c = list(m.c, 5); r.downs = whole(c[0], 0, 1e6, r.downs); r.goals = whole(c[1], 0, 999, r.goals); r.bosses = whole(c[2], 0, 99, r.bosses); r.coins = whole(c[3], 0, 1e5, r.coins); r.bags = whole(c[4], 0, 999, r.bags); this.waitFor = n(m.z, 0, 1, 0);
    list(m.h, 4).forEach((v, i) => this.hero(r.heroes[i], list(v, 12), i, first)); const asks = whole(m.a, 0, 1e5, r.asks), ph = (["play", "level", "bag", "over"] as const)[whole(m.ph, 0, 3, 0)]; if (asks !== r.asks) { r.asks = asks; r.hero.picked = false; r.hero.choices = []; r.hero.found = []; }
    for (const v of list(m.bd, 4)) this.built(list(v, 9)); { const l = list(m.ev, 280), end = whole(m.en, 0, 1e7, 0), from = end - l.length; if (first) this.evGot = end; l.forEach((v, i) => { if (from + i >= this.evGot) this.event(list(v, 10)); }); this.evGot = Math.max(this.evGot, end); } if (typeof m.m === "string") this.men(m.m, list(m.o, 2), first); this.boss(m.b); this.goal(m.g); this.loot(list(m.l, 30));
    if (ph !== r.phase) { const was = r.phase; r.phase = ph; if (ph === "level") r.say("level", r.hero.x, r.hero.y); else if (ph === "bag") r.say("bag", r.hero.x, r.hero.y); else if (ph === "over") { r.won = m.w === 1; r.say(r.won ? "win" : "over", r.hero.x, r.hero.y); } else if (was === "level") for (const h of r.heroes) if (h.here) { r.say("pow", h.x, h.y, 0, 4.5, 0, false, h.i); r.pulse(h.x, h.y, 4.5, 20, 0, 10, "roar", h.i); } if (ph === "play") r.hero.choices = []; }
  }
  private hero(h: Hero | undefined, v: unknown[], i: number, first: boolean) {
    if (!h || v.length < 9) return; const r = this.run, hp = n(v[5], 0, 1e4, h.hp), f = whole(v[7], 0, 7, 0), out = (f & 1) > 0; h.max = n(v[6], 1, 1e4, h.max); if (hp < h.hp - 1 && !out) { h.hurt = 0; r.say("hurt", h.x, h.y, 1, h.hp - hp, h.hp - hp, false, i); } h.hp = hp; h.rise = n(v[8], 0, 1, 0); if (out !== h.out) { h.out = out; if (out) r.say("fallen", h.x, h.y, 0, 1, 0, false, i); else { h.safe = 2; r.say("revive", h.x, h.y, 0, 1, 0, false, i); r.pulse(h.x, h.y, 8, 22, 0, 11, "roar", i); } } if ((f & 2) > 0) h.gone = true; if (i !== this.me) h.picked = (f & 4) > 0; else if ((f & 4) > 0) h.picked = true;
    // where he stands is his own word; the lead only speaks for itself, and for me when I come back in
    if (i === this.me ? first : i === this.lead || first) { const x = n(v[0], -FAR, FAR, h.x), y = n(v[1], -FAR, FAR, h.y); if (first) { h.x = x; h.y = y; h.feet.x = x; h.feet.y = y; h.slides = whole(v[9], 0, 1e5, 0); } else { this.place(h, x, y, n(v[2], -15, 15, 0), n(v[3], -15, 15, 0), n(v[4], -99, 99, h.face)); this.slid(h, whole(v[9], 0, 1e5, h.slides), n(v[10], -1, 1, 1), n(v[11], -1, 1, 0)); } }
  }
  private built(v: unknown[]) {
    const r = this.run, h = r.heroes[whole(v[0], 0, 3, -1)]; if (!h) return; const mv = list(v[1], SLOTS + 1).map((q) => list(q, 3)).map(([a, b, c]) => ({ id: MOVE_IDS[whole(a, 0, MOVE_IDS.length - 1, 0)] as MoveId, lv: whole(b, 1, TOP_MOVE, 1), great: c === 1 })); let sums = false;
    for (const q of mv) { const o = h.moves.find((m) => m.id === q.id); if (!o) { h.moves.push({ ...q, cd: 0.2, on: 0 }); sums = true; } else if (o.lv !== q.lv || o.great !== q.great) { o.lv = q.lv; o.great = q.great; sums = true; } } if (mv.length && h.moves.length > mv.length) h.moves = h.moves.filter((m) => mv.some((q) => q.id === m.id));
    for (const q of list(v[2], SLOTS + 1)) { const [a, b] = list(q, 2), id = PASSIVE_IDS[whole(a, 0, PASSIVE_IDS.length - 1, 0)], lv = whole(b, 1, 3, 1), o = h.passives.find((p) => p.id === id); if (!o) { h.passives.push({ id, lv }); sums = true; } else if (o.lv !== lv) { o.lv = lv; sums = true; } } list(v[3], 3).forEach((k, i) => { const q = whole(k, 0, 999, 0); if (h.more[MORE_IDS[i]] !== q) { h.more[MORE_IDS[i]] = q; sums = true; } }); if (sums) { const hp = h.hp, max = h.max; h.sums(); h.hp = hp; h.max = max; }
    if (h.i === this.me) { h.again = Math.min(h.again, whole(v[4], 0, AGAIN, h.again)); if (whole(v[4], 0, AGAIN, h.again) === h.again) h.choices = list(v[5], 3).map(readPick).filter((p): p is Pick => !!p); } h.found = list(v[6], 5).map(readPick).filter((p): p is Pick => !!p); h.cash = whole(v[7], 0, 9999, 0); for (const q of list(v[8], 5)) { const [k, d] = list(q, 2); if (k === "goal" || MOVE_IDS.includes(k as MoveId)) h.hits[k as string] = n(d, 0, 1e9, 0); }
  }
  private event(v: unknown[]) {
    const r = this.run, k = v[0]; if (k === 0) { let m: Man | null = r.find(whole(v[1], 1, 1e7, 0)); const x = n(v[6], -FAR, FAR, 0), y = n(v[7], -FAR, FAR, 0); if (!m) { if (this.bo > 0 && Math.hypot(x - r.hero.x, y - r.hero.y) > 60) return; m = r.join(whole(v[8], 0, KINDS.length - 1, 0), x, y, whole(v[1], 1, 1e7, 1)); if (!m) return; } else if (Math.hypot(m.x - x, m.y - y) > 2.5) { m.x = x; m.y = y; } r.topple(m, n(v[2], -99, 99, 0) / 99, n(v[3], -99, 99, 99) / 99, n(v[4], 0, 400, 60) / 10, 0); return; }
    if (k === 1) { const h = r.heroes[whole(v[1], 0, 3, 0)]; if (!h || !r.goal.on) return; const s: Shot = r.blank(h), g = r.goal; s.x = n(v[2], -FAR, FAR, s.x); s.y = n(v[3], -FAR, FAR, s.y); s.vx = n(v[4], -40, 40, 0); s.vy = n(v[5], -40, 40, 20); s.vz = n(v[6], -20, 20, 3); g.keeper.dive = 0; g.keeper.t = n(v[7], 0.05, 2, 0.25); g.keeper.to = n(v[8], -6, 6, 0); g.keeper.tz = n(v[9], 0, 4, 1); g.shots++; r.goalShot(s, h); return; }
    if (k !== 2) return; const w = NEWS[whole(v[1], 0, NEWS.length - 1, 0)], x = n(v[2], -FAR, FAR, 0), y = n(v[3], -FAR, FAR, 0), h = r.heroes[whole(v[5], 0, 3, 0)] ?? r.hero; if (w === "whistle") r.magnet(h.i); else if (w === "golden") r.golden(h); else if (w === "goal") { if (r.goal.on && r.goal.scored < 0) r.scored(h.i); } else r.say(w, x, y, 0, n(v[4], 0, 999, 1), 0, false, h.i);
  }
  private men(s: string, o: unknown[], first: boolean) { const r = this.run, ox = n(o[0], -FAR, FAR, 0), oy = n(o[1], -FAR, FAR, 0), c = (i: number) => back[s.charCodeAt(i) & 127]; if (first) while (r.n) r.gone(r.n - 1); for (let i = 0; i + 8 <= s.length && i < 8 * 420; i += 8) { const id = c(i) * Z * Z + c(i + 1) * Z + c(i + 2), kind = c(i + 3), x = ox - 82 + (c(i + 4) * Z + c(i + 5)) / 50, y = oy - 82 + (c(i + 6) * Z + c(i + 7)) / 50; if (kind < 0 || kind >= KINDS.length || !Number.isFinite(x + y)) continue; const m = r.find(id) ?? r.join(kind, x, y, id); if (!m) continue; m.heard = r.t; m.ex = x + m.vx * 0.09 - m.x; m.ey = y + m.vy * 0.09 - m.y; if (Math.hypot(m.ex, m.ey) > 6) { m.x = x; m.y = y; m.ex = m.ey = 0; } } this.bo++; }
  private boss(v: unknown) { const r = this.run, q = list(v, 13); if (q.length < 13) return; const kind = whole(q[1], KIND.trunk, KINDS.length - 1, KIND.trunk), id = whole(q[0], 1, 1e7, 1), x = n(q[2], -FAR, FAR, 0), y = n(q[3], -FAR, FAR, 0), m = r.find(id) ?? r.join(kind, x, y, id); if (!m) return; m.heard = r.t; m.ex = x - m.x; m.ey = y - m.y; if (Math.hypot(m.ex, m.ey) > 5) { m.x = x; m.y = y; m.ex = m.ey = 0; } const act = whole(q[4], 0, 5, 0) as Do; if (act !== m.act || Math.abs(m.t - n(q[5], -9, 99, m.t)) > 0.3) { m.act = act; m.t = n(q[5], -9, 99, 1); } m.tx = n(q[6], -FAR, FAR, m.tx); m.ty = n(q[7], -FAR, FAR, m.ty); m.hp = Math.max(0.01, (n(q[8], 0, 1000, 1000) / 1000) * m.full); m.slid = n(q[10], 0, 9, 0); m.turn = n(q[11], -9, 9, 0); m.more = n(q[12], -999, 999, 9); if (act === Do.Enter || act === Do.Go) m.z = m.z * 0.5 + n(q[9], 0, 60, 0) * 0.5; else m.z = n(q[9], 0, 60, 0); r.boss = m; }
  private goal(v: unknown) { const r = this.run, g = r.goal; if (!Array.isArray(v)) { if (g.on && (g.scored < 0 || g.scored > 1.4)) { g.on = false; g.scored = -1; } return; } const x = n(v[0], -FAR, FAR, 0), y = n(v[1], -FAR, FAR, 0); if (!g.on && g.scored < 0) r.goalAt(x, y, n(v[2], 0, 99, 30)); else if (!g.on) return; g.x = x; g.y = y; g.left = n(v[2], -9, 99, g.left); g.n = whole(v[4], 0, 99, g.n); }
  private loot(l: unknown[]) { const r = this.run, keep = new Set<number>(); for (const v of l) { const [w, x0, y0, c] = list(v, 4), what = whole(w, Drop.Orange, Drop.Golden, Drop.Orange) as Drop, x = n(x0, -FAR, FAR, 0), y = n(y0, -FAR, FAR, 0); let at = r.loot.findIndex((q, i) => q.on && q.what === what && !keep.has(i) && Math.hypot(q.x - x, q.y - y) < 3.5); if (at < 0) { const q = r.drop(what, whole(c, 1, 999, 1), x, y, 0.3); if (q) at = r.loot.indexOf(q); } if (at >= 0) { const q = r.loot[at]; q.x += (x - q.x) * 0.5; q.y += (y - q.y) * 0.5; q.t = Math.min(q.t, 20); keep.add(at); } } r.loot.forEach((q, i) => { if (q.on && q.what >= Drop.Orange && !keep.has(i)) q.on = false; }); }
  /** gone for good */
  gone(seat: number) { if (seat >= 0) this.run.leave(seat); }
}
