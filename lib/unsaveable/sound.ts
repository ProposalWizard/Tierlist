/** UNSAVEABLE: the noise. The site's own match sounds (public/sfx), loaded on the first tap. */
import { asset } from "../gameAsset";

const FILES = { kick: "kick-hard", net: "goal-net", save: "keeper-save", cheer: "crowd-cheer-small", roar: "crowd-cheer-stadium", groan: "crowd-groan", start: "whistle-start", end: "whistle-full", tick: "star-tick", line: "level-up" } as const;
export type Noise = keyof typeof FILES;

export class Sound {
  on = true;
  private ctx: AudioContext | null = null;
  private bufs = new Map<Noise, AudioBuffer>();
  /** Call from a tap: phones only let sound start there. */
  wake() {
    if (this.ctx) { if (this.ctx.state === "suspended") void this.ctx.resume(); return; }
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return;
    const ctx = (this.ctx = new C());
    for (const k of Object.keys(FILES) as Noise[])
      void fetch(asset(`/sfx/${FILES[k]}.mp3`)).then((r) => r.arrayBuffer()).then((b) => ctx.decodeAudioData(b)).then((b) => this.bufs.set(k, b)).catch(() => { /* silent is fine */ });
  }
  play(k: Noise, vol = 1, rate = 1, late = 0) {
    const b = this.bufs.get(k);
    if (!this.on || !this.ctx || !b) return;
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol;
    s.connect(g).connect(this.ctx.destination);
    s.start(this.ctx.currentTime + late);
  }
  /** A soft key click, made here so it never waits for a file. */
  key() {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(420, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.03);
    g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + 0.05);
  }
}
export const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not on this phone */ } };
