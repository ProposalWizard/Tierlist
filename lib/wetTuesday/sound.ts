/** WET TUESDAY: the noise. The site's own match sounds, plus rain and a crowd made here. Loaded on the first tap. */
import { asset } from "../gameAsset";

const FILES = { kick: "kick-hard", pass: "match-pass", soft: "kick-soft", head: "match-header", net: "goal-net", save: "keeper-save", cheer: "crowd-cheer-small", roar: "crowd-cheer-stadium", groan: "crowd-groan", start: "whistle-start", half: "whistle-half", end: "whistle-full", tick: "star-tick", up: "level-up", coin: "coin-in", tap: "ui-tap" } as const;
export type Noise = keyof typeof FILES;
export class Sound {
  on = true; private c: AudioContext | null = null; private bufs = new Map<Noise, AudioBuffer>(); private bed: { rain: GainNode; crowd: GainNode; tone: BiquadFilterNode } | null = null; private out: GainNode | null = null;
  wake() {
    if (this.c) { if (this.c.state === "suspended") void this.c.resume(); return; } const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return;
    const c = (this.c = new C()); this.out = c.createGain(); this.out.gain.value = this.on ? 1 : 0; this.out.connect(c.destination); for (const k of Object.keys(FILES) as Noise[]) void fetch(asset(`/sfx/${FILES[k]}.mp3`)).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b)).then((b) => this.bufs.set(k, b)).catch(() => { /* silent is fine */ });
    const noise = (sec: number, brown: boolean) => { const b = c.createBuffer(1, Math.floor(c.sampleRate * sec), c.sampleRate), d = b.getChannelData(0); let w = 0; for (let i = 0; i < d.length; i++) { const r = Math.random() * 2 - 1; w = brown ? (w + 0.03 * r) / 1.03 : r * 0.3; d[i] = brown ? w * 3.2 : w; } const n = Math.floor(d.length * 0.08); for (let i = 0; i < n; i++) { const f = i / n; d[i] = d[i] * f + d[d.length - n + i] * (1 - f); } return b; };
    const loop = (b: AudioBuffer, type: BiquadFilterType, hz: number, q: number) => { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(this.out!); s.start(); return [g, f] as const; }; const [rain] = loop(noise(3, false), "highpass", 2600, 0.3), [crowd, tone] = loop(noise(5.5, true), "bandpass", 480, 0.5); this.bed = { rain, crowd, tone };
  }
  mute(on: boolean) { this.on = on; if (this.c && this.out) this.out.gain.setTargetAtTime(on ? 1 : 0, this.c.currentTime, 0.03); }
  play(k: Noise, vol = 1, rate = 1, late = 0) { const b = this.bufs.get(k); if (!this.on || !this.c || !b || !this.out) return; const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(this.out); s.start(this.c.currentTime + late); }
  /** Rain and crowd, 0 to 1. slow = the world drops in pitch while you look up. */
  air(rain: number, crowd: number, slow = false) { const c = this.c; if (!c || !this.bed) return; this.bed.rain.gain.setTargetAtTime(rain * 0.05, c.currentTime, 0.3); this.bed.crowd.gain.setTargetAtTime(crowd, c.currentTime, 0.25); this.bed.tone.frequency.setTargetAtTime(slow ? 230 : 480 + crowd * 500, c.currentTime, 0.08); }
}
export const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not on this phone */ } };
