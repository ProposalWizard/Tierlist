"use client";

/**
 * "Loading your career" (card B5): the opening's golden ball, already at its last pose, while another save loads.
 * When it shows and for how long: lib/star/loading/careerWait.ts and noFlash.ts. Mounted once beside the opening
 * (app/star-dev/page.tsx), over whatever the page is drawing, so it can fade onto the game.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { CAREER_WAIT, useCareerWait } from "@/lib/star/loading/careerWait";
import { NO_FLASH, curtainStep, type CurtainClock, type CurtainView } from "@/lib/star/loading/noFlash";
import { introGateOpen } from "@/lib/star/loading/introGate";
import { curtainUp } from "@/lib/star/loading/state";
import { IconMotion } from "./BootScreen";
import "./curtain.css";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export default function CareerWait() {
  const wait = useCareerWait();
  const clock = useRef<(CurtainClock & { delay: number }) | null>(null);
  const [view, setView] = useState<CurtainView>("none");
  const [tick, setTick] = useState(0);

  // a wait begins or ends (the opening's own first load is not one)
  useIso(() => {
    const now = performance.now();
    if (wait.loading) {
      if (introGateOpen()) clock.current = { t0: now, shownAt: clock.current?.shownAt ?? null, readyAt: null, delay: wait.menu ? CAREER_WAIT.menu : CAREER_WAIT.other };
    } else if (clock.current && clock.current.readyAt === null) clock.current.readyAt = now;
    setTick((n) => n + 1);
  }, [wait.loading, wait.menu]);

  useIso(() => {
    const c = clock.current;
    if (!c) return;
    const now = performance.now();
    const st = curtainStep(c, now, false, { ...NO_FLASH, delay: c.delay } as typeof NO_FLASH);
    c.shownAt = st.shownAt;
    setView(st.view);
    if (st.view === "none" && c.readyAt !== null && st.next === null) clock.current = null;
    if (st.next === null) return;
    const id = window.setTimeout(() => setTick((n) => n + 1), Math.max(0, st.next - now) + 4);
    return () => clearTimeout(id);
  }, [tick]);

  const showing = view !== "none";
  useEffect(() => (showing ? curtainUp() : undefined), [showing]); // tips and pop-ups wait (lib/star/loading/state.ts)
  // under the delay the main menu is still on the screen: nothing on it may be pressed while a save is loading
  if (!showing) return wait.loading && wait.menu ? <div className="fixed inset-0 z-[8999]" aria-hidden data-career-wait /> : null;
  return (
    <div className={`lc-root lc-career ${pitchFont.variable} ${view === "fading" ? "lc-out" : ""}`} data-kib-curtain="career" role="status" aria-busy={view === "on"}>
      <IconMotion style={{ display: "block" }} />
      <div className="lc-career-say">Loading your career</div>
      {/* a signal that never answers: the opening's own way out, after the same wait */}
      <div className="lc-bt-slow">Taking a while? <a href="">Reload</a></div>
    </div>
  );
}
