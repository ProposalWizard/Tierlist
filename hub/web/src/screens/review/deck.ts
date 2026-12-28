/**
 * The player's engine: exact single pictures, parts that repeat, playing backwards, and two videos kept in step.
 * No React in here. Screens read `state` with useDeck(), and the running time with useClock().
 */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { frameOf, middleOf, type Film } from "../../../../shared/film";
import { keep } from "../../lib/look";

export type Part = readonly [number, number];
export interface State {
  ready: boolean; playing: boolean; /** Playing backwards. */ back: boolean; stalled: boolean; /** Why nothing can be shown. */ broken: "kind" | "line" | null;
  seconds: number; rate: number; loop: boolean; part: Part | null; muted: boolean; volume: number; /** Which of the two is heard. */ heard: 0 | 1;
  /** Pictures a second, once the file has said. */ fps: number | null;
}
interface Side { el: HTMLVideoElement; film: Film | null; /** How far this browser's clock is from the file's own. */ shift: number; /** The picture on the screen, by the browser's own word. */ shown: number | null; off: () => void }
export const RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export class Deck {
  state: State = { ready: false, playing: false, back: false, stalled: false, broken: null, seconds: 0, rate: 1, loop: false, part: null, muted: keep.get("muted") === "1", volume: clamp(Number(keep.get("volume") ?? 1) || 1, 0.05, 1), heard: 0, fps: null };
  private sides: [Side | null, Side | null] = [null, null]; private ears = new Set<() => void>(); private clocks = new Set<(t: number) => void>();
  /** Where we want to be, until the browser has got there. */ private want: number | null = null; private raf = 0; private slow = 0; private boost = 1;

  listen = (f: () => void) => { this.ears.add(f); return () => { this.ears.delete(f); }; };
  onTime = (f: (t: number) => void) => { this.clocks.add(f); f(this.time); return () => { this.clocks.delete(f); }; };
  private set(p: Partial<State>) { let same = true; for (const k in p) if (this.state[k as keyof State] !== p[k as keyof State]) same = false; if (same) return; this.state = { ...this.state, ...p }; this.ears.forEach((f) => f()); }
  private tell() { const t = this.time; this.clocks.forEach((f) => f(t)); }

  /** The longer of the two leads, so the clock runs to the very end. */
  private get lead(): Side | null { const [a, b] = this.sides; return !a || (b && (b.el.duration || 0) > (a.el.duration || 0) + 0.05) ? (b ?? a) : a; }
  private get all() { return this.sides.filter((s): s is Side => !!s); }
  get time(): number { return this.want ?? this.lead?.el.currentTime ?? 0; }
  private get end(): number { return Math.max(0, this.state.seconds - 0.001); }

  /* ------------------------------------------------ the video elements */
  attach(i: 0 | 1, el: HTMLVideoElement, start = 0): () => void {
    const side: Side = { el, film: null, shift: 0, shown: null, off: () => {} }, on = (name: string, f: () => void) => { el.addEventListener(name, f); return () => el.removeEventListener(name, f); }; let first = start, again = 0;
    if (i === 0) this.set({ ready: false, broken: null, fps: null });
    const length = () => { const d = Math.max(...this.all.map((s) => (Number.isFinite(s.el.duration) ? s.el.duration : 0)), 0); if (d) this.set({ seconds: d }); };
    const quiet = () => { clearTimeout(this.slow); this.slow = 0; this.set({ stalled: false }); }, wait = () => { if (!this.slow) this.slow = window.setTimeout(() => this.set({ stalled: true }), 350); };
    const offs = [
      on("loadedmetadata", () => { again = 0; length(); el.playbackRate = this.state.rate; this.sound(); if (first) { this.want = clamp(first, 0, this.end); first = 0; } if (this.want === null && i === 1) this.want = this.time; if (this.want !== null) { this.go(side); this.landed(); } this.set({ broken: el.videoWidth ? null : "kind" }); this.tell(); }),
      on("durationchange", length), on("loadeddata", () => { quiet(); this.set({ ready: true }); this.tell(); }),
      on("seeked", () => { quiet(); this.landed(); }), on("canplay", quiet), on("playing", quiet), on("waiting", wait), on("seeking", wait),
      on("play", () => { if (side === this.lead) { this.set({ playing: true, back: false }); this.run(); } }),
      on("pause", () => { if (side === this.lead && !el.ended) this.stopped(); }),
      on("ended", () => { if (side !== this.lead) return; if (this.state.loop) { this.seek(this.state.part?.[0] ?? 0); void this.play(); } else this.stopped(); }),
      on("timeupdate", () => { if (!this.raf) this.tell(); }),
      on("error", () => { const code = el.error?.code; if (code === 2 || !navigator.onLine) { this.set({ broken: "line", playing: false }); if (again++ < 6) setTimeout(() => { if (el.error) this.retry(); }, 1500 * again); } else this.set({ broken: "kind", playing: false, stalled: false }); }),
    ];
    if ("requestVideoFrameCallback" in el) { let id = 0; const next = () => { id = el.requestVideoFrameCallback((_, m) => { side.shown = m.mediaTime; this.settle(side); next(); }); }; next(); offs.push(() => el.cancelVideoFrameCallback(id)); }
    side.off = () => { offs.forEach((f) => f()); clearTimeout(this.slow); this.slow = 0; }; this.sides[i]?.off(); this.sides[i] = side; if (el.readyState >= 1) el.dispatchEvent(new Event("loadedmetadata")); if (el.readyState >= 2) this.set({ ready: true });
    return () => { side.off(); if (this.sides[i] === side) { this.sides[i] = null; if (i === 0) this.set({ ready: false, playing: false, stalled: false }); length(); } };
  }
  /** What the file says about its own pictures, once it has been read. */
  know(i: 0 | 1, film: Film | null) { const s = this.sides[i]; if (!s) return; s.film = film?.times ? film : null; this.settle(s); if (i === 0) this.set({ fps: film?.fps ?? null }); if (!this.state.playing && !this.state.back && this.state.ready && this.want === null && this.time > 0) this.to(this.time); this.tell(); }
  /** Some files start a hair later in one browser than in another. The first picture shown tells by how much. */
  private settle(s: Side) { const t = s.film?.times; if (!t || s.shown === null) return; const i = frameOf(t, s.shown - s.shift + 0.002), off = s.shown - t[i]!; if (Math.abs(off) < (t.length > 1 ? (t[t.length - 1]! - t[0]!) / (t.length - 1) : 0.03)) s.shift = off; }
  retry() { const t = this.time; this.want = t; this.set({ broken: null }); for (const s of this.all) if (s.el.error) s.el.load(); }

  /* ------------------------------------------------ moving */
  private go(s: Side) { if (this.want === null || s.el.readyState < 1) return; const to = Math.min(this.want, Math.max(0, (s.el.duration || 0) - 0.001)); if (!s.el.seeking && Math.abs(s.el.currentTime - to) > 0.0005) s.el.currentTime = to; }
  private landed() {
    const w = this.want; if (w === null) return; let busy = false;
    for (const s of this.all) { if (s.el.seeking) { busy = true; continue; } const to = Math.min(w, Math.max(0, (s.el.duration || 0) - 0.001)); const off = s.el.currentTime - to; if (off < -0.004 || off > (s.el.paused ? 0.004 : 0.5)) { this.go(s); busy ||= s.el.seeking; } }
    if (!busy) this.want = null; this.tell();
  }
  /** Jumps to a moment. Fast moves (dragging the line) only ask for the newest place. */
  seek(s: number) { this.want = clamp(s, 0, this.end); for (const x of this.all) this.go(x); if (this.all.every((x) => !x.el.seeking && x.el.readyState >= 1)) this.want = null; this.tell(); }
  /** Jumps to a moment and lands in the middle of the picture shown then. */
  to(s: number) { const l = this.lead, t = l?.film?.times; this.seek(t && l ? middleOf(t, frameOf(t, s - l.shift)) + l.shift : s); }
  /** One picture on or back. */
  step(n: number) {
    this.halt(); const l = this.lead; if (!l) return; const t = l.film?.times, now = this.time;
    if (t) { const i = clamp(frameOf(t, now - l.shift) + n, 0, t.length - 1); this.seek(middleOf(t, i) + l.shift); } else this.seek(now + n / (this.state.fps ?? 30));
  }
  jump(s: number) { this.to(this.time + s); }
  /** Which picture is on the screen, counted from 1. Null when the file doesn't list them. */
  frame(at = this.time): number | null { const l = this.lead, t = l?.film?.times; return t && l ? frameOf(t, at - l.shift) + 1 : null; }

  /* ------------------------------------------------ playing */
  async play(boost = 1) {
    const { part, loop, seconds } = this.state, now = this.time; this.stopBack(); this.boost = boost;
    if (seconds && now >= seconds - 0.05) this.seek(loop && part ? part[0] : 0); else if (loop && part && (now < part[0] - 0.05 || now >= part[1] - 0.02)) this.seek(part[0]);
    const at = this.time; for (const s of this.all) { s.el.playbackRate = this.state.rate * boost; if (at < (s.el.duration || Infinity) - 0.05) s.el.play().catch((e: Error) => { if (e.name === "NotSupportedError") this.set({ broken: "kind" }); }); }
  }
  /** Stops, exactly on the picture you see. */
  pause() { this.halt(); }
  private halt() { this.stopBack(); for (const s of this.all) if (!s.el.paused) s.el.pause(); }
  toggle() { if (this.state.playing || this.state.back) this.pause(); else void this.play(); }
  private stopped() {
    cancelAnimationFrame(this.raf); this.raf = 0; const l = this.lead, t = l?.film?.times; this.set({ playing: false });
    if (l && t && this.want === null && !l.el.ended) { const seen = l.shown !== null && Math.abs(l.shown - l.el.currentTime) < 0.25 ? l.shown + 0.001 : l.el.currentTime; this.seek(middleOf(t, frameOf(t, seen - l.shift)) + l.shift); } else if (l) { for (const s of this.all) if (s !== l) { this.want ??= l.el.currentTime; this.go(s); } this.landed(); }
    this.tell();
  }
  private run() {
    cancelAnimationFrame(this.raf); const tick = () => {
      const l = this.lead; if (!l || l.el.paused) { this.raf = 0; return; } const now = this.time, { part, loop } = this.state; this.tell();
      if (loop && part && this.want === null && (now >= part[1] || now < part[0] - 0.3)) this.seek(part[0]);
      for (const s of this.all) if (s !== l && !s.el.seeking && this.want === null) { const d = s.el.currentTime - l.el.currentTime, over = l.el.currentTime >= (s.el.duration || 0) - 0.05, r = this.state.rate * this.boost; if (over) { if (!s.el.paused) s.el.pause(); continue; } if (s.el.paused) { s.el.currentTime = l.el.currentTime; void s.el.play().catch(() => {}); } else if (Math.abs(d) > 0.3) s.el.currentTime = l.el.currentTime + 0.05; else s.el.playbackRate = clamp(Math.abs(d) < 0.012 ? r : r * (1 - clamp(d * 3, -0.15, 0.15)), 0.1, 8); }
      this.raf = requestAnimationFrame(tick);
    }; this.raf = requestAnimationFrame(tick);
  }
  /* Browsers can't play backwards, so it is a quick run of single pictures, as fast as this device manages. */
  private rewind = 0; private speed = 0;
  backwards() {
    const speed = this.state.back ? Math.min(4, this.speed * 2) : 1; this.halt(); this.speed = speed; const from = this.time, t0 = performance.now(); this.set({ back: true });
    const go = () => { const to = from - ((performance.now() - t0) / 1000) * speed; if (to <= 0) { this.stopBack(); this.seek(0); return; } this.seek(to); this.rewind = requestAnimationFrame(go); }; this.rewind = requestAnimationFrame(go);
  }
  private stopBack() { if (!this.state.back) return; cancelAnimationFrame(this.rewind); this.set({ back: false }); this.to(this.time); }
  /** L: play, and faster each time it is pressed. */
  forwards() { const { playing } = this.state; void this.play(playing ? (this.boost >= 4 ? 4 : this.boost * 2) : 1); }

  /* ------------------------------------------------ settings */
  rate(rate: number) { this.boost = 1; for (const s of this.all) s.el.playbackRate = rate; this.set({ rate }); }
  loop(loop = !this.state.loop) { this.set({ loop }); }
  part(part: Part | null) { this.set({ part }); }
  mute(muted = !this.state.muted) { keep.set("muted", muted ? "1" : null); this.set({ muted }); this.sound(); }
  /** All the way down is the same as off, so the button beside it brings back what you had. */
  volume(volume: number) { if (!volume) return this.mute(true); keep.set("volume", String(volume)); this.set({ volume }); this.mute(false); }
  hear(heard: 0 | 1) { this.set({ heard }); this.sound(); }
  private sound() { this.sides.forEach((s, i) => { if (s) { s.el.muted = this.state.muted || (!!this.sides[0] && !!this.sides[1] && i !== this.state.heard); s.el.volume = this.state.volume; } }); }
  close() { cancelAnimationFrame(this.raf); cancelAnimationFrame(this.rewind); this.all.forEach((s) => s.off()); }
}

export const useDeck = (d: Deck): State => useSyncExternalStore(d.listen, () => d.state);
/** Runs `f` with the time now, on every picture while it plays. For moving a line or changing a number without drawing the whole screen again. */
export function useClock(d: Deck, f: (t: number) => void) { const now = useRef(f); now.current = f; useEffect(() => d.onTime((t) => now.current(t)), [d]); }
