"use client";
/**
 * A STORY TALK IN 3D (job H) — the 3D world behind Telltale (its `world` slot): you and the person
 * face to face in the place the story names, played by the cut-scene director (imported, not edited).
 * Over your shoulder at him while he talks; over his at you once you have answered (`speaker`).
 *
 * The script is lib/star/life/talk3d.ts. We run our own clock and draw each frame with the
 * director's frameSeek, so each half loops: he keeps breathing, blinking and talking for as long as
 * the talk is up. If the phone cannot run 3D, `onFail` and the beat goes back to its still.
 */
import { useEffect, useRef, useState } from "react";
import type { Director } from "@/lib/star/cutscene/director";
import type { Talk3D } from "@/lib/star/life/talk3d";
import type { TalkStage } from "../talk/talkStage";
import { headsOnScreen, headsSeen } from "../talk/talkHeads";

export default function TalkWorld3D({ talk, speaker, onFail, onReady, cutScene, onCutDone, stage }: {
  talk: Talk3D; speaker: "them" | "you"; onFail?: () => void; onReady?: () => void;
  /** The words over it (talkStage.ts): they wait for this place, sit by its heads, and cue its people. */
  stage?: TalkStage;
  /** Hand over to the cut scene appended to the talk (talk3d.ts withCutScene): same scene, the camera blends in. */
  cutScene?: boolean; onCutDone?: () => void;
}) {
  const holder = useRef<HTMLDivElement>(null);
  const dir = useRef<Director | null>(null);
  const [ready, setReady] = useState(false);
  const speakerRef = useRef(speaker);
  speakerRef.current = speaker;
  const cutRef = useRef(!!cutScene);
  cutRef.current = !!cutScene && !!talk.cut;
  const cutDoneRef = useRef(onCutDone); cutDoneRef.current = onCutDone;
  const failRef = useRef(onFail); failRef.current = onFail;
  const readyRef = useRef(onReady); readyRef.current = onReady;

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    let dead = false;
    let raf = 0;
    stage?.setReady(false);
    (async () => {
      try {
        const { createDirector } = await import("@/lib/star/cutscene/director");
        const d = await createDirector(el, talk.script, { career: talk.career, camera: "old" });
        if (dead) { d.dispose(); return; }
        dir.current = d;
        // Our own clock, frame by frame: each half loops (the director's own loop plays a scene once).
        // The answer moves the clock to the second half: over his shoulder at you.
        // He walks up first (talk.intro seconds, once); then his half loops after the walk.
        let t = speakerRef.current === "you" ? talk.half + 0.5 : 0.1;
        let last = performance.now();
        let ended = false;
        const tick = (now: number) => {
          if (dead) return;
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          t += dt;
          // test pages only: hold one moment for a still (window.__talk3dHold = seconds; null lets it run)
          const hold = (window as unknown as { __talk3dHold?: number | null }).__talk3dHold;
          if (typeof hold === "number") t = hold;
          else if (cutRef.current && talk.cut) {
            // the cut scene: from where the talk is, straight on (its first shot blends from this camera)
            if (t < talk.cut.at) t = talk.cut.at;
            if (t >= talk.cut.at + talk.cut.duration) { t = talk.cut.at + talk.cut.duration - 0.01; if (!ended) { ended = true; cutDoneRef.current?.(); } }
          } else {
            const you = speakerRef.current === "you";
            const lo = you ? talk.half : 0, hi = lo + talk.half - 1.2;
            if (t < lo || t > hi) t = you ? lo + 0.6 : talk.intro + 0.4;
          }
          d.frameSeek(t);
          (window as unknown as { __talk3dT?: number }).__talk3dT = t;
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        const ids = () => talk.script.cast.map((m) => m.id);
        (window as unknown as { __talkHeads?: unknown }).__talkHeads = () => headsSeen(d, el, ids());
        if (stage) { stage.headOf = headsOnScreen(d, el, ids); stage.setReady(true); }
        setReady(true);
        (window as unknown as { __talk3dReady?: boolean; __talk3d?: Director }).__talk3dReady = true;
        (window as unknown as { __talk3d?: Director }).__talk3d = d;
        readyRef.current?.();
      } catch (e) {
        console.warn("[talk 3D] not playing:", (e as Error)?.message ?? e);
        if (!dead) failRef.current?.();
      }
    })();
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      if (stage) { stage.headOf = null; stage.setReady(null); }
      dir.current?.dispose();
      dir.current = null;
      (window as unknown as { __talk3dReady?: boolean }).__talk3dReady = false;
    };
    // built once per talk; the speaker only moves the clock
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [talk.script.id, talk.who.id]);

  return (
    <div className="absolute inset-0" style={{ background: "#0b1220" }} data-talk3d={ready ? "ready" : "loading"}>
      <div ref={holder} className="absolute inset-0" />
      {!ready && <div className="absolute inset-0 grid place-items-center text-[12px] font-bold text-white/70">Walking over…</div>}
    </div>
  );
}
