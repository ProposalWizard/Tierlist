"use client";
/**
 * A STORY TALK IN 3D: the place behind the words (Telltale's `world` slot). You and the person stand in the place the
 * story names, built and lit by the cut-scene director; a live talk (lib/star/life/talkLive.ts) plays the two of you
 * and the camera as the words come: his face when he says it, yours when you answer, how he takes it.
 *
 * The words tell it what happens through the stage (talk/talkStage.ts). We run our own clock and draw each frame with
 * the director's frameSeek. The clock is real time, so mouths and cuts stay with the words on a slow phone. If the
 * phone cannot run 3D, `onFail` and the beat goes back to its still.
 */
import { useEffect, useRef, useState } from "react";
import type { Director } from "@/lib/star/cutscene/director";
import { liveTalk, type Talk3D } from "@/lib/star/life/talk3d";
import type { TalkStage } from "../talk/talkStage";
import { headsOnScreen, headsSeen } from "../talk/talkHeads";

/** What the test pages and picture scripts may ask of a running talk. */
interface TalkHooks {
  /** Hold this second still (a number), or run (null). */
  __talk3dHold?: number | null;
  __talk3dT?: number; __talk3dReady?: boolean; __talk3d?: Director;
  __talkHeads?: () => unknown;
  /** The shot that is up: its size, whose it is, how long it has been up. */
  __talkShot?: () => unknown;
  __talkLive?: unknown;
  /** Go on this many seconds at once, without drawing them (a machine with no graphics chip draws a frame a second). */
  __talkSkip?: (seconds: number) => void;
  __cutsceneDebug?: { pose(t: number): void };
}

export default function TalkWorld3D({ talk, onFail, onReady, cutScene, onCutDone, stage }: {
  talk: Talk3D;
  /** (Kept for the callers that still say who speaks: the stage's cues do it now.) */
  speaker?: "them" | "you"; onFail?: () => void; onReady?: () => void;
  /** The words over it (talkStage.ts): they wait for this place, sit by its heads, and cue its people. */
  stage?: TalkStage;
  /** Hand over to the cut scene appended to the talk (talk3d.ts withCutScene): same scene, the camera blends in. */
  cutScene?: boolean; onCutDone?: () => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const cutRef = useRef(!!cutScene);
  cutRef.current = !!cutScene && !!talk.cut;
  const cutDoneRef = useRef(onCutDone); cutDoneRef.current = onCutDone;
  const failRef = useRef(onFail); failRef.current = onFail;
  const readyRef = useRef(onReady); readyRef.current = onReady;

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    const w = window as unknown as TalkHooks;
    let dead = false, raf = 0, d: Director | null = null;
    const off: (() => void)[] = [];
    stage?.setReady(false);
    (async () => {
      try {
        const { createDirector } = await import("@/lib/star/cutscene/director");
        if (dead) return;
        const still = !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        const { live, script } = liveTalk(talk, { still });
        const dir = await createDirector(el, script, { career: talk.career, camera: "old", light: "soft", youWear: talk.wear });
        if (dead) { dir.dispose(); return; }
        d = dir;
        let t = 0, last = performance.now(), parked = false, ended = false;
        // the place first, then the words: he walks up to you, or you see where you are. A tap goes on at once.
        let words = !stage;
        const speak = () => { if (words || dead) return; words = true; if (t < talk.intro) t = talk.intro; stage?.setReady(true); };
        const tick = (now: number) => {
          if (dead) return;
          const dt = Math.min(0.25, (now - last) / 1000);
          last = now;
          if (typeof w.__talk3dHold === "number") t = w.__talk3dHold; else t += dt;
          if (cutRef.current && talk.cut) {
            // the cut scene: from where the talk is, straight on (its first shot blends from this camera)
            if (!parked) { parked = true; live.park(); t = Math.max(t, talk.cut.at); }
            const end = talk.cut.at + talk.cut.duration;
            if (t >= end) { t = end - 0.01; if (!ended) { ended = true; cutDoneRef.current?.(); } }
            dir.frameSeek(t, now);
          } else live.frame(t, dir, el.clientWidth, el.clientHeight, now);
          if (!words && t >= talk.opening) speak();
          w.__talk3dT = t;
          raf = requestAnimationFrame(tick);
        };
        live.frame(0, dir, el.clientWidth, el.clientHeight, last);
        const ids = () => talk.script.cast.map((m) => m.id).filter((id) => !id.startsWith("by:"));
        if (stage) {
          stage.headOf = headsOnScreen(dir, el, ids);
          off.push(stage.onCue((c) => live.cue(c, t)));
          const tap = () => speak();
          window.addEventListener("pointerdown", tap); window.addEventListener("keydown", tap);
          off.push(() => { window.removeEventListener("pointerdown", tap); window.removeEventListener("keydown", tap); });
        }
        w.__talkSkip = (secs) => {
          for (let k = Math.ceil(secs * 12); k > 0; k--) { t += 1 / 12; live.rig.tick(t, dir); live.camera.tick(t, dir, el.clientWidth, el.clientHeight); w.__cutsceneDebug?.pose(t); }
          last = performance.now();
        };
        Object.assign(w, { __talkHeads: () => headsSeen(dir, el, ids()), __talkShot: () => live.camera.now, __talkLive: live, __talk3dReady: true, __talk3d: dir });
        setReady(true);
        readyRef.current?.();
        last = performance.now();
        raf = requestAnimationFrame(tick);
      } catch (e) {
        console.warn("[talk 3D] not playing:", (e as Error)?.message ?? e);
        if (!dead) failRef.current?.();
      }
    })();
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      off.forEach((f) => f());
      if (stage) { stage.headOf = null; stage.setReady(null); }
      d?.dispose();
      w.__talk3dReady = false;
    };
    // built once per talk; the words cue it from then on
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [talk.script.id, talk.who.id]);

  return (
    <div className="absolute inset-0" style={{ background: "#0b1220" }} data-talk3d={ready ? "ready" : "loading"}>
      <div ref={holder} className="absolute inset-0" />
      {!ready && <div className="absolute inset-0 grid place-items-center text-[12px] font-bold text-white/70">Walking over…</div>}
    </div>
  );
}
