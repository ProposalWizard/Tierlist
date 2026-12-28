"use client";
/**
 * The speed test's host (Harry, 28 Nov 2026). Mounted once in the game's layout; renders nothing and
 * loads nothing until a test starts: Settings → 🛠 Dev → Start speed test, the admin tab's Speed test
 * buttons, ?speedtest=free|guided|tour (team accounts and ?fps=1 phones only), or a test this tab was already
 * running before a reload. Then it loads the test (lib/star/speedTestRun.ts) and its dot and card
 * (components/star/SpeedTest.tsx) as a separate file, so the game's first load does not grow.
 */
import { useEffect } from "react";
import { SPEED_TEST_OPEN, speedTestStored, type SpeedTestMode } from "@/lib/star/speedTestKick";

type Ui = typeof import("./SpeedTest");

export default function SpeedTestHost() {
  useEffect(() => {
    const w = window as Window & { __speedTestHost?: boolean };
    w.__speedTestHost = true;
    let ui: Promise<Ui> | null = null;
    const load = () => (ui ??= import("./SpeedTest").then((m) => { m.mountSpeedTest(); return m; }));
    const start = (mode: SpeedTestMode) => { void load().then((m) => m.start(mode)); };

    if (speedTestStored()) void load().then((m) => m.resume());
    else {
      const q = new URLSearchParams(window.location.search).get("speedtest");
      if (q === "free" || q === "guided" || q === "tour" || q === "1") {
        // only the team (admins, testers; any local dev build) or a phone with the speed readout on
        void Promise.all([import("@/lib/useIsAdmin"), import("@/lib/star/three3d/frameMeterPref")])
          .then(async ([a, f]) => ((await a.isTesterNow()) || f.frameMeterOn()))
          .then((ok) => {
            if (!ok) return;
            const u = new URL(window.location.href);
            u.searchParams.delete("speedtest");
            window.history.replaceState(window.history.state, "", u.toString());
            if (q === "tour") void load().then((m) => m.start("guided", true));
            else start(q === "guided" ? "guided" : "free");
          })
          .catch(() => { /* not team */ });
      }
    }
    const on = (e: Event) => start(((e as CustomEvent<{ mode?: SpeedTestMode }>).detail?.mode) === "guided" ? "guided" : "free");
    window.addEventListener(SPEED_TEST_OPEN, on);
    return () => { window.removeEventListener(SPEED_TEST_OPEN, on); w.__speedTestHost = false; };
  }, []);
  return null;
}
