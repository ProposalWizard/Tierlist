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
  mute(m: boolean) { this.off = m; if (this.out) this.out.gain.value = m ? 0 : 1; }
  hush(h: boolean) { if (this.c) void (h ? this.c.suspend() : this.c.resume()); }
  dispose() { void this.c?.close(); this.c = null; }
}
