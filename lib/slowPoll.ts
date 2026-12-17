/**
 * lib/slowPoll.ts — ask the server again now and then, but gently (Mikey, 17 Dec 2026).
 *
 * The site was paused on Vercel's free plan because its 4 hours of function
 * processor time ran out (FACT-DAT-018). Admin and team pages used to ask the
 * server every 60 seconds, one page left open all day = 1,440 calls a day.
 * This helper is the one place that decides how often a page may ask again:
 *   - every 3 minutes, and only while the tab is on screen;
 *   - and once when you come back to the tab, if the data is 45 seconds old or more,
 *     so a page you look at is still fresh.
 * Pure: the document and the timers can be handed in, so the test needs no browser.
 */

/** How often a visible page asks again. */
export const SLOW_POLL_MS = 3 * 60_000;
/** Coming back to a tab refreshes only if the last ask was at least this long ago. */
export const FOCUS_MIN_GAP_MS = 45_000;

export interface PollDoc {
  visibilityState: string;
  addEventListener(type: "visibilitychange", fn: () => void): void;
  removeEventListener(type: "visibilitychange", fn: () => void): void;
}

export interface PollTimers {
  setInterval(fn: () => void, ms: number): unknown;
  clearInterval(id: unknown): void;
  now(): number;
}

export interface SlowPollOptions {
  ms?: number;
  doc?: PollDoc;
  timers?: PollTimers;
}

const browserTimers: PollTimers = {
  setInterval: (fn, ms) => setInterval(fn, ms),
  clearInterval: (id) => clearInterval(id as ReturnType<typeof setInterval>),
  now: () => Date.now(),
};

/**
 * Call `load` again every `ms` while the tab is visible, and when the tab comes
 * back into view after FOCUS_MIN_GAP_MS. The caller makes its own first call
 * (the clock starts when this is called). Returns the function that stops it.
 */
export function startSlowPoll(load: () => void, opt: SlowPollOptions = {}): () => void {
  const ms = opt.ms ?? SLOW_POLL_MS;
  const doc = opt.doc ?? (document as unknown as PollDoc);
  const t = opt.timers ?? browserTimers;
  let last = t.now();
  const run = () => { last = t.now(); load(); };
  const id = t.setInterval(() => { if (doc.visibilityState === "visible") run(); }, ms);
  const onShow = () => { if (doc.visibilityState === "visible" && t.now() - last >= FOCUS_MIN_GAP_MS) run(); };
  doc.addEventListener("visibilitychange", onShow);
  return () => { t.clearInterval(id); doc.removeEventListener("visibilitychange", onShow); };
}
