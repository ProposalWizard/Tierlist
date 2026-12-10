/**
 * MSS KICK IMPACT (Mikey, 4 Dec 2026): the sound and the shake of a boot
 * hitting a ball. A short low thump made in the browser (no file to load), and
 * a decaying camera shake. The hit-stop (a very short freeze) lives in the
 * match's clock (CanvasMatch, `EngineFrameObserver.hitStop`). Looks and sound
 * only: nothing here touches the ball.
 */
import { sfxOn } from "../../sfx";

let ctx: AudioContext | null = null;

/** A low thump, louder for a harder strike (power 0..1). */
export function kickThump(power: number): void {
  try {
    if (typeof window === "undefined" || !sfxOn()) return;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime, p = Math.max(0.2, Math.min(1, power));
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.55 * p, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.22);
  } catch { /* a phone that will not play it */ }
}

/** The shake's strength (m) at `age` seconds into it, for a strike of this power. Zero after SHAKE_S. */
export const SHAKE_S = 0.16;
export function shakeAmount(age: number, power: number): number {
  if (age < 0 || age >= SHAKE_S) return 0;
  const k = 1 - age / SHAKE_S;
  return 0.09 * Math.max(0.3, Math.min(1, power)) * k * k;
}
