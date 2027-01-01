/** Holds a match, the picture of it and the noise it makes; the React screens only read from here. */
import { BETTER, FULL, KIND, KINDS, SQUAD, type PassiveId } from "@/lib/survivors/data";
import { Run, STEP, type Pick, type Slot } from "@/lib/survivors/run";
import { bank, buy, gifts, has, nearness, read, total, type Save, type Took } from "@/lib/survivors/save";
import { Mark } from "./view/fx";
import { Stage } from "./view/stage";
import { Sound } from "./sound";
const KEY = "kib-last-man-on", TURF = ["#4e7d35", "#3b2716", "#5f9140", "#2e1d10"], KITC = ["#d9692a", "#7fc4de", "#6d4a8c", "#a92634", "#dd86a0", "#e8b48c", "#e6a823", "#2f9b94", "#6e1524"];
export interface Shot { up: boolean; screen: "play" | "club"; phase: "play" | "level" | "bag" | "over"; paused: boolean; hint: boolean; minute: number; level: number; goals: number; moves: Slot[]; passives: Run["passives"]; choices: Pick[]; found: Pick[]; boss: { name: string; k: number } | null; banner: { text: string; col: [string, string]; n: number } | null; save: Save; end: { took: Took; cash: number; work: [string, number][]; joined: string[] } | null; pick: number; fail: boolean }
/** the parts of the page that move every frame, set straight on the elements */
export interface Live { xp?: HTMLElement | null; hp?: HTMLElement | null; arrow?: HTMLElement | null; ring?: HTMLElement | null; nub?: HTMLElement | null; hurt?: HTMLElement | null; left?: HTMLElement | null }
export class Game {
  run!: Run; stage: Stage; sound = new Sound(); live: Live = {}; shot: Shot; private subs = new Set<() => void>(); private raf = 0; private last = 0; private acc = 0; private stop = 0; private slow = 1; private slowFor = 0; private stopAt = 0; private told = 0; private bannerN = 0; private bannerFor = 0; private pace = 16; private lag = 0; private stick = { on: false, id: -1, x: 0, y: 0, dx: 0, dy: 0 }; private keys = new Set<string>(); private W = 1; private H = 1; private quality: "high" | "mid" | "low" = "high"; private seed: number; private hurtK = 0; auto: ((r: Run) => void) | null = null; speed = 1; private overFor = 0;
  constructor(canvas: HTMLCanvasElement, private store: Pick2 = local) {
    this.stage = new Stage(canvas); const save = read(store.get()); this.seed = (Date.now() % 1e9) | 0; this.sound.quiet = !!save.quiet; const first = save.played === 0; this.shot = { up: false, screen: first ? "play" : "club", phase: "play", paused: false, hint: first, minute: 0, level: 1, goals: 0, moves: [], passives: [], choices: [], found: [], boss: null, banner: null, save, end: null, pick: Math.max(0, SQUAD.findIndex((f) => f.id === save.who)), fail: false }; this.fresh(); if (!first) this.room();
    const fonts = typeof document !== "undefined" && document.fonts ? Promise.race([document.fonts.load('900 40px "SvSofia"', "9"), new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve(); void fonts.then(() => { this.stage.player(this.me()); if (this.shot.screen === "club") this.room(); this.tell({ up: true }); }); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame);
  }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  get = () => this.shot;
  private tell(p: Partial<Shot>) { this.shot = { ...this.shot, ...p }; this.subs.forEach((f) => f()); }
  private me() { return SQUAD.find((f) => f.id === this.shot.save.who) ?? SQUAD[0]; }
  private keep(s: Save) { this.shot = { ...this.shot, save: s }; this.store.set(JSON.stringify(s)); }

  /* ---------- going in and out ---------- */
  private fresh() { const f = this.me(); this.run = new Run(this.seed++, { start: f.start, gifts: gifts(this.shot.save, f.id) }); this.stage.player(f); this.stage.jump(); this.acc = 0; this.overFor = 0; this.stop = 0; this.slowFor = 0; this.bannerFor = 0; }
  play = () => { this.fresh(); this.sound.play("start", 0.5); this.tell({ screen: "play", phase: "play", paused: false, end: null, banner: null, boss: null, level: 1, minute: 0, goals: 0, moves: this.run.moves.map((m) => ({ ...m })), passives: [], hint: this.shot.save.played === 0 }); };
  private room() { this.stage.lineUp(SQUAD.map((f) => ({ f, black: has(this.shot.save, f.id) ? 0 : 1 }))); this.stage.jump(); }
  club = () => { this.room(); this.keep({ ...this.shot.save, met: SQUAD.filter((f) => has(this.shot.save, f.id)).map((f) => f.id) }); this.tell({ screen: "club", end: null, paused: false, banner: null, pick: Math.max(0, SQUAD.findIndex((f) => f.id === this.shot.save.who)) }); };
  look = (i: number) => { const n = (i + SQUAD.length) % SQUAD.length, f = SQUAD[n]; this.sound.play("tap", 0.4); if (has(this.shot.save, f.id)) this.keep({ ...this.shot.save, who: f.id }); this.tell({ pick: n }); };
  buy = (id: PassiveId) => { const s = buy(this.shot.save, id); if (s === this.shot.save) return; this.keep(s); this.sound.play("coin", 0.5); this.sound.play("star", 0.4, 1 + (s.better[id] ?? 0) * 0.08); this.tell({}); };
  quiet = () => { const q = !this.shot.save.quiet; this.keep({ ...this.shot.save, quiet: q }); this.sound.mute(q); this.tell({}); };
  pause = (p: boolean) => { if (this.shot.screen === "play" && this.run.phase !== "over") { this.let(); this.tell({ paused: p }); } };
  take = (i: number) => { this.sound.play("open", 0.5); this.run.take(i); this.look2(); this.sync(); };
  carryOn = () => { this.sound.play("tap", 0.4); this.run.carryOn(); this.sync(); };
  private look2() { const h = this.run.hero; this.stage.marks.add(Mark.Ring, h.x, -h.y, 4, 4, 0, 0.5, "#fff3d6"); }
  /** walk off before the end; what you did still counts */
  leave = () => { this.run.phase = "over"; this.finish(); };
  private finish() { const r = this.run, took = r.took, was = this.shot.save, s = bank(was, took), work = Object.entries(r.hits).filter(([k]) => k !== "roar").sort((a, b) => b[1] - a[1]).slice(0, 4), top = work[0]?.[1] || 1; this.keep(s); this.tell({ paused: false, phase: "over", banner: null, end: { took, cash: total(took), work: work.map(([k, v]) => [k, v / top]), joined: SQUAD.filter((f) => nearness(was, f.id) < 1 && has(s, f.id)).map((f) => f.id) } }); }

  /* ---------- one thumb ---------- */
  fit(w: number, h: number) { this.W = w; this.H = h; this.stage.fit(w, h); }
  down(id: number, x: number, y: number) { this.sound.wake(); if (this.stick.on) return; this.stick = { on: true, id, x, y, dx: 0, dy: 0 }; this.ring(); }
  move(id: number, x: number, y: number) { const s = this.stick; if (!s.on || s.id !== id) return; const R = 54; s.dx = x - s.x; s.dy = y - s.y; const d = Math.hypot(s.dx, s.dy); if (d > R) { s.x += (s.dx / d) * (d - R); s.y += (s.dy / d) * (d - R); s.dx = x - s.x; s.dy = y - s.y; } if (d > 9 && this.shot.hint) this.tell({ hint: false }); this.ring(); }
  up(id: number) { if (this.stick.id === id) this.let(); }
  private let() { this.stick.on = false; this.stick.id = -1; this.stick.dx = this.stick.dy = 0; this.ring(); }
  key(k: string, on: boolean) { this.sound.wake(); if (on) this.keys.add(k); else this.keys.delete(k); if (on && this.shot.hint && /^(w|a|s|d|arrow)/.test(k)) this.tell({ hint: false }); }
  private ring() { const { ring, nub } = this.live, s = this.stick; if (!ring || !nub) return; ring.style.opacity = s.on ? "1" : "0"; ring.style.transform = `translate(${s.x}px,${s.y}px)`; nub.style.transform = `translate(${s.dx}px,${s.dy}px)`; }
  private steer() { const k = this.keys, x = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0), y = (k.has("w") || k.has("arrowup") ? 1 : 0) - (k.has("s") || k.has("arrowdown") ? 1 : 0), s = this.stick; if (x || y) { this.run.ix = x; this.run.iy = y; } else { this.run.ix = s.dx / 38; this.run.iy = -s.dy / 38; } }

  /* ---------- time ---------- */
  private frame = (n: number) => {
    this.raf = requestAnimationFrame(this.frame); const real = Math.max(0, (n - this.last) / 1000), dt = Math.min(0.05, real); this.last = n; if (!this.shot.up) return; this.govern(real);
    if (this.shot.screen === "club") { this.stage.room(dt, this.shot.pick, 0.52); this.sound.terrace(0, false); return; }
    const r = this.run, on = r.phase === "play" && !this.shot.paused; let run = 0; if (this.stop > 0) this.stop -= dt; else if (on) { if (this.slowFor > 0) { this.slowFor -= dt; if (this.slowFor <= 0) this.slow = 1; } run = dt * this.slow; }
    if (run) { this.acc += run * this.speed; const phase = r.phase; let k = 0; while (this.acc >= STEP && k++ < 4 * this.speed && r.phase === "play") { this.acc -= STEP; if (this.auto) this.auto(r); else this.steer(); r.step(); this.hear(); if (this.stop > 0) break; } if (k > 4 * this.speed) this.acc = 0; if (r.phase !== phase) this.sync(); }
    if (r.phase === "over" && !this.shot.end) { this.overFor += Math.min(0.5, real); if (this.overFor > (r.won ? 2.6 : 1.7)) this.finish(); }
    if (this.bannerFor > 0) { this.bannerFor -= dt; if (this.bannerFor <= 0) this.tell({ banner: null }); }
    this.stage.draw(r, this.shot.paused ? 0 : dt * (r.phase === "play" ? this.slow : 1), on && this.stop <= 0 ? Math.min(this.acc, STEP) : 0); this.sound.terrace(Math.min(1, 0.12 + r.t / FULL + (r.boss ? 0.25 : 0)), on); this.paint(dt); if (n - this.told > 130) { this.told = n; this.sync(true); }
  };
  /** Too slow for this phone: fewer dots, never fewer men. */
  private govern(dt: number) { if (document.hidden || dt > 0.25) return; this.pace += (dt * 1000 - this.pace) * 0.05; this.lag = this.pace > 24 ? this.lag + dt : 0; if (this.lag > 2 && this.quality !== "low") { this.quality = this.quality === "high" ? "mid" : "low"; this.stage.setQuality(this.quality); this.lag = 0; this.pace = 16; } }
  private sync(quietly = false) {
    const r = this.run, s = this.shot, b = r.boss, boss = b && b.hp > 0 ? { name: KINDS[b.kind].name, k: Math.max(0, Math.ceil((b.hp / b.full) * 100) / 100) } : null, slots = r.moves.map((m) => m.id + m.lv + m.great).join() + r.passives.map((p) => p.id + p.lv).join(), was = s.moves.map((m) => m.id + m.lv + m.great).join() + s.passives.map((p) => p.id + p.lv).join();
    if (quietly && s.phase === r.phase && s.minute === r.minute && s.goals === r.goals && s.level === r.level && slots === was && s.boss?.k === boss?.k && s.boss?.name === boss?.name) return; this.tell({ phase: r.phase, minute: r.won ? 90 : r.minute, level: r.level, goals: r.goals, boss, choices: r.choices, found: r.found, ...(slots !== was ? { moves: r.moves.map((m) => ({ ...m })), passives: r.passives.map((p) => ({ ...p })) } : {}) });
  }
  private paint(dt: number) {
    const r = this.run, l = this.live, h = r.hero; if (l.xp) l.xp.style.transform = `scaleX(${Math.min(1, r.xp / r.need)})`;
    if (l.hp) { const p = this.stage.spot(h.x, h.y - 0.75, 0), k = h.hp / h.max; l.hp.style.transform = `translate(${p.x}px,${p.y}px)`; (l.hp.firstElementChild as HTMLElement).style.transform = `scaleX(${k})`; l.hp.dataset.low = k < 0.35 ? "1" : "0"; l.hp.style.opacity = r.phase === "over" ? "0" : "1"; }
    this.hurtK = Math.max(0, this.hurtK - dt * 3.2); if (l.hurt) l.hurt.style.opacity = String(Math.min(0.75, this.hurtK + (h.hp / h.max < 0.25 && r.phase === "play" ? 0.3 : 0)));
    const g = r.goal, a = l.arrow; if (a) { let show = g.on && g.scored < 0 && r.phase === "play"; if (show) { const p = this.stage.spot(g.x, g.y, 1.5), cx = this.W / 2, cy = this.H * 0.52, inX = this.W / 2 - 58, top = this.shot.boss ? 268 : 172, low = this.H - 60, seen = p.ahead && p.x > 10 && p.x < this.W - 10 && p.y > top - 40 && p.y < low; if (seen) show = false; else { let dx = g.x - h.x, dy = -(g.y - 8 - h.y); const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; const k = Math.min(inX / Math.abs(dx || 1e-6), (dy < 0 ? cy - top : low - cy) / Math.abs(dy || 1e-6)); a.style.transform = `translate(${cx + dx * k}px,${cy + dy * k}px)`; (a.firstElementChild as HTMLElement).style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`; if (l.left) l.left.style.transform = `scaleX(${Math.max(0, g.left / 36)})`; } } a.style.opacity = show ? "1" : "0"; }
  }
  private freeze(s: number) { const t = performance.now(); if (t - this.stopAt < 320) return; this.stopAt = t; this.stop = s; }
  private say(text: string, col: [string, string], long: number) { this.bannerFor = long; this.tell({ banner: { text, col, n: ++this.bannerN } }); }
  private buzz(n: number) { try { navigator.vibrate?.(n); } catch { /* not allowed here */ } }
  /** What just happened, as sound, turf and shake. */
  private hear() {
    const r = this.run, S = this.sound, V = this.stage, B = V.bits, M = V.marks, h = r.hero; for (let i = 0; i < r.heard; i++) {
      const e = r.notes[i], x = e.x, z = -e.y; switch (e.what) {
        case "touch": S.play("kick", 0.05, 1.5, 120); break;
        case "kick": S.play("kick", 0.34, e.k); B.burst(x, 0.1, z, 2, 1.6, 2, TURF, 0.7); break;
        case "hard": S.play("hard", 0.5, 0.95 * Math.min(1.1, e.k)); B.burst(x, 0.1, z, 7, 2.8, 3.4, TURF); V.jolt(0.14); break;
        case "pass": S.play("pass", 0.35, 1.1); break;
        case "hit": S.thud(0.8, 0.16, 60); break;
        case "down": S.thud(1, 0.27); B.burst(x, 0.3, z, 3, 2.2, 2.6, i % 3 ? TURF : KITC[e.k], 0.8); break;
        case "big": S.thud(1.6, 0.5); B.burst(x, 0.3, z, 12, 3.4, 4, TURF, 1.3); V.jolt(0.25); this.freeze(0.045); break;
        case "thump": S.thud(1.5, 0.42, 70); B.burst(x, 0.1, z, 10, 3.6, 4.6, TURF, 1.2); M.add(Mark.Ring, x, z, e.k, e.k, 0, 0.42, "#fff3d6"); M.add(Mark.Crater, x, z, e.k * 0.42, e.k * 0.36, r.t, 5, "#2a1a0e"); V.jolt(0.12); break;
        case "ring": S.play("head", 0.5, 0.95); S.thud(1.2, 0.3, 80); M.add(Mark.Ring, x, z, e.k * 1.05, e.k * 1.05, 0, 0.36, "#fff3d6"); V.jolt(0.1); break;
        case "slide": S.slide(); if (e.k < 2) { const n = r.moves.find((m) => m.id === "slide"), L = 13.5 * (n ? r.nums(n).last : 0.4); M.add(Mark.Skid, x + Math.cos(h.face) * L * 0.5, z - Math.sin(h.face) * L * 0.5, 0.42, L * 0.5, Math.PI / 2 - h.face, 6, "#2a1a0e"); B.burst(x, 0.1, z, 12, 2.4, 3, TURF, 1, false, Math.cos(h.face) * 4, -Math.sin(h.face) * 4); } else B.burst(x, 0.1, z, 18, 4, 4.5, TURF, 1.5); break;
        case "hurt": S.thud(1.3, 0.4, 90); S.play("groan", 0.12, 1.3, 900); this.hurtK = Math.min(0.75, this.hurtK + 0.32); V.jolt(Math.min(0.4, 0.1 + e.k * 0.014)); this.buzz(12); break;
        case "ball": S.pluck(); break; case "coin": S.play("coin", 0.4); break; case "orange": S.play("good", 0.4, 1.2); break; case "whistle": S.play("start", 0.4, 1.15); M.add(Mark.Ring, h.x, -h.y, 16, 16, 0, 0.7, "#f0b429"); break;
        case "level": S.play("up", 0.5); break;
        case "goalup": S.play("few", 0.45); this.say("A goal is up", ["#23344e", "#f6efdc"], 1.7); break;
        case "goaldown": S.play("groan", 0.25); break;
        case "save": S.play("save", 0.7); S.play("groan", 0.3); V.jolt(0.2); this.freeze(0.05); B.burst(x, e.z, z, 8, 3, 2.5, ["#f3efe2"], 0.8); break;
        case "post": S.play("hard", 0.6, 1.7); V.jolt(0.15); break;
        case "goal": S.play("net", 0.8); S.play("cheer", 0.75, 1, 500); V.roar(1); V.jolt(0.55); V.lean(0.55); this.stop = 0.09; this.slow = 0.5; this.slowFor = 1; for (const s of [-3.6, 0, 3.6]) B.burst(r.goal.x + s, 2.6, -(r.goal.y + 1.5), 34, 6, 9, ["#f6efdc", "#c9372c", "#e6b64c", "#f6efdc"], 1.15, true); this.say("Goal!", ["#c9372c", "#f6efdc"], 1.6); this.buzz(40); break;
        case "boss": S.play("start", 0.3, 0.8); S.play("groan", 0.4, 0.8); V.jolt(0.3); this.say(KINDS[e.k].name, e.k === KIND.trunk ? ["#1d1a18", "#e6a823"] : e.k === KIND.octopus ? ["#123a3c", "#7fd0c8"] : ["#6e1524", "#e6b64c"], 2); break;
        case "land": S.thud(2.4, 0.8, 50); V.jolt(0.5); M.add(Mark.Ring, x, z, e.k * 1.5, e.k * 1.5, 0, 0.5, "#fff3d6"); M.add(Mark.Crater, x, z, 2.2, 1.9, r.t, 7, "#2a1a0e"); B.burst(x, 0.1, z, 26, 5, 6.5, TURF, 1.6); break;
        case "bossdown": S.thud(2.6, 0.9, 50); S.play("cheer", 0.6, 1, 500); V.roar(0.7); V.jolt(0.8); this.stop = 0.12; this.slow = 0.35; this.slowFor = 0.7; B.burst(x, 1, z, 60, 6.5, 8, [...TURF, KITC[e.k], "#f6efdc"], 1.7); M.add(Mark.Ring, x, z, 8, 8, 0, 0.7, "#fff3d6"); break;
        case "stampede": S.play("few", 0.5, 1.15); this.say("Pitch invasion", ["#41618e", "#f6efdc"], 1.3); break;
        case "warn": if (e.k === 3) S.play("start", 0.3, 1.3); else S.play("head", 0.3, 0.6); break;
        case "bag": S.play("good", 0.6); S.play("up", 0.35, 1.2); break;
        case "win": S.play("full", 0.7); S.play("cheer", 0.8); V.roar(1); V.lean(0.6); B.burst(h.x, 4, -h.y - 3, 120, 9, 9, ["#f6efdc", "#c9372c", "#e6b64c"], 1.2, true); this.say("Full time", ["#c9372c", "#f6efdc"], 2.6); break;
        case "over": S.play("full", 0.4); S.play("groan", 0.5); V.jolt(0.6); break;
      }
    } r.heard = 0;
  }
  dispose() { cancelAnimationFrame(this.raf); this.stage.dispose(); this.sound.dispose(); this.subs.clear(); }
}
interface Pick2 { get(): string | null; set(v: string): void }
const local: Pick2 = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: (v) => { try { localStorage.setItem(KEY, v); } catch { /* private window: this visit only */ } } };
void BETTER;
