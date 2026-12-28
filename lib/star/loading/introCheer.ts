/**
 * THE OPENING'S CHEER (Harry, 28 Nov 2026: "the lifting of the trophy, celebrations and a cheer"): the game's own
 * stadium cheer (public/sfx/crowd-cheer-stadium.mp3, Settings → Sound effects rules it) swelling up under the
 * trophy lift, then easing away with the fade. Browsers only let a page make a sound after a tap.
 *
 * IN THE GAME IT STARTS ON "TAP TO START" (card B3): the tap is the first moment a new player's browser allows a
 * sound, so the crowd swells as the opening fades and dies away over the main menu (`playTapCheer`). Through the
 * game's one audio output (../audioOut.ts), because an iPhone ignores an <audio> element's volume and would play
 * it at full, with no fade.
 *
 * `startIntroCheer` is the test page's "Play with sound" (/star-loading-dev). Never throws.
 */
import { sfxOn, sfxUrl } from "../sfx";
import { audioContext, resumeAudio } from "../audioOut";

/** The tap's cheer (seconds): up while the opening fades (INTRO.fade), held a breath, then away over the menu. */
export const TAP_CHEER = { up: 0.45, hold: 0.25, away: 2, peak: 0.6 } as const;

/** How loud the tap's cheer is `t` seconds after the tap (0 to peak). */
export function tapCheerLevel(t: number, c = TAP_CHEER): number {
  if (!(t > 0)) return 0;
  if (t < c.up) return c.peak * (t / c.up);
  const down = t - c.up - c.hold;
  if (down <= 0) return c.peak;
  return down >= c.away ? 0 : c.peak * (1 - down / c.away) ** 1.6;
}

let tapBuffer: Promise<AudioBuffer | null> | null = null;
/** Fetch the cheer just before "Tap to start" shows, so it sounds on the tap. Nothing when Sound effects is off. */
export function prepareTapCheer(): void {
  if (tapBuffer || typeof window === "undefined" || typeof fetch === "undefined" || !sfxOn()) return;
  const c = audioContext();
  if (!c) return;
  tapBuffer = fetch(sfxUrl("crowd-cheer-stadium"))
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("no file"))))
    .then((d) => new Promise<AudioBuffer>((res, rej) => {
      // the callback form: old iOS Safari has no promise-returning decodeAudioData
      const p = c.decodeAudioData(d, res, rej);
      if (p && typeof (p as Promise<AudioBuffer>).then === "function") (p as Promise<AudioBuffer>).then(res, rej);
    }))
    .catch(() => null);
}

let tapCheered = false;
/** The "Tap to start" tap (or key): the crowd's cheer, once a visit. Call it inside the tap itself. */
export function playTapCheer(): void {
  if (tapCheered || !cheerAllowed(true)) return;
  tapCheered = true;
  try {
    const c = audioContext();
    if (!c) return;
    resumeAudio();
    prepareTapCheer();
    const t0 = performance.now();
    void Promise.all([tapBuffer, c.state === "running" ? null : c.resume()]).then(([buf]) => {
      const late = (performance.now() - t0) / 1000;
      // a cheer that comes long after the tap is out of place: say nothing
      if (!buf || late > 1.2 || !sfxOn()) return;
      const src = c.createBufferSource(), g = c.createGain(), now = c.currentTime;
      const total = TAP_CHEER.up + TAP_CHEER.hold + TAP_CHEER.away, n = 60;
      src.buffer = buf;
      g.gain.setValueAtTime(0, now);
      for (let i = 1; i <= n; i++) g.gain.linearRampToValueAtTime(tapCheerLevel((i / n) * total), now + (i / n) * total);
      src.connect(g); g.connect(c.destination);
      src.start(now); src.stop(now + total + 0.05);
      try { window.dispatchEvent(new CustomEvent("kib-tap-cheer", { detail: { late } })); } catch { /* old browser */ }
    }).catch(() => { /* still blocked: silent */ });
  } catch { /* never let a sound break the opening */ }
}

export const CHEER = { swell: 1.2, peak: 0.6, fade: 0.5 } as const;

/** May the cheer start now (sound on, and the page already tapped)? */
export function cheerAllowed(fromTap = false): boolean {
  if (typeof window === "undefined" || !sfxOn()) return false;
  if (fromTap) return true;
  const ua = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  return !!ua?.hasBeenActive;
}

/** Start the cheer (if allowed): returns stop(), which eases it away. */
export function startIntroCheer(fromTap = false): () => void {
  if (!cheerAllowed(fromTap)) return () => {};
  try {
    const a = new Audio(sfxUrl("crowd-cheer-stadium"));
    a.volume = 0;
    void a.play().catch(() => {});
    const t0 = performance.now();
    let stopAt: number | null = null, raf = 0;
    const step = () => {
      const t = (performance.now() - t0) / 1000;
      let v = CHEER.peak * Math.min(1, t / CHEER.swell);
      if (stopAt !== null) v *= Math.max(0, 1 - (performance.now() - stopAt) / (CHEER.fade * 1000));
      a.volume = Math.max(0, Math.min(1, v));
      if (stopAt !== null && v <= 0.001) { a.pause(); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => { if (stopAt === null) stopAt = performance.now(); void raf; };
  } catch { return () => {}; }
}
