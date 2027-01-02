/** The noises: the site's own files, bent in pitch so a long move climbs. */
import { asset } from "@/lib/gameAsset";
const FILES = { tap: "ui-tap", kick: "kick-soft", hit: "kick-hard", pass: "match-pass", net: "goal-net", save: "keeper-save", cheer: "crowd-cheer-stadium", few: "crowd-cheer-small", groan: "crowd-groan", start: "whistle-start", full: "whistle-full", good: "achievement-pop", star: "star-tick", open: "ui-confirm", coin: "coin-in", crowd: "match-crowd" } as const;
export type Noise = keyof typeof FILES;
export class Sound {
  private c: AudioContext | null = null; private bufs = new Map<string, AudioBuffer>(); private out: GainNode | null = null; private bed: GainNode | null = null; private want = 0; off = false;
  /** From a touch: phones allow sound only after one. */
  wake() { if (this.c) { if (this.c.state !== "running") void this.c.resume(); return; } if (typeof AudioContext === "undefined") return; try { const c = (this.c = new AudioContext()); this.out = c.createGain(); this.out.gain.value = this.off ? 0 : 1; this.out.connect(c.destination); for (const [n, f] of Object.entries(FILES)) void fetch(asset(`/sfx/${f}.mp3`)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((a) => c.decodeAudioData(a)).then((b) => { this.bufs.set(n, b); if (n === "crowd") this.loop(b); }).catch(() => undefined); } catch { this.c = null; } }
  private loop(b: AudioBuffer) { const c = this.c!, s = c.createBufferSource(), g = (this.bed = c.createGain()); s.buffer = b; s.loop = true; g.gain.value = this.want; s.connect(g).connect(this.out!); s.start(); }
  crowd(v: number) { this.want = v; if (this.c && this.bed) this.bed.gain.setTargetAtTime(v, this.c.currentTime, 0.3); }
  play(n: Noise, gain = 0.5, rate = 1) { const c = this.c, b = this.bufs.get(n); if (!c || !b || this.off) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(this.out!); s.start(); }
  /** One step up the scale for every beat of the move. */
  climb(step: number) { const SCALE = [0, 2, 4, 5, 7, 9, 11, 12]; this.play("star", 0.42, 0.75 * 2 ** ((SCALE[step % 7] + 12 * Math.min(1, Math.floor(step / 7)) + Math.max(0, step - 13) * 0.3) / 12)); }
  /** A deep knock under a big number, made on the spot. */
  thump(k = 0.5) { const c = this.c; if (!c || this.off || !this.out) return; const o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.22); g.gain.setValueAtTime(Math.min(0.9, k), t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34); o.connect(g).connect(this.out); o.start(t); o.stop(t + 0.36); }
  /** Something catches fire. */
  whoosh() { const c = this.c; if (!c || this.off || !this.out) return; const n = Math.floor(c.sampleRate * 0.7), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin((i / n) * Math.PI); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime; s.buffer = b; f.type = "bandpass"; f.Q.value = 0.8; f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(1900, t + 0.5); g.gain.value = 0.4; s.connect(f).connect(g).connect(this.out); s.start(t); }
  mute(m: boolean) { this.off = m; if (this.out) this.out.gain.value = m ? 0 : 1; }
  hush(h: boolean) { if (this.c) void (h ? this.c.suspend() : this.c.resume()); }
  dispose() { void this.c?.close(); this.c = null; }
}
