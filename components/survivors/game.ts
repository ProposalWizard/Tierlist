import { asset } from "@/lib/gameAsset";
/** Holds a match, the picture of it and the noise it makes; the React screens only read from here. */
import { Finder, Party, cleanCode, cleanName, newCode, type MakeWire, type PartyView, type Start } from "@/lib/party/party";
import { BETTER, FULL, KIND, KINDS, MOVE_IDS, moodAt, type MoveId, PASSIVE_IDS, SQUAD, type GroundId, type PassiveId } from "@/lib/survivors/data";
import { Link, NET, readSetup } from "@/lib/survivors/net";
import { KITS } from "@/lib/survivors/kit";
import { PLACES, ROUTE, type PlaceId } from "@/lib/survivors/places";
import { RING, type Stand, type StandKind } from "@/lib/survivors/world";
import { Drop, Run, STEP, type Built, type Hero, type Pick, type Slot } from "@/lib/survivors/run";
import { bank, buy, gifts, groundNear, groundOpen, has, nearness, read, total, type Save, type Took } from "@/lib/survivors/save";
import { Mark } from "./view/fx";
import { fetchPlace, forget, placeReady } from "./view/ground";
import { Stage, TRAIL } from "./view/stage";
import { Sound } from "./sound";
const KEY = "kib-last-man-on", SEAT = "kib-last-man-on-room", GAME = "lastman", KITC = ["#e8642a", "#8fdcf5", "#6d3fa0", "#a32030", "#ff8fb0", "#e8b48c", "#c8e03a", "#1fa39a", "#f4f4f0", "#b9773d", "#f4c02c", "#e6a823", "#17b0a4", "#8c1230", "#7a4a26"];
/** what flies up off the ground you are on */
const TURFS: Record<PlaceId, string[]> = { park: ["#6f8a35", "#6b4a2a", "#93a84a", "#4c6a2a"], square: ["#b59a86", "#7d6a62", "#d8c4ae", "#5c4c4a"], beach: ["#f0dca8", "#d8bd84", "#fff2cc", "#c9a86a"], roof: ["#8a7fb0", "#54496e", "#c9bfe6", "#3c3450"], snow: ["#ffffff", "#dcebfa", "#b9d2ec", "#f4faff"], stadium: ["#3f9a4a", "#2c6e38", "#66c06a", "#4b3a20"] };
const MILES = [100, 250, 500, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000, 15000, 20000, 30000];
export type Hint = "run" | "ball" | "golden" | "goal" | "chest" | "tunnel" | null;
/** the line under whatever you are standing by */
export interface Tip { name: string; says: string; item: number }
const ABOUT: Record<Exclude<StandKind, "table" | "deal">, [string, string]> = { bag: ["Kit bag", "Something for the whole team"], trunk: ["Gold chest", "Always something good"], spot: ["Penalty", "Score it and win a prize"], wind: ["Wind them up", "One more big man, one more prize"], physio: ["Sell your stamina", "Half of it, for coins"] };
export type Shape = "tall" | "side" | "wide";
export interface Banner { text: string; kind: "goal" | "boss" | "mile" | "news" | "gold"; n: number }
export interface Mates { name: string; who: number; k: number; out: boolean; gone: boolean; me: boolean; picked: boolean }
export interface Shot { up: boolean; shape: Shape; touch: boolean; screen: "play" | "club" | "online"; phase: Run["phase"]; paused: boolean; hint: Hint; first: boolean; minute: number; level: number; goals: number; moves: Slot[]; passives: Run["passives"]; choices: Pick[]; found: Pick[]; cash: number; again: number; picked: boolean; boss: { name: string; k: number } | null; banner: Banner | null; save: Save; end: { took: Took; cash: number; work: [string, number][]; joined: string[]; opened: string[]; most: boolean } | null; pick: number; faces: string[]; mates: Mates[]; online: boolean; /** the line to the others is down */ alone: boolean; party: PartyView | null; canStart: boolean; finding: number; waited: boolean; canWire: boolean; fail: string; /** the way through the tunnel: where to, and how far along */ going: { id: PlaceId; name: string; n: number; of: number } | null; mood: number; kit: number[]; got: { i: number; n: number } | null; tip: Tip | null; late: number }
/** the parts of the page that move every frame, set straight on the elements */
export interface Live { [k: string]: HTMLElement | null | undefined }
const LEARN = ["run", "ball", "golden", "goal", "pick", "bag", "chest", "tunnel"];
/** how many prices can be up at once */
export const PRICES = 8;
export class Game {
  run!: Run; stage: Stage; sound = new Sound(); live: Live = {}; shot: Shot; party: Party | null = null; link: Link | null = null; private finder: Finder | null = null; private subs = new Set<() => void>(); private raf = 0; private last = 0; private acc = 0; private stop = 0; private slow = 1; private slowFor = 0; private stopAt = 0; private told = 0; private bannerN = 0; private bannerFor = 0; private pace = 16; private lag = 0; private stick = { on: false, id: -1, x: 0, y: 0, dx: 0, dy: 0 }; private mouse = { on: false, x: 0, y: 0 }; private keys = new Set<string>(); private W = 1; private H = 1; private quality: "high" | "mid" | "low" = "high"; private seed: number; private hurtK = 0; private flashK = 0; auto: ((r: Run) => void) | null = null; speed = 1; private overFor = 0; private mile = 0; private gold = { from: 0, left: 0 }; private downs = -1; private late = 0; private findFor: ReturnType<typeof setTimeout> | undefined; private facesAt = 0; /** how long the thinking part of a picture takes, in ms, for the tests */ cost = { rules: 0, draw: 0, n: 0 };
  constructor(canvas: HTMLCanvasElement, private makeWire?: MakeWire, private store: Keep = local) {
    this.stage = new Stage(canvas); const save = read(store.get()); this.seed = (Date.now() % 1e9) | 0; this.sound.quiet = !!save.quiet; const q = new URLSearchParams(typeof location === "undefined" ? "" : location.search), code = cleanCode(q.get("join") ?? ""), first = save.played === 0 && !code; if (!save.learnt) save.learnt = save.played ? [...LEARN] : []; if (!groundOpen(save, save.ground ?? "park")) save.ground = "park";
    this.shot = { up: false, shape: "tall", touch: typeof matchMedia === "undefined" || matchMedia("(pointer: coarse)").matches, screen: first ? "play" : "club", phase: "play", paused: false, hint: null, first, minute: 0, level: 1, goals: 0, moves: [], passives: [], choices: [], found: [], cash: 0, again: 0, picked: false, boss: null, banner: null, save, end: null, pick: Math.max(0, SQUAD.findIndex((f) => f.id === save.who)), faces: [], mates: [], online: false, alone: false, party: null, canStart: false, finding: 0, waited: false, canWire: !!makeWire, fail: "", going: null, mood: 0, kit: [], got: null, tip: null, late: 0 }; void fetchPlace("park").catch(() => {});
    this.fresh(); if (!first) this.room(); const fonts = typeof document !== "undefined" && document.fonts ? Promise.race([document.fonts.load('900 40px "SvSofia"', "9"), new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve(), here = first ? Promise.race([fetchPlace("park").catch(() => null), new Promise((r) => setTimeout(r, 5000))]) : null;
    void fonts.then(() => here).then(() => { if (this.shut) return; this.stage.lettering(); if (this.shot.screen === "play") this.stage.players([this.me()]); else this.room(); this.tell({ up: true }); if (code.length === 5) this.enter(code, this.mySeat()?.code === code && !!this.mySeat()?.made); }); this.last = performance.now(); this.raf = requestAnimationFrame(this.frame);
  }
  subscribe = (f: () => void) => { this.subs.add(f); return () => { this.subs.delete(f); }; };
  get = () => this.shot;
  private tell(p: Partial<Shot>) { this.shot = { ...this.shot, ...p }; this.subs.forEach((f) => f()); }
  private me() { return SQUAD.find((f) => f.id === this.shot.save.who) ?? SQUAD[0]; }
  private keep(s: Save) { this.shot = { ...this.shot, save: s }; this.store.set(JSON.stringify(s)); }
  private knows(k: string) { return this.shot.save.learnt?.includes(k) ?? true; }
  private learn(k: string) { if (!this.knows(k)) this.keep({ ...this.shot.save, learnt: [...(this.shot.save.learnt ?? []), k] }); }
  /** enough showing: let me play */
  skip = () => { this.keep({ ...this.shot.save, learnt: [...LEARN] }); this.sound.play("tap", 0.4); this.tell({ hint: null }); };

  /* ---------- going in and out ---------- */
  private begin(run: Run, who: number[]) { this.run = run; this.stage.who = who; this.stage.players(who.map((w) => SQUAD[w])); this.stage.place(run.place); this.covered = 0; this.gotFor = 0; this.stage.jump(); run.hero.view = { ...this.stage.reach() }; this.acc = 0; this.overFor = 0; this.stop = 0; this.slowFor = 0; this.slow = 1; this.bannerFor = 0; this.mile = 0; this.gold.left = 0; this.downs = -1; }
  private fresh() { const f = this.me(); this.link = null; this.begin(new Run(this.seed++, { start: f.start, gifts: gifts(this.shot.save, f.id) }, this.shot.save.ground ?? "park"), [SQUAD.indexOf(f)]); }
  private clean(): Partial<Shot> { return { screen: "play", phase: "play", paused: false, end: null, banner: null, boss: null, level: 1, minute: 0, goals: 0, moves: this.run.moves.map((m) => ({ ...m })), passives: [], choices: [], found: [], hint: null, picked: false, alone: false, going: null, mood: 0, kit: [], got: null, tip: null, late: 0 }; }
  play = () => { this.fresh(); this.sound.play("start", 0.5); this.tell({ ...this.clean(), online: false, mates: [], first: this.shot.save.played === 0 }); };
  private room() { this.stage.lineUp(SQUAD.map((f) => ({ f, black: has(this.shot.save, f.id) ? 0 : 1 }))); this.stage.jump(); }
  club = () => { this.hangUp(); this.room(); this.keep({ ...this.shot.save, met: SQUAD.filter((f) => has(this.shot.save, f.id)).map((f) => f.id) }); this.tell({ screen: "club", end: null, paused: false, banner: null, online: false, mates: [], pick: Math.max(0, SQUAD.findIndex((f) => f.id === this.shot.save.who)) }); };
  look = (i: number) => { const n = (i + SQUAD.length) % SQUAD.length, f = SQUAD[n]; this.sound.wake(); this.sound.play("tap", 0.4); if (has(this.shot.save, f.id)) this.keep({ ...this.shot.save, who: f.id }); this.tell({ pick: n }); this.party?.setMe(this.name, this.badge()); };
  ground = (g: GroundId) => { if (!groundOpen(this.shot.save, g)) return false; this.sound.wake(); this.sound.play("open", 0.45); this.keep({ ...this.shot.save, ground: g }); this.tell({}); return true; };
  buy = (id: PassiveId) => { const s = buy(this.shot.save, id); this.sound.wake(); if (s === this.shot.save) { this.sound.play("tap", 0.3, 0.7); return false; } this.keep(s); this.sound.play("coin", 0.5); this.sound.play("star", 0.4, 1 + (s.better[id] ?? 0) * 0.08); this.tell({}); this.party?.setMe(this.name, this.badge()); return true; };
  quiet = () => { const q = !this.shot.save.quiet; this.keep({ ...this.shot.save, quiet: q }); this.sound.mute(q); this.tell({}); };
  pause = (p: boolean) => { if (this.shot.screen === "play" && this.run.phase !== "over") { this.let(); this.keys.clear(); this.tell({ paused: p }); } };
  take = (i: number) => { const r = this.run; if (r.phase !== "level" || r.hero.picked || !r.choices[i]) return; this.sound.play("open", 0.5); this.learn("pick"); this.link?.chose(i); r.take(i); this.sync(); };
  again = () => { if (this.run.reroll()) { this.sound.play("tap", 0.5, 1.3); this.sync(); } };
  carryOn = () => { this.sound.play("tap", 0.4); this.learn("bag"); this.link?.chose(9); this.run.carryOn(); this.sync(); };
  /** walk off before the end; what you did still counts */
  leave = () => { if (this.link) { this.finish(); this.hangUp(); return; } this.run.phase = "over"; this.finish(); };
  private finish() { const r = this.run, took = r.took, was = this.shot.save, s = bank(was, took), sum: Record<string, number> = {}; for (const [k, v] of Object.entries(r.hits)) if (k !== "roar" && k !== "golden") { const q = k === "goal" || MOVE_IDS.includes(k as MoveId) ? k : "bag"; sum[q] = (sum[q] ?? 0) + v; } const work = Object.entries(sum).sort((a, b) => b[1] - a[1]).slice(0, 5), top = work[0]?.[1] || 1; this.keep(s); this.tell({ paused: false, phase: "over", banner: null, hint: null, end: { took, cash: total(took), work: work.map(([k, v]) => [k, v / top]), joined: SQUAD.filter((f) => nearness(was, f.id) < 1 && has(s, f.id)).map((f) => f.id), opened: (["cage", "snow", "stadium"] as GroundId[]).filter((g) => groundNear(was, g) < 1 && groundOpen(s, g)), most: took.downs > (was.most ?? 0) && was.played > 0 } }); }

  /* ---------- playing with others ---------- */
  get name() { return this.shot.save.name || "Player"; }
  rename = (t: string) => { this.keep({ ...this.shot.save, name: cleanName(t) === "Player" ? "" : cleanName(t) }); this.tell({}); this.party?.setMe(this.name, this.badge()); };
  /** who I am and how far I have come, in one small number */
  private badge() { const s = this.shot.save; return Math.max(0, SQUAD.findIndex((f) => f.id === s.who)) + 8 * Math.min(30, BETTER.reduce((n, b) => n + (s.better[b.id] ?? 0), 0)); }
  private mySeat(): { code: string; id: string; round: number; made: boolean } | null { try { return JSON.parse(sessionStorage.getItem(SEAT) ?? "null"); } catch { return null; } }
  private seat(v: object | null) { try { if (v) sessionStorage.setItem(SEAT, JSON.stringify(v)); else sessionStorage.removeItem(SEAT); } catch { /* this visit only */ } }
  private address(code: string | null) { try { const u = new URL(location.href); if (code) u.searchParams.set("join", code); else u.searchParams.delete("join"); history.replaceState(history.state, "", u); } catch { /* an old browser */ } }
  online = () => { this.sound.wake(); this.sound.play("tap", 0.4); this.room(); this.tell({ screen: "online", fail: "" }); };
  make = () => this.enter(newCode(), true);
  enter = (raw: string, made = false) => {
    const code = cleanCode(raw); if (!this.makeWire) { this.tell({ screen: "online" }); return; } if (code.length !== 5) { this.tell({ fail: "A code has five letters" }); return; } this.hangUp(); const old = this.mySeat(), back = old?.code === code ? old : null; let p: Party; try { p = new Party(this.makeWire(code, GAME), { game: GAME, version: NET, max: 4, min: 2, code, name: this.name, look: this.badge(), made, ...(back ? { id: back.id } : {}) }); } catch { this.tell({ screen: "online", fail: "No line right now. Try again." }); return; }
    this.party = p; this.late = back?.round ?? 0; this.seat({ code, id: p.id, round: this.late, made }); this.address(code); p.subscribe(() => { if (this.party !== p) return; const v = p.get(); this.tell({ party: v, canStart: p.canStart, alone: v.line === "lost" }); }); p.onStart = (s) => this.kickOff(s); p.onSay = (from, m) => { const s = p.get().start; if (s && this.link) this.link.hear(s.ids.indexOf(from), m, performance.now()); }; p.onGone = (id) => { const s = p.get().start; if (s && this.link) this.link.gone(s.ids.indexOf(id)); }; this.tell({ screen: "online", party: p.get(), fail: "", finding: 0, end: null, paused: false, banner: null });
  };
  find = () => { if (!this.makeWire) return; this.hangUp(); this.sound.wake(); try { this.finder = new Finder(this.makeWire("FIND", GAME), { version: NET, want: 2, found: (code, made) => { clearTimeout(this.findFor); this.finder = null; this.sound.play("good", 0.5); this.enter(code, made); this.party?.setReady(true); this.quick = made; }, changed: (n) => this.tell({ finding: n }) }); this.tell({ finding: 1, waited: false, fail: "" }); this.findFor = setTimeout(() => this.tell({ waited: true }), 10000); } catch { this.tell({ fail: "No line right now. Try again." }); } };
  /** found by chance: nobody has to press start */ private quick = false;
  stopFinding = () => { clearTimeout(this.findFor); this.finder?.close(); this.finder = null; this.tell({ finding: 0, waited: false }); };
  ready = (r: boolean) => { this.sound.wake(); this.sound.play(r ? "good" : "tap", 0.45); this.party?.setReady(r); };
  start = () => { const p = this.party; if (!p?.canStart) return; const m = p.get().mates.filter((q) => !q.lost).slice(0, 4); p.start({ ground: this.shot.save.ground ?? "park", who: m.map((q) => q.look % 8), gifts: m.map((q) => { const f = SQUAD[q.look % 8], each = Math.min(30, Math.floor(q.look / 8)) / BETTER.length; return PASSIVE_IDS.map((k) => +((f.good[k] ?? 0) + (BETTER.find((b) => b.id === k)?.each ?? 0) * each).toFixed(3)); }) }); };
  private kickOff(s: Start) {
    const p = this.party!, me = s.ids.indexOf(p.id), set = readSetup(s.options, s.ids.length), late = this.late === s.round && s.round > 0; this.quick = false; this.late = 0; this.seat({ ...this.mySeat()!, round: s.round }); const built: Built[] = set.who.map((w, i) => ({ start: SQUAD[w].start, gifts: Object.fromEntries(PASSIVE_IDS.map((k, j) => [k, set.gifts[i][j]])) as Built["gifts"] })), run = new Run(s.seed, built, set.ground); this.link = new Link(run, me, (m) => p.say(m), performance.now(), late); this.begin(run, set.who); this.names = s.names; this.sound.play("start", 0.5); this.tell({ ...this.clean(), online: true, mates: this.team(), first: false });
  }
  private names: string[] = [];
  private team(): Mates[] { const r = this.run; return r.heroes.map((h, i) => ({ name: this.names[i] ?? "", who: this.stage.who[i], k: Math.ceil((h.hp / h.max) * 20) / 20, out: h.out, gone: h.gone, me: i === r.me, picked: h.picked })); }
  /** the match is over: back to the room, together */
  lobby = () => { this.link = null; this.party?.again(); this.room(); this.tell({ screen: "online", end: null, online: false, mates: [] }); };
  hangUp = () => { this.stopFinding(); this.link = null; if (!this.party) return; const p = this.party; this.party = null; p.close(); this.seat(null); this.address(null); this.tell({ party: null }); };

  /* ---------- a thumb, a mouse, the keys ---------- */
  fit(w: number, h: number) { this.W = Math.max(1, w); this.H = Math.max(1, h); this.stage.fit(w, h); this.run.hero.view = { ...this.stage.reach() }; const shape: Shape = w / h < 0.85 ? "tall" : h < 520 ? "side" : "wide"; if (shape !== this.shot.shape) this.tell({ shape }); }
  down(id: number, x: number, y: number, mouse = false) { this.sound.wake(); if (mouse) { this.mouse = { on: true, x, y }; this.moved(); return; } if (!this.shot.touch) this.tell({ touch: true }); if (this.stick.on) return; this.stick = { on: true, id, x, y, dx: 0, dy: 0 }; this.ring(); }
  move(id: number, x: number, y: number) { if (this.mouse.on) { this.mouse.x = x; this.mouse.y = y; } const s = this.stick; if (!s.on || s.id !== id) return; const R = 54; s.dx = x - s.x; s.dy = y - s.y; const d = Math.hypot(s.dx, s.dy); if (d > R) { s.x += (s.dx / d) * (d - R); s.y += (s.dy / d) * (d - R); s.dx = x - s.x; s.dy = y - s.y; } if (d > 9) this.moved(); this.ring(); }
  up(id: number) { this.mouse.on = false; if (this.stick.id === id) this.let(); }
  private moved() { if (!this.knows("run") && this.shot.screen === "play") { this.learn("run"); this.sound.play("good", 0.35, 1.3); this.stage.marks.add(Mark.Ring, this.run.hero.x, -this.run.hero.y, 3, 3, 0, 0.4, "#ffffff"); } }
  private let() { this.stick.on = false; this.stick.id = -1; this.stick.dx = this.stick.dy = 0; this.mouse.on = false; this.ring(); }
  key(k: string, on: boolean) { this.sound.wake(); if (on) this.keys.add(k); else this.keys.delete(k); if (on && /^(w|a|s|d|arrow\w+)$/.test(k)) { this.moved(); if (this.shot.touch) this.tell({ touch: false }); } }
  blur() { this.keys.clear(); this.let(); }
  private ring() { const { ring, nub } = this.live, s = this.stick; if (!ring || !nub) return; ring.style.opacity = s.on ? "1" : "0"; ring.style.transform = `translate(${s.x}px,${s.y}px)`; nub.style.transform = `translate(${s.dx}px,${s.dy}px)`; }
  private steer() { const k = this.keys, h = this.run.hero, x = (k.has("d") || k.has("arrowright") ? 1 : 0) - (k.has("a") || k.has("arrowleft") ? 1 : 0), y = (k.has("w") || k.has("arrowup") ? 1 : 0) - (k.has("s") || k.has("arrowdown") ? 1 : 0), s = this.stick; if (x || y) { h.ix = x; h.iy = y; } else if (this.mouse.on) { const p = this.stage.spot(h.x, h.y, 0.8), dx = this.mouse.x - p.x, dy = this.mouse.y - p.y, d = Math.hypot(dx, dy); h.ix = d > 16 ? dx / d : 0; h.iy = d > 16 ? -dy / d : 0; } else { h.ix = s.dx / 38; h.iy = -s.dy / 38; } }

  /* ---------- time ---------- */
  private frame = (n: number) => {
    this.raf = requestAnimationFrame(this.frame); const real = Math.max(0, (n - this.last) / 1000), dt = Math.min(0.05, real); this.last = n; if (!this.shot.up) return; this.govern(real);
    if (this.shot.screen !== "play") { if (this.quick && this.party?.canStart) this.start(); const S = this.shot.shape; if (this.shot.screen === "club") this.stage.room(dt, this.shot.pick, S === "side" ? -0.2 : 0, S === "tall" ? -0.13 : S === "side" ? 0.02 : -0.085, S === "tall" ? 10.4 : S === "side" ? 6.4 : 9.6); else { const m = this.shot.party?.mates.filter((q) => !q.lost).map((q) => q.look % 8) ?? [this.shot.pick]; this.stage.room(dt, this.shot.pick, S === "tall" ? 0 : -0.24, S === "tall" ? (this.shot.party ? -0.085 : -0.2) : 0, (S === "tall" ? (this.shot.party ? 15.5 : 13) : 7.5) + m.length * (S === "tall" ? 1.6 : 0.7), m.length ? m : [this.shot.pick]); } this.sound.terrace(0, false); if (this.facesAt < SQUAD.length && this.shot.screen) this.shot.faces = [...this.shot.faces, this.stage.portrait(SQUAD[this.facesAt++])]; if (this.facesAt === SQUAD.length) { this.facesAt++; this.tell({}); } return; }
    this.travel(real); const r = this.run, net = this.link, on = r.phase === "play" && (!this.shot.going || !!net) && (!this.shot.paused || !!net) && !this.shot.end, c0 = performance.now(); if (net) { net.frame(n); this.stop = 0; this.slowFor = 0; this.slow = 1; } let run = 0; if (this.stop > 0) this.stop -= dt; else if (on) { if (this.slowFor > 0) { this.slowFor -= dt; if (this.slowFor <= 0) this.slow = 1; } run = dt * this.slow; }
    const phase = r.phase; if (run) { this.acc += run * this.speed; let k = 0; while (this.acc >= STEP && k++ < 4 * this.speed && (r.phase as string) === "play") { this.acc -= STEP; if (this.auto) this.auto(r); else if (this.shot.paused) r.hero.ix = r.hero.iy = 0; else this.steer(); r.step(); /* the very first match lets nobody fall before he has seen a goal open */ if (this.shot.first && !net && !this.knows("goal") && r.t < 80) r.hero.hp = Math.max(r.hero.hp, r.hero.max * 0.35); this.hear(); if (this.stop > 0) break; } if (k > 4 * this.speed) this.acc = 0; } else if (r.heard) this.hear(); if (r.phase !== phase || r.phase !== this.shot.phase) this.sync(); const c1 = performance.now();
    if (r.phase === "over" && !this.shot.end) { this.overFor += Math.min(0.5, real); if (this.overFor > (r.won ? 2.6 : 1.7)) this.finish(); } if (this.gold.left > 0 && (this.gold.left -= dt) <= 0) { const k = r.downs - this.gold.from; if (k > 3) this.say(`${k} down!`, "gold", 1.7); }
    if (this.bannerFor > 0) { this.bannerFor -= dt; if (this.bannerFor <= 0) this.tell({ banner: null }); } this.stage.draw(r, this.shot.paused && !net ? 0 : dt * (r.phase === "play" ? this.slow : 1), on && this.stop <= 0 ? Math.min(this.acc, STEP) : 0); this.sound.terrace(Math.min(1, 0.12 + r.t / FULL + (r.boss ? 0.25 : 0)), on); this.paint(dt); const c = this.cost; c.rules += c1 - c0; c.draw += performance.now() - c1; c.n++; if (n - this.told > 130) { this.told = n; this.sync(true); }
  };
  /** how long the tunnel has been over the picture */ private covered = 0; private gotFor = 0;
  /** Through the tunnel: dark till the next place is there. The one who decides waits for his own pictures; nobody waits for ever. */
  private travel(dt: number) {
    const r = this.run, s = this.shot; if (r.phase === "over") { if (s.going) this.tell({ going: null }); return; } if (r.phase === "walk") { r.wait = !placeReady(r.place) && this.covered < 9; for (let k = Math.max(1, Math.round(Math.min(0.25, dt) / STEP)); k > 0; k--) r.step(); }
    if (this.stage.at !== r.place) { this.stage.place(r.place); this.stage.jump(); this.covered = 0; const next = (ROUTE[r.leg + 1] ?? []).filter((p) => this.run.mouths.some((m) => m.to === p)); forget([r.place, ...next]); }
    const hide = r.phase === "walk" || (!this.stage.placed && this.covered < 9); if (hide) { this.covered += dt; if (!s.going) { this.let(); this.tell({ going: { id: r.place, name: PLACES[r.place].name, n: r.leg + 1, of: ROUTE.length }, banner: null, got: null }); } else if (s.going.n !== r.leg + 1) this.tell({ going: { id: r.place, name: PLACES[r.place].name, n: r.leg + 1, of: ROUTE.length } }); } else if (s.going) { this.covered = 0; this.stage.jump(); this.tell({ going: null }); }
    const m = r.mouths.find((q) => q.door !== "shut" && q.to) ?? (r.t - r.entered > 25 ? r.mouths.find((q) => q.to) : undefined); if (m?.to && !placeReady(m.to)) for (const q of r.mouths) if (q.to) { void fetchPlace(q.to).catch(() => {}); new Image().src = asset(`/last-man-on/to-${q.to}.webp`); }
  }
  /** Too slow for this phone: fewer dots, never fewer men. */
  private govern(dt: number) { if (document.hidden || dt > 0.25) return; this.pace += (dt * 1000 - this.pace) * 0.05; this.lag = this.pace > 24 ? this.lag + dt : 0; if (this.lag > 2 && this.quality !== "low") { this.quality = this.quality === "high" ? "mid" : "low"; this.stage.setQuality(this.quality); this.lag = 0; this.pace = 16; } }
  private hinted(): Hint { if (this.shot.end || this.run.phase !== "play") return null; if (!this.knows("run")) return "run"; if (!this.knows("ball")) return "ball"; if (!this.knows("golden") && this.run.loot.some((l) => l.on && l.what === Drop.Golden)) return "golden"; if (!this.knows("goal") && this.run.goal.on && this.run.goal.scored < 0) return "goal"; const r = this.run; if (!this.knows("chest") && this.bagNear()) return "chest"; return !this.knows("tunnel") && r.leg === 0 && r.t - r.entered > 75 && r.t - r.entered < 84 && !r.boss && r.mouths.every((m) => m.door === "shut") ? "tunnel" : null; }
  /** the nearest bag you can pay for */
  private bagNear(): Stand | null { const r = this.run, h = r.hero; let b: Stand | null = null, bd = 1e9; for (const q of r.stands) { if (q.used || q.kind !== "bag" || r.coins < r.costOf(q)) continue; const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < bd) { bd = d; b = q; } } return b; }
  private tipped(): Tip | null { const r = this.run, h = r.hero; if (r.phase !== "play") return null; for (const q of r.stands) { if (q.used || Math.hypot(q.x - h.x, q.y - h.y) > (q.kind === "table" ? 1.7 : 4.2)) continue; if (q.kind === "table" || q.kind === "deal") { const k = KITS[q.item]; if (k) return { name: k.name, says: k.says, item: q.item }; } else return { name: ABOUT[q.kind][0], says: ABOUT[q.kind][1], item: -1 }; } for (const m of r.mouths) { if (!m.to || Math.hypot(m.x - h.x, m.y - h.y) > 8) continue; if (m.door === "shut") return { name: PLACES[m.to].name, says: "Stand here to leave. A big man comes", item: -1 }; if (m.door === "open") return { name: PLACES[m.to].name, says: "Go through", item: -1 }; } return null; }
  private sync(quietly = false) {
    const r = this.run, s = this.shot, b = r.boss, boss = b && b.hp > 0 && r.phase !== "over" ? { name: KINDS[b.kind].name, k: Math.max(0, Math.ceil((b.hp / b.full) * 100) / 100) } : null, key = (m: { id: string; lv: number; great?: boolean }[]) => m.map((q) => q.id + q.lv + q.great).join(), kit = Array.from(r.kit), kits = kit.join() !== s.kit.join(), mood = moodAt(r.t).i, tip = this.tipped(), late = r.minute > 90 ? r.minute - 90 : 0, slots = key(r.moves) + key(r.passives), was = key(s.moves) + key(s.passives), hint = this.hinted(), mates = s.online ? this.team() : s.mates, h = r.hero;
    if (quietly && s.phase === r.phase && s.minute === r.minute && s.goals === r.goals && s.level === r.level && s.hint === hint && s.mood === mood && s.late === late && !kits && s.tip?.name === tip?.name && slots === was && s.boss?.k === boss?.k && s.boss?.name === boss?.name && s.picked === h.picked && s.choices === h.choices && (!s.online || JSON.stringify(mates) === JSON.stringify(s.mates))) return; this.tell({ phase: r.phase, minute: Math.min(90, r.minute), level: r.level, goals: r.goals, boss, choices: h.choices, found: h.found, cash: h.cash, again: h.again, picked: h.picked, hint, mates, mood, late, tip, ...(kits ? { kit } : {}), ...(slots !== was ? { moves: r.moves.map((m) => ({ ...m })), passives: r.passives.map((p) => ({ ...p })) } : {}) });
  }
  private put(e: HTMLElement | null | undefined, x: number, y: number, k = 1) { if (e) { e.style.transform = `translate(${x}px,${y}px)`; e.style.opacity = String(k); } }
  private paint(dt: number) { this.pointed.length = 0;
    const r = this.run, l = this.live, h = r.hero, play = r.phase !== "over"; if (l.xp) l.xp.style.transform = `scaleX(${Math.min(1, r.xp / r.need)})`; if (l.coins) { const c = String(Math.floor(r.coins)); if (l.coins.textContent !== c) l.coins.textContent = c; } if (l.mood) l.mood.style.transform = `scaleX(${moodAt(r.t).k})`; if (this.gotFor > 0 && (this.gotFor -= dt) <= 0) this.tell({ got: null }); this.prices(play); if (l.wait) l.wait.style.transform = `scaleX(${this.link?.left ?? 0})`;
    if (r.downs !== this.downs) { this.downs = r.downs; if (l.downs) l.downs.textContent = r.downs.toLocaleString("en-GB"); }
    if (l.hp) { const p = this.stage.spot(h.x, h.y - 0.75, 0), top = this.stage.spot(h.x, h.y, 3.15 + h.z), k = h.hp / h.max; l.hp.style.setProperty("--up", `${Math.round(top.y - p.y)}px`); this.put(l.hp, p.x, p.y, play && !h.out ? 1 : 0); (l.hp.firstElementChild as HTMLElement).style.transform = `scaleX(${k})`; l.hp.dataset.low = k < 0.35 ? "1" : "0"; }
    r.heroes.forEach((q, i) => { const t = l[`tag${i}`]; if (!t) return; const p = this.stage.spot(q.x, q.y, q.out ? 1.2 : 3.5); this.put(t, p.x, p.y, q.gone || !play || p.x < 0 || p.x > this.W || p.y < 60 || p.y > this.H ? 0 : 1); });
    this.hurtK = Math.max(0, this.hurtK - dt * 3.2); if (l.hurt) l.hurt.style.opacity = String(Math.min(0.75, this.hurtK + (h.hp / h.max < 0.25 && r.phase === "play" ? 0.3 : 0))); this.flashK = Math.max(0, this.flashK - dt * 2.4); if (l.flash) l.flash.style.opacity = String(this.flashK * this.flashK);
    // where to run: the goal, something golden, a mate who is down
    const g = r.goal; this.point(l.arrow, g.on && g.scored < 0 && r.phase === "play", g.x, g.y, 1.5, 8); if (l.left && g.on) l.left.style.transform = `scaleX(${Math.max(0, g.left / 36)})`; let gold: { x: number; y: number } | null = null, gd = 1e9; for (const q of r.loot) if (q.on && q.what >= Drop.Bag && q.what !== Drop.Whistle) { const d = Math.hypot(q.x - h.x, q.y - h.y); if (d < gd) { gd = d; gold = q; } } this.point(l.arrow2, !!gold && r.phase === "play", gold?.x ?? 0, gold?.y ?? 0, 1, 0); const low = r.heroes.find((q) => q.out && !q.gone && q !== h); this.point(l.arrow3, !!low && r.phase === "play" && !h.out, low?.x ?? 0, low?.y ?? 0, 1, 0);
    // the way out, and the ring you have to hold
    { const live = r.mouths.find((m) => m.door === "live"), open = r.mouths.find((m) => m.door === "open" && m.to); let to: { x: number; y: number } | null = null; if (live) { if (Math.hypot(live.cx - h.x, live.cy - h.y) > RING) to = { x: live.cx, y: live.cy }; } else if (open) to = open; else if (r.t - r.entered > 30) { let d = 1e9; for (const m of r.mouths) { const q = Math.hypot(m.x - h.x, m.y - h.y); if (q < d) { d = q; to = m; } } } this.point(l.arrow4, !!to && r.phase === "play", to?.x ?? 0, to?.y ?? 0, 1.5, 0); if (l.arrow4) l.arrow4.dataset.open = live || open ? "1" : "0"; }
    // the hand, on the very thing
    const hint = this.shot.hint; if (l.hand) { let to: { x: number; y: number; z: number } | null = null; if (hint === "ball") { let d = 1e9; for (const q of r.loot) if (q.on && q.what <= Drop.Gold) { const k = Math.hypot(q.x - h.x, q.y - h.y); if (k < d) { d = k; to = { x: q.x, y: q.y, z: 0.3 }; } } } else if (hint === "golden" && gold) to = { x: gold.x, y: gold.y, z: 1 }; else if (hint === "chest") { const q = this.bagNear(); if (q) to = { x: q.x, y: q.y, z: 1 }; } if (to) { const p = this.stage.spot(to.x, to.y, to.z), x = Math.min(this.W - 60, Math.max(20, p.x)), y = Math.min(this.H - 90, Math.max(170, p.y)); this.put(l.hand, x, y, 1); } else l.hand.style.opacity = "0"; }
  }
  /** what things cost, standing over them */
  private prices(play: boolean) { const r = this.run, h = r.hero, l = this.live; let i = 0; if (play && !this.shot.going) for (const q of r.stands) { if (q.used || i >= PRICES || !q.cost || Math.abs(q.x - h.x) > h.view.w + 3) continue; const p = this.stage.spot(q.x, q.y - 1.5, 0); if (p.x < 20 || p.x > this.W - 20 || p.y < 120 || p.y > this.H - 20) continue; const e = l[`price${i++}`]; if (!e) continue; const c = r.costOf(q), t = String(c), b = e.lastElementChild as HTMLElement; if (b.textContent !== t) b.textContent = t; e.dataset.can = r.coins >= c ? "1" : "0"; this.put(e, p.x, p.y, 1); } for (; i < PRICES; i++) { const e = l[`price${i}`]; if (e && e.style.opacity !== "0") e.style.opacity = "0"; } }
  private pointed: [number, number][] = [];
  private point(a: HTMLElement | null | undefined, on: boolean, x: number, y: number, z: number, short: number) { if (!a) return; if (!on) { a.style.opacity = "0"; return; } const h = this.run.hero, p = this.stage.spot(x, y, z), cx = this.W / 2, cy = this.H * 0.52, inX = this.W / 2 - 58, top = this.shot.shape === "tall" ? (this.shot.boss ? 280 : 225) : this.shot.shape === "wide" ? 230 : 130, low = this.H - 60; if (p.ahead && p.x > 10 && p.x < this.W - 10 && p.y > top - 60 && p.y < low) { a.style.opacity = "0"; return; } let dx = x - h.x, dy = -(y - short - h.y); const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d; const k = Math.min(inX / Math.abs(dx || 1e-6), (dy < 0 ? cy - top : low - cy) / Math.abs(dy || 1e-6)); let px = cx + dx * k; const py = cy + dy * k, seen = this.pointed; for (let i = 0; i < 4 && seen.some((q) => Math.hypot(q[0] - px, q[1] - py) < 66); i++) px += px > this.W * 0.7 ? -70 : 70; seen.push([px, py]); this.put(a, px, py, 1); (a.firstElementChild as HTMLElement).style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`; }
  private freeze(s: number) { const t = performance.now(); if (t - this.stopAt < 320 || this.link) return; this.stopAt = t; this.stop = s; }
  private crawl(slow: number, long: number) { if (this.link) return; this.slow = slow; this.slowFor = long; }
  private say(text: string, kind: Banner["kind"], long: number) { this.bannerFor = long; this.tell({ banner: { text, kind, n: ++this.bannerN } }); }
  private buzz(n: number | number[]) { try { navigator.vibrate?.(n); } catch { /* not allowed here */ } }
  /** What just happened, as sound, turf and shake. */
  private hear() {
    const r = this.run, S = this.sound, V = this.stage, B = V.bits, M = V.marks, P = V.pops, TURF = TURFS[r.place], me = r.me; for (let i = 0; i < r.heard; i++) {
      const e = r.notes[i], x = e.x, z = -e.y, mine = e.h === me, h: Hero = r.heroes[e.h] ?? r.hero, v = mine ? 1 : 0.35; this.link?.news(e); switch (e.what) {
        case "touch": S.play("kick", 0.05, 1.5, 120); break;
        case "kick": S.play("kick", 0.34 * v, e.k); B.burst(x, 0.1, z, 2, 1.6, 2, TURF, 0.7); P.burst(x, 0.4, z, 1.5, "#ffffff", 0.1); break;
        case "hard": S.play("hard", 0.5 * v, 0.95 * Math.min(1.1, e.k)); B.burst(x, 0.1, z, 7, 2.8, 3.4, TURF); P.burst(x, 0.5, z, 2.8, "#ffc93d", 0.1); if (mine) V.jolt(0.14); break;
        case "pass": S.play("pass", 0.35 * v, 1.1); break;
        case "hit": S.thud(0.8, 0.14, 60); if (mine) P.hit(x, e.z, z, e.n, e.c, e.c ? "#ffc93d" : "#ffffff"); P.burst(x, e.z * 0.55, z, e.c ? 2 : 1.1, e.c ? "#ffb52e" : "#ffe27a", 0.1); break;
        case "down": S.thud(1, 0.27); if (i < 90) { B.burst(x, 0.3, z, 3, 2.4, 3, i % 3 ? TURF : [KITC[e.k] ?? "#fff"], 0.9); P.burst(x, 1, z, 1.4, "#ffe27a", 0.1); } break;
        case "big": S.thud(1.6, 0.5); B.burst(x, 0.3, z, 16, 3.8, 4.6, [...TURF, KITC[e.k] ?? "#fff"], 1.4); P.burst(x, 1.4, z, 3.4, "#ffc93d", 0.15); V.jolt(0.25); this.freeze(0.045); break;
        case "thump": S.thud(1.5, 0.42, 70); B.burst(x, 0.1, z, 10, 3.6, 4.6, TURF, 1.2); M.add(Mark.Ring, x, z, e.k, e.k, 0, 0.42, TRAIL.volley); M.add(Mark.Crater, x, z, e.k * 0.42, e.k * 0.36, r.t, 5, "#1a1009"); P.burst(x, 0.8, z, e.k * 1.9, "#ffae4d", 0.16); V.jolt(0.12); break;
        case "ring": S.play("head", 0.5 * v, 0.95); S.thud(1.2, 0.3, 80); M.add(Mark.Ring, x, z, e.k * 1.05, e.k * 1.05, 0, 0.36, "#fff3d6"); V.jolt(0.1); break;
        case "slide": S.slide(); if (e.k < 2) { const n = h.moves.find((m) => m.id === "slide"), L = 13.5 * (n ? h.nums(n).last : 0.4); M.add(Mark.Skid, x + Math.cos(h.face) * L * 0.5, z - Math.sin(h.face) * L * 0.5, 0.42, L * 0.5, Math.PI / 2 - h.face, 6, r.ground === "snow" ? "#6f8fb0" : "#2a1a0e"); B.burst(x, 0.1, z, 14, 2.6, 3.2, TURF, 1, false, Math.cos(h.face) * 4, -Math.sin(h.face) * 4); } else B.burst(x, 0.1, z, 18, 4, 4.5, TURF, 1.5); break;
        case "hurt": if (!mine) break; S.thud(1.3, 0.4, 90); S.play("groan", 0.12, 1.3, 900); this.hurtK = Math.min(0.75, this.hurtK + 0.32); V.jolt(Math.min(0.4, 0.1 + e.k * 0.014)); this.buzz(12); break;
        case "ball": if (mine) { S.pluck(); this.learn("ball"); } break; case "coin": S.play("coin", 0.4 * v); break; case "orange": S.play("good", 0.4 * v, 1.2); break; case "whistle": S.play("start", 0.4, 1.15); M.add(Mark.Ring, h.x, -h.y, 16, 16, 0, 0.7, "#f0b429"); break;
        case "level": S.play("up", 0.55); S.shine(-5); P.burst(r.hero.x, 1.5, -r.hero.y, 9, "#ffd34d", 0.4, true); break;
        case "pow": S.thud(1.8, 0.5, 60); M.add(Mark.Ring, x, z, e.k, e.k, 0, 0.4, "#ffe08a"); P.burst(x, 1, z, 5, "#ffe9b0", 0.18); if (mine) V.jolt(0.25); break;
        case "goalup": S.play("few", 0.45); this.say("Goal's open!", "news", 1.6); break;
        case "goaldown": S.play("groan", 0.25); break;
        case "save": S.play("save", 0.7); S.play("groan", 0.3); V.jolt(0.2); this.freeze(0.05); B.burst(x, e.z, z, 8, 3, 2.5, ["#f3efe2"], 0.8); P.burst(x, e.z, z, 4, "#ffffff", 0.15); break;
        case "post": S.play("hard", 0.6, 1.7); V.jolt(0.15); P.burst(x, e.z, z, 3, "#ffffff", 0.15); break;
        case "goal": S.play("net", 0.8); S.play("cheer", 0.75, 1, 500); V.roar(1); V.jolt(0.55); V.lean(0.55); this.stop = 0.09; this.crawl(0.5, 1); this.flashK = Math.max(this.flashK, 0.6); this.learn("goal"); for (const s of [-3.6, 0, 3.6]) B.burst(r.goal.x + s, 2.6, -(r.goal.y + 1.5), 44, 6, 9, ["#f6efdc", "#ff4d5e", "#ffc93d", "#4dc3ff"], 1.15, true); this.say("Goal!", "goal", 1.6); this.buzz(40); break;
        case "goldenup": S.shine(3); this.say("Golden ball!", "gold", 1.5); break;
        case "golden": S.blast(); S.shine(7); S.play("cheer", 0.45, 1.1, 500); V.jolt(1); V.lean(0.5); this.flashK = 1; if (!this.link) this.stop = 0.12; this.crawl(0.55, 0.7); this.gold = { from: r.downs, left: 1.5 }; if (mine) this.learn("golden"); M.add(Mark.Ring, x, z, 26, 26, 0, 1, "#ffd34d"); B.burst(x, 1, z, 60, 8, 9, ["#ffd34d", "#fff3c4", ...TURF], 1.3, true); this.buzz([30, 30, 60]); break;
        case "boss": S.play("start", 0.3, 0.8); S.play("groan", 0.4, 0.8); V.jolt(0.3); this.say(KINDS[e.k].name, "boss", 2.4); this.crawl(0.6, 0.9); break;
        case "captain": S.play("few", 0.3, 0.8); break;
        case "card": S.play("start", 0.22, 1.5); P.burst(x, 3.4, z, 3, "#ffd21f", 0.3, true); break;
        case "throw": S.play("pass", 0.2, 0.8); break;
        case "spray": S.water(); break;
        case "bite": S.bark(); B.burst(x, 0.5, z, 3, 2, 2.4, TURF, 0.8); break;
        case "fallen": S.play("groan", 0.6, 0.9); if (!mine) this.say(`${this.names[e.h] || "Your mate"} is down!`, "news", 2); else this.buzz(60); break;
        case "revive": S.play("good", 0.7); S.shine(0); M.add(Mark.Ring, x, z, 8, 8, 0, 0.6, "#7dff9a"); this.say(mine ? "Back up!" : `${this.names[e.h] || "Your mate"} is back up!`, "news", 1.4); break;
        case "land": S.thud(2.4, 0.8, 50); V.jolt(0.55); M.add(Mark.Ring, x, z, e.k * 1.5, e.k * 1.5, 0, 0.5, "#fff3d6"); M.add(Mark.Crater, x, z, 2.4, 2.1, r.t, 7, "#1a1009"); B.burst(x, 0.1, z, 30, 5, 6.5, TURF, 1.6); P.burst(x, 0.8, z, 9, "#ffe9b0", 0.2); break;
        case "bossdown": S.thud(2.6, 0.9, 50); S.blast(); S.play("cheer", 0.6, 1, 500); V.roar(0.7); V.jolt(0.9); V.lean(0.4); if (!this.link) this.stop = 0.14; this.crawl(0.3, 0.9); this.flashK = 0.8; B.burst(x, 1, z, 80, 6.5, 8, [...TURF, KITC[e.k] ?? "#fff", "#ffd34d"], 1.7); M.add(Mark.Ring, x, z, 14, 14, 0, 0.8, "#ffd34d"); this.say(`${KINDS[e.k]?.name ?? "He"} is down!`, "gold", 1.8); break;
        case "stampede": S.play("few", 0.5, 1.15); this.say("Pitch invasion!", "news", 1.3); break;
        case "warn": if (e.k === 3) S.play("start", 0.3, 1.3); else S.play("head", 0.3, 0.6); break;
        case "bag": S.play("good", 0.6); S.play("up", 0.35, 1.2); break;
        case "chest": S.play(e.k === 2 ? "star" : "open", 0.6); S.play("coin", 0.4); if (e.k) { B.burst(x, 1.2, z, e.k === 2 ? 50 : 22, 4, 7, ["#ffd34d", "#fff3c4", "#ffffff"], 1, true); P.burst(x, 1.4, z, e.k === 2 ? 9 : 6, "#ffe08a", 0.3, true); } this.learn("chest"); break;
        case "kit": S.shine(2); S.play("good", 0.5); P.burst(h.x, 1.6, -h.y, 6, "#ffffff", 0.3, true); this.gotFor = 3; this.tell({ got: { i: e.k, n: ++this.bannerN } }); break;
        case "poor": if (mine) { S.play("tap", 0.4, 0.6); this.say("Not enough coins", "mile", 0.9); } break;
        case "live": S.play("start", 0.5, 0.7); V.jolt(0.3); M.add(Mark.Ring, x, z, 16, 16, 0, 0.9, "#7dff9a"); this.learn("tunnel"); this.say(r.leg === ROUTE.length - 1 ? "Win the final!" : "Hold the ring!", "news", 2); break;
        case "open": S.play("few", 0.6, 1.2); S.shine(5); V.roar(0.6); this.flashK = Math.max(this.flashK, 0.5); this.say("Way out open!", "gold", 2); break;
        case "walk": S.play("start", 0.4, 1.3); this.buzz(30); break;
        case "runner": S.play("few", 0.45, 1.3); if (e.k) S.bark(); this.say(e.k ? "The dog has the golden ball!" : "He's got your prize!", "news", 1.8); break;
        case "caught": S.play("good", 0.7); S.play("cheer", 0.4, 1.2, 500); B.burst(x, 1, z, 30, 5, 7, ["#ffd34d", "#fff3c4"], 1, true); this.say("Got him!", "gold", 1.2); break;
        case "away": S.play("groan", 0.3); this.say("He got away", "mile", 1.2); break;
        case "plot": S.play("start", 0.5, 1.6); S.play("groan", 0.4); this.say("The ref has lost it!", "news", 1.8); for (let k = 0; k < 24; k++) B.burst(h.x + Math.cos(k) * (3 + k * 0.4), 3, -h.y + Math.sin(k) * (3 + k * 0.4), 2, 2, 4, ["#ffd21f", "#e8202f"], 1.5, true); break;
        case "wet": S.water(); if (i < 3 && !this.shot.banner) this.say("Sprinklers!", "news", 1.3); break;
        case "smoke": S.water(); this.say("Flares!", "news", 1.3); break;
        case "burst": S.thud(1.5, 0.35, 70); P.burst(x, 1, z, e.k * 1.7, "#ffb3f0", 0.14); B.burst(x, 0.5, z, 8, 3.5, 4, [...TURF, "#ff8fb0"], 1); break;
        case "block": S.play("hard", 0.35, 1.5); P.burst(x, 1.4, z, 2.6, "#9fe0ff", 0.14); break;
        case "wind": S.play("few", 0.6, 0.7); V.jolt(0.3); this.say("Now they're angry", "boss", 1.8); break;
        case "sale": S.play("coin", 0.7); B.burst(x, 1, z, 20, 3, 6, ["#ffd34d"], 1); break;
        case "win": S.play("full", 0.7); S.play("cheer", 0.8); V.roar(1); V.lean(0.6); this.flashK = 1; B.burst(h.x, 4, -h.y - 3, 160, 9, 9, ["#f6efdc", "#ff4d5e", "#ffc93d", "#4dc3ff"], 1.2, true); this.say("Champions!", "goal", 2.6); break;
        case "over": S.play("full", 0.4); S.play("groan", 0.5); V.jolt(0.6); break;
      }
    } r.heard = 0; if (this.mile < MILES.length && r.downs >= MILES[this.mile]) { while (this.mile < MILES.length && r.downs >= MILES[this.mile]) this.mile++; if (!this.shot.banner && this.gold.left <= 0) { this.say(`${MILES[this.mile - 1].toLocaleString("en-GB")} down`, "mile", 1.2); S.play("star", 0.4, 1.1); } }
  }
  /** put away: nothing that was still on its way may start a room after this */ private shut = false;
  dispose() { this.shut = true; cancelAnimationFrame(this.raf); this.stopFinding(); if (this.party) { const p = this.party; this.party = null; p.close(); } this.stage.dispose(); this.sound.dispose(); this.subs.clear(); }
}
interface Keep { get(): string | null; set(v: string): void }
const local: Keep = { get: () => { try { return localStorage.getItem(KEY); } catch { return null; } }, set: (v) => { try { localStorage.setItem(KEY, v); } catch { /* private window: this visit only */ } } };
void KIND;
