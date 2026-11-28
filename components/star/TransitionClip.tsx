"use client";

/**
 * A TRANSITION CLIP over the screen (Harry, 28 Nov 2026: "tiny cut scenes directly for those specific
 * loading screen transitions"; lib/star/transitions/plan.ts).
 *
 *   <TransitionClip career={career} kind="garden-car" onDone={() => setClip(null)} />
 *
 * Mount it over the place that is loading. It covers the phone from its first frame (black, with
 * Skip), builds the cut scene on its own renderer (the place under it takes the shared one), plays
 * it, and at the end hands over: once the place under it says it is ready (state.ts placeLoading),
 * a short fade and `onDone`. While it is up the place's own loading screen stays down (the clip is
 * the wait) and the drive's clock is held. Skip works from the first frame. If the clip cannot be
 * built in time (a slow phone) it steps aside and the loading screen takes over.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import { nativeFor, transitionScript, type TransitionKind, type TransitionNative } from "@/lib/star/transitions/plan";
import { placeStillLoading, transitionUp } from "@/lib/star/loading/state";
import { kitsOf } from "@/lib/star/kits";
import { skinToneHex, hairColourHex, resolveHairStyle } from "@/lib/star/playerIdentity";

/**
 * Longest it waits for the place after the clip ends, and for the clip to be built (ms). ONE WAIT, NOT TWO (sweep
 * fix, 28 Nov 2026: garden -> house was the clip, then the house's loading screen): the clip holds its last frame
 * until the place is ready, so the loading screen only comes for a place still not ready after HANDOVER_WAIT.
 */
export const HANDOVER_WAIT = 20000;
export const BUILD_WAIT = 3500;
export const OUT_FADE = 260;

export interface TransitionClipProps {
  career: CareerState;
  kind: TransitionKind;
  onDone: (r: { skipped: boolean }) => void;
  /** The test page: start paused at this second (stills), never hand over. */
  holdAt?: number;
  /** The test page: no place under it, so don't wait for one. */
  noPlace?: boolean;
}

export function wearFor(career: CareerState, n: TransitionNative) {
  return {
    worn: n.worn, kits: kitsOf(career.player.club), number: null,
    skin: skinToneHex(career.player.skinTone), hair: hairColourHex(career.player.hairColour), hairStyle: resolveHairStyle(career.player.hairStyle),
    cloth: n.cloth, outline: 0, castShadow: true,
  };
}

export default function TransitionClip({ career, kind, onDone, holdAt, noPlace }: TransitionClipProps) {
  const holder = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"building" | "playing" | "ended" | "out">("building");
  const done = useRef(false);
  const cb = useRef(onDone); cb.current = onDone;
  const native = useMemo(() => nativeFor(career, kind), []); // eslint-disable-line react-hooks/exhaustive-deps
  // the street round the set (lib/star/neighbourhood): this career's own world map, before the set is built
  // (?nb=0 on a test page: the set alone, for before/after stills)
  const around = useMemo(() => (typeof window === "undefined" || /[?&]nb=0/.test(window.location.search) ? Promise.resolve() : import("@/lib/star/neighbourhood/forCareer").then(({ mapForCareer }) => {
    const m = mapForCareer(career);
    return import("@/lib/star/neighbourhood/surroundings").then((s) => s.installClipSurroundings(m.area, m.seed));
  }).catch(() => undefined)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const script = useMemo(() => transitionScript(native), [native]);

  const finish = (skipped: boolean) => {
    if (done.current) return;
    done.current = true;
    setState("out");
    window.setTimeout(() => cb.current({ skipped }), skipped ? 120 : OUT_FADE);
  };

  // up from the first frame: the place's loading screen waits under it
  useEffect(() => transitionUp(), []);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    let dead = false;
    let dir: import("@/lib/star/cutscene/director").Director | null = null;
    const slow = holdAt === undefined ? window.setTimeout(() => { if (!dir && !dead) finish(true); }, BUILD_WAIT) : 0;
    // a tick late, so React's test-mode double mount never builds two scenes
    const go = window.setTimeout(async () => {
      try {
        await around;
        const { createDirector } = await import("@/lib/star/cutscene/director");
        const c = career;
        const d = await createDirector(el, script, {
          camera: "old", ownRenderer: true, wallClock: true, youWear: wearFor(c, native), holdAt,
          career: { club: { name: c.player.club, shirt: kitsOf(c.player.club).home.shirt, trim: kitsOf(c.player.club).home.trim }, player: { name: `${c.player.firstName} ${c.player.lastName}`, number: c.squadNumber ?? 10 } },
          onEnd: () => { if (!dead) setState("ended"); },
        });
        if (dead || done.current) { d.dispose(); return; }
        dir = d;
        (window as unknown as { __transition?: unknown }).__transition = { kind, native, duration: d.duration };
        setState(holdAt === undefined ? "playing" : "ended");
      } catch (e) {
        console.error("transition clip failed", e);
        if (!dead) finish(true);
      }
    }, 0);
    return () => { dead = true; clearTimeout(go); clearTimeout(slow); dir?.dispose(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // the clip ended: hand over once the place under it is ready (or after a while, to its loading screen)
  useEffect(() => {
    if (state !== "ended" || holdAt !== undefined) return;
    const t0 = performance.now();
    const id = window.setInterval(() => {
      if (noPlace || !placeStillLoading() || performance.now() - t0 > HANDOVER_WAIT) { clearInterval(id); finish(false); }
    }, 60);
    return () => clearInterval(id);
  }, [state]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      data-transition={kind} data-transition-state={state}
      style={{ position: "fixed", inset: 0, zIndex: 9500, background: "#000", opacity: state === "out" ? 0 : 1, transition: `opacity ${OUT_FADE}ms ease-in`, pointerEvents: state === "out" ? "none" : "auto" }}
    >
      <div ref={holder} style={{ position: "absolute", inset: 0 }} />
      {holdAt === undefined && (
        <button
          data-transition-skip onClick={() => finish(true)}
          style={{ position: "absolute", right: 14, top: "calc(14px + env(safe-area-inset-top))", height: 32, padding: "0 14px", borderRadius: 999, border: "1px solid rgba(255,255,255,.25)", background: "rgba(0,0,0,.45)", color: "#fff", fontWeight: 800, fontSize: 13 }}
        >Skip ›</button>
      )}
    </div>
  );
}
