/** Wood on stone, made on the spot, and a few of the site's own sounds for the crowd and the whistle. */
import { asset } from "@/lib/gameAsset";
export const FILES = { net: "goal-net", cheer: "crowd-cheer-stadium", groan: "crowd-groan", whistle: "whistle-start", full: "whistle-full" } as const;
export type Noise = "lift" | "set" | "hit" | "kick" | "net" | "off" | "back" | "pick" | "no" | "warn" | "win" | "lose" | "whistle" | "full" | "tick";
export class Sound {
  private c: AudioContext | null = null; private bufs = new Map<string, AudioBuffer>(); private room: GainNode | null = null; private dust: AudioBuffer | null = null; on = true;
  /** Call from a touch: phones only allow sound after one. */
  wake() {
    if (this.c) { if (this.c.state === "suspended") void this.c.resume(); return; } if (typeof AudioContext === "undefined") return;
    try { const c = (this.c = new AudioContext()); this.room = c.createGain(); this.room.gain.value = 0.8; this.room.connect(c.destination); const d = (this.dust = c.createBuffer(1, c.sampleRate * 0.4, c.sampleRate)).getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; for (const [n, f] of Object.entries(FILES)) void fetch(asset(`/sfx/${f}.mp3`)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(f)))).then((a) => c.decodeAudioData(a)).then((b) => this.bufs.set(n, b)).catch(() => undefined); } catch { this.c = null; }
  }
  /** a knock: a few notes the block rings at, dying fast, and the click of the touch */
  private knock(gain: number, k: number, ring: number, wait = 0) {
    const c = this.c!, t = c.currentTime + wait, r = 0.97 + Math.random() * 0.06; for (const [f, a, d] of [[310, 1, 0.085], [742, 0.55, 0.05], [1480, 0.35, 0.028], [2630, 0.18, 0.014]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * k * r * 1.06, t); o.frequency.exponentialRampToValueAtTime(f * k * r, t + 0.02); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain * a * 0.5, t + 0.0015); g.gain.exponentialRampToValueAtTime(0.0001, t + d * ring + 0.02); o.connect(g).connect(this.room!); o.start(t); o.stop(t + d * ring + 0.05); }
    this.hiss(gain * 0.5, 2600 * k, 0.012, t);
  }
  /** weight: a low note that drops */
  private thud(gain: number, f: number, d: number) { const c = this.c!, t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 2, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + d); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.05); o.connect(g).connect(this.room!); o.start(t); o.stop(t + d + 0.08); }
  private hiss(gain: number, f: number, d: number, t: number, q = 0.7) { const c = this.c!, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.dust; b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b).connect(g).connect(this.room!); s.start(t, Math.random() * 0.1, d + 0.02); }
  private file(n: string, gain: number, wait = 0) { const c = this.c!, b = this.bufs.get(n); if (!b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = gain; s.connect(g).connect(this.room!); s.start(c.currentTime + wait); }
  play(n: Noise) {
    if (!this.on || !this.c || this.c.state !== "running") return;
    if (n === "pick") this.knock(0.2, 1.5, 0.6); else if (n === "lift") this.hiss(0.05, 900, 0.09, this.c.currentTime); else if (n === "set") this.knock(0.55, 1, 1); else if (n === "hit") { const t = this.c.currentTime; this.thud(0.9, 74, 0.2); this.knock(0.9, 0.75, 1.5); this.knock(0.5, 1.25, 1, 0.03); this.hiss(0.5, 3200, 0.16, t + 0.01); for (let i = 0; i < 6; i++) this.knock(0.1 + Math.random() * 0.1, 2 + Math.random() * 1.6, 0.5, 0.12 + Math.random() * 0.34); } else if (n === "kick") { this.thud(0.8, 92, 0.14); this.knock(0.35, 1.5, 0.6); this.hiss(0.1, 700, 0.35, this.c.currentTime + 0.02, 1.5); } else if (n === "whistle") this.file("whistle", 0.22); else if (n === "full") this.file("full", 0.3); else if (n === "tick") this.knock(0.16, 2.4, 0.5);
    else if (n === "off") { this.knock(0.4, 1.15, 0.9); this.knock(0.2, 1.3, 0.7, 0.07); } else if (n === "back") this.knock(0.28, 0.9 + Math.random() * 0.4, 0.8); else if (n === "no") this.knock(0.25, 0.6, 0.7); else if (n === "warn") { this.knock(0.35, 1.9, 1.8); this.knock(0.35, 1.9, 1.8, 0.13); }
    else if (n === "net") { this.thud(0.7, 60, 0.3); this.file("net", 0.9); } else if (n === "win") this.file("cheer", 0.75); else if (n === "lose") this.file("groan", 0.45);
  }
  hush(h: boolean) { if (this.c) void (h ? this.c.suspend() : this.c.resume()); }
  dispose() { void this.c?.close(); this.c = null; }
}
