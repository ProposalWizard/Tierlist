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

export default function TalkWorld3D({ talk, speaker, onFail, onReady }: { talk: Talk3D; speaker: "them" | "you"; onFail?: () => void; onReady?: () => void }) {
  const holder = useRef<HTMLDivElement>(null);
  const dir = useRef<Director | null>(null);
  const [ready, setReady] = useState(false);
  const speakerRef = useRef(speaker);
  speakerRef.current = speaker;
  const failRef = useRef(onFail); failRef.current = onFail;
  const readyRef = useRef(onReady); readyRef.current = onReady;

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    let dead = false;
    let raf = 0;
    (async () => {
      try {
        const { createDirector } = await import("@/lib/star/cutscene/director");
        const d = await createDirector(el, talk.script, { career: talk.career, camera: "old" });
        if (dead) { d.dispose(); return; }
        dir.current = d;
        // Our own clock, frame by frame: each half loops (the director's own loop plays a scene once).
        // The answer moves the clock to the second half: over his shoulder at you.
        let t = speakerRef.current === "you" ? talk.half + 0.5 : 0.5;
        let last = performance.now();
        const tick = (now: number) => {
          if (dead) return;
          const dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          const lo = speakerRef.current === "you" ? talk.half : 0;
          t += dt;
          if (t < lo || t > lo + talk.half - 1.2) t = lo + 0.6;
          d.frameSeek(t);
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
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
