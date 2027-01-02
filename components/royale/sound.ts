/** All the site's own sound files, each hit a little different from the last. */
import { asset } from "./asset";
const FILES = { tap: "ui-tap", coin: "coin-in", star: "star-tick", up: "level-up", kick: "kick-soft", hit: "kick-hard", pass: "match-pass", net: "goal-net", save: "keeper-save", cheer: "crowd-cheer-stadium", few: "crowd-cheer-small", groan: "crowd-groan", start: "whistle-start", full: "whistle-full", good: "achievement-pop", open: "ui-confirm", crowd: "match-crowd" } as const;
export type Noise = keyof typeof FILES;
export class Sound {
  private c: AudioContext | null = null; private out: GainNode | null = null; private bufs = new Map<string, AudioBuffer>(); private bed: GainNode | null = null; private want = 0; private last = new Map<string, number>(); off = false;
  /** Call from a touch: phones only allow sound after one. */
  wake() {
    if (this.c) { if (this.c.state !== "running" && !this.off) void this.c.resume(); return; } if (typeof AudioContext === "undefined") return;
    try { const c = (this.c = new AudioContext()), press = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = this.off ? 0 : 1; this.out.connect(press).connect(c.destination); for (const [n, f] of Object.entries(FILES)) void fetch(asset(`/sfx/${f}.mp3`)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((a) => c.decodeAudioData(a)).then((b) => { this.bufs.set(n, b); if (n === "crowd") this.loop(b); }).catch(() => undefined); } catch { this.c = null; }
  }
  private loop(b: AudioBuffer) { const c = this.c!, s = c.createBufferSource(), g = (this.bed = c.createGain()); s.buffer = b; s.loop = true; g.gain.value = this.want; s.connect(g).connect(this.out!); s.start(); }
  /** the crowd behind everything, 0 to 1 */
  crowd(v: number) { this.want = v; if (this.c && this.bed) this.bed.gain.setTargetAtTime(v, this.c.currentTime, 0.4); }
  /** `apart`: the same noise is not played again within so many seconds */
  play(n: Noise, gain = 0.5, rate = 1, apart = 0.04) { const c = this.c, b = this.bufs.get(n); if (!c || !b || this.off) return; const t = c.currentTime; if (t - (this.last.get(n) ?? -9) < apart) return; this.last.set(n, t); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate * (0.94 + Math.random() * 0.12); g.gain.value = gain; s.connect(g).connect(this.out!); s.start(); }
  /** a low thump under a heavy hit, made here */
  thump(k = 1) { const c = this.c; if (!c || this.off) return; const t = c.currentTime; if (t - (this.last.get("thump") ?? -9) < 0.07) return; this.last.set("thump", t); const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.22); g.gain.setValueAtTime(0.5 * k, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g).connect(this.out!); o.start(t); o.stop(t + 0.32); }
  /** wood and brick coming down, made here */
  crash(k = 1) { const c = this.c; if (!c || this.off) return; const t = c.currentTime; if (t - (this.last.get("crash") ?? -9) < 0.09) return; this.last.set("crash", t); const n = Math.floor(c.sampleRate * 0.5), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2.4 * (Math.random() < 0.06 ? 1.6 : 0.6); const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = "lowpass"; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(380, t + 0.45); g.gain.value = 0.55 * k; s.connect(f).connect(g).connect(this.out!); s.start(); }
  mute(off: boolean) { this.off = off; if (this.out) this.out.gain.value = off ? 0 : 1; }
  hush(h: boolean) { if (this.c) void (h ? this.c.suspend() : this.c.resume()); }
  dispose() { void this.c?.close(); this.c = null; }
}
