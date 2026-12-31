/** The few sounds the club makes: all of them the site's own files in public/sfx. */
import { asset } from "./asset";
const FILES = { tap: "ui-tap", coin: "coin-in", done: "star-tick", up: "level-up", cheer: "crowd-cheer-small", crowd: "crowd-cheer-stadium", pop: "achievement-pop", thump: "kick-soft" } as const;
export type Noise = keyof typeof FILES;
export class Sound {
  private c: AudioContext | null = null; private bufs = new Map<string, AudioBuffer>(); private last = 0;
  constructor(public muted: boolean) {}
  /** Call from a touch: phones only allow sound after one. */
  wake() {
    if (this.c) { if (this.c.state === "suspended") void this.c.resume(); return; } if (typeof AudioContext === "undefined") return; const c = (this.c = new AudioContext());
    for (const [n, f] of Object.entries(FILES)) void fetch(asset(`/sfx/${f}.mp3`)).then((r) => r.arrayBuffer()).then((a) => c.decodeAudioData(a)).then((b) => this.bufs.set(n, b)).catch(() => undefined);
  }
  play(n: Noise, gain = 0.5, rate = 1) { const c = this.c, b = this.bufs.get(n); if (!c || !b || this.muted || c.currentTime - this.last < 0.03) return; this.last = c.currentTime; const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(c.destination); s.start(); }
  hush(h: boolean) { if (this.c) void (h ? this.c.suspend() : this.c.resume()); }
  dispose() { void this.c?.close(); this.c = null; }
}
