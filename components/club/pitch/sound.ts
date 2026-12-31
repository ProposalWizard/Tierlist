/** The day's sounds, all the site's own files. */
import { asset } from "@/lib/gameAsset";
const FILES = { tap: "ui-tap", kick: "kick-soft", hit: "kick-hard", pass: "match-pass", net: "goal-net", save: "keeper-save", cheer: "crowd-cheer-stadium", few: "crowd-cheer-small", groan: "crowd-groan", start: "whistle-start", full: "whistle-full", good: "achievement-pop", star: "star-tick", open: "ui-confirm", crowd: "match-crowd" } as const;
export type Noise = keyof typeof FILES;
export class Sound {
  private c: AudioContext | null = null; private bufs = new Map<string, AudioBuffer>(); private bed: GainNode | null = null; private want = 0;
  /** Call from a touch: phones only allow sound after one. */
  wake() {
    if (this.c) { if (this.c.state !== "running") void this.c.resume(); return; } if (typeof AudioContext === "undefined") return; try { const c = (this.c = new AudioContext()); for (const [n, f] of Object.entries(FILES)) void fetch(asset(`/sfx/${f}.mp3`)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((a) => c.decodeAudioData(a)).then((b) => { this.bufs.set(n, b); if (n === "crowd") this.loop(b); }).catch(() => undefined); } catch { this.c = null; }
  }
  private loop(b: AudioBuffer) { const c = this.c!, s = c.createBufferSource(), g = (this.bed = c.createGain()); s.buffer = b; s.loop = true; g.gain.value = this.want; s.connect(g).connect(c.destination); s.start(); }
  /** the crowd behind everything, 0 to 1 */
  crowd(v: number) { this.want = v; if (this.c && this.bed) this.bed.gain.setTargetAtTime(v, this.c.currentTime, 0.4); }
  play(n: Noise, gain = 0.5, rate = 1) { const c = this.c, b = this.bufs.get(n); if (!c || !b) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(c.destination); s.start(); }
  hush(h: boolean) { if (this.c) void (h ? this.c.suspend() : this.c.resume()); }
  dispose() { void this.c?.close(); this.c = null; }
}
