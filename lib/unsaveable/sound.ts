/** UNSAVEABLE: the noise. The site's own match sounds (public/sfx), loaded on the first tap. */
import { asset } from "../gameAsset";

const FILES = { kick: "kick-hard", net: "goal-net", save: "keeper-save", cheer: "crowd-cheer-small", roar: "crowd-cheer-stadium", groan: "crowd-groan", start: "whistle-start", end: "whistle-full", tick: "star-tick", line: "level-up" } as const;
export type Noise = keyof typeof FILES;

export class Sound {
  on = true;
  private ctx: AudioContext | null = null;
  protected get air() { return this.ctx; }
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
/** The noises Read the Game makes itself: floodlights, a tape winding back, and the murmur of the ground. */
export class NightSound extends Sound {
  private crowd: GainNode | null = null;
  private noise(sec: number) { const c = this.air!, b = c.createBuffer(1, Math.floor(c.sampleRate * sec), c.sampleRate), d = b.getChannelData(0); let w = 0; for (let i = 0; i < d.length; i++) { w = (w + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = w * 3.2; } for (let i = 0, n = Math.floor(d.length * 0.1); i < n; i++) { const f = i / n; d[i] = d[i] * f + d[d.length - n + i] * (1 - f); } return b; }
  /** A big switch, thrown a long way off. */
  lamp() {
    const c = this.air; if (!this.on || !c) return; const t = c.currentTime;
    for (const [at, f, v] of [[0, 92, 0.5], [0.02, 1900, 0.05], [0.13, 74, 0.34]]) { const o = c.createOscillator(), g = c.createGain(); o.type = f > 500 ? "square" : "sine"; o.frequency.setValueAtTime(f, t + at); o.frequency.exponentialRampToValueAtTime(f * 0.45, t + at + 0.16); g.gain.setValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + (f > 500 ? 0.03 : 0.28)); o.connect(g).connect(c.destination); o.start(t + at); o.stop(t + at + 0.3); }
  }
  /** Read the Game's ball on things: a post rings, a van or a bin booms, the floor is a dull pat. */
  knock(what: "post" | "thud" | "bounce", vol: number) {
    const c = this.air; if (!this.on || !c) return; const t = c.currentTime, set = what === "post" ? [[1180, 0.3, 0.5], [2130, 0.16, 0.34], [3370, 0.07, 0.2]] : what === "thud" ? [[128, 0.7, 0.22], [236, 0.25, 0.1]] : [[172, 0.5, 0.09]];
    for (const [f, v, len] of set) { const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * (what === "post" ? 0.995 : 0.5), t + len); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(c.destination); o.start(t); o.stop(t + len + 0.02); }
  }
  rewind() {
    const c = this.air; if (!this.on || !c) return; const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise(0.6); f.type = "bandpass"; f.Q.value = 2.2; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(3600, t + 0.4); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); s.connect(f).connect(g).connect(c.destination); s.start(t); s.stop(t + 0.55);
  }
  /** The ground, all evening: quiet, and quieter still with the lights out. */
  murmur(v: number) {
    const c = this.air; if (!c) return; const to = this.on ? v : 0;
    if (!this.crowd) { if (!to) return; const s = c.createBufferSource(), f = c.createBiquadFilter(), h = c.createBiquadFilter(), g = (this.crowd = c.createGain()); s.buffer = this.noise(5.5); s.loop = true; f.type = "bandpass"; f.frequency.value = 520; f.Q.value = 0.55; h.type = "lowpass"; h.frequency.value = 1700; g.gain.value = 0; s.connect(f).connect(h).connect(g).connect(c.destination); s.start(); }
    this.crowd.gain.setTargetAtTime(to, c.currentTime, 0.35);
  }
}
export const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not on this phone */ } };
