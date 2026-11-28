/**
 * The speed test's start button, anywhere (Settings → 🛠 Dev, the admin tab). Tiny on purpose: it loads
 * nothing. On the game's page the host (components/star/SpeedTestHost.tsx) hears the event and loads the
 * test; anywhere else it opens the game with ?speedtest=free|guided, and the host starts it there.
 */
export type SpeedTestMode = "free" | "guided";
export const SPEED_TEST_OPEN = "kib-speedtest-open";
/** Where a running test keeps itself in this tab (lib/star/speedTestRun.ts uses the same key). */
export const SPEED_TEST_STORE = "kib-speedtest-v1";

export function startSpeedTestSoon(mode: SpeedTestMode = "free"): void {
  if (typeof window === "undefined") return;
  if ((window as Window & { __speedTestHost?: boolean }).__speedTestHost) {
    window.dispatchEvent(new CustomEvent(SPEED_TEST_OPEN, { detail: { mode } }));
    return;
  }
  window.location.href = `/road-to-the-golden-ball?speedtest=${mode}`;
}

/** A test is running (or its card is up) in this tab: the host loads the test straight away. */
export function speedTestStored(): boolean {
  try { return !!sessionStorage.getItem(SPEED_TEST_STORE); } catch { return false; }
}
