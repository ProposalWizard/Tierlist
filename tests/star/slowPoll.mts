/**
 * tests/star/slowPoll.mts — the gentle poller (17 Dec 2026, FACT-DAT-018).
 * Fakes only: a pretend page and a pretend clock, no browser, no network.
 */
import { FOCUS_MIN_GAP_MS, SLOW_POLL_MS, startSlowPoll, type PollDoc, type PollTimers } from "@/lib/slowPoll";

let failed = 0;
const ok = (c: boolean, what: string) => { if (!c) { failed++; console.error(`  FAIL ${what}`); } else console.log(`  ✓ ${what}`); };

function rig() {
  let clock = 0;
  let tick: (() => void) | null = null;
  let intervalMs = 0;
  const listeners = new Set<() => void>();
  const doc: PollDoc & { visibilityState: string } = {
    visibilityState: "visible",
    addEventListener: (_t, fn) => { listeners.add(fn); },
    removeEventListener: (_t, fn) => { listeners.delete(fn); },
  };
  const timers: PollTimers = {
    setInterval: (fn, ms) => { tick = fn; intervalMs = ms; return 1; },
    clearInterval: () => { tick = null; },
    now: () => clock,
  };
  return {
    doc, timers,
    advance: (ms: number) => { clock += ms; },
    fireTimer: () => tick?.(),
    show: () => { doc.visibilityState = "visible"; listeners.forEach((f) => f()); },
    hide: () => { doc.visibilityState = "hidden"; listeners.forEach((f) => f()); },
    get intervalMs() { return intervalMs; },
    get listening() { return listeners.size; },
    get timerOn() { return tick !== null; },
  };
}

{
  const r = rig(); let calls = 0;
  const stop = startSlowPoll(() => { calls++; }, { doc: r.doc, timers: r.timers });
  ok(r.intervalMs === SLOW_POLL_MS && SLOW_POLL_MS === 180_000, "asks every 3 minutes (it was every minute)");
  ok(calls === 0, "makes no call of its own at the start (the page makes the first one)");
  r.advance(SLOW_POLL_MS); r.fireTimer();
  ok(calls === 1, "a visible tab asks when the timer fires");
  r.advance(FOCUS_MIN_GAP_MS - 1_000); r.hide(); r.show();
  ok(calls === 1, "coming back to a tab that was asked 44 s ago does not ask again");
  r.advance(2_000); r.hide(); r.show();
  ok(calls === 2, "coming back 46 s after the last ask asks once, so the page you look at is fresh");
  r.hide(); r.advance(SLOW_POLL_MS); r.fireTimer();
  ok(calls === 2, "a hidden tab does not ask when the timer fires");
  stop();
  ok(!r.timerOn && r.listening === 0, "stopping removes the timer and the listener");
}

{
  const r = rig(); let calls = 0;
  startSlowPoll(() => { calls++; }, { doc: r.doc, timers: r.timers, ms: 10_000 });
  ok(r.intervalMs === 10_000, "the interval can be set by the caller");
  r.advance(10_000); r.fireTimer();
  ok(calls === 1, "and it still asks on that interval");
}

console.log(failed ? `\n${failed} FAILED` : "\nAll slow-poll checks passed.");
process.exit(failed ? 1 : 0);
