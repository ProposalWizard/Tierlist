"use client";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { CareerState, Fixture, StarPhase } from "./types";
import { nationOf } from "./competitions";
import { askToKeepSaves } from "./keepStorage";
import { markMatchOver, markMatchStarted, setMatchRunning } from "./matchMark";

// Before the match screen's own first effect, which already knows the minute a substitute comes on.
const useBefore = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Keeps lib/star/matchMark.ts in step with the page: a note at kick-off, gone at full time. */
export function useMatchMark(phase: StarPhase, career: CareerState | null, next: Fixture | null, scope: () => string): void {
  const playing = useRef(false);
  const on = phase === "match" && !!career && !!next;
  useBefore(() => {
    // The farewell match is played on this page too: a refresh loses it the same way.
    setMatchRunning(on || phase === "farewell-match");
    if (on && career && next && !playing.current) {
      playing.current = true;
      markMatchStarted(scope(), career, next, next.kind === "international" ? nationOf(career) : career.player.club);
    } else if (!on && playing.current) {
      playing.current = false;
      markMatchOver();
      void askToKeepSaves(); // once per device, after a match
    }
  }, [on, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => setMatchRunning(false), []);
}
