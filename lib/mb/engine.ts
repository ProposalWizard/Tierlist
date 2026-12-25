/** lib/mb/engine.ts — the running game: one picture, one world, the sound, the controls and (online) the friend. The screens in components/mb only talk to this. */
import { Controls } from "./controls"; import type { Duo } from "./duo"; import { LEVELS } from "./levels"; import { REST, World } from "./sim"; import { Sound } from "./sound"; import { View } from "./view";
export type Mode = "solo" | "local" | "net";
export class Engine {
  view: View; keys = new Controls(); sound = new Sound(); w: World; mode: Mode = "solo"; duo: Duo | null = null; playing = false; paused = false; private raf = 0; private last = 0; private beat: ReturnType<typeof setInterval>; private ticked = 0; private told = false; private wonFor = 0; onWon: (w: World) => void = () => {}; /** after each frame: for the friend's arrow */ onFrame: () => void = () => {}; private stopped = false;
  constructor(private canvas: HTMLCanvasElement) { const coarse = matchMedia("(pointer: coarse)").matches; this.view = new View(canvas, coarse && (navigator.hardwareConcurrency ?? 8) <= 4); this.w = this.scene(); this.size(); window.addEventListener("resize", this.size); document.addEventListener("visibilitychange", this.seen); this.beat = setInterval(this.idle, 100); this.raf = requestAnimationFrame(this.frame); }
  /** The menu's backdrop: both of them standing at the start of the first place. */
  private scene() { const w = new World(LEVELS[0], [0, 1], 2); w.p[0].x = 6.1; w.p[1].x = 4.6; this.view.load(w); return w; }
  size = () => { const b = this.canvas.parentElement!.getBoundingClientRect(); if (b.width && b.height) this.view.resize(b.width, b.height); };
  private seen = () => { this.sound.sleep(document.hidden); if (!document.hidden) { this.duo?.wake(); this.last = 0; } };
  /** Another tab is in front: the picture stops but the line and the clock must not. */
  private idle = () => { const n = performance.now(); if (n - this.ticked < 180) return; const dt = Math.min(1.5, (n - this.ticked) / 1000); this.ticked = n; if (this.duo) { this.duo.tick(dt, document.hidden); if (this.playing && this.duo.w) this.duo.w.t += dt; } };
  begin(w: World, mode: Mode) { this.mode = mode; this.w = w; this.view.load(w); this.playing = true; this.paused = false; this.told = false; this.wonFor = 0; this.keys.release(); this.sound.play("start"); this.sound.music(w.lv.theme); }
  menu() { if (this.playing) this.w = this.scene(); this.playing = false; this.paused = false; this.sound.music("title"); }
  private frame = (n: number) => {
    if (this.stopped) return; this.raf = requestAnimationFrame(this.frame); const dt = this.last ? Math.max(0, Math.min(0.1, (n - this.last) / 1000)) : 0; this.last = n; this.ticked = performance.now(); const w = this.w, net = this.playing && this.mode === "net"; this.keys.live = this.playing && !this.paused && !w.won; this.duo?.tick(dt, false);
    if (this.w !== w) return; const run = this.playing ? net || !this.paused : true; if (run) { const k = this.keys.read(this.mode === "local"); const inp = !this.playing || this.paused ? () => REST : this.mode === "local" ? (i: number) => k[i] : () => k[0]; w.run(dt, inp, net ? this.duo!.rate : 1); }
    if (!net) w.takeNews(); const me = this.playing ? w.p.filter((p) => w.mine.includes(p.id)) : w.p; for (const e of w.takeFx()) { if (!this.playing) continue; this.view.event(e); const d = Math.abs(e.x - (me[0]?.x ?? e.x)); this.sound.play(e.e, e.e === "goal" || e.e === "seed" ? 1 : Math.max(0, 1 - Math.max(0, d - 8) / 10)); }
    if (this.playing) this.sound.music(w.won ? null : w.boss && w.boss.hp > 0 ? "boss" : w.lv.theme); this.view.render(run ? dt : 0, me, !run); this.onFrame(); if (this.playing && w.won) { this.wonFor += dt; if (this.wonFor > 1.9 && !this.told) { this.told = true; this.onWon(w); } }
  };
  dispose() { this.stopped = true; cancelAnimationFrame(this.raf); clearInterval(this.beat); window.removeEventListener("resize", this.size); document.removeEventListener("visibilitychange", this.seen); this.keys.dispose(); this.sound.music(null); void this.sound.c?.close().catch(() => {}); this.view.dispose(); }
}
