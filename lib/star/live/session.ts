/**
 * LIVE MATCH: ONE SITTING (v2). Joins the match, your thumbs, the camera,
 * sound and picture together, and tells the screen what to show.
 *  - The match moves in even steps of 1/60 s and the picture is drawn between
 *    them, so running looks smooth whatever the screen or the computer does.
 *  - Four buttons. What they do follows whose ball it is, and they say so.
 */
import { CX, POST1, POST2, U, angDiff, clamp, hyp, k01, lerp, openXg, speedOf, type Act, type Ball, type Ev, type Man, type ShotKind, type Skills, type State } from "./base";
import { moveBall, type BallHit } from "./ball";
import { newCam, newHand, replayCam, REPLAY_CAMS, stepCam, stickWay, type CamMode, type ReplayCam } from "./camera";
import { back, dull, near } from "./director";
import { ground, nearest, shotFlight } from "./kicks";
import { passOption } from "./ai";
import { answerFoul, canHit, cloneState, mode, newMatch, passTarget, pathOf, repath, skillNow, step, turn, type Side3, type Target } from "./sim";
import { doIt, Guest, Host, type Do, type Down, type Up } from "./net";
import { easy, Sticks, Swipes, type FeetOut } from "./sticks";
import type { Trick } from "./feet";
import { LESSONS, SITS, judge, makeLesson, makeSituation, type SitId } from "./situations";
import { liveSound, type LiveSound } from "./sound";
import { duelFor, matchFor, type Rival, type StyleId, type Who } from "./teams";
import { daily, goalsFor, points, type Goal } from "./progress";
import type { LiveView, Marks, Seen } from "./view";
import type { Stepping } from "./legs";

export type Mode = "match" | "moments" | "practice" | "lesson" | "daily";
/** The line to a friend, as the match sees it (online.ts keeps it). */
export interface NetIn { host: boolean; a: Who; b: Who; post(m: Up | Down): void; /** Set by the match. */ hear: (m: Up | Down) => void; left(): boolean; /** Straight from one device to the other: it can talk more often. */ direct(): boolean }
export interface Setup { mode: Mode; style: StyleId; name: string; level: number; rain: number; seed: number; cam: CamMode; sit?: SitId; minutes?: number; help?: number; rival?: Rival; goals?: number; day?: string; sk?: Skills; perks?: string[]; nemesis?: string; /** What your club adds to your team-mates. */ mates?: Partial<Skills>; /** A cup tie: somebody has to win. */ knock?: boolean; /** On the bench: you come on at 60 minutes. */ bench?: [number, number]; /** Just these moments, once each, in this order. */ list?: SitId[]; /** Against a friend. */ net?: NetIn }
export type Chip = "auto" | "finesse" | "power" | "low" | "chip" | "outside" | "knuckle";
export const CHIPS: { id: Chip; label: string }[] = [{ id: "auto", label: "Auto" }, { id: "finesse", label: "Curl" }, { id: "low", label: "Low" }, { id: "chip", label: "Chip" }, { id: "power", label: "Power" }, { id: "outside", label: "Outside" }, { id: "knuckle", label: "Knuckle" }];
export type Btn = "pass" | "through" | "shoot" | "skill";
export interface BtnShow { label: string; on: boolean; hot: boolean }

export interface Hud {
  /** Playing a friend: what to say about the line, if anything. */ line: string;
  score: [number, number]; clock: string; phase: State["phase"]; side: Side3; sideText: string; btn: Record<Btn, BtnShow>; charge: number; near: string;
  note: string; big: { text: string; sub: string; tone: "good" | "bad" | "plain" } | null; cut: string | null;
  whatIf: boolean; sandbox: boolean; foul: number; foulBox: boolean; replay: string; celebrate: boolean; /** You against the rival today, when he is playing. */ duel: { name: string; you: number; he: number } | null; mates: { id: number; x: number; y: number; num: number; color: string; pick: boolean }[];
  ballOff: { x: number; y: number; a: number; d: number } | null; momentum: number; energy: number; sit: { name: string; line: string; tip: string; n: number; of: number; won: number; tries: number; pts: number } | null; verdict: { won: boolean; text: string; pts: number } | null;
  hint: string; goals: { text: string; now: number; n: number }[]; lesson: { n: number; of: number; name: string; line: string; how: [string, string][]; short: string; mouse?: { how: [string, string][]; short: string }; got: string; done: boolean; card: boolean } | null;
}
export interface Report { S: State; mode: Mode; won: number; of: number; rating: number; learnt: string[]; goals: { text: string; done: boolean }[]; stars: number; pts: number[]; /** Did your side win? */ win: boolean; /** Your friend went before the end. */ left?: boolean }

interface Frame { st: Stepping[]; t: number; b: number[]; m: number[]; acts: Act[]; owner: number }
const CELEB: { id: Act; label: string }[] = [{ id: "knee-slide", label: "Slide" }, { id: "airplane", label: "Plane" }, { id: "roar", label: "Roar" }, { id: "backflip", label: "Flip" }];
export { CELEB };
const H = 1 / 60, GO = "#7dff8a", MAYBE = "#ffcf4a", NO = "#ff7a66";

/** Shooting. h0: how you were already running when you pressed; h: what is left of that; l: your aim, steadied; q: where it pointed over the last moments. */
export interface Charge { t: number; at: { x: number; z: number } | null; early: boolean; h0: [number, number]; h: [number, number]; moved: boolean; l: [number, number]; q: { t: number; x: number; z: number | null }[] }
/** Your aim counts from this long before you let go: letting go nudges a thumb. */
const BEFORE = 0.067;

export class Session {
  S: State; view: LiveView | null = null; cam = newCam(); hand = newHand(); flow = { live: true }; snd: LiveSound = liveSound(); setup: Setup; camMode: CamMode; paused = false;
  /** Turning the camera with keys or a right stick, -1..1. */ turn = { x: 0, y: 0 };
  stick = { x: 0, y: 0 }; sprint = false; shield = false; chip: Chip = "auto"; keyNames = true;
  /** Holding Shoot: how long, and where a finger or the mouse has put the aim (metres across and up the goal). */
  charge: Charge | null = null;
  /** L2 on a controller: each stick is a foot (right, down as the pad gives them). Null: they run and look. */
  two: { L: [number, number]; R: [number, number] } | null = null; private sticks = new Sticks(); private swipes = new Swipes(); private ahead0 = 0;
  /** The mouse: where the pointer is on the picture, and whether you are aiming with it. */
  mouse = { x: 0, y: 0, on: false };
  /** Something you'd feel in your hands: 0..1. */
  onBuzz: (hard: number, ms: number) => void = () => {};
  private held: Record<Btn, boolean> = { pass: false, through: false, shoot: false, skill: false }; private buf: { k: "pass" | "through"; until: number } | null = null; private idle = 0;
  private acc = 0; private was: Float64Array = new Float64Array(0); private shown: Seen | null = null; private freeze = 0;
  private spell = 0; private readTip = 0; private cut: { t: number; why: string; out: number } | null = null; private cutIn = 0; private tgt: Target | null = null; private ahead: Target | null = null; private tgtT = 0; private open: Map<number, number> = new Map();
  private snap: State | null = null; private snapAt = -9; private real: { S: State } | null = null; private sandT = 0;
  private frames: Frame[] = []; private rep: { from: number; to: number; t: number; cams: ReplayCam[]; i: number; men: Man[]; ball: Ball; label: string; team: 0 | 1; who: number; first: boolean } | null = null; private repDone = -1; private goalReal = 0;
  private note = ""; private noteT = 0; private big: Hud["big"] = null; private bigT = 0; private time = 0; private wait = 0;
  sit: SitId | null = null; private sitN = 0; private sitWon = 0; private sitTries = 0; private since = 0; private calm = { calm: 0, lost: 0 }; private verdict: { won: boolean; text: string; pts: number } | null = null; private verT = 0; private order: SitId[] = []; private ended = false; private pts: number[] = []; private ptsAll = 0;
  /** Lessons: which, how far through it, and the pause before the next. */
  private les = { n: 0, got: 0, need: 1, done: 0, spot: { x: 34, y: 0 }, lost: 0, card: 0, seen: 0, again: 0 }; private goals: Goal[] = [];
  onHud: (h: Hud) => void = () => {}; onEnd: (r: Report) => void = () => {}; private hudT = 0; perf = { frames: 0, slow: 0, worst: 0, sum: 0 };

  private duel: Host | Guest | null = null; /** How far the picture still is from where they really are. */ private off = new Float64Array(0); private beat = 0; private lag = 0; private walk = false; private heard = -1;
  constructor(o: Setup) {
    this.setup = o; this.camMode = o.cam; const help = o.help ?? 0.6;
    if (o.net) {
      const n = o.net; this.S = newMatch(duelFor({ seed: o.seed, a: n.a, b: n.b, minutes: o.minutes ?? 4 })); if (!n.host) turn(this.S); this.setup.mode = "match";
      const d = n.host ? new Host(this.S, (m) => n.post(m)) : new Guest(this.S, (m) => n.post(m)); this.duel = d; if (d instanceof Guest) d.onFix = (f) => this.settle(f); n.hear = (m) => { if (!m) return; if (m.k === "up" && d instanceof Host) d.hear(m); else if (m.k === "dn" && d instanceof Guest) d.hear(m); else return; this.heard = this.time; };
    } else if (o.mode === "match") { this.goals = goalsFor(o.goals ?? o.seed); this.S = newMatch(matchFor({ seed: o.seed, style: o.style, name: o.name, level: o.level, rain: o.rain, wear: 0.3, help, rival: o.rival, sk: o.sk, perks: o.perks, nemesis: o.nemesis, mates: o.mates, knock: o.knock, bench: o.bench, playSeconds: (o.minutes ?? 6) * 84 })); this.S.human = true; this.S.help = help; if (o.bench) this.banner("You're coming on", `${o.bench[0]} - ${o.bench[1]}, 60 minutes gone`, "plain", 2.8); }
    else if (o.mode === "lesson") this.S = this.teach(0);
    else { const d = o.mode === "daily" ? daily(o.day) : null; this.order = d ? [d.sit, d.sit, d.sit] : o.list?.length ? [...o.list] : o.mode === "practice" && o.sit ? [o.sit] : shuffle(SITS.map((s) => s.id), o.seed).slice(0, 8); if (d) this.setup = { ...o, seed: d.seed }; this.S = this.make(this.order[0]); }
  }
  private clean() { this.held = { pass: false, through: false, shoot: false, skill: false }; this.cam.ready = false; this.snap = null; this.frames = []; this.repDone = -1; this.charge = null; this.buf = null; this.shown = null; this.was = new Float64Array(0); this.acc = 0; this.tgt = this.ahead = null; this.cut = null; this.spell = 0; }
  private make(id: SitId) {
    this.sit = id; this.since = 0; this.wait = 1.1; this.calm = { calm: 0, lost: 0 }; this.verdict = null; this.clean();
    const s = makeSituation(id, { seed: (this.setup.seed * 31 + (this.setup.mode === "daily" ? 0 : this.sitN * 977 + this.sitTries * 131)) | 0, style: this.setup.style, name: this.setup.name, level: this.setup.level, rain: this.setup.rain, help: this.setup.help }); s.help = this.setup.help ?? 0.6; s.lungeOk = s.t + 0.6; return s;
  }
  private teach(n: number) { this.clean(); const L0 = LESSONS[n]; const same = this.les.n === n && this.les.done === 0 && this.sitTries > 0; this.les = { n, got: same ? this.les.got : 0, need: L0.id === "run" || L0.id === "pass" || L0.id === "feet" ? 3 : L0.id === "beat" || L0.id === "shoot" ? 2 : 1, done: 0, spot: { x: 34, y: 0 }, lost: 0, card: same ? 0 : 0.01, seen: 0, again: 0 }; const S = makeLesson(n, { seed: this.setup.seed + n * 7 + this.sitTries++, style: this.setup.style, name: this.setup.name }); this.wait = 0.4; if (L0.id === "run") this.spot(S); return S; }
  private spot(S: State) { const y = S.men[S.you], a = [-0.3, 0.42, -0.25][this.les.got % 3]; this.les.spot = { x: clamp(y.x + Math.sin(a) * 13, 8, 60), y: clamp(y.y - Math.cos(a) * 13, 22, 95) }; }

  // ───────── your controls ─────────
  way(sx: number, sy: number) { return stickWay(this.cam.heading, sx, sy); }
  get side(): Side3 { return mode(this.S); }
  /** The lesson card is up, waiting for you to read it. */
  get reading() { return this.setup.mode === "lesson" && this.les.card > 0; }
  /** Put the card back up, to read it again. */
  showCard() { if (this.setup.mode === "lesson" && this.les.done === 0) { this.les.card = 0.01; this.charge = null; this.held.shoot = false; } }
  ready() { if (this.reading && this.les.card > 0.5) { this.les.card = 0; this.wait = 0.5; this.snd.start(); } }
  get replaying() { return !!this.rep; }
  get playing() { return !this.paused && !this.lag && !this.reading && !this.rep && !this.verdict && !this.cut && this.S.phase !== "end"; }
  /** A pass is on its way and about to reach you. */
  private get coming() { const S = this.S; return S.owner < 0 && S.pass?.to === S.you && hyp(S.ball.x - S.men[S.you].x, S.ball.y - S.men[S.you].y) < 13; }
  press(k: Btn, down: boolean) {
    if (this.held[k] === down) return; this.held[k] = down; if (down) { this.idle = 0; if (this.rep) { this.skipReplay(); return; } if (this.verdict) { if (this.verT > 0.8) this.next(); return; } }
    const S = this.S; if (k === "shoot" && !down) { this.fire(); return; } if (!down || !this.playing || S.phase === "goal") return; if (this.wait > 0) this.wait = Math.min(this.wait, 0.01);
    const m = mode(S), mine = m === "ball" && canHit(S);
    if (k === "shoot") { if (m === "defend" && S.phase === "play") { this.act({ k: "slide" }); return; } if (mine || m !== "defend") this.charge = this.draw(null, !mine && m !== "ball"); return; }
    if (k === "skill") { if (m === "defend" && S.phase === "play") { if (!this.act({ k: "tackle" }) && S.owner >= 0) this.tackT = 0.7; return; } if (this.charge) { this.chip = "chip"; return; } this.act({ k: "skill" }); return; }
    if (mine) { this.playIt(k === "through"); return; } if (this.coming || m === "ball" && S.phase === "play") { this.buf = { k, until: this.time + 1.4 }; if (m !== "ball") this.say("First time", 0.8); return; } if (m === "defend" || S.phase !== "play") return;
    if (k === "pass") this.act({ k: "call" }); else if (this.mouse.on && this.pointed()) { const p = this.pointed()!; this.act({ k: "call", x: clamp(p.x, 2, 66), y: clamp(p.y, 5, 103) }); } else { const y = S.men[S.you], a = hyp(S.ctl.mx, S.ctl.my) > 0.2 ? { x: S.ctl.mx, y: S.ctl.my } : { x: (CX - y.x) * 0.02, y: -1 }, n = hyp(a.x, a.y) || 1; this.act({ k: "call", x: clamp(y.x + a.x / n * 11, 2, 66), y: clamp(y.y + a.y / n * 11, 5, 103) }); }
  }
  /** Where on the pitch the pointer is. Above the grass: as far up the pitch as it goes that way. */
  private pointed(): { x: number; y: number } | null {
    const v = this.view, p = this.mouse; if (!v || !p.on) return null; const g = v.ground(p.x, p.y); if (g && g.y > -3) return g; const q = v.goal(p.x, p.y); return q ? { x: q.x, y: 0 } : g;
  }
  /** Who a pass would go to: the man under the pointer, else the best one that way (pointer or stick). */
  private find(through: boolean, was = -1): Target | null {
    const S = this.S, p = this.pointed(), v = this.view; if (!p || !v) return passTarget(S, through, was);
    let id = -1, bd = 54; for (const m of S.men) { if (m.off || m.team !== 0 || m.you) continue; for (const z of [0.2, 1, 1.8]) { const q = v.screen(m.x, m.y, z); if (q.off) continue; const d = hyp(q.x - this.mouse.x, q.y - this.mouse.y); if (d < bd) { bd = d; id = m.id; } } }
    if (id < 0) for (const q of this.mates) if (hyp(q.x - this.mouse.x, q.y - this.mouse.y) < 34) id = q.id;
    const c = S.ctl, mx = c.mx, my = c.my, y = S.men[S.you], dx = p.x - y.x, dy = p.y - y.y, n = hyp(dx, dy) || 1; c.mx = dx / n; c.my = dy / n;
    const t = (id >= 0 ? passTarget(S, through, was, id) : null) ?? passTarget(S, through, was); c.mx = mx; c.my = my; return t;
  }
  /** Where a shot at the pointer goes: always inside the frame. How hard you hit it is up to you. Pointing at the grass: along that line, and your power sets the height. */
  private mouseShot(): { x: number; z: number | null } | null {
    const v = this.view, b = this.S.ball; if (!v || !this.mouse.on) return null; const g = v.goal(this.mouse.x, this.mouse.y), inX = (x: number) => clamp(x, POST1 + 0.32, POST2 - 0.32); if (!g) return null; if (g.z >= 0 || b.y < 5) return { x: inX(g.x), z: g.z >= 0 ? clamp(g.z, 0.2, 2.12) : null };
    const p = v.ground(this.mouse.x, this.mouse.y); if (!p || p.y > b.y - 1) return null; return { x: inX(b.x + (p.x - b.x) * b.y / (b.y - p.y)), z: null };
  }
  private playIt(through: boolean) { const S = this.S, t = this.find(through, (through ? this.ahead : this.tgt)?.id); if (!t) { this.say("Nobody on", 0.9); return; } this.keep(); this.charge = null; this.act({ k: "play", t }); }
  private draw(at: Charge["at"], early: boolean): Charge { const S = this.S, on: [number, number] = S.phase === "play" && speedOf(S.men[S.you]) > 1.2 ? [this.stick.x, this.stick.y] : [0, 0]; return { t: 0, at, early, h0: [...on], h: [...on], moved: false, l: [0, 0], q: [] }; }
  /** Your thumb does two jobs at once: it was running, and now it aims. Take the run out of it, and what is left is the aim. */
  private steady(c: Charge, dt: number) {
    const x = this.stick.x, y = this.stick.y, m = hyp(...c.h); let ax = x, ay = y;
    if (m >= 0.02) { const nx = c.h[0] / m, ny = c.h[1] / m; if (hyp(x - c.h0[0], y - c.h0[1]) > 0.22) c.moved = true; const k = Math.min(m, Math.max(0, nx * x + ny * y)) * (c.moved ? Math.exp(-6 * dt) : 1); c.h = [nx * k, ny * k]; ax = x - c.h[0]; ay = y - c.h[1]; }
    const k = Math.min(1, 16 * dt); c.l[0] += (ax - c.l[0]) * k; c.l[1] += (ay - c.l[1]) * k; c.q.push({ t: this.time, ...this.target(c) }); if (c.q.length > 40) c.q.shift();
  }
  /** Where you are aiming now. No height: your power sets it. */
  private target(c: Charge): { x: number; z: number | null } {
    const S = this.S, gk = S.men.find((m) => m.keeper && m.team === 1 && !m.off), pt = this.mouseShot(); if (pt) return pt; if (c.at) return { x: clamp(c.at.x, POST1 - 0.4, POST2 + 0.4), z: clamp(c.at.z, 0.2, 2.35) };
    const w = this.way(c.l[0], c.l[1]), n = hyp(w.x, w.y), m = Math.abs(w.x); if (n > 0.26 && m / n > 0.27) return { x: CX + Math.sign(w.x) * lerp(1.9, POST2 - CX - 0.55, clamp((m - 0.2) / 0.35, 0, 1)), z: null }; // further over, nearer the post
    return { x: gk && gk.x > CX ? POST1 + 0.55 : POST2 - 0.55, z: null };
  }
  private aimed(go = false) {
    const b = this.S.ball, c = this.charge!, k = clamp(c.t / 0.95, 0, 1.12); let p = this.target(c); if (go) { for (let i = c.q.length - 1; i >= 0; i--) { p = c.q[i]; if (p && this.time - c.q[i].t >= BEFORE) break; } }
    const x = p.x; let z = p.z ?? lerp(0.3, 2.02, clamp((k - 0.15) / 0.75, 0, 1));
    const d = hyp(x - b.x, b.y), kind: ShotKind | "auto" = this.chip;
    if (kind === "chip") z = 1.7; const over = k > 0.98;
    return { ask: { kind, dx: x - b.x, dy: -b.y, power: over ? 0.94 + (k - 0.98) * 1.6 : 0.36 + k * 0.52, curl: 0, high: over ? z + (k - 0.98) * 6 : z }, x, z, k, d };
  }
  private fire() { const c = this.charge; if (!c) return; const a = this.aimed(true); this.charge = null; if (!this.playing) return; const S = this.S; this.keep(); if (this.act({ k: "shoot", a: a.ask })) { this.chip = "auto"; } }
  /** Finger or mouse on the shoot button: slide it to pick the spot (-1..1 across, 0..1 up). */
  aimTo(x: number, up: number) { if (this.charge) this.charge.at = { x: CX + clamp(x, -1, 1) * 3.5, z: 0.3 + clamp(up, 0, 1) * 1.9 }; }
  /** On the picture: in the goal → shoot there while held; a team-mate → pass to him. True: it was taken. */
  point(x: number, y: number, tap: boolean): "aim" | "pass" | null {
    if (tap && this.rep) { this.skipReplay(); return "pass"; } if (tap && this.verdict) { if (this.verT > 0.8) this.next(); return "pass"; } const S = this.S, v = this.view; if (!v || !this.playing) return null; this.idle = 0;
    if (S.phase === "goal") { if (tap && S.kickTeam === 1) this.act({ k: "party", a: CELEB[Math.floor(Math.random() * CELEB.length)].id }); return "pass"; }
    const mine = S.owner === S.you || canHit(S); if (!mine) return null; const g = tap ? null : v.goal(x, y); if (g && Math.abs(g.x - CX) < 4.6 && g.z < 3.2 && S.ball.y < 45) { this.held.shoot = true; this.charge = this.draw({ x: g.x, z: g.z }, false); return "aim"; } if (!tap) return null;
    let id = -1, bd = 46; for (const m of S.men) { if (m.off || m.team !== 0 || m.you) continue; for (const z of [0.3, 1, 1.9]) { const p = v.screen(m.x, m.y, z); if (p.off) continue; const d = hyp(p.x - x, p.y - y); if (d < bd) { bd = d; id = m.id; } } } if (id < 0) for (const q of this.mates) if (hyp(q.x - x, q.y - y) < 34) id = q.id;
    if (id < 0) return null; const q = S.men[id], o = passOption(S, S.men[S.you], q); this.keep(); this.act({ k: "play", t: { id, x: o?.x ?? q.x, y: o?.y ?? q.y, p: o?.p ?? 0.4, loft: o?.loft ?? false, through: false } }); return "pass";
  }
  pointMove(x: number, y: number) { const g = this.view?.goal(x, y); if (g && this.charge) this.charge.at = { x: g.x, z: g.z }; }
  pointUp() { this.press("shoot", false); }
  look(dx: number, dy: number) { const h = this.hand; h.yaw = angDiff(0, h.yaw + dx * 0.0052); h.tilt = clamp(h.tilt + dy * 0.0036, -0.4, 0.75); h.rest = 0; }
  lookHold(on: boolean) { this.hand.held = on; this.hand.rest = 0; }
  zoom(k: number) { this.hand.zoom = clamp(this.hand.zoom * k, 0.6, 1.9); }
  recentre() { this.hand.yaw = this.hand.tilt = 0; this.hand.zoom = 1; }
  setShield(on: boolean) { this.shield = on; }
  celebrate(a: Act) { if (this.S.phase === "goal" && this.S.kickTeam === 1) this.act({ k: "party", a }); }
  foul(up: boolean) { answerFoul(this.S, up); }
  cycleCam() { this.camMode = this.camMode === "close" ? "high" : this.camMode === "high" ? "tv" : "close"; this.recentre(); return this.camMode; }

  // ───────── your feet ─────────
  /** The ball is at your feet and yours to play with (feet.ts). */
  get dribbling() { const S = this.S; return this.playing && S.phase === "play" && S.owner === S.you && !this.charge && this.wait <= 0; }
  /** What a foot did, said the match's way. `f`: the way he faced when it began. */
  private foot(f: number): FeetOut {
    const way = (right: number, up: number) => f + Math.atan2(right, up), tap = (v: number) => { if (v) { this.snd.play("kick-soft", 0.16 + v * 0.05, 1.25); this.onBuzz(0.12 + v * 0.05, 45); } };
    return { touch: (i, x, y, v) => { if (this.act({ k: "touch", a: way(x, y), v, i })) tap(v); }, trick: (k, d, i) => { if (this.act({ k: "trick", m: k, d, i, f })) tap(3); }, take: () => { this.act({ k: "take" }); } };
  }
  /** One quick flick of a finger, the mouse or an arrow key, this way on the picture (right, down). `v`: 1.8 soft .. 4.6 hard. */
  swipe(sx: number, sy: number, v: number): boolean { if (!this.dribbling || !(sx || sy)) return false; const w = this.way(sx, sy); this.flick(Math.atan2(w.y, w.x), v); return true; }
  /** The same, this way on the pitch. */
  flick(a: number, v: number) { if (!this.dribbling) return; this.idle = 0; const t = this.time; if (!this.swipes.busy(t)) this.ahead0 = this.S.men[this.S.you].face; const d = angDiff(this.ahead0, a); this.swipes.flick(t, Math.sin(d), Math.cos(d), v, this.foot(this.ahead0)); }
  trick(k: Trick, dir = Math.random() < 0.5 ? 1 : -1) { if (this.dribbling) this.foot(this.S.men[this.S.you].face).trick(k, dir, dir > 0 ? 0 : 1); }
  /** The two sticks, turned to the way he faces (held still while your thumbs are busy). */
  private feet(dt: number) {
    const q = this.two; if (!q || !this.dribbling) { this.sticks.clear(); return false; } const S = this.S; if (this.sticks.resting) this.ahead0 = S.men[S.you].face; const f = this.ahead0;
    const turn = ([x, y]: [number, number]): [number, number] => { const e = easy(x, y), w = this.way(e[0], e[1]); return [-Math.sin(f) * w.x + Math.cos(f) * w.y, Math.cos(f) * w.x + Math.sin(f) * w.y]; }; this.sticks.step(dt, turn(q.L), turn(q.R), this.foot(f)); return true;
  }

  // ───────── What if? ─────────
  private keep() { if (this.real || this.duel) return; this.snap = cloneState(this.S); this.snapAt = this.time; }
  get canWhatIf() { return !!this.snap && !this.real && !this.rep && !this.cut && this.setup.mode === "match" && this.S.phase !== "end" && this.S.phase !== "break" && this.time - this.snapAt > 1.2 && this.time - this.snapAt < 9 && (this.S.phase !== "play" || this.S.owner >= 0 && this.S.men[this.S.owner].team === 1); }
  whatIf() {
    if (this.real) { this.backToReal(); return; }
    if (this.setup.mode !== "match") { if (this.snap && this.setup.mode !== "daily") { const s = this.snap; this.S = cloneState(s); this.S.r = (this.S.r * 7 + 13) | 0; repath(this.S); this.verdict = null; this.calm = { calm: 0, lost: 0 }; this.since = 0; this.cam.ready = false; this.was = new Float64Array(0); } return; }
    if (!this.canWhatIf) return; this.real = { S: this.S }; this.S = cloneState(this.snap!); this.S.r = (this.S.r * 7 + 13) | 0; this.S.human = true; repath(this.S); this.sandT = 0; this.cam.ready = false; this.charge = null; this.frames = []; this.was = new Float64Array(0); this.wait = 0.5; this.banner("What if?", "It won't change the score", "plain", 1.6);
  }
  private backToReal() { const r = this.real; if (!r) return; this.S = r.S; this.real = null; this.snap = null; this.cam.ready = false; this.frames = []; this.charge = null; this.was = new Float64Array(0); repath(this.S); this.banner("Back to the match", "", "plain", 1.1); }

  // ───────── moments and lessons ─────────
  next() {
    if (!this.verdict) return; this.sitN++;
    if (this.setup.mode !== "practice" && this.sitN >= this.order.length) { this.finish(); return; }
    this.S = this.make(this.order[this.setup.mode === "practice" ? 0 : this.sitN]);
  }
  again() { if (this.setup.mode !== "practice" && this.setup.mode !== "moments") return; if (this.setup.mode === "practice") this.sitN++; this.S = this.make(this.sit!); }
  skipLesson() { if (this.setup.mode !== "lesson") return; if (this.les.n >= LESSONS.length - 1) this.finish(); else this.S = this.teach(this.les.n + 1); }
  private finish() {
    if (this.ended) return; this.ended = true; const S = this.S, g = this.goals.map((q) => ({ text: q.text, done: q.now(S) >= q.n })), won = this.walk || S.score[0] > S.score[1] || S.pens === 0;
    this.onEnd({ S, mode: this.setup.mode, won: this.sitWon, of: this.order.length, rating: rate(S), learnt: learnt(S), goals: g, stars: won ? 1 + g.filter((q) => q.done).length : 0, pts: this.pts, win: won, left: this.walk });
  }
  private lesson(S: State, dt: number) {
    const L1 = this.les, id = LESSONS[L1.n].id, y = S.men[S.you], own = S.owner === S.you; if (L1.done > 0) { L1.done += dt; if (L1.done > 1.7) { if (L1.n >= LESSONS.length - 1) this.finish(); else this.S = this.teach(L1.n + 1); } return; }
    if (L1.again > 0) { L1.again -= dt; if (L1.again <= 0) this.S = this.teach(L1.n); return; }
    const good = (t: string) => { L1.got++; if (L1.got >= L1.need) { L1.done = 0.01; this.banner(t, "", "good", 1.6); this.snd.play("crowd-cheer-small", 0.7); } else { this.say(`${L1.got} of ${L1.need}`, 1.4); if (id === "beat" || id === "shoot") L1.again = 1.8; } };
    if (id === "run") { if (hyp(y.x - L1.spot.x, y.y - L1.spot.y) < 1.9) { good("You can run!"); this.spot(S); } }
    else if (id === "pass") { const n = S.me.passOk; if (n > L1.seen) { L1.seen = n; good("Lovely passing"); } }
    else if (id === "feet") { const k = S.feet.kt; if (k > 0 && k !== L1.seen && own && S.feet.on === 0 && S.t - k > 0.15) { L1.seen = k; good("Lovely feet"); } }
    else if (id === "beat") { if (own && S.me.beaten > 0) good("Past him!"); }
    else if (id === "shoot" || id === "move") { if (S.phase === "goal" && S.kickTeam === 1) good(id === "shoot" ? "What a finish!" : "You're ready"); }
    else if (id === "win") { if (own && S.me.tackles > 0 && L1.got === 0) good("Won it!"); }
    if (L1.done > 0) return; // lost it, or it went out: straight back to the start of this one
    const o = S.owner >= 0 ? S.men[S.owner] : null, gone = S.phase === "end" || S.phase === "dead" || S.phase === "goal" && S.kickTeam === 0 || id !== "win" && !!o && o.team === 1 || S.owner < 0 && !S.pass && speedOf({ vx: S.ball.vx, vy: S.ball.vy } as Man) < 0.4 && hyp(S.ball.x - y.x, S.ball.y - y.y) > 7 || id === "win" && U(0, S.ball.y) < 40;
    L1.lost = gone ? L1.lost + dt : 0; if (L1.lost > 0.9) { this.say("Have another go", 1.6); this.S = this.teach(L1.n); }
  }

  private say(s: string, t = 2.2) { this.note = s; this.noteT = t; }
  private banner(text: string, sub: string, tone: "good" | "bad" | "plain", t = 2.4) { this.big = { text, sub, tone }; this.bigT = t; }

  // ───────── every frame ─────────
  /** Where everything was one step ago, so the picture can be drawn in between. */
  private before(S: State) { const n = S.men.length * 3 + 3; if (this.was.length !== n) this.was = new Float64Array(n); const w = this.was; let i = 0; for (const m of S.men) { w[i++] = m.x; w[i++] = m.y; w[i++] = m.face; } w[i++] = S.ball.x; w[i++] = S.ball.y; w[i] = S.ball.z; }
  private between(S: State, k: number): Seen {
    const w = this.was; let q = this.shown; if (!q || q.men.length !== S.men.length) q = this.shown = { men: S.men.map((m) => ({ ...m })), ball: { ...S.ball }, owner: S.owner };
    for (let i = 0; i < S.men.length; i++) { const m = S.men[i], o = q.men[i]; Object.assign(o, m); if (w.length) { const x = w[i * 3], y = w[i * 3 + 1]; if (Math.abs(m.x - x) + Math.abs(m.y - y) < 1.2) { o.x = lerp(x, m.x, k); o.y = lerp(y, m.y, k); o.face = w[i * 3 + 2] + angDiff(w[i * 3 + 2], m.face) * k; } } }
    Object.assign(q.ball, S.ball); const j = S.men.length * 3; if (w.length && hyp(w[j] - S.ball.x, w[j + 1] - S.ball.y) < 2) { q.ball.x = lerp(w[j], S.ball.x, k); q.ball.y = lerp(w[j + 1], S.ball.y, k); q.ball.z = lerp(w[j + 2], S.ball.z, k); } q.owner = S.owner; q.steps = this.steps(S); const f = this.off; if (f.length) { q.men.forEach((o, i) => { o.x += f[i * 3]; o.y += f[i * 3 + 1]; }); q.ball.x += f[j]; q.ball.y += f[j + 1]; q.ball.z = Math.max(0.11, q.ball.z + f[j + 2]); } return q;
  }
  /** Your feet for the picture, and your friend's. */
  private steps(S: State): Stepping[] { const h = this.two ? this.sticks.show() : null, me: Stepping = { id: S.you, f: S.feet, show: h ? { ...h, a: this.ahead0 + Math.PI / 2 - h.a } : null, wind: this.charge && S.owner === S.you ? clamp(this.charge.t / 0.9, 0.05, 1) : 0 }; return S.pal ? [me, { id: S.pal.you, f: S.pal.feet }] : [me]; }
  // ───────── two people ─────────
  private online(dt: number) {
    const S = this.S, D = this.duel!, net = this.setup.net!; for (let i = 0; i < this.off.length; i++) this.off[i] *= Math.exp(-dt * 9); if (this.turn.x || this.turn.y) this.look(this.turn.x * dt * 420, this.turn.y * dt * 260);
    // the menu is only in front: the match goes on behind it
    const menu = this.paused; this.paused = false; try { this.both(dt, S, D, net); } finally { this.paused = menu; }
  }
  private both(dt: number, S: State, D: Host | Guest, net: NetIn) {
    this.hands(S, dt); D.every = D instanceof Host ? (net.direct() ? 4 : 8) : net.direct() ? 2 : 5; const met = this.heard >= 0, quiet = met ? this.time - this.heard : 0, over = S.phase === "end", guest = D instanceof Guest; this.beat += dt;
    // the friend's screen went quiet: the match waits a while, then it is yours
    const still = !over && (guest ? D.stuck : !met || quiet > 1.2); this.lag = still ? this.lag + dt : 0; if (!over && (net.left() || quiet > 25)) { this.walk = true; this.finish(); return; }
    if (still) { this.acc = 0; if (this.beat > 0.1) { this.beat = 0; D.tell(); } }
    else { this.acc = Math.min(this.acc + dt * (guest ? D.rate : 1), H * 8); while (this.acc >= H) { this.acc -= H; if (guest && D.stuck) break; this.before(S); const ev = D.step(H); S.ev = ev; this.events(S); this.record(S); } }
    this.freeze = 0; if (S.phase === "goal") { this.goalReal += dt; const n = S.score[0] + S.score[1] * 100; if (this.goalReal > 2.3 && S.phaseT < 4 && this.repDone !== n && this.frames.length > 40) { this.repDone = n; this.startReplay(S, S.scorer === S.you); this.rep!.cams = ["net"]; } } else { this.goalReal = 0; if (this.rep) this.skipReplay(); }
    if (over) { this.verT += dt; if (this.beat > 0.1) { this.beat = 0; D.tell(); } if (this.verT > 1.8) this.finish(); } else this.verT = 0;
    if (this.rep) this.playReplay(dt); else this.picture(S, dt, this.acc / H); this.hud(dt);
  }
  /** The real match has arrived: put it in place without anything seeming to jump. */
  private settle(fix: () => void) {
    const S = this.S, n = S.men.length, old = new Float64Array(n * 3 + 3), pos = (a: Float64Array) => { S.men.forEach((m, i) => { a[i * 3] = m.x; a[i * 3 + 1] = m.y; }); a[n * 3] = S.ball.x; a[n * 3 + 1] = S.ball.y; a[n * 3 + 2] = S.ball.z; }; if (this.off.length !== old.length) this.off = new Float64Array(old.length);
    pos(old); fix(); const now = new Float64Array(old.length); pos(now); for (let i = 0; i <= n; i++) { const j = i * 3, big = hyp(old[j] - now[j], old[j + 1] - now[j + 1]) > 4; for (let k = 0; k < 3; k++) { if (i < n && k === 2) continue; const d = old[j + k] - now[j + k]; this.off[j + k] = big ? 0 : this.off[j + k] + d; if (this.was.length > j + k) this.was[j + k] -= d; } }
  }
  private act(d: Do): boolean { const did = doIt(this.S, d); if (did && this.duel instanceof Guest) this.duel.did(d); return did; }
  /** Your thumbs, turned into what your man does. True while you are touching something. */
  private hands(S: State, dt: number): boolean {
    const w = this.way(this.stick.x, this.stick.y), touching = hyp(this.stick.x, this.stick.y) > 0.12 || this.held.pass || this.held.shoot || this.held.skill || this.held.through; this.idle = touching ? 0 : this.idle + dt;
    if (this.tackT > 0) { this.tackT -= 1 / 60; if (mode(S) !== "defend" || S.phase !== "play" || this.act({ k: "tackle" })) this.tackT = 0; }
    const m = mode(S), c = S.ctl; c.mx = w.x; c.my = w.y; c.sprint = this.sprint; /* stand still with it and you put your body in the way */ c.shield = S.owner === S.you && (this.shield || !this.charge && hyp(w.x, w.y) < 0.12 && nearest(S, S.men[S.you]).d < 3); c.press = this.held.pass && m === "defend";
    c.feet = this.feet(dt); if (c.feet) { const still = hyp(...this.two!.L) < 0.25 && hyp(...this.two!.R) < 0.25; c.mx = c.my = 0; if (!still) this.idle = 0; c.shield = still && S.feet.on === 0 && speedOf(S.men[S.you]) < 2.5 && nearest(S, S.men[S.you]).d < 3; } c.idle = this.idle; if (S.practice) c.idle = 0; S.human = true;
    if (this.charge) { const q = this.charge; this.steady(q, dt);
      // aiming with the stick: he keeps running the way he was, and your aim only leans on it
      if (!this.mouse.on && !q.at && S.owner === S.you && S.phase === "play") { const v = this.way(q.h0[0] * 0.8 + this.stick.x * 0.2, q.h0[1] * 0.8 + this.stick.y * 0.2); c.mx = v.x; c.my = v.y; }
      this.charge.t += dt * (this.setup.mode === "lesson" ? 0.75 : 1); if (this.charge.t > 1.05) { this.held.shoot = false; this.fire(); } else if (this.charge.early && m === "defend") this.charge = null; else if (S.queued && !this.duel) { const a = this.aimed().ask; S.queued.dx = a.dx; S.queued.dy = a.dy; } }
    if (this.buf) { if (this.time > this.buf.until || m === "defend") this.buf = null; else if (canHit(S) && (S.owner === S.you || S.owner < 0 && hyp(S.ball.x - S.men[S.you].x, S.ball.y - S.men[S.you].y) < 1.2)) { const t = this.buf.k === "through"; this.buf = null; this.playIt(t); } }
    return touching;
  }
  frame(dtReal: number) {
    const v = this.view; if (!v) return; this.time += dtReal; const P = this.perf; P.frames++; P.sum += dtReal; if (dtReal > 0.034) P.slow++; P.worst = Math.max(P.worst, dtReal);
    if (this.duel) { this.online(dtReal); return; }
    if (this.rep) { this.playReplay(dtReal); this.hud(dtReal); return; }
    let S = this.S; if (this.cut && !this.paused) { this.away(dtReal); this.hud(dtReal); S = this.S; if (this.cut) { this.picture(S, dtReal, 1); return; } }
    if (this.les.card > 0) this.les.card += dtReal; if (this.turn.x || this.turn.y) this.look(this.turn.x * dtReal * 420, this.turn.y * dtReal * 260);
    if (!this.paused) {
      const touching = this.hands(S, dtReal);
      this.freeze = Math.max(0, this.freeze - dtReal); this.wait = Math.max(0, this.wait - dtReal); const scale = this.freeze > 0 ? 0.04 : this.wait > 0 || this.reading ? 0 : S.adv ? 0.3 : 1;
      if (!(this.verdict && this.verT > 1.6)) { this.acc = Math.min(this.acc + dtReal * scale, H * 6); while (this.acc >= H) { this.acc -= H; this.before(S); step(S, H); this.events(S); this.record(S); if (this.S !== S || S.phase === "end") break; } }
      this.after(S, dtReal); if (this.S !== S || this.rep) { this.hud(dtReal); return; }
      if (this.setup.mode === "match" && !this.real) { const o = S.owner >= 0 ? S.men[S.owner] : null, theirs = o ? o.team === 1 : S.lastTeam === 1, deep = o && U(0, S.ball.y) < 26; this.spell = (theirs || deep) && S.phase === "play" && !near(S) ? this.spell + dtReal : 0; const why = this.goalReal > 0 ? null : dull(S, this.spell, touching && hyp(S.ball.x - S.men[S.you].x, S.ball.y - S.men[S.you].y) < 34); if (why) this.cut = { t: 0, why, out: 0 }; }
    }
    this.picture(S, dtReal, this.acc / H); this.hud(dtReal);
  }
  /** Cut away: the match goes on out of sight, a few milliseconds of work a frame, until there is something for you. */
  private away(dt: number) {
    const c = this.cut!, S = this.S; c.out += dt; if (c.out < 0.16) return; const t0 = performance.now(); let why: string | null = null; S.human = false; this.charge = null; this.buf = null;
    while (performance.now() - t0 < 7) { step(S, H); c.t += H; if (S.ev.some((e) => e.k === "goal" || e.k === "half" || e.k === "full" || e.k === "red" || e.k === "penalty")) this.events(S); S.ev.length = 0; why = back(S, c.t); if (why !== null) break; }
    S.human = true; if (why === null || c.out < 0.42) { if (why !== null) c.out = Math.max(c.out, 0.4); return; }
    this.cut = null; this.cutIn = 0.3; this.spell = 0; this.cam.ready = false; this.frames = []; this.was = new Float64Array(0); this.acc = 0; this.idle = 0; S.lungeOk = S.t + 0.8; if (why) this.say(why, 1.6); repath(S);
  }
  private picture(S: State, dt: number, k: number) {
    const v = this.view!, q = this.between(S, k), y = q.men[S.you], sz = v.size(); this.cutIn = Math.max(0, this.cutIn - dt);
    this.tgtT -= dt; if (this.tgtT <= 0) { this.tgtT = 0.12; this.think(S); }
    stepCam(this.cam, { you: y, ball: q.ball, team: 0, yours: S.owner === S.you, charging: !!this.charge, mate: this.tgt ? S.men[this.tgt.id] : null, spot: S.phase === "dead" && S.restart?.taker === S.you && S.restart.kind !== "throw-in" ? S.restart : null }, this.camMode, sz.w / Math.max(1, sz.h), this.paused ? 0 : dt, this.hand);
    const u = Math.max(U(0, S.ball.y), U(1, S.ball.y)), ex = clamp((u - 58) / 42, 0, 1) * (S.phase === "play" ? 1 : 0.4) + (S.lastMinute ? 0.25 : 0) + (S.phase === "goal" && S.kickTeam === 1 ? 1 : 0);
    v.draw(q, this.marks(S, q, ex), this.cam, this.paused || this.wait > 0 && this.time > 0.5 ? 0 : dt * (S.adv ? 0.3 : this.freeze > 0 ? 0.1 : 1)); this.snd.excite(ex);
    if (S.owner === S.you && !this.paused) { let n = 9; for (const m of S.men) if (!m.off && m.team === 1 && speedOf(m) > 4) n = Math.min(n, hyp(m.x - y.x, m.y - y.y)); this.snd.steps(clamp((5.5 - n) / 5, 0, 1)); }
  }
  /** Who a pass would find, and who is free: worked out eight times a second. */
  private think(S: State) {
    this.open.clear(); if (S.phase === "goal" || S.phase === "end") { this.tgt = this.ahead = null; return; } const own = S.owner === S.you || canHit(S) && mode(S) === "ball" || this.coming; if (!own) { this.tgt = this.ahead = null; return; }
    this.tgt = this.find(false, this.tgt?.id); this.ahead = this.find(true, this.ahead?.id); const y = S.men[S.you];
    for (const q of S.men) if (!q.off && q.team === 0 && !q.you && !q.keeper && hyp(q.x - y.x, q.y - y.y) < 42) { const o = passOption(S, y, q); this.open.set(q.id, o ? o.p : 0); }
  }

  private after(S: State, dt: number) {
    if (this.real) { this.sandT += dt; const o = S.owner >= 0 ? S.men[S.owner] : null; if (S.phase === "goal" ? S.phaseT > 2.2 : S.phase !== "play" ? S.phaseT > 0.9 : this.sandT > 9 || o && o.team === 1 && this.sandT > 2.5) this.backToReal(); return; }
    if (S.phase === "goal") { this.goalReal += dt; const mine = S.scorer === S.you || S.assist === S.you; if (this.setup.mode === "match") { if (S.kickTeam === 1 && this.goalReal > (mine ? 4.4 : 2.4) && this.repDone !== S.score[0] + S.score[1] * 100 && this.frames.length > 40) { this.repDone = S.score[0] + S.score[1] * 100; this.startReplay(S, mine); } else if (S.kickTeam === 0 && this.goalReal > 2.6) S.phaseT = Math.max(S.phaseT, 6.6); } } else this.goalReal = 0;
    if (this.setup.mode === "lesson") { if (this.reading) return; this.since += dt; this.lesson(S, dt); return; }
    if (this.setup.mode !== "match") {
      if (this.wait <= 0) this.since += dt; const s = SITS.find((q) => q.id === this.sit)!;
      if (!this.verdict) { const j = judge(S, s, this.since, this.calm, dt); if (j) { const p = points(S, j.won, this.since); this.verdict = { won: j.won, text: j.text, pts: p }; this.pts.push(p); this.ptsAll += p; this.verT = 0; this.sitTries++; this.charge = null; if (j.won) this.sitWon++; } } else this.verT += dt;
    } else if (S.phase === "end" && S.phaseT >= 0) { this.verT += dt; if (this.verT > 1.8) this.finish(); }
  }

  private events(S: State) {
    if (!S.ev.length) return; const y = S.men[S.you], live = !this.cut, near = (m?: number) => { const q = m !== undefined ? S.men[m] : null; return q ? clamp(1 - hyp(q.x - y.x, q.y - y.y) / 45, 0.12, 1) : 0.5; }, nm = (i?: number) => (i === undefined || i < 0 ? "" : S.men[i].you ? "You" : S.men[i].name);
    for (const e of S.ev as Ev[]) {
      const vol = near(e.who) * (live ? 1 : 0.4);
      switch (e.k) {
        case "pass": this.snd.play(e.n && e.n > 22 ? "kick-soft" : "match-pass", vol * 0.9, 0.95 + Math.random() * 0.12); if (e.to === S.you && live && e.s !== "short") this.say(e.s === "cross" ? "Cross coming!" : e.s === "through" ? "Run onto it!" : "To you!", 1.2); break;
        case "clear": this.snd.play("kick-hard", vol * 0.8); break;
        case "shot": this.snd.play(e.s === "header" || e.s === "diving-header" ? "match-header" : "kick-hard", Math.max(0.35, vol), 0.95 + Math.random() * 0.1); if (e.who === S.you) { this.onBuzz(0.45, 90); this.cam.kick = 1; this.cam.shake = 0.35; if ((e.n ?? 0) > 16) this.freeze = 0.045; } break;
        case "goal": { this.onBuzz(e.team === 0 ? 1 : 0.4, e.team === 0 ? 500 : 200); this.snd.play("goal-net", 0.9); const mine = e.team === 0; if (mine) { this.snd.play("crowd-cheer-stadium", 1); this.view?.cheer(1); } else this.snd.play("crowd-groan", 0.9); this.cam.shake = mine ? 1 : 0.3; if (live) this.freeze = 0.06; this.view?.net(e.team === 0 ? 0 : 105, S.ball.x, S.ball.z, hyp(S.ball.vx, S.ball.vy) / 22); if (!this.real) this.banner(mine ? "GOAL!" : "They score", e.s === "own" ? "Own goal" : `${nm(e.who)}${e.to !== undefined && e.to >= 0 ? `, set up by ${e.to === S.you ? "you" : nm(e.to)}` : ""}`, mine ? "good" : "bad", 3.4); else this.banner("It would have gone in!", "Doesn't count", "plain", 2); break; }
        case "save": this.snd.play("keeper-save", 0.8); this.snd.play("crowd-cheer-small", 0.35); if (live && e.s !== "held") { this.view?.cheer(0.4); this.cam.shake = 0.3; } if (live) this.say(e.s === "held" ? "Held by the keeper" : e.s === "punch" ? "Punched away" : "Saved! It's still alive", 1.8); break;
        case "spill": this.snd.play("keeper-save", 0.8); if (live) this.say("He's spilled it!", 1.8); break;
        case "post": this.onBuzz(0.8, 160); this.snd.post(); this.snd.play("crowd-groan", 0.6); this.cam.shake = 0.6; if (live) this.say("Off the frame!", 1.8); break;
        case "block": if (live) this.say(e.who === S.you ? "You blocked it!" : "Blocked!", 1.3); this.snd.play("kick-soft", vol); break;
        case "lunge": if (live) this.snd.play("kick-soft", 0.12, 1.5); break;
        case "wide": if (live) { this.say(e.s === "over" ? "Just over!" : "Inches wide!", 1.8); this.snd.play("crowd-groan", 0.8); this.cam.shake = 0.4; } break;
        case "deflect": if (live) this.say("Deflected!", 1.3); break;
        case "tackle": this.snd.play("kick-soft", vol * 0.7, 0.8); if (e.who === S.you) this.say("Won it!", 1.4); else if (e.to === S.you) this.say(this.setup.nemesis && e.who === S.rival ? `${S.men[S.rival].name.split(" ").pop()} took it off you` : e.s === "read" && this.readTip++ < 2 ? "He read that. Turn, or use a skill" : "He took it off you", e.s === "read" ? 2 : 1.4); if (e.who === S.you || e.to === S.you) { this.onBuzz(0.7, 130); this.cam.shake = 0.55; this.cam.kick = 0.5; if (e.who === S.you) { this.freeze = 0.05; this.snd.play("crowd-cheer-small", 0.4); } } break;
        case "beaten": if (e.who === S.you && live) this.say(this.setup.nemesis && e.to === S.rival ? `Past ${S.men[S.rival].name.split(" ").pop()}!` : e.s === "nutmeg" ? "Through his legs!" : e.s === "drag" ? "Drag back!" : e.s === "cut" ? "Cut inside him!" : e.s === "stepover" ? "Stepover, gone!" : e.s === "elastico" ? "Elastico!" : e.s === "croqueta" ? "La croqueta!" : e.s === "chop" ? "Chopped him!" : e.s === "rainbow" ? "Over his head!" : e.s === "turn" ? "Turned him!" : e.to !== undefined && S.men[e.to].keeper ? "Round the keeper!" : "Past him!", 1.3); if (e.who === S.you && live) { this.cam.kick = 0.6; this.snd.play("crowd-cheer-small", 0.3); } break;
        case "miss-tackle": if (e.to === S.you && live) this.say("Rode it!", 1.1); break;
        case "interception": if (e.who === S.you) this.say("Read it!", 1.2); break;
        case "foul": if (e.s !== "ask") { this.snd.play("whistle-start", 0.5); if (live) this.say("Foul", 1.3); } break;
        case "handball": this.say("Handball!", 1.6); break;
        case "offside": this.snd.play("whistle-start", 0.4); if (live) this.say(e.who === S.you ? "You were offside" : "Offside", 1.7); break;
        case "penalty": this.snd.play("whistle-start", 0.7); this.snd.play("crowd-cheer-small", 0.6); this.banner("Penalty!", e.team === 0 ? "To you" : "To them", e.team === 0 ? "good" : "bad", 2); break;
        case "corner": if (live) this.say(e.team === 0 ? "Corner" : "Their corner", 1.4); break;
        case "yellow": this.say(`Yellow card: ${nm(e.who)}`, 2); break;
        case "red": this.banner("Red card", nm(e.who), e.team === 1 ? "good" : "bad", 2.4); break;
        case "kickoff": this.snd.play("whistle-start", 0.6); break;
        case "half": this.snd.play("whistle-half", 0.7); this.banner("Half time", `${S.score[0]} - ${S.score[1]}`, "plain", 2.6); break;
        case "full": this.snd.play("whistle-full", 0.8); this.banner(S.pens === undefined ? "Full time" : S.pens === 0 ? "You win on penalties!" : "They win on penalties", `${S.score[0]} - ${S.score[1]}`, S.pens === undefined ? "plain" : S.pens === 0 ? "good" : "bad", 3); break;
        case "call": case "point": this.snd.shout(0); break;
        case "dummy": this.say("Dummy!", 1); break;
        case "info": if (e.s === "golden") { this.snd.play("whistle-half", 0.7); this.banner("Extra time", "Next goal wins", "plain", 3); } if (e.s === "advantage" && live) this.say("Advantage", 1.2); if (e.s === "stayed-up") this.say("Stayed on your feet!", 1.5); break;
      }
    }
    S.ev.length = 0;
  }

  // ───────── marks on the picture ─────────
  private marks(S: State, q: Seen, ex: number): Marks {
    const y = q.men[S.you], b = q.ball, on = S.phase !== "goal" && S.phase !== "end" && !this.cut, o = S.owner >= 0 ? S.men[S.owner] : null, own = S.owner === S.you || S.phase === "dead" && canHit(S), mk: Marks = { path: [], pathColor: "#ffffff", rings: [], you: on, rival: -1, excite: ex, trail: !!S.shot || hyp(S.ball.vx, S.ball.vy) > 15 && S.owner < 0 }; if (!on) return mk; if (this.setup.nemesis) { const v = q.men[S.rival]; if (v && !v.off) mk.rings.push({ x: v.x, y: v.y, r: 0.75, color: "#c77dff", a: 0.95 }); }
    if (S.pal) { const v = q.men[S.pal.you]; mk.rings.push({ x: v.x, y: v.y, r: 0.75, color: "#c77dff", a: 0.95 }); } mk.ballMark = S.owner !== S.you && S.phase === "play"; mk.ballColor = !o ? "#ffffff" : o.team === 0 ? "#79b4ff" : "#ff6a55";
    if (S.lunge) mk.lunge = { id: S.lunge.by, k: clamp((S.lunge.at - S.t) / Math.max(0.1, S.lunge.at - S.lunge.t0), 0, 1) };
    if (this.setup.mode === "lesson" && LESSONS[this.les.n].id === "run" && !this.les.done) mk.rings.push({ x: this.les.spot.x, y: this.les.spot.y, r: 1.7, color: "#ffe14a", a: 0.95 });
    if (this.charge && (own || this.coming || S.owner < 0)) {
      const a = this.aimed(), kind: ShotKind = a.ask.kind === "auto" ? (S.restart?.kind === "penalty" ? "penalty" : S.restart ? "free-kick" : "normal") : a.ask.kind, col = a.k > 0.98 ? "#ff7a4a" : a.k > 0.34 && a.k < 0.86 ? GO : "#ffffff"; mk.aim = { x: a.x, z: Math.min(3.4, a.ask.high), y: 0, r: clamp(0.3 + a.d * 0.012, 0.3, 0.8), color: col };
      if (own) { const T = { ...S, ball: { ...b } } as State, f = shotFlight(T, y, { ...a.ask, kind, timing: 0 }), c: Ball = { ...b, vx: f.vx, vy: f.vy, vz: f.vz, spin: f.spin, top: f.top, knuckle: 0, inNet: false }, none: BallHit[] = []; for (let t = 0, i = 0; t < 2 && i < 33; i++) { mk.path.push({ x: c.x, y: c.y, z: c.z }); moveBall(c, 0.036, ground(S), false, none, 0); t += 0.036; if (c.y < 0.05 || c.x < -2 || c.x > 70) break; } mk.pathColor = col; }
    } else if ((own || this.coming) && this.tgt) { const t = this.held.through && this.ahead ? this.ahead : this.tgt, m = q.men[t.id]; mk.lane = { x0: b.x, y0: b.y, x1: own ? m.x : t.x, y1: own ? m.y : t.y, color: t.p > 0.6 ? GO : t.p > 0.35 ? MAYBE : NO }; }
    if (this.open.size) mk.heads = Array.from(this.open).map(([id, p]) => ({ id, color: p > 0.6 ? GO : p > 0.35 ? MAYBE : "#c9d2de", pick: id === this.tgt?.id }));
    // where a high ball comes down
    if (S.owner < 0 && (S.ball.z > 0.9 || S.ball.vz > 1.5) && !S.shot) { for (const p of pathOf(S)) if (p.t > 0.1 && p.z < 1.1) { if (hyp(p.x - y.x, p.y - y.y) < 32) mk.rings.push({ x: p.x, y: p.y, r: 0.6 + p.t * 0.7, color: hyp(p.x - y.x, p.y - y.y) < 1.5 ? GO : "#ffe14a", a: 0.85 }); break; } }
    if (S.call?.space) mk.rings.push({ x: S.call.x, y: S.call.y, r: 0.9, color: "#6fd3ff", a: 0.8 });
    return mk;
  }
  private mates: Hud["mates"] = [];

  // ───────── HERO REPLAY ─────────
  private record(S: State) {
    const l = this.frames[this.frames.length - 1]; if (l && S.t - l.t < 1 / 31 && S.t >= l.t) return; if (l && S.t < l.t) this.frames = [];
    const m: number[] = [], acts: Act[] = []; for (const q of S.men) { const g = q.gk; m.push(q.x, q.y, q.vx, q.vy, q.face, q.actT, q.off ? 1 : 0, q.shield ? 1 : 0, g && g.mode === "dive" ? 1 : 0, g?.side ?? 0, g?.up ?? 0, g?.prog ?? 0, g?.tz ?? 0, g?.t ?? 0); acts.push(q.act); }
    const b = S.ball; this.frames.push({ st: this.steps(S).map((q) => ({ ...q, f: { ...q.f } })), t: S.t, b: [b.x, b.y, b.z, b.vx, b.vy, b.vz], m, acts, owner: S.owner }); if (this.frames.length > 420) this.frames.splice(0, 60);
  }
  private startReplay(S: State, mine: boolean) {
    const end = S.t - S.phaseT, k = this.setup.mode === "match" && !mine ? 1 : 3, cams = mine ? REPLAY_CAMS.slice(0, k) : (["net"] as ReplayCam[]);
    this.rep = { from: Math.max(this.frames[0].t, end - 3.4), to: end + 0.7, t: 0, cams, i: 0, men: S.men.map((m) => ({ ...m, gk: m.gk ? { ...m.gk } : null })), ball: { ...S.ball }, label: "", team: S.kickTeam === 1 ? 0 : 1, who: S.scorer, first: true }; this.rep.t = this.rep.from; this.charge = null;
  }
  skipReplay() { const r = this.rep; if (!r) return; this.rep = null; this.cam.ready = false; if (this.S.phase === "goal" && !this.duel) this.S.phaseT = Math.max(this.S.phaseT, 6.6); }
  private playReplay(dt: number) {
    const r = this.rep!, v = this.view!, F = this.frames; const left = r.to - 0.7 - r.t, slow = left < 1.1 && left > -0.25 ? 0.38 : 0.9; if (!this.paused) r.t += dt * slow;
    if (r.t > r.to) { r.i++; r.t = Math.max(r.from, r.to - 2.6); r.first = true; if (r.i >= r.cams.length) { this.skipReplay(); return; } }
    let i = 0; while (i < F.length - 2 && F[i + 1].t < r.t) i++; const a = F[i], b = F[i + 1] ?? a, k = clamp((r.t - a.t) / Math.max(1e-6, b.t - a.t), 0, 1), N = 14;
    r.men.forEach((m, j) => { const o = j * N, p = a.m, q = b.m, L1 = (n: number) => lerp(p[o + n], q[o + n], k); m.x = L1(0); m.y = L1(1); m.vx = L1(2); m.vy = L1(3); m.face = p[o + 4] + angDiff(p[o + 4], q[o + 4]) * k; m.act = a.acts[j]; m.actT = p[o + 5] + (r.t - a.t); m.off = p[o + 6] > 0; m.shield = p[o + 7] > 0; if (m.gk) { m.gk.mode = p[o + 8] ? "dive" : "set"; m.gk.side = p[o + 9]; m.gk.up = p[o + 10]; m.gk.prog = L1(11); m.gk.tz = p[o + 12]; m.gk.t = p[o + 13]; } });
    const B = r.ball; B.x = lerp(a.b[0], b.b[0], k); B.y = lerp(a.b[1], b.b[1], k); B.z = lerp(a.b[2], b.b[2], k); B.vx = a.b[3]; B.vy = a.b[4]; B.vz = a.b[5];
    const kind = r.cams[Math.min(r.i, r.cams.length - 1)], gk = r.men.find((m) => m.keeper && m.team !== r.team)!, seen: Seen = { men: r.men, ball: B, owner: a.owner, steps: a.st }; replayCam(this.cam, kind, B, r.men[r.who], gk, r.team, dt, r.first); r.first = false; r.label = kind === "net" ? "From the goal" : kind === "side" ? "Pitch side" : kind === "keeper" ? "Behind the keeper" : kind === "boots" ? "Boots" : "TV";
    v.draw(seen, { path: [], pathColor: "#fff", rings: [], you: false, rival: -1 }, this.cam, this.paused ? 0 : dt * slow);
  }

  // ───────── what the screen shows ─────────
  private hud(dt: number) {
    this.hudT += dt; if (!this.paused) { this.noteT -= dt; this.bigT -= dt; } if (this.bigT <= 0) this.big = null; if (this.hudT < 0.05) return; this.hudT = 0;
    const S = this.S, v = this.view!, y = S.men[S.you], sz = v.size(), own = S.owner === S.you, r = S.restart, mine = !!r && r.taker === S.you, c = skillNow(S), m = mode(S), hit = canHit(S), d = hyp(S.ball.x - y.x, S.ball.y - y.y), play = S.phase === "play", coming = this.coming;
    this.mates = []; let ballOff: Hud["ballOff"] = null;
    const edge = (x: number, yy: number, z: number) => { const p = v.screen(x, yy, z); if (!p.off) return null; const cx = sz.w / 2, cy = sz.h / 2, dx = p.x - cx, dy = p.y - cy, k = Math.min((cx - 26) / Math.max(1e-6, Math.abs(dx)), (cy - (dy > 0 ? 26 : 104)) / Math.max(1e-6, Math.abs(dy))); const ex = cx + dx * k, ey = cy + dy * k; /* clear of the buttons */ return { x: ex, y: ex > sz.w - 236 ? Math.min(ey, sz.h - 262) : ey, a: Math.atan2(dy, dx) }; };
    if (!this.cut && !this.rep && play) {
      if (own) for (const q of S.men) { const p = this.open.get(q.id); if (p === undefined) continue; const e = edge(q.x, q.y, 1); if (e && this.mates.length < 5 && !this.mates.some((k) => hyp(k.x - e.x, k.y - e.y) < 40)) this.mates.push({ id: q.id, x: e.x, y: e.y, num: q.num, color: p > 0.6 ? GO : p > 0.35 ? MAYBE : "#c9d2de", pick: q.id === this.tgt?.id }); }
      else { const e = edge(S.ball.x, S.ball.y, S.ball.z); if (e) ballOff = { ...e, d: Math.round(d) }; }
    }
    const min = Math.floor(S.clock / 60), base = S.half === 1 ? 45 : S.golden ? 120 : 90, clock = S.clock > base * 60 ? `${base}+${Math.max(1, Math.ceil((S.clock - base * 60) / 60))}'` : `${min}'`, no: BtnShow = { label: "", on: false, hot: false };
    const btn: Hud["btn"] = m === "ball" ? { pass: { label: "Pass", on: hit && r?.kind !== "penalty", hot: false }, through: { label: "Through", on: hit && r?.kind !== "penalty" && r?.kind !== "corner", hot: (this.ahead?.p ?? 0) > 0.62 }, shoot: { label: r?.kind === "corner" ? "Cross" : "Shoot", on: hit && r?.kind !== "throw-in", hot: openXg(0, S.ball.x, S.ball.y) > 0.07 }, skill: play ? { label: S.lunge ? "Skill now!" : c === "knock" ? "Knock on" : "Skill", on: true, hot: !!S.lunge } : no }
      : m === "defend" && play ? { pass: { label: "Press", on: true, hot: d < 14 && !this.held.pass }, through: no, shoot: { label: "Slide", on: d < 7, hot: d > 2.4 && d < 4.6 }, skill: { label: "Tackle", on: d < 3.1, hot: d < 2.8 } }
      : play ? { pass: { label: coming ? "One touch" : "Call", on: true, hot: false }, through: { label: coming ? "First-time through" : "Call long", on: true, hot: false }, shoot: { label: "First time", on: coming || S.owner < 0 && d < 14 || S.pass?.to === S.you, hot: coming && openXg(0, y.x, y.y) > 0.07 }, skill: { label: c === "dummy" ? "Dummy" : "", on: c === "dummy", hot: false } } : { pass: no, through: no, shoot: m === "attack" && S.phase === "dead" && r?.team === 0 ? { label: "First time", on: true, hot: false } : no, skill: no };
    // a lesson shows only the buttons it is about
    if (this.setup.mode === "lesson") { const keep: Record<string, Btn[]> = { run: [], pass: ["pass"], feet: [], beat: ["skill"], shoot: ["shoot"] }, K = keep[LESSONS[this.les.n].id]; if (K) for (const k of ["pass", "through", "shoot", "skill"] as Btn[]) if (!K.includes(k)) btn[k] = no; }
    const hint = !mine || S.phase !== "dead" || !r!.ready && !r!.quick ? (r && r.kind === "corner" && r.team === 0 ? "Get in the box. Hold Shoot as it comes over." : "") : r!.kind === "kickoff" ? "Your kick-off. Pass it, or run with it." : r!.kind === "penalty" ? "Hold Shoot, push left or right to pick the corner, let go in the green." : r!.kind === "throw-in" ? "Push towards a team-mate and pass." : r!.kind === "corner" ? "Pass it short, or Cross." : r!.direct ? "Hold Shoot to go for goal, or pass." : "Pass it, or take it quickly.";
    const sit = this.sit ? SITS.find((q) => q.id === this.sit)! : null, L2 = this.setup.mode === "lesson" ? LESSONS[this.les.n] : null, foe = own ? nearest(S, y).d : 9;
    this.onHud({
      line: !this.duel || this.lag < 0.25 || S.phase === "end" ? "" : this.heard >= 0 ? "Waiting for the other player" : "Waiting for them to get to the ground",
      score: [...S.score] as [number, number], clock: S.golden ? `ET ${clock}` : clock, phase: S.phase, side: m, sideText: m === "ball" ? "Your ball" : m === "attack" ? "Attacking" : m === "defend" ? "Defending" : "Loose ball", btn, charge: this.charge ? clamp(this.charge.t / 0.95, 0, 1.12) : -1, near: foe < 2.6 ? "tight" : foe > 6 ? "free" : "",
      note: this.noteT > 0 ? this.note : "", big: this.big, cut: this.cut ? this.cut.why : null, whatIf: this.canWhatIf, sandbox: !!this.real, foul: S.adv ? clamp((S.adv.until - S.t) / 0.55, 0, 1) : 0, foulBox: !!S.adv?.box, replay: this.rep?.label ?? "", celebrate: S.phase === "goal" && S.kickTeam === 1 && !this.rep && !this.real && this.setup.mode !== "lesson", duel: this.setup.nemesis ? { name: this.setup.nemesis.split(" ").pop()!, you: S.rivalDuels[0], he: S.rivalDuels[1] } : null, mates: this.mates, ballOff, momentum: S.momentum, energy: y.energy,
      sit: sit ? { name: sit.name, line: this.since < 4 ? sit.line : "", tip: sit.tip, n: this.setup.mode !== "practice" ? this.sitN + 1 : this.sitTries + 1, of: this.setup.mode !== "practice" ? this.order.length : 0, won: this.sitWon, tries: this.sitTries, pts: this.ptsAll } : null, verdict: this.verdict && this.verT > 0.7 ? this.verdict : null,
      hint, goals: this.goals.map((g) => ({ text: g.text, now: Math.min(g.n, g.now(S)), n: g.n })), lesson: L2 ? { n: this.les.n + 1, of: LESSONS.length, name: L2.name, line: L2.line, how: L2.how, short: L2.short, mouse: L2.mouse, card: this.reading, got: this.les.need > 1 ? `${Math.min(this.les.got, this.les.need)} of ${this.les.need}` : "", done: this.les.done > 0 } : null,
    });
  }
  /** Tackle pressed a touch early: he makes it as soon as he can reach. */
  private tackT = 0;
  stop() { this.view?.loop(null); this.snd.stop(); this.view?.dispose(); this.view = null; }
}

function shuffle<A>(a: A[], seed: number) { const o = [...a]; let s = (seed * 9301 + 49297) >>> 0; for (let i = o.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = s % (i + 1); [o[i], o[j]] = [o[j], o[i]]; } return o; }
/** A mark out of ten, the way a paper would. */
export function rate(S: State): number {
  const m = S.me, res = Math.sign(S.score[0] - S.score[1]); return Math.round(clamp(5.6 + m.goals * 0.9 + m.assists * 0.8 + m.keyPasses * 0.14 + m.on * 0.1 + Math.min(0.7, m.beaten * 0.03) + Math.min(0.7, m.tackles * 0.06) + (m.passes > 3 ? (m.passOk / m.passes - 0.7) * 1.2 : 0) - m.lost * 0.07 + res * 0.3, 3, 10) * 10) / 10;
}
/** What the other side worked out about you. */
export function learnt(S: State): string[] {
  const h = S.habits, o: string[] = [], n = h.shotL + h.shotR, d = h.left + h.right;
  if (n >= 3 && Math.abs(h.shotL - h.shotR) >= n * 0.5) o.push(`Their keeper noticed you shoot ${h.shotR > h.shotL ? "right" : "left"}.`);
  if (d >= 3 && Math.abs(h.left - h.right) >= d * 0.5) o.push(`Defenders expected you to go ${h.right > h.left ? "right" : "left"}.`);
  if (h.fake >= 3) o.push("They stopped falling for the fake shot."); if (h.skill >= 5) o.push("They started waiting for your skill move.");
  return o;
}
