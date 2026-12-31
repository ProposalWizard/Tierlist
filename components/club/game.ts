/**
 * THE GAME BEHIND THE SCREEN. Holds the club, its time and its save, reads the fingers, and tells the picture and
 * the menus what to show. It decides nothing about prices or times: every change goes through act() in lib/club/rules.ts.
 */
import { BUILDING_IDS, BUILDINGS, CLUB_KITS, FOOT, MATCH, LAND, PLAYER_IDS, VISIT, type BuildingId, type Coin, type PlayerId } from "../../lib/club/data";
import { gameTime, pack, unpack } from "../../lib/club/clock";
import { lesson, type Lesson } from "../../lib/club/lessons";
import { FOES, openOf, type Ground } from "../../lib/club/foes";
import { footpaths, greenery } from "../../lib/club/dress";
import { drill, goesFor, mine, theirs } from "../../lib/club/pitch/teams";
import { carries, score, type Score, type Who } from "../../lib/club/raid";
import { act, advance, boostAt, captainLevel, captainReady, visitors, buildersOf, byId, clashes, nextTime, openLand, spotFor, squadRoom, stadiumLevel, waiting, wallLevel, whyNotLand, nextLand, whyNotDrill, whyNotPlace, type Action, type Building, type Club, type Happening, type No, type Trip, type Visit, type Won } from "../../lib/club/rules";
import { asset } from "./asset";
import { Away as AwayDay } from "./trip";
import type { Fixture } from "./pitch/day";
import { lookOf } from "./view/set";
import { RAID_MOST as MOST } from "../../lib/club/view-api";
import type { ClubState, ClubView, CreateClubView, Quality, Thing } from "../../lib/club/view-api";
import { Sound } from "./sound";

const KEY = "club-builder:v1";
/** A home match on the screen: seconds in, the score, the chance that is on now (when its ring closes), and what it brought. */
export interface Matchday { foe: number; at: number; mine: number; theirs: number; ring: { n: number; shut: number; from: XY; to: XY } | null; hit: { n: number; good: boolean } | null; won: Won | null }
/** Seconds: when each chance starts, how long its ring takes to close, how near is near enough; when they score; the end. */
export const PLAN = { chance: [4.2, 9.4, 14.6], close: 1.35, slack: 0.17, theirs: [7.4, 12.6], end: 18.6 };
export interface Placing { type: BuildingId; x: number; y: number; of: number | null; ok: boolean; more: number }
export interface Away { ms: number; done: Happening[]; cash: number; talent: number; /** somebody came round */ visit?: Visit }
export interface Shot {
  club: Club; t: number; up: boolean; /** the picture would not load */ broke?: boolean; sel: number | null; sheet: null | "build" | "goals" | "attack" | "club" | "land" | "five"; /** football on the screen: a match at a ground you broke into, or a drill */ pitch: { fix: Fixture; drill: number | null } | null; /** a drill just done: who, how many went well, his work before and after */ drilled: { who: number; good: number; was: number; now: number } | null; match: Matchday | null; /** a kit bag or a new division, just opened */ won: { why: "bag" | "rise"; won: Won } | null; /** an away day: looking round, playing, and what it brought */ trip: { foe: number; phase: "look" | "play" | "in" | "end"; pick: Who; bench: Record<PlayerId, number>; captain: AwayDay["captain"]; where: { x: number; y: number } | null; score: Score; left: number; fast: boolean; got: Trip | null; /** somebody else on your ground, shown again */ watch: Visit | null } | null; /** a star has just lit */ lit: { which: number; n: number } | null; placing: Placing | null;
  toast: { text: string; n: number } | null; away: Away | null; party: { level: number; n: number } | null; muted: boolean; lesson: Lesson | null; wobble: number;
}
export const SAY: Record<No, string> = { money: "Not enough yet", tickets: "Not enough gold tickets", builders: "All your builders are busy", limit: "That is all you can have", stadium: "Needs a bigger stadium", land: "Outside your land", space: "It doesn't fit there", busy: "Not finished yet", empty: "Nothing to collect yet", full: "No room for more", room: "Changing rooms are full", top: "Top level", wants: "Build more first", locked: "Not yet", done: "Already done", what: "Not now" };
const FULL: Record<Coin, string> = { cash: "No room for more cash. Spend it, or grow the ticket office", talent: "No room for more talent. Spend it, or grow the trophy vault" };

/** Is there enough waiting to be worth a bubble? */
export const bubble = (c: Club, b: Building, t: number) => { const w = waiting(c, b, t); return w && w.n > 0 && (b.batch || w.n >= Math.max(10, w.of * 0.05)) ? w : null; };
/** Which buildings carry a sign, and what each sign collects. A full ground gets one for each kind of building, on the fullest of them. */
export function signs(c: Club, t: number, spare?: number | null): Map<number, number[]> {
  const all = c.buildings.flatMap((b) => { const w = b.id !== spare && bubble(c, b, t); return w ? [{ b, n: w.n }] : []; }), out = new Map<number, number[]>();
  if (all.length <= 5) { for (const { b } of all) out.set(b.id, [b.id]); return out; }
  for (const type of BUILDING_IDS) { const kin = all.filter((k) => k.b.type === type); if (!kin.length) continue; const top = kin.reduce((a, k) => (k.n > a.n || (k.n === a.n && k.b.id < a.b.id) ? k : a)); out.set(top.b.id, kin.map((k) => k.b.id)); }
  return out;
}
type XY = { x: number; y: number };
/** Their colours, turned round if they are too close to yours. */
const unlike = (us: [string, string], them: [string, string]): [string, string] => { const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), far = (a: string, b: string) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }; return far(us[0], them[0]) > 130 ? them : far(us[0], them[1]) > 130 ? [them[1], them[0]] : ["#f4f0e2", "#26303c"]; };
const onLand = (v: number, n: number) => Math.min(LAND - n, Math.max(0, Math.round(v)));

export class Game {
  private club: Club; private wall: number; private view: ClubView | null = null; private raf = 0; private last = 0; private look = 0; private saved = 0; private shot: Shot; private listeners = new Set<() => void>(); private n = 0; private beat = 0; private toastOff = 0; private partyOff = 0; private saidLesson = ""; private pictures = new Map<string, Promise<string>>(); private gone = false; private shown = "";
  readonly sound: Sound;
  /** Little signs that ride on buildings: the menus put them here, the frame moves them. */
  readonly tags = new Map<string, HTMLElement>();
  hand: HTMLElement | null = null;
  /** How dark it is: your own ground in the late sun, away days at dusk, home matches at night. */
  private hour(v: number) { this.view?.setDusk(this.night ?? v); }
  private night = ((q) => (q === null ? null : Number(q)))(new URLSearchParams(location.search).get("dusk"));

  constructor(private root: HTMLElement, private canvas: HTMLCanvasElement) {
    let text: string | null = null, muted = false; try { text = localStorage.getItem(KEY); muted = localStorage.getItem(`${KEY}:quiet`) === "1"; } catch { /* no storage: play without it */ }
    const now = Date.now(); let s = unpack(text, now, Math.floor(Math.random() * 1e9)); if (s.broken) try { localStorage.setItem(`${KEY}:broken`, text!); } catch { /* full */ }
    // A club this game could not open once (a page left open from before an update) is kept, and comes back as soon as it can be opened.
    try { const kept = localStorage.getItem(`${KEY}:broken`); if (kept && !s.broken) { const old = unpack(kept, now, 1); if (!old.broken) { localStorage.removeItem(`${KEY}:broken`); if (old.club.buildings.length > s.club.buildings.length) s = old; } } } catch { /* fine */ }
    this.club = s.club; this.wall = s.wall; this.sound = new Sound(muted);
    this.shot = { club: s.club, t: s.club.t, up: false, sel: null, sheet: null, placing: null, toast: null, away: null, party: null, muted, match: null, won: null, pitch: null, drilled: null, trip: null, lit: null, lesson: null, wobble: 0 };
    if (!s.fresh) this.comeBack();
  }
  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  get = () => this.shot;
  private tell(p: Partial<Shot> = {}) { if (this.gone) return; const s = { ...this.shot, club: this.club, t: this.now(), ...p }; s.lesson = s.up && !s.away && !s.match && !s.pitch ? lesson(this.club) : null; this.shot = s; this.listeners.forEach((f) => f()); }
  now() { return gameTime(this.club.t, this.wall, Date.now()); }

  async start(make: CreateClubView) {
    if (this.gone) return; const v = (this.view = make(this.canvas, { manual: true, quality: this.quality })); v.resize(); this.hour(0.08); this.show(); const mid = this.middle(); v.camera.set({ ...mid, zoom: this.rest() - 0.12 }); await v.ready; if (this.gone) return;
    this.last = performance.now(); this.raf = requestAnimationFrame(this.frame); this.tell({ up: true }); v.camera.set({ ...mid, zoom: this.rest() }, 900); this.unfinished();
  }
  broke() { if (!this.gone && !this.shot.up) this.tell({ broke: true }); }
  /** Phones start in the middle. Two and a half slow seconds and the picture steps down one. */
  private boxes = new URLSearchParams(location.search).has("boxes"); private quality: Quality = new URLSearchParams(location.search).has("low") ? "low" : typeof matchMedia !== "undefined" && matchMedia("(pointer: coarse)").matches ? "mid" : "high"; private pace = 16; private slow = 0;
  private govern(dt: number) { if (document.hidden || dt > 0.25) return; this.pace += (dt * 1000 - this.pace) * 0.05; this.slow = this.pace > 25 ? this.slow + dt : 0; if (this.slow > 2.5 && this.quality !== "low") { this.quality = this.quality === "high" ? "mid" : "low"; this.view?.setQuality(this.quality); this.slow = 0; this.pace = 16; } }
  /** Where the eye rests at home: a small club is seen whole, a big one from close enough to enjoy it. */
  private rest() { return this.club.land < 2 ? -0.12 : 0.1; }
  private middle(): XY { const { from, to } = openLand(this.club), k = 0.55; return { x: from + (to - from) * k, y: from + (to - from) * k }; }

  /* ---------- time ---------- */
  private frame = (n: number) => {
    this.raf = requestAnimationFrame(this.frame); const dt = Math.min(0.1, Math.max(0, (n - this.last) / 1000)); this.govern((n - this.last) / 1000); this.last = n;
    if (Date.now() < this.wall) this.wall = Date.now(); // the phone's clock went back: carry on from here
    const t = this.now(); if (!this.day && t >= nextTime(this.club)) { const r = advance(this.club, t); this.set(r.club); this.show(); for (const h of r.happened) this.happen(h); this.tell(); }
    if (n - this.look > 250) { this.look = n; this.tell(); if (!this.day && ++this.beat % 4 === 0) this.show(); } if (n - this.saved > 8000) this.save();
    if (this.shot.pitch) return; // the football has the screen: nothing behind it is drawn
    this.edge(dt); if (this.day) this.play(dt); if (this.shot.match) this.matchday(dt); this.view?.step(dt); this.ride();
  };
  /** The club has moved on. Its time and the phone's are read together, so the two never drift. */
  private set(c: Club) { const t = this.now(); this.club = c.t < t && nextTime(c) > t ? { ...c, t } : c; this.wall = Date.now(); }
  private happen(h: Happening) {
    if (h.what === "rested") return;
    const id = String(h.id);
    if (h.what === "built") {
      this.view?.celebrate(id); buzz(12);
      if (h.type === "stadium") { this.sound.play("crowd", 0.5); this.sound.play("up", 0.4); const s = byId(this.club, h.id)!; this.view?.camera.set({ x: s.x + 8, y: s.y + 8, zoom: 0.1 }, 1100); this.pick(null); this.tell({ party: { level: h.level, n: ++this.n }, sheet: null }); clearTimeout(this.partyOff); this.partyOff = window.setTimeout(() => this.tell({ party: null }), 5200); }
      else this.sound.play(h.level === 1 ? "cheer" : "done", 0.35);
    } else if (h.what === "cleared") { this.sound.play("done", 0.4); if (this.shot.sel === h.id) this.pick(null); }
    else if (h.what === "trained") this.sound.play("thump", 0.4);
  }
  /** Back from being away: run everything that finished, and say so if it was more than a moment. */
  private comeBack() {
    const was = this.club.t, r = advance(this.club, this.now()); this.set(r.club); const c = this.club, ms = c.t - was, sum = (coin: Coin) => c.buildings.reduce((n, b) => { const w = waiting(c, b, c.t); return w?.coin === coin ? n + w.n : n; }, 0);
    const came = ms > VISIT.gone * 1000 ? act(this.club, { do: "knock" }, this.now()) : null, visit = (came?.ok && came.visit) || undefined; if (visit) { this.set(came!.club); this.store(); }
    const done = r.happened.filter((h) => h.what !== "grew" && h.what !== "rested"), cash = sum("cash"), talent = sum("talent"), long = ms > 180e3 && (done.length > 0 || cash + talent > 50 || !!visit);
    if (long) { this.drop(); this.pick(null); } this.show(); if (!long) { for (const h of r.happened) this.happen(h); this.tell(); return; }
    this.grown = done.find((h) => h.what === "built" && h.type === "stadium") ?? null; this.tell({ away: { ms, done, cash, talent, visit }, sheet: null });
  }
  hidden(h: boolean) { this.sound.hush(h); if (h) this.save(); else if (this.day) this.last = performance.now(); else if (this.shot.up) { this.last = performance.now(); this.comeBack(); } }
  save() { this.saved = performance.now(); if (this.gone) return; if (this.day) { this.remember(); return; } this.store(); }
  private store() { this.set(this.club); try { localStorage.setItem(KEY, pack(this.club, this.wall)); } catch { /* no room: the game goes on */ } }
  /** The same club, open in another tab, saved: take that one, never write over it with this. */
  other(e: StorageEvent) { if (e.key !== KEY || !e.newValue || this.day) return; const s = unpack(e.newValue, Date.now(), 1); if (s.broken) return; this.club = s.club; this.wall = s.wall; this.drop(); this.pick(null); this.show(); this.tell(); }

  /* ---------- away days ---------- */
  private day: AwayDay | null = null; private home: { x: number; y: number; zoom: number } | null = null; private pour: XY | null = null; private poured = 0; private curtain = 0;
  /** Off to somebody else's ground. Your own club stops on the screen, not in its time: it catches up when you are back. */
  visit(foe: number) {
    if (!PLAYER_IDS.some((p) => this.club.players[p] > 0) && !captainReady(this.club, this.now())) { this.no(this.club.resting.length ? "They are all resting" : "Sign some players first"); return; }
    this.sound.play("tap", 0.5); this.pick(null); this.drop(); this.home = this.view!.camera.get(); this.save(); this.go(foe, FOES[foe].ground, this.club.players, null);
  }
  /** Shows somebody's visit to your ground again, from what was written down at the time. */
  watch(v: Visit) { if (this.day) return; this.sound.play("tap", 0.5); this.pick(null); this.drop(); this.home = this.view!.camera.get(); this.save(); this.tell({ away: null, sheet: null }); this.go(v.foe, v.ground, v.squad, v); this.day!.start(); this.trip("play"); }
  private seen: Visit | null = null;
  private go(foe: number, ground: Ground, squad: Record<PlayerId, number>, seen: Visit | null) {
    this.seen = seen; const bigger = ground.buildings, take = new Map<number, Coin | "both" | null>(bigger.map((b) => [b.id, b.type === "stadium" ? "both" : carries(b, "cash") ? "cash" : carries(b, "talent") ? "talent" : null]));
    this.day = new AwayDay(foe, ground, squad, seen ? FOES[foe].kit : this.kit, MOST, (n) => {
      if (n.what === "rally") { this.sound.play("crowd", 0.6); this.sound.play("up", 0.5, 0.8); buzz(40); } else if (n.what === "kick") this.sound.play("thump", 0.2, 1 + Math.random() * 0.25); else if (n.what === "shot") this.sound.play("thump", 0.34, 0.55);
      else if (n.what === "thump") { this.view?.hit(String(n.id)); this.sound.play("thump", 0.42, 0.7 + Math.random() * 0.15); this.spill(n.id, take.get(n.id) ?? null, 420); }
      else if (n.what === "shut" && this.day!.ground.buildings.find((b) => b.id === n.id)?.type === "wall") { this.sound.play("thump", 0.6, 0.55); buzz(8); }
      else if (n.what === "shut") this.shutDown(n.id, take.get(n.id) ?? null);
    }, (s, had) => { this.sound.play("up", 0.55); this.sound.play("cheer", 0.4); buzz(35); this.tell({ lit: { which: ([s.half, s.stadium, s.all] as const).findIndex((w, i) => w && !this.wonBefore[i]), n: ++this.n } }); this.wonBefore = [s.half, s.stadium, s.all]; void had; }, seen && [...seen.log], seen?.end, seen || !captainReady(this.club, this.now()) ? 0 : captainLevel(this.club)); this.hour(seen ? 0.08 : 0.16);
    this.wonBefore = [false, false, false]; this.mine = 0; this.thick = null; this.show(); const [x0, y0, x1, y1] = this.day.f.edge, v = this.view!; v.raid(this.day.picture()); v.camera.set({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, zoom: 0.06 }); v.camera.set({ x: x1 - (x1 - x0) * 0.3, y: y1 - (y1 - y0) * 0.3, zoom: 0.3 }, 1500); if (seen) { const [, , sx, sy] = seen.log[0], x = sx / 10, y = sy / 10, all = seen.ground.buildings.filter((b) => b.type !== "wall").map((b) => { const [w, h] = FOOT[b.type]; return { x: b.x + w / 2, y: b.y + h / 2 }; }), near = all.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a)), mid = { x: all.reduce((n, b) => n + b.x, 0) / all.length, y: all.reduce((n, b) => n + b.y, 0) / all.length }; this.thick = mid; v.camera.set({ x: near.x + (mid.x - near.x) * 0.45, y: near.y + (mid.y - near.y) * 0.45, zoom: 0.32 }, 1500); this.mine = performance.now(); } if (!seen) this.trip("look");
  }
  private wonBefore = [false, false, false]; /** when a finger last moved the camera or sent someone on: it is yours for a while after */ private mine = 0; private spilled = new Map<number, number>();
  /** Coins fly out of a building to what you are taking home. */
  private spill(id: number, what: Coin | "both" | null, every: number) { if (!what || !this.view) return; const now = performance.now(); if (now - (this.spilled.get(id) ?? 0) < every) return; this.spilled.set(id, now); const o = this.canvas.getBoundingClientRect(); for (const c of what === "both" ? (["cash", "talent"] as Coin[]) : [what]) { const r = this.root.querySelector(`[data-take="${c}"]`)?.getBoundingClientRect(); this.view.collect(String(id), c, r && { x: r.left - o.left + 14, y: r.top - o.top + r.height / 2 }); } }
  private shutDown(id: number, what: Coin | "both" | null) {
    const d = this.day!, big = d.ground.buildings.find((b) => b.id === id)!.type === "stadium"; d.slow = big ? 0.7 : 0.28; this.sound.play("thump", 0.8, 0.45); this.sound.play(big ? "crowd" : "cheer", big ? 0.6 : 0.42); buzz(big ? 60 : 22);
    this.spilled.delete(id); this.spill(id, what, 0); const p = this.view!.project(...this.centre(id), this.view!.top(String(id))), el = document.createElement("i"); el.className = "cb-shut"; if (big) el.dataset.big = ""; el.textContent = big ? "Stadium shut" : "Shut"; const W = this.canvas.clientWidth; el.style.left = `${Math.min(W - (big ? 130 : 50), Math.max(big ? 130 : 50, p.x))}px`; el.style.top = `${Math.max(150, p.y)}px`; this.root.append(el); setTimeout(() => el.remove(), big ? 1500 : 1000);
    this.canvas.animate?.(matchMedia("(prefers-reduced-motion: reduce)").matches ? [] : [0, 1, -0.8, 0.55, -0.3, 0].map((k) => ({ transform: `translate(${k * (big ? 9 : 4)}px, ${-k * (big ? 7 : 3)}px)` })), { duration: big ? 420 : 240 });
  }
  private centre(id: number): [number, number] { const b = this.day!.ground.buildings.find((k) => k.id === id)!, [w, h] = FOOT[b.type]; return [b.x + w / 2, b.y + h / 2]; }
  /** Left alone, the camera drifts to where the action is, and to the stadium at full time. */
  /** Watching a visit: the thick of your own ground, which the camera leans to so that no half of the picture is grass. */
  private thick: XY | null = null;
  private follow(dt: number) {
    const d = this.day!, v = this.view!, now = performance.now(); if (this.shot.trip?.phase !== "play" || this.touches.size || now - this.mine < 2600) return; let m = d.middle(); if (!m) return; if (this.thick) { const far = Math.hypot(this.thick.x - m.x, this.thick.y - m.y) || 1, k = Math.min(4.5, far * 0.5) / far; m = { x: m.x + (this.thick.x - m.x) * k, y: m.y + (this.thick.y - m.y) * k }; } const at = v.camera.get(), k = 1 - Math.exp(-dt * 0.9); if (Math.hypot(m.x - at.x, m.y - at.y) < 1.2 && Math.abs(at.zoom - 0.36) < 0.03) return; v.camera.set({ x: at.x + (m.x - at.x) * k, y: at.y + (m.y - at.y) * k, zoom: at.zoom + (0.36 - at.zoom) * k * 0.6 });
  }
  private trip(phase: "look" | "play" | "in" | "end", got: Trip | null = null) { const d = this.day!; this.tell({ sheet: null, party: null, trip: { foe: d.foe, phase, pick: d.pick, bench: { ...d.f.bench }, captain: d.captain, where: null, score: score(d.f), left: Math.max(0, (1800 - d.f.step) / 10), fast: d.fast, got, watch: this.seen } }); }
  private play(dt: number) {
    const d = this.day!; if (this.pour && performance.now() - this.poured > 140) { this.poured = performance.now(); this.sendOn(this.pour); }
    const was = Math.floor(d.f.step / 2); d.go(dt); this.view!.raid(d.picture()); this.follow(dt); if (this.shot.trip?.phase === "play" && Math.floor(d.f.step / 2) !== was) this.trip("play");
    if (d.f.over && !this.curtain && this.shot.trip?.phase === "play") this.curtain = window.setTimeout(() => this.whistle(), d.f.step ? 1300 : 0);
  }
  choose(p: Who) { const d = this.day; if (!d) return; if (p === "captain" ? !d.f.capBench : !d.f.bench[p]) { this.no("None left"); return; } d.pick = p; this.sound.play("tap", 0.4); this.trip(d.started ? "play" : "look"); }
  /** Press the captain. */
  rally() { const d = this.day; if (!d || !d.rally()) return; const at = d.where(), p = at && this.view!.project(at.x, at.y, 3); if (p) { const el = document.createElement("i"); el.className = "cb-shut cb-roar"; el.textContent = "Come on!"; el.style.left = `${Math.min(this.canvas.clientWidth - 90, Math.max(90, p.x))}px`; el.style.top = `${Math.max(170, p.y)}px`; this.root.append(el); setTimeout(() => el.remove(), 1200); } this.trip("play"); }
  hurry() { const d = this.day; if (!d) return; d.fast = !d.fast; this.trip(d.started ? "play" : "look"); }
  private sendOn(p: XY) {
    if (this.seen) { this.pour = null; return; }
    const d = this.day!, h = this.view!.pick(p.x, p.y), why = d.send(h.fx, h.fy); if (why) { this.pour = null; if (why !== "over" && why !== "none") this.no(why === "line" ? "Outside the white line" : "That is enough men"); return; }
    this.mine = performance.now(); this.sound.play("tap", 0.35, 1.2); buzz(6); this.trip("play");
  }
  /** Full time, or you have called them back. The club plays the log for itself and keeps what that says. */
  whistle() {
    if (this.seen && this.day) { this.day.f.over = true; clearTimeout(this.curtain); this.curtain = 0; if (this.shot.trip?.phase !== "end") { this.trip("end"); const st = this.day.ground.buildings.find((b) => b.type === "stadium")!; this.view!.camera.set({ x: st.x + 9, y: st.y + 9, zoom: 0.2 }, 1400); if (!this.seen.stars) { this.sound.play("cheer", 0.6); this.view!.celebrate(String(st.id)); } } return; }
    const d = this.day; clearTimeout(this.curtain); this.curtain = 0; if (!d || this.shot.trip?.phase === "end") return; if (!d.started) { this.back(); return; }
    d.f.over = true; this.pour = null; if (score(d.f).stadium && this.shot.trip?.phase !== "in") { this.trip("in"); this.sound.play("crowd", 0.6); const st = d.ground.buildings.find((b) => b.type === "stadium")!; this.view!.camera.set({ x: st.x + 7, y: st.y + 7, zoom: 0.34 }, 1200); this.view!.celebrate(String(st.id)); return; }
    this.full();
  }
  /** Your five against theirs, on their pitch. */
  playThem() {
    const d = this.day; if (!d || this.shot.trip?.phase !== "in") return; const f = FOES[d.foe], kit = this.kit;
    this.sound.play("tap", 0.5); this.tell({ pitch: { drill: null, fix: { us: mine(this.club.five), them: theirs(d.foe, FOES.length), kits: [kit, unlike(kit, f.kit)], names: [this.club.name, f.name], goes: goesFor(score(d.f).all), seed: (Date.now() & 0xffff) + 1, muted: this.shot.muted } } });
  }
  /** The football is over (or you walked off). */
  played(goals: [number, number], good: number) {
    const p = this.shot.pitch; if (!p) return; this.last = performance.now();
    if (p.drill === null) { this.tell({ pitch: null }); this.full(goals); return; }
    const who = p.drill, was = this.club.five[who], r = act(this.club, { do: "drill", who, good }, this.now()); if (!r.ok) { this.tell({ pitch: null }); this.no(SAY[r.why]); return; }
    this.set(r.club); this.store(); this.sound.play("up", 0.5); buzz(20); this.tell({ pitch: null, drilled: { who, good, was, now: this.club.five[who] } });
  }
  leave() { const p = this.shot.pitch; if (!p) return; this.last = performance.now(); this.tell({ pitch: null }); if (p.drill === null) this.full(); }
  /** One of your five to the training pitch. */
  drill(who: number) {
    const why = whyNotDrill(this.club, who); if (why) { this.no(why === "locked" ? "Build a training pitch first" : why === "top" ? "Needs a bigger training pitch" : "Not enough talent"); return; }
    const d = drill(who, this.club.five), kit = this.kit; this.sound.play("tap", 0.5); this.tell({ drilled: null, pitch: { drill: who, fix: { us: d.us, them: d.them, kits: [kit, unlike(kit, ["#f4f0e2", "#26303c"])], names: [this.club.name, ""], goes: Array(3).fill(d.good === "goal"), seed: (Date.now() & 0xffff) + 1, drill: d, muted: this.shot.muted } } });
  }
  /** The day is done: the club plays the log for itself, and keeps what that and the match say. */
  private full(match?: [number, number]) {
    const d = this.day!, r = act(this.club, { do: "raid", foe: d.foe, log: d.f.log, end: d.f.step, ...(match ? { match } : {}) }, this.now()); this.set(r.club); this.store(); try { localStorage.removeItem(`${KEY}:trip`); } catch { /* fine */ }
    if (!r.ok) { this.back(); this.no(SAY[r.why]); return; } this.trip("end", r.trip!); const st = d.f.ground.buildings.find((b) => b.type === "stadium")!, wins = [r.trip!.score.half, r.trip!.score.stadium, !!match && match[0] > match[1]]; if (!r.trip!.score.stars) this.sound.play("thump", 0.5);
    this.view!.camera.set({ x: st.x + 9, y: st.y + 9, zoom: 0.2 }, 1600); wins.forEach((w, i) => { if (w) this.landing.push(window.setTimeout(() => { this.sound.play("thump", 0.7, 0.6); this.sound.play(i === 2 ? "crowd" : "cheer", 0.35 + i * 0.12); this.sound.play("up", 0.35, 1 + i * 0.12); buzz(30); this.view?.celebrate(String(st.id)); }, 620 + i * 620)); });
  }
  private landing: number[] = [];
  back() { this.landing.forEach((k) => clearTimeout(k)); this.landing = []; const v = this.view!; this.day = null; this.seen = null; clearTimeout(this.curtain); this.curtain = 0; this.pour = null; v.raid(null); this.hour(0.08); this.shown = ""; this.saidLesson = ""; this.tell({ trip: null, lit: null }); this.comeBack(); if (this.home) v.camera.set(this.home); this.save(); }
  /** The page may be closed half way: what has been done so far is kept, so walking out never saves your men. */
  private remember() { const d = this.day!; if (this.seen || !d.started || this.shot.trip?.phase === "end") return; try { localStorage.setItem(`${KEY}:trip`, JSON.stringify({ foe: d.foe, log: d.f.log, end: d.f.step })); } catch { /* fine */ } }
  private unfinished() { let k: { foe: number; log: never; end: number } | null = null; try { k = JSON.parse(localStorage.getItem(`${KEY}:trip`) ?? "null"); localStorage.removeItem(`${KEY}:trip`); } catch { /* fine */ } if (!k) return; const r = act(this.club, { do: "raid", foe: k.foe, log: k.log, end: k.end }, this.now()); this.set(r.club); this.save(); if (r.ok) this.toast(`Back from ${FOES[k.foe].name}: ${r.trip!.score.stars} ${r.trip!.score.stars === 1 ? "star" : "stars"}`); }

  /* ---------- your club, home matches ---------- */
  get kit() { return CLUB_KITS[this.club.kit] ?? CLUB_KITS[0]; }
  name(name: string) { this.do({ do: "name", name }); }
  wear(kit: number) { if (this.do({ do: "kit", kit })) this.sound.play("tap", 0.5); }
  promote() { const r = act(this.club, { do: "captain" }, this.now()); if (!r.ok) { this.no(r.why === "stadium" ? "Needs a bigger stadium" : SAY[r.why]); return; } this.set(r.club); this.sound.play("up", 0.5); buzz(20); this.save(); this.tell(); }
  open(why: "bag" | "rise") { const r = act(this.club, { do: why }, this.now()); if (!r.ok || !r.won) return; this.set(r.club); this.sound.play("up", 0.6); this.sound.play("cheer", 0.4); buzz(30); this.save(); this.tell({ won: { why, won: r.won } }); }
  /** Shut what was won. */
  take() { this.sound.play("tap", 0.4); this.tell({ won: null }); }
  /** Fill the changing room with the men who go best together, as far as the talent goes. */
  fill() {
    const pitch = this.club.buildings.find((b) => b.type === "training" && b.level > 0); if (!pitch) { this.no("Build a training pitch first"); return; } const want: [PlayerId, number][] = [["centrehalf", 0.12], ["winger", 0.4], ["sunday", 9]]; let signed = 0, why: No = "room";
    for (const [p, share] of want) for (let i = 0; i < 80; i++) { const have = this.club.players[p] + this.club.resting.filter((r) => r.player === p).reduce((n, r) => n + r.n, 0) + (byId(this.club, pitch.id)!.queue ?? []).filter((q) => q.player === p).length; if (have >= Math.max(1, Math.round(squadRoom(this.club) * share))) break; const r = act(this.club, { do: "train", id: pitch.id, player: p }, this.now()); if (!r.ok) { why = r.why; break; } this.set(r.club); signed++; }
    if (!signed) { this.no(why === "money" ? "Not enough talent" : SAY[why]); return; } this.sound.play("cheer", 0.3); buzz(12); this.toast(`${signed} signed`); this.save();
  }
  /** Kick-off at your place: night falls, the lights come on, and three chances fall to you. */
  kickOff() {
    if (this.day || this.shot.match) return; const s = this.club.buildings.find((b) => b.type === "stadium")!, v = visitors(this.club); this.sound.play("tap", 0.5); this.pick(null); this.drop(); this.home = this.view!.camera.get(); this.hour(1); const small = stadiumLevel(this.club) < 5; this.view!.camera.set({ x: s.x + 8.6, y: s.y + 8.6, zoom: small ? 0.44 : 0.36 }, 1500); this.sound.play("crowd", 0.45);
    this.tell({ sheet: null, match: { foe: v.foe, at: 0, mine: 0, theirs: 0, ring: null, hit: null, won: null } }); this.show();
  }
  private matchday(dt: number) {
    const m = this.shot.match!; if (m.won) return; const was = m.at, at = was + dt, past = (k: number) => was < k && at >= k, next: Matchday = { ...m, at }; let loud = Math.floor(was) !== Math.floor(at);
    const i = PLAN.chance.findIndex(past); if (i >= 0) { const s = this.club.buildings.find((b) => b.type === "stadium")!, side = [-1.1, 0.9, 0.1][i], back = [1.5, 2.1, 1.7][i]; next.ring = { n: i, shut: at + PLAN.close, from: { x: s.x + 8 + 3.4 - back, y: s.y + 8 + side }, to: { x: s.x + 8 + 3.65, y: s.y + 8 - side * 0.45 } }; next.hit = null; loud = true; this.sound.play("tap", 0.3, 0.8); }
    if (m.ring && at > m.ring.shut + PLAN.slack + 0.06) { this.shoot(9); return; } const total = visitors(this.club).goals; PLAN.theirs.forEach((k, j) => { if (past(k) && total > j) { next.theirs++; loud = true; this.sound.play("thump", 0.7, 0.6); } });
    if (at >= PLAN.end) { const r = act(this.club, { do: "match", goals: m.mine }, this.now()); if (!r.ok || !r.won) { this.home1(); return; } this.set(r.club); this.store(); next.won = r.won; next.ring = null; this.sound.play(m.mine > next.theirs ? "crowd" : "cheer", 0.6); loud = true; if (m.mine > next.theirs) this.view!.celebrate(String(this.club.buildings.find((b) => b.type === "stadium")!.id)); }
    this.shot = { ...this.shot, match: next }; if (loud) this.tell();
  }
  /** A tap in a home match: how far off the moment, in seconds. */
  strike() { const m = this.shot.match; if (m?.ring) this.shoot(Math.abs(m.at - m.ring.shut)); }
  private shoot(off: number) {
    const m = this.shot.match!, ring = m.ring!, good = off <= PLAN.slack; if (off < 9) this.sound.play("thump", 0.7, 1.1); const a = this.view!.project(ring.from.x, ring.from.y, 0.4), way = good ? 0 : (ring.n % 2 ? 1 : -1) * 1.5, b = this.view!.project(ring.to.x + (good ? 0.12 : 0.5), ring.to.y + way, good ? 1.1 : 1.6);
    if (off < 9) { const el = document.createElement("i"); el.className = "cb-ball"; this.root.append(el); el.animate([{ transform: `translate(${a.x}px,${a.y}px) scale(1)` }, { transform: `translate(${(a.x + b.x) / 2}px,${(a.y + b.y) / 2 - 26}px) scale(1.25)`, offset: 0.5 }, { transform: `translate(${b.x}px,${b.y}px) scale(.8)` }], { duration: 380, easing: "ease-out", fill: "forwards" }); setTimeout(() => el.remove(), 900); }
    this.tell({ match: { ...m, ring: null, mine: m.mine + (good ? 1 : 0), hit: { n: ++this.n, good } } }); if (good) setTimeout(() => { if (this.gone || !this.shot.match) return; this.sound.play("crowd", 0.75); this.sound.play("up", 0.4); buzz(45); this.view!.celebrate(String(this.club.buildings.find((k) => k.type === "stadium")!.id)); this.canvas.animate?.(matchMedia("(prefers-reduced-motion: reduce)").matches ? [] : [0, 1, -0.8, 0.5, 0].map((k) => ({ transform: `translate(${k * 6}px, ${k * 4}px)` })), { duration: 320 }); }, 340);
  }
  /** Away from the match, back to the ground as it was. */
  home1() { this.tell({ match: null }); this.hour(0.08); if (this.home) this.view!.camera.set(this.home, 700); this.show(); this.save(); }

  /* ---------- doing ---------- */
  private do(a: Action): boolean {
    const r = act(this.club, a, this.now()); this.set(r.club); for (const h of r.happened) this.happen(h); this.show();
    if (!r.ok) { this.no(r.why === "full" && "id" in a ? FULL[waiting(this.club, byId(this.club, a.id)!, this.club.t)!.coin] : SAY[r.why]); return false; }
    if (a.do === "collect") { const el = this.root.querySelector(`[data-count="${r.coin}"]`)?.getBoundingClientRect(), o = this.canvas.getBoundingClientRect(); this.view?.collect(String(a.id), r.coin!, el && { x: el.left - o.left + 14, y: el.top - o.top + el.height / 2 }); this.pop(a.id, `+${r.got!.toLocaleString("en-GB")}`, r.coin!); this.sound.play("coin", 0.45, r.coin === "cash" ? 1 : 1.2); buzz(8); }
    this.save(); this.tell(); return true;
  }
  /** Say why not, with a shake and a dull knock. */
  no(text: string) { this.toast(text); this.sound.play("thump", 0.3, 0.8); this.tell({ wobble: ++this.n }); }
  collect(id: number) { return this.do({ do: "collect", id }); }
  /** A sign was tapped: its building first, then the rest of its kind close behind. */
  gather(id: number) { const kin = (signs(this.club, this.now(), this.shot.sel).get(id) ?? [id]).filter((k) => k !== id), ok = this.collect(id); if (ok) kin.forEach((k, i) => setTimeout(() => { const b = byId(this.club, k); if (!this.gone && !this.day && b && bubble(this.club, b, this.now())) this.collect(k); }, 70 * (i + 1))); return ok; }
  upgrade(id: number) { if (!this.do({ do: "upgrade", id })) return; const b = byId(this.club, id)!; if (b.type !== "wall") { this.sound.play("tap", 0.5); buzz(10); return; } this.sound.play("done", 0.4); buzz(15); for (const k of this.club.buildings.filter((k) => k.type === "wall").sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y)).slice(0, 12)) this.view?.celebrate(String(k.id)); }
  finish(id: number) { if (this.do({ do: "finish", id })) this.sound.play("pop", 0.4); }
  batch(id: number, size: "short" | "long") { if (this.do({ do: "batch", id, size })) this.sound.play("tap", 0.5); }
  train(id: number, player: PlayerId) { if (this.do({ do: "train", id, player })) this.sound.play("tap", 0.5); }
  clear(id: number) { if (this.do({ do: "clear", id })) this.sound.play("tap", 0.5); }
  claim(goal: string) { if (this.do({ do: "claim", goal })) this.sound.play("pop", 0.5); }
  collectAll() { this.tell({ away: null }); let i = 0; for (const b of this.club.buildings) if (bubble(this.club, b, this.now())) setTimeout(() => { if (!this.gone && bubble(this.club, byId(this.club, b.id)!, this.now())) this.do({ do: "collect", id: b.id }); }, 90 * i++); this.unveil(); }

  /* ---------- the screen ---------- */
  sheet(s: Shot["sheet"]) { this.sound.wake(); this.sound.play("tap", 0.4); this.pick(null); this.tell({ sheet: s }); }
  /** A stadium that finished while you were away still gets its moment, once you have read what else happened. */
  private grown: Happening | null = null;
  private unveil() { const h = this.grown; this.grown = null; if (h) this.happen(h); }
  shut() { this.tell({ away: null, party: null }); this.unveil(); }
  quiet() { const muted = !this.shot.muted; this.sound.muted = muted; try { localStorage.setItem(`${KEY}:quiet`, muted ? "1" : "0"); } catch { /* fine */ } this.tell({ muted }); }
  toast(text: string) { this.tell({ toast: { text, n: ++this.n } }); clearTimeout(this.toastOff); this.toastOff = window.setTimeout(() => this.tell({ toast: null }), 2200); }
  pick(id: number | null) { if (id !== null && id !== this.shot.sel) this.sound.play("tap", 0.35); this.view?.select(id === null ? null : String(id)); if (this.shot.sel !== id) this.tell({ sel: id }); if (id !== null) this.reveal(id); }
  /** The panel covers the bottom of the screen: bring what you tapped up above it. */
  private reveal(id: number) { const p = this.spot(id), v = this.view; if (!p || !v) return; const W = this.canvas.clientWidth, H = this.canvas.clientHeight, x = Math.min(W - 60, Math.max(60, p.x)), y = W < 700 && p.y > H - 300 ? H * 0.34 : Math.max(110, p.y); if (x === p.x && y === p.y) return; const g = v.pick(W / 2 + p.x - x, H / 2 + p.y - y); v.camera.set({ x: g.fx, y: g.fy }, 260); }
  /** The ready-made picture (tools/club/pictures.mjs), or one taken now if there is none. */
  picture(type: BuildingId, level: number, kit?: [string, string]) { const k = `${type}.${lookOf(type, level)}${kit ?? ""}`; if (kit) { let q = this.pictures.get(k); if (!q && this.view) this.pictures.set(k, (q = this.view.picture(type, level, kit))); return q; } let p = this.pictures.get(k); if (!p && this.view) this.pictures.set(k, (p = this.boxes ? this.view.picture(type, level) : new Promise<string>((ok) => { const i = new Image(), src = asset(`/club/menu/${k}.webp`); i.onload = () => ok(src); i.onerror = () => void this.view?.picture(type, level).then(ok); i.src = src; }))); return p; }
  /** For testing: jump on in time, or start from nothing. */
  skip(hours: number) { if (this.day) return; this.wall -= hours * 36e5; this.tell({ sheet: null }); this.comeBack(); this.save(); }
  again() { const u = unpack(null, Date.now(), Math.floor(Math.random() * 1e9)); this.club = u.club; this.wall = u.wall; this.saidLesson = ""; this.save(); this.drop(); this.pick(null); this.show(); this.tell({ sheet: null, away: null }); this.view?.camera.set({ ...this.middle(), zoom: this.rest() }, 600); }

  /** The next piece of land: yours at once, and the eye draws back to show it. */
  grow() {
    const n = nextLand(this.club), why = whyNotLand(this.club); if (!n) return; if (why) { this.no(why === "stadium" ? `Needs stadium level ${n.needs}` : SAY[why]); return; }
    this.view?.grew(); if (!this.do({ do: "land" })) return; this.sound.play("crowd", 0.6); this.sound.play("up", 0.5); buzz(40); this.pick(null); this.tell({ sheet: null }); this.toast(`${n.name} is yours`); const { from, to } = openLand(this.club), m = (from + to) / 2; this.view?.camera.set({ x: m, y: m, zoom: -9 }, 1500);
  }
  buy(type: BuildingId) {
    const why = whyNotPlace(this.club, type); if (why) { this.no(SAY[why]); return; }
    const cam = this.view!.camera.get(), at = spotFor(this.club, type, cam.x, cam.y); if (!at) { this.no("No room. Clear something first"); return; }
    this.sound.play("tap", 0.5); this.pick(null); this.tell({ sheet: null }); this.hold(type, at.x, at.y, null); const [w, h] = FOOT[type]; this.view!.camera.set({ x: at.x + w / 2, y: at.y + h / 2, zoom: Math.max(0.26, cam.zoom) }, 420);
  }
  move(id: number) { const b = byId(this.club, id); if (!b) return; this.pick(null); this.hold(b.type, b.x, b.y, id); }
  private hold(type: BuildingId, x: number, y: number, of: number | null) {
    const bad = clashes(this.club, type, x, y, of ?? undefined), was = this.shot.placing; if (was && (was.x !== x || was.y !== y)) buzz(4);
    this.view!.ghost({ kind: type, level: type === "wall" ? wallLevel(this.club) : Math.max(1, (of !== null && byId(this.club, of)?.level) || 1), x, y, ok: !bad.length, bad, of: of === null ? undefined : String(of) }); this.tell({ placing: { type, x, y, of, ok: !bad.length, more: boostAt(this.club, type, x, y, of ?? undefined) } });
  }
  /** Walls are laid by running a finger along: every square it crosses gets a piece, never two only corner to corner. */
  private laid: XY | null = null;
  private lay(x: number, y: number) {
    let { x: i, y: j } = this.shot.placing!; const one = () => { if (clashes(this.club, "wall", i, j).length) return true; const ok = this.do({ do: "place", type: "wall", x: i, y: j }); if (ok) buzz(4); return ok; };
    let ok = this.laid ? true : one(); if (!this.laid) this.laid = { x: 1, y: 0 }; this.view!.ghost(null);
    while (ok && (i !== x || j !== y)) { const dx = x - i, dy = y - j; this.laid = Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) }; i += this.laid.x; j += this.laid.y; ok = one(); }
    this.tell({ placing: { type: "wall", x: i, y: j, of: null, ok: true, more: 0 } }); if (!ok) this.grab = null;
  }
  /** The next piece waits beside the last one. */
  private onward(way: XY) { const p = this.shot.placing; this.laid = null; if (!p) return; if (whyNotPlace(this.club, "wall")) { this.drop(); return; } const x = p.x + way.x, y = p.y + way.y, at = clashes(this.club, "wall", x, y).length ? spotFor(this.club, "wall", p.x + 0.5, p.y + 0.5) : { x, y }; if (at) this.hold("wall", at.x, at.y, null); else this.drop(); }
  /** The tick. */
  put() {
    const p = this.shot.placing; if (!p) return; if (!p.ok) { this.no(SAY.space); return; }
    if (this.do(p.of === null ? { do: "place", type: p.type, x: p.x, y: p.y } : { do: "move", id: p.of, x: p.x, y: p.y })) { this.sound.play("thump", 0.6); buzz(15); if (p.type === "wall" && p.of === null) this.onward({ x: 1, y: 0 }); else this.drop(); }
  }
  /** The cross. */
  drop() { this.view?.ghost(null); if (this.shot.placing) this.tell({ placing: null }); }

  /** The club as the picture wants it. */
  private show() {
    if (this.day) { const { ground } = this.day, mine = !!this.seen, kit = mine ? this.kit : FOES[this.day.foe].kit, o = openOf(ground), rough = (ground.clutter ?? []).map(([type, x, y]) => ({ type, x, y })), walks = footpaths([...ground.buildings, ...rough], o), lv = ground.buildings.find((b) => b.type === "stadium")?.level ?? 1; this.shown = ""; this.view?.setState({ things: ground.buildings.map((b) => ({ id: String(b.id), kind: b.type, level: b.level, x: b.x, y: b.y, w: FOOT[b.type][0], h: FOOT[b.type][1] } as Thing)).concat(walks, mine ? rough.map((c, i) => ({ id: `rough${i}`, kind: c.type, level: 1, x: c.x, y: c.y, w: FOOT[c.type][0], h: FOOT[c.type][1] })) : greenery(ground.buildings, walks, o, this.day.foe + 1)), open: o, land: mine ? "summer" : FOES[this.day.foe].land, kit, crowd: Math.min(1, 0.2 + lv * 0.12), players: { sunday: 0, winger: 0, centrehalf: 0 }, builders: 0 }); return; }
    const c = this.club, t = this.now(), { from, to } = openLand(c), tidy = (k: number) => Math.round(Math.min(1, Math.max(0, k)) * 20) / 20, part = (j: { start: number; end: number }) => tidy((t - j.start) / Math.max(1, j.end - j.start));
    const things: Thing[] = c.buildings.map((b) => { const w = waiting(c, b, t), [wide, deep] = FOOT[b.type]; return { id: String(b.id), kind: b.type, level: b.level, x: b.x, y: b.y, w: wide, h: deep, ...(b.job ? { busy: part(b.job) } : {}), ...(w ? { ready: tidy(w.n / Math.max(1, w.of)) } : {}) }; });
    for (const o of c.obstacles) things.push({ id: String(o.id), kind: o.type, level: 1, x: o.x, y: o.y, w: FOOT[o.type][0], h: FOOT[o.type][1], ...(o.job ? { clearing: true, busy: part(o.job) } : {}) });
    const open = { x0: from, y0: from, x1: to, y1: to }; things.push(...footpaths([...c.buildings, ...c.obstacles], open));
    const next: ClubState = { things, open, kit: this.kit, crowd: this.shot.match ? 1 : Math.min(1, 0.12 + stadiumLevel(c) * 0.12 + c.buildings.filter((b) => BUILDINGS[b.type].group === "cash" && b.level > 0).length * 0.05), players: c.players, builders: buildersOf(c).total }, key = JSON.stringify(next); if (this.view && key !== this.shown) { this.shown = key; this.view.setState(next); }
  }
  private spot(id: number): XY | null { const k = byId(this.club, id) ?? this.club.obstacles.find((o) => o.id === id); if (!k || !this.view) return null; const [w, h] = FOOT[k.type]; return this.view.project(k.x + w / 2, k.y + h / 2, this.view.top(String(id))); }
  /** The For sale board stands on a near edge of your land: where you can see it, and it stays put for as long as you can. */
  private post = 0;
  private board(W: number, H: number): XY {
    const { from, to } = openLand(this.club), w = to - from, v = this.view!, put = [0.7, 0.55, 0.4, 0.25, 0.1].flatMap((k) => [[to + 0.8, from + w * k], [from + w * k, to + 0.8]]), at = (i: number) => v.project(put[i][0], put[i][1]), seen = (p: XY) => p.x > 14 && p.x < W - 96 && p.y > 210 && p.y < H - 222;
    if (!seen(at(this.post))) { const i = put.findIndex((_, k) => seen(at(k))); if (i >= 0) this.post = i; } return at(this.post);
  }
  /** Each frame: carry the signs with their buildings, and point the hand. */
  private ride() {
    const v = this.view; if (!v) return; const W = this.canvas.clientWidth, H = this.canvas.clientHeight;
    for (const [k, el] of Array.from(this.tags)) {
      if (k === "ring") { const r = this.shot.match?.ring; if (r) { const a = v.project(r.from.x, r.from.y, 0.2); el.style.transform = `translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0)`; } continue; }
      if (k === "cap") { const at = this.day?.where(); el.style.opacity = at ? "1" : "0"; if (at) { const a = v.project(at.x, at.y, 3.6); el.style.transform = `translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0)`; } continue; }
      if (k === "place") { const p = this.shot.placing; if (!p) continue; const [w, h] = FOOT[p.type], a = v.project(p.x + w, p.y + h); el.style.transform = `translate3d(${Math.min(W - 78, Math.max(78, a.x)).toFixed(1)}px,${Math.min(H - 112, Math.max(120, a.y + 14)).toFixed(1)}px,0)`; continue; }
      if (k === "land") { const a = this.board(W, H); el.style.transform = `translate3d(${a.x.toFixed(1)}px,${a.y.toFixed(1)}px,0)`; continue; }
      const p = this.spot(Number(k)); if (p) el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0)`;
    }
    this.root.style.setProperty("--k", Math.min(1, 0.76 + v.camera.get().zoom * 0.7).toFixed(2)); // far out, the bubbles shrink so they do not pile up
    const hand = this.hand; if (!hand) return; const to = this.touches.size ? null : this.aim(); if (!to) { hand.style.opacity = "0"; return; }
    hand.style.opacity = "1"; hand.style.transform = `translate3d(${to.x.toFixed(1)}px,${to.y.toFixed(1)}px,0)`; hand.dataset.from = to.y > H * 0.7 ? "above" : "below"; hand.dataset.side = to.x < 110 ? "l" : to.x > W - 110 ? "r" : "m";
  }
  private led = 0;
  /** Where the lesson's hand goes: the real button, or the real building. */
  private aim(): XY | null {
    const { lesson: l, sheet, sel, placing, away, party } = this.shot; if (!l || away || party || sheet === "goals") return null; const o = this.root.getBoundingClientRect();
    if (this.day) { if (l.id !== "attack" || this.shot.trip?.phase === "end" || this.day.f.men.length >= 3 || !PLAYER_IDS.some((p) => this.day!.f.bench[p] > 0) || this.day.f.over) return null; const [, , x1, y1] = this.day.f.edge, s = this.view!.project(x1 + 0.9, y1 - 5); return { x: Math.min(o.width - 34, Math.max(34, s.x)), y: Math.min(o.height - 130, Math.max(110, s.y)) }; }
    const at = (name: string): XY | null => { const r = this.root.querySelector(`[data-aim="${name}"]`)?.getBoundingClientRect(); if (!r?.width) return null; const top = r.top - o.top; return { x: r.left - o.left + r.width / 2, y: r.height > 90 ? top + r.height * 0.55 : top > o.height * 0.7 ? top + 6 : top + r.height - 6 }; };
    const p = l.point(this.club, this.now()); if (p && "go" in p) return placing ? null : sel !== null ? at("close") : sheet === "build" ? null : at(sheet === "attack" ? "visit" : "attack"); if (placing) return p && "buy" in p && placing.type === p.buy && placing.ok ? at("tick") : null; if (!p) return null;
    if (sel !== null && "buy" in p) return whyNotPlace(this.club, p.buy) ? null : at("close"); if ("buy" in p) { if (whyNotPlace(this.club, p.buy)) return null; return at(sheet === "build" ? `buy-${p.buy}` : "build"); }
    if (sheet) return null; const id = "pick" in p ? p.pick : p.on; if (sel === id) return at("on" in p ? p.press : "collect"); if (sel !== null) return at("close");
    const lost = this.spot(id), out = !!lost && (lost.x < 20 || lost.x > o.width - 20 || lost.y < 60 || lost.y > o.height - 90) && performance.now() - this.led > 2600;
    if (out || this.saidLesson !== `${l.id}${id}`) { this.saidLesson = `${l.id}${id}`; this.led = performance.now(); // go there each time the hand has somewhere new to point, and again if it has been scrolled off the screen
      const b = byId(this.club, id)!, [w, h] = FOOT[b.type]; this.view!.camera.set({ x: b.x + w / 2, y: b.y + h / 2 }, 600); }
    const s = this.spot(id); return s && { x: Math.min(o.width - 34, Math.max(34, s.x)), y: Math.min(o.height - 110, Math.max(74, s.y)) };
  }
  private pop(id: number, text: string, coin: Coin) { const p = this.spot(id); if (!p) return; const el = document.createElement("i"); el.className = `cb-pop cb-${coin}`; el.textContent = text; el.style.left = `${p.x}px`; el.style.top = `${p.y}px`; this.root.append(el); setTimeout(() => el.remove(), 900); }

  /* ---------- fingers ---------- */
  private touches = new Map<number, XY>(); private from: (XY & { at: number; id: number | null; bub: boolean }) | null = null; private grab: { dx: number; dy: number } | null = null; private moved = false; private pinched = false; private speed = { x: 0, y: 0, at: 0 }; private longer = 0; private drag: XY | null = null;
  private xy(e: { clientX: number; clientY: number }): XY { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  /** Is this point on the building in hand? A finger is fat, so the squares round it count too. */
  private onGhost(p: XY) { const g = this.shot.placing; if (!g) return null; const h = this.view!.pick(p.x, p.y), [w, d] = FOOT[g.type], on = h.fx >= g.x - 0.8 && h.fy >= g.y - 0.8 && h.fx <= g.x + w + 0.8 && h.fy <= g.y + d + 0.8, roof = this.view!.project(g.x + w / 2, g.y + d / 2, 2); return on || Math.hypot(roof.x - p.x, roof.y - p.y) < 34 ? { dx: h.fx - g.x, dy: h.fy - g.y } : null; }
  down(e: PointerEvent) {
    if (!this.view || this.shot.away || (e.pointerType === "mouse" && e.button !== 0)) return; this.sound.wake(); const p = this.xy(e); try { this.canvas.setPointerCapture(e.pointerId); } catch { /* already up */ } this.touches.set(e.pointerId, p); clearTimeout(this.longer);
    if (this.touches.size > 1) { this.pour = null; this.pinched = true; this.grab = null; this.drag = null; return; } // a second finger is always the camera
    this.view.camera.set({}); this.moved = this.pinched = false; this.speed = { x: 0, y: 0, at: performance.now() }; const hit = this.view.pick(p.x, p.y), bub = this.bubbleAt(e.clientX, e.clientY), id = bub ?? (hit.id === null ? null : Number(hit.id)); this.from = { ...p, at: performance.now(), id, bub: bub !== null }; this.grab = this.onGhost(p);
    if (this.day) { if (this.shot.trip?.phase !== "end") this.longer = window.setTimeout(() => { if (!this.moved && !this.pinched && this.from) this.pour = p; }, 260); return; }
    if (!this.grab && !this.shot.placing && !this.shot.sheet && id !== null && byId(this.club, id)) this.longer = window.setTimeout(() => { if (this.moved || this.pinched || !this.from) return; this.lift(id); buzz(20); }, 340);
  }
  /** A bubble is part of its building: tap it to collect, but hold it or drag from it like the rest of the picture. */
  private bubbleAt(x: number, y: number): number | null { if (this.shot.placing || this.shot.sheet) return null; for (const [k, el] of Array.from(this.tags)) { const r = el.querySelector(".cb-bub")?.getBoundingClientRect(); if (r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom + 8) return Number(k); } return null; }
  private lift(id: number) { this.move(id); const g = this.shot.placing!, h = this.view!.pick(this.from!.x, this.from!.y); this.grab = { dx: h.fx - g.x, dy: h.fy - g.y }; }
  over(e: PointerEvent) {
    const was = this.touches.get(e.pointerId); if (!was || !this.view) return; const p = this.xy(e), cam = this.view.camera; this.touches.set(e.pointerId, p);
    if (this.touches.size > 1) {
      const two = Array.from(this.touches).slice(0, 2); if (!two.some(([id]) => id === e.pointerId)) return; const now = two.map(([, k]) => k), old = two.map(([id, k]) => (id === e.pointerId ? was : k)), far = (k: XY[]) => Math.hypot(k[0].x - k[1].x, k[0].y - k[1].y), mid = (k: XY[]) => ({ x: (k[0].x + k[1].x) / 2, y: (k[0].y + k[1].y) / 2 }), a = mid(old), b = mid(now);
      cam.pan(b.x - a.x, b.y - a.y); if (far(old) > 10) cam.zoomBy(far(now) / far(old), b.x, b.y); return;
    }
    if (this.day) this.mine = performance.now(); if (this.pour) { this.pour = p; return; } if (!this.from || this.pinched) return;
    if (!this.moved) {
      if (Math.hypot(p.x - this.from.x, p.y - this.from.y) < 8) return; this.moved = true; clearTimeout(this.longer);
      if (!this.grab && !this.shot.placing && this.shot.sel !== null && this.from.id === this.shot.sel && byId(this.club, this.from.id)) this.lift(this.from.id); else if (!this.grab) { cam.pan(p.x - this.from.x, p.y - this.from.y); return; }
    }
    if (this.grab) { this.drag = p; this.carry(p); return; }
    const now = performance.now(), dt = Math.max(4, now - this.speed.at) / 1000, k = Math.min(1, dt * 18); this.speed = { x: this.speed.x + ((p.x - was.x) / dt - this.speed.x) * k, y: this.speed.y + ((p.y - was.y) / dt - this.speed.y) * k, at: now }; cam.pan(p.x - was.x, p.y - was.y);
  }
  private carry(p: XY) { const g = this.shot.placing; if (!g || !this.grab) return; const h = this.view!.pick(p.x, p.y), [w, d] = FOOT[g.type], x = onLand(h.fx - this.grab.dx, w), y = onLand(h.fy - this.grab.dy, d); if (x === g.x && y === g.y) return; if (g.type === "wall" && g.of === null) this.lay(x, y); else this.hold(g.type, x, y, g.of); }
  /** Carrying something to the edge of the screen moves the land along. */
  private edge(dt: number) { const p = this.drag; if (!p || !this.grab) return; const push = (v: number, n: number, a: number, b: number) => Math.max(-1, Math.min(1, v < a ? (a - v) / a : v > n - b ? -(v - n + b) / b : 0)), x = push(p.x, this.canvas.clientWidth, 44, 44), y = push(p.y, this.canvas.clientHeight, 96, 70); if (x || y) { this.view!.camera.pan(x * 420 * dt, y * 420 * dt); this.carry(p); } }
  up(e: PointerEvent, lost = false) {
    clearTimeout(this.longer); if (!this.touches.delete(e.pointerId) || !this.view || this.touches.size) return; const f = this.from, held = this.grab, poured = this.pour; this.pour = null; this.drag = null; this.from = null; this.grab = null; if (this.laid) { this.onward(this.laid); return; } if (!f || this.pinched || lost) return;
    if (this.moved) { if (!held && performance.now() - this.speed.at < 60) this.view.camera.fling(this.speed.x, this.speed.y); return; }
    if (this.day) { if (!poured && this.shot.trip?.phase !== "end") this.sendOn(f); return; } if (this.shot.match) return;
    if (held) return; const g = this.shot.placing; if (g) { const h = this.view.pick(f.x, f.y), [w, d] = FOOT[g.type], x = onLand(h.fx - w / 2, w), y = onLand(h.fy - d / 2, d), near = clashes(this.club, g.type, x, y, g.of ?? undefined).length ? spotFor(this.club, g.type, h.fx, h.fy) : null, use = near && Math.hypot(near.x - x, near.y - y) < 6 ? near : { x, y }; this.hold(g.type, use.x, use.y, g.of); return; }
    if (f.bub && f.id !== null) { this.gather(f.id); return; } this.tap(f.id);
  }
  /** A finger came down and up in one place. */
  tap(id: number | null) {
    if (this.shot.match) return;
    if (this.shot.party) this.tell({ party: null }); if (this.shot.sheet) { this.tell({ sheet: null }); return; } const c = this.club, b = id === null ? undefined : byId(c, id);
    if (b && this.shot.sel !== id && bubble(c, b, this.now())) { if (!this.collect(b.id)) this.pick(b.id); return; }
    if (b) { this.pick(this.shot.sel === id ? null : id); return; }
    const o = c.obstacles.find((k) => k.id === id), { from, to } = openLand(c); this.pick(o && o.x + FOOT[o.type][0] > from && o.y + FOOT[o.type][1] > from && o.x < to && o.y < to ? o.id : null);
  }
  wheel(e: WheelEvent) { e.preventDefault(); this.mine = performance.now(); const p = this.xy(e); this.view?.camera.set({}); this.view?.camera.zoomBy(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.004)), p.x, p.y); }
  key(e: KeyboardEvent) { if (this.shot.pitch) return; if (this.day) { if (e.key === "Escape") { if (this.shot.trip?.phase === "end" || !this.day.started) this.back(); } return; } if (e.key === "Escape") { if (this.shot.placing) this.drop(); else { this.tell({ sheet: null, away: null }); this.pick(null); } } if (e.key === "Enter" && this.shot.placing && !(e.target instanceof HTMLButtonElement)) this.put(); }
  fit() { this.view?.resize(); }
  dispose() { this.save(); this.gone = true; cancelAnimationFrame(this.raf); clearTimeout(this.toastOff); clearTimeout(this.partyOff); clearTimeout(this.longer); this.view?.dispose(); this.sound.dispose(); }
  /** For tests. */
  get test() { return { foot: (k: keyof typeof FOOT) => FOOT[k], rush: (n = 0) => { for (let i = 0; n && i < n; i++) { this.day?.go(0.1); } const d = this.day; while (!n && d && d.started && !d.f.over) { d.slow = 0; d.go(0.2); } }, view: this.view, club: this.club, looks: () => { const seen = new Set<string>(); return BUILDING_IDS.flatMap((kind) => BUILDINGS[kind].cost.map((_, i) => ({ kind, level: i + 1, look: lookOf(kind, i + 1) }))).filter((k) => { const n = `${k.kind}.${k.look}`; return seen.has(n) ? false : !!seen.add(n); }); }, put: (p: Partial<Club>) => { this.club = { ...this.club, ...p }; this.show(); this.tell(); this.save(); } }; }
}
const buzz = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* not on this phone */ } };
