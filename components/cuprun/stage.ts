/**
 * The little pitch above your cards. It acts out a result the rules have already decided: the picked men line up, the ball
 * goes from one to the next the way each card says, and the last one shoots. Plain elements moved by the browser's own
 * animations; there is no loop and nothing here decides anything.
 */
import type { Card, Kind } from "@/lib/cuprun/cards";
import { ball, dot, INK, line, path } from "./art/ink";
import { back, keeper, kitFrom, MEN, rival, type Step } from "./art/man";
import { field } from "./art/print";

type Spot = { x: number; y: number };
interface Man { id: number; card: Card; el: HTMLElement; body: HTMLElement; at: Spot; in: boolean }
const size = (y: number) => 0.36 + ((y - 64) / 206) * 0.5, STEPS: Step[] = ["stand", "run1", "run2", "kick", "joy"];
const SKINS = ["#e2a77c", "#6b3f26", "#efc09b"], HAIRS = ["#5b3218", "#17110e", "#c9702a"];
export class Stage {
  private world: HTMLElement; private men = new Map<number, Man>(); private rivals: HTMLElement[] = []; private goalie: HTMLElement; private ball: HTMLElement; private chalk: SVGSVGElement; private top: HTMLElement; private bg: HTMLElement; private ro: ResizeObserver;
  private ballAt: Spot = { x: 0, y: 250 }; private kit: readonly [string, string] = ["#d2331f", "#f4efe6"]; private key = ""; fast = false; private deep = 246; private running = new Set<Animation>(); private gone = false; scale = 1;
  constructor(private host: HTMLElement) {
    host.innerHTML = `<div class="cr-world"><div class="cr-bg"></div><svg class="cr-chalk" viewBox="-300 0 600 270" width="600" height="270"></svg><div class="cr-cast"></div><div class="cr-ball"><svg viewBox="-11 -11 22 22" width="22" height="22">${ball(0, 0, 10)}</svg></div><div class="cr-top"></div></div>`;
    this.world = host.firstElementChild as HTMLElement; const q = (s: string) => this.world.querySelector(s) as HTMLElement; this.bg = q(".cr-bg"); this.chalk = q(".cr-chalk") as unknown as SVGSVGElement; this.ball = q(".cr-ball"); this.top = q(".cr-top");
    this.goalie = document.createElement("div"); this.goalie.className = "cr-goalie"; this.goalie.innerHTML = (["ready", "dive", "beaten"] as const).map((p) => `<svg data-p="${p}" viewBox="-64 -6 128 106" width="128" height="106">${keeper(p)}</svg>`).join(""); this.goalie.dataset.p = "ready"; q(".cr-cast").append(this.goalie);
    this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(host); this.fit(); this.put(this.ball, this.ballAt, 1); this.ball.style.opacity = "0";
  }
  dispose() { this.gone = true; this.ro.disconnect(); this.running.forEach((a) => a.cancel()); this.host.innerHTML = ""; }
  private fit() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; const s = (this.scale = Math.max(w / 600, Math.min(w / 316, h / 262))); this.deep = Math.max(238, Math.min(336, h / s - 14)); this.world.style.transform = `translateX(${(w / 2).toFixed(1)}px) scale(${s.toFixed(3)})`; }
  private put(el: HTMLElement, p: Spot, s: number) { el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) scale(${s.toFixed(3)})`; }
  /** Waits, unless the thumb said hurry. */
  rest(ms: number) { return new Promise<void>((r) => { if (this.gone) return r(); setTimeout(r, this.fast ? ms * 0.22 : ms); }); }
  private go(el: HTMLElement, frames: Keyframe[], ms: number, easing = "linear"): Promise<void> { const a = el.animate(frames, { duration: Math.max(20, this.fast ? ms * 0.22 : ms), easing, fill: "none" }); this.running.add(a); return a.finished.then(() => undefined, () => undefined).finally(() => this.running.delete(a)); }
  setKit(k: readonly [string, string]) { this.kit = k; }
  /** A new match: their colours, their keeper, a different crowd. */
  match(key: string, seed: number, kit: readonly [string, string], big: boolean) {
    if (this.key === key) return; this.key = key; this.bg.innerHTML = `<svg viewBox="-300 0 600 370" width="600" height="370">${field(seed)}</svg>`; this.rivals.forEach((r) => r.remove()); const cast = this.world.querySelector(".cr-cast")!;
    this.rivals = [[-62, 112], [58, 106], [4, 128]].map(([x, y], i) => { const el = document.createElement("div"); el.className = "cr-man cr-rival"; el.innerHTML = `<div><svg data-s="on" viewBox="-36 -6 72 106" width="72" height="106">${rival(kit, SKINS[(i + seed) % 3], HAIRS[(i * 2 + seed) % 3])}</svg></div>`; el.dataset.x = String(x); el.dataset.y = String(y); this.put(el, { x, y }, size(y)); el.style.zIndex = String(y); cast.append(el); return el; });
    this.goalie.style.setProperty("--big", big ? "1.22" : "1"); this.clear();
  }
  clear() { this.men.forEach((m) => m.el.remove()); this.men.clear(); this.chalk.innerHTML = ""; this.ball.style.opacity = "0"; this.goalie.dataset.p = "ready"; this.goalie.style.transform = "translate(0px,68px) scale(.500)"; this.top.innerHTML = ""; for (const r of this.rivals) this.put(r, { x: +r.dataset.x!, y: +r.dataset.y! }, size(+r.dataset.y!)); }
  /** Where each man stands: the ones in the move zigzag up the field, the others make a run on the outside. */
  private shape(cards: readonly Card[], inMove: ReadonlySet<number>): Map<number, Spot> {
    const use = cards.filter((c) => inMove.has(c.id)), out = new Map<number, Spot>(), n = use.length;
    use.forEach((c, i) => { const last = i === n - 1, t = n === 1 ? 0.75 : i / (n - 1), y = this.deep - t * (this.deep - 152), prev = use[i - 1]; let x = last ? (prev?.kind === "cross" ? 6 : i % 2 ? 26 : -26) : c.kind === "cross" ? (i % 2 ? 122 : -122) : [-50, 82, -94, 56][i]; if (c.kind === "cross" && last && n > 1) x = i % 2 ? 60 : -60; out.set(c.id, { x, y }); });
    let k = 0; for (const c of cards) if (!inMove.has(c.id)) { out.set(c.id, { x: (k % 2 ? 1 : -1) * (128 - Math.floor(k / 2) * 14), y: this.deep - 40 - Math.floor(k / 2) * 34 + (k % 2) * 16 }); k++; } return out;
  }
  /** Your picked men take their places while you are still choosing. */
  line(cards: readonly Card[], ids: readonly number[]) {
    const inMove = new Set(ids), spots = this.shape(cards, inMove); this.chalk.style.opacity = "1"; for (const [id, m] of Array.from(this.men)) if (!cards.some((c) => c.id === id)) { m.el.remove(); this.men.delete(id); }
    for (const c of cards) { let m = this.men.get(c.id); const at = spots.get(c.id)!; if (!m) { const el = document.createElement("div"), kit = kitFrom(this.kit); el.className = "cr-man"; el.innerHTML = `<div data-s="run"><i class="cr-shade"></i>${STEPS.map((s) => `<svg data-s="${s}" viewBox="-36 -6 72 106" width="72" height="106">${back(c.num, s, kit)}</svg>`).join("")}</div>`; this.world.querySelector(".cr-cast")!.append(el); m = { id: c.id, card: c, el, body: el.firstElementChild as HTMLElement, at: { x: at.x, y: this.deep + 60 }, in: true }; this.men.set(c.id, m); this.put(el, m.at, size(this.deep + 60)); void el.offsetWidth; }
      m.card = c; m.in = inMove.has(c.id); m.at = at; m.el.dataset.out = String(!m.in); m.el.style.zIndex = String(Math.round(at.y)); this.put(m.el, at, size(at.y)); }
    this.draw(cards.filter((c) => inMove.has(c.id)), spots);
  }
  /** The move in chalk: straight for a pass, a wiggle for a dribble, a high curve for a cross. */
  private draw(use: readonly Card[], spots: Map<number, Spot>) {
    let s = ""; use.forEach((c, i) => { const a = spots.get(c.id)!, last = i === use.length - 1, b = last ? { x: a.x > 0 ? 30 : -30, y: 60 } : spots.get(use[i + 1].id)!, dx = b.x - a.x, dy = b.y - a.y; let d: string; if (last) d = `M${a.x} ${a.y - 6}L${b.x} ${b.y}`; else if (c.kind === "cross") d = `M${a.x} ${a.y - 6}Q${a.x + dx * 0.5} ${Math.min(a.y, b.y) - 62} ${b.x} ${b.y - 8}`; else if (c.kind === "dribble") { d = `M${a.x} ${a.y - 4}`; for (let k = 1; k <= 6; k++) { const t = k / 6, w = (k % 2 ? 1 : -1) * (k === 6 ? 0 : 8), l = Math.hypot(dx, dy) || 1; d += `L${(a.x + dx * t - (dy / l) * w).toFixed(1)} ${(a.y + dy * t + (dx / l) * w - 4).toFixed(1)}`; } } else d = `M${a.x} ${a.y - 4}L${b.x} ${b.y - 4}`; s += line(d, "#f7f0e6", last ? 3 : 2.4, `stroke-dasharray="${last ? "9 6" : "5 6"}" opacity="${last ? 1 : 0.85}"`); }); this.chalk.innerHTML = s;
  }
  private pose(m: Man, s: Step | "run") { m.body.dataset.s = s; }
  /** The attack begins: the ball drops to the first man. */
  async begin(first: number) { this.chalk.style.opacity = ".25"; const m = this.men.get(first); this.men.forEach((x) => this.pose(x, "run")); if (!m) return; this.ball.style.opacity = "1"; this.ballAt = this.feet(m.at); this.put(this.ball, this.ballAt, 0.7); await this.go(this.ball, [{ transform: `translate(${this.ballAt.x}px,${this.ballAt.y - 90}px) scale(.7)` }, { transform: `translate(${this.ballAt.x}px,${this.ballAt.y}px) scale(.7)` }], 170, "ease-in"); }
  private feet = (p: Spot): Spot => ({ x: p.x + 10 * size(p.y), y: p.y - 1 });
  /** The ball travels from one man to the next the way his card says. */
  async send(from: number, to: number, ms: number) {
    const a = this.men.get(from), b = this.men.get(to); if (!b) return; const p = this.ballAt, q = this.feet(b.at), s0 = 0.5 + size(p.y) * 0.4, s1 = 0.5 + size(q.y) * 0.4, kind: Kind = a?.card.kind ?? "pass"; if (a) this.pose(a, "kick"); let f: Keyframe[]; const t = (x: number, y: number, s: number, r = 0) => ({ transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${s.toFixed(2)}) rotate(${r}deg)` }), mix = (k: number) => [p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k] as const;
    if (kind === "cross") f = [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => { const [x, y] = mix(k), h = 4 * k * (1 - k); return t(x, y - h * 74, s0 + (s1 - s0) * k + h * 0.35, k * 540); });
    else if (kind === "dribble" && a) { f = [0, 0.25, 0.5, 0.75, 1].map((k, i) => { const [x, y] = mix(k); return t(x + (i % 2 ? 13 : i === 2 ? -13 : 0), y, s0 + (s1 - s0) * k, k * 700); }); this.pose(a, "run"); const stop = { x: p.x + (q.x - p.x) * 0.72, y: p.y + (q.y - p.y) * 0.72 + 3 }; const g = this.go(a.el, [0, 0.25, 0.5, 0.75, 1].map((k, i) => ({ transform: `translate(${a.at.x + (stop.x - a.at.x) * k + (i % 2 ? 11 : i === 2 ? -11 : 0)}px,${a.at.y + (stop.y - a.at.y) * k}px) scale(${size(a.at.y + (stop.y - a.at.y) * k)})` })), ms); a.at = stop; void g.then(() => this.put(a.el, stop, size(stop.y))); this.put(a.el, stop, size(stop.y)); }
    else if (kind === "shot") { const w = this.rivals[(from + to) % 3], hit = { x: +w.dataset.x!, y: +w.dataset.y! - 6 }; f = [t(p.x, p.y, s0), { ...t(hit.x, hit.y, 0.7, 400), offset: 0.48 }, { ...t((hit.x + q.x) / 2, (hit.y + q.y) / 2 - 18, 0.75, 500), offset: 0.75 }, t(q.x, q.y, s1, 700)]; void this.go(w.firstElementChild as HTMLElement, [{ transform: "none" }, { transform: "translate(0,-14px) rotate(-8deg)", offset: 0.45 }, { transform: "none" }], ms * 1.3, "ease-out"); }
    else f = [t(p.x, p.y, s0), t(q.x, q.y, s1, 540)];
    this.ballAt = q; this.put(this.ball, q, s1); await this.go(this.ball, f, ms, kind === "cross" ? "linear" : "cubic-bezier(.2,.6,.5,1)");
  }
  /** A man takes part: he bobs, and what he is worth jumps off him. */
  bump(id: number, words: string, tone: "power" | "mult" | "cash" | "cut") { const m = this.men.get(id); if (!m) return; if (tone !== "cut") void this.go(m.body, [{ transform: "none" }, { transform: "translateY(-15px) scale(1.1,1.12)", offset: 0.35 }, { transform: "scale(1.12,.9)", offset: 0.75 }, { transform: "none" }], 210, "ease-out"); this.pop(m.at.x, m.at.y - 108 * size(m.at.y) - 4, words, tone); }
  pop(x: number, y: number, words: string, tone: string) { const el = document.createElement("b"); el.className = "cr-pop"; el.dataset.tone = tone; el.textContent = words; el.style.left = `${x}px`; el.style.top = `${Math.max(26, y)}px`; this.top.append(el); setTimeout(() => el.remove(), this.fast ? 300 : 620); }
  /** The last man shoots. Goals fly in; a save is a full-stretch dive; a near thing hits the post. */
  async shoot(id: number, end: "goal" | "save" | "post", heat: number) {
    const m = this.men.get(id), p = this.ballAt, side = p.x > 0 ? -1 : 1, x = end === "post" ? side * 51 : side * (end === "goal" ? 38 : 24), y = end === "goal" ? 37 : 44; this.chalk.style.opacity = "0"; if (m) this.pose(m, "kick"); await this.rest(heat > 0.6 ? 130 : 60);
    const g = this.goalie, dive = side > 0 ? 1 : -1, reach = end === "save" ? 14 : 8; setTimeout(() => { if (this.gone) return; g.dataset.p = "dive"; g.style.transform = `translate(${dive * reach}px,${end === "save" ? 66 : 70}px) scale(${dive * 0.5},.5)`; }, this.fast ? 10 : 70);
    const ms = 300 - heat * 90; this.put(this.ball, { x, y }, 0.4); this.ballAt = { x, y }; await this.go(this.ball, [{ transform: `translate(${p.x}px,${p.y}px) scale(${0.5 + size(p.y) * 0.4})` }, { transform: `translate(${(p.x + x) / 2 + side * 12}px,${(p.y + y) / 2 - 16}px) scale(.62) rotate(400deg)`, offset: 0.5 }, { transform: `translate(${x}px,${y}px) scale(.4) rotate(900deg)` }], ms, "cubic-bezier(.3,.1,.6,1)");
    if (end === "goal") { this.world.querySelector(".cr-net")?.animate([{ transform: "none" }, { transform: `translate(${side * 3}px,-5px) scale(1.04,1.12)`, offset: 0.3 }, { transform: "translateY(2px) scale(1,.97)", offset: 0.6 }, { transform: "none" }], { duration: 520 }); this.burst(x, y, heat); void this.go(this.ball, [{ transform: `translate(${x}px,${y}px) scale(.4)` }, { transform: `translate(${x - side * 6}px,60px) scale(.42)` }], 330, "ease-in"); this.put(this.ball, { x: x - side * 6, y: 60 }, 0.42); this.men.forEach((k) => this.pose(k, "joy")); }
    else { const to = { x: x + side * (end === "post" ? 60 : 44), y: end === "post" ? 120 : 92 }; void this.go(this.ball, [{ transform: `translate(${x}px,${y}px) scale(.4)` }, { transform: `translate(${(x + to.x) / 2}px,${y - 8}px) scale(.5)`, offset: 0.4 }, { transform: `translate(${to.x}px,${to.y}px) scale(.56)` }], 420, "ease-out"); this.put(this.ball, to, 0.56); this.men.forEach((k) => this.pose(k, "stand")); }
  }
  /** Torn paper thrown from the stands. */
  private burst(x: number, y: number, heat: number) { const n = 10 + Math.round(heat * 26), C = [INK.white, INK.gold, INK.red, INK.paper]; for (let i = 0; i < n; i++) { const el = document.createElement("i"); el.className = "cr-bit"; el.style.background = C[i % 4]; this.top.append(el); const a = (i / n) * Math.PI * 2, r = 30 + ((i * 37) % 60) * (0.6 + heat); void el.animate([{ transform: `translate(${x}px,${y}px)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * r}px,${y + Math.sin(a) * r * 0.6 - 14}px) rotate(${i * 70}deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${x + Math.cos(a) * r * 1.2}px,${y + Math.sin(a) * r * 0.6 + 60}px) rotate(${i * 160}deg)`, opacity: 0 }], { duration: 620 + (i % 5) * 90, easing: "cubic-bezier(.2,.7,.5,1)" }).finished.finally(() => el.remove()).catch(() => undefined); } }
  beaten() { this.goalie.dataset.p = "beaten"; }
}
export { MEN, dot, path };
