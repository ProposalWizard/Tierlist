"use client";
/**
 * A STORY'S CUT SCENE (job I, 28 Nov 2026): plays one scene from the story library
 * (lib/star/cutscene/storyScenes.ts) through the one director, full screen, with its captions and a
 * Skip button; when it ends (or is skipped) the story carries on. A short non-interactive moment
 * hung off a choice (lib/star/life/storyCutscenes.ts); talks stay in the live 3D scenes.
 * A device that cannot run 3D skips it at once.
 *
 * The hand-over (lib/star/cutscene/handover.ts): given the live 3D talk's frame (`from`: job H's
 * TalkWorld3D passes its script and the second it is at, through talkFrame), the scene starts from that
 * exact frame (same place, people, shot) and the camera glides into the cut scene; the picture fades
 * in over the talk (which is the same picture), never from black. With no `from` it fades in softly
 * over whatever screen is under it. At the end it fades out over the screen under it.
 */
import { useEffect, useRef, useState } from "react";
import type { Director } from "@/lib/star/cutscene/director";
import type { Overlay } from "@/lib/star/cutscene/timeline";
import { storyScene, type StorySceneCtx } from "@/lib/star/cutscene/storyScenes";
import { storySceneInfo } from "@/lib/star/cutscene/storySceneIds";
import { holdMusic } from "@/lib/star/gameMusic";
import { withHandover, type TalkFrame } from "@/lib/star/cutscene/handover";
import type { CareerContext } from "@/lib/star/cutscene/types";

const FADE_MS = 380;

export default function StoryCutscene({ id, ctx, onDone, from, career, startAt }: { id: string; ctx: StorySceneCtx; onDone: () => void; from?: TalkFrame | null; career?: CareerContext;
  /** Story shapes (job L): a mid-scene story drops you part-way in (0-1 of the scene's length). */ startAt?: number | null }) {
  const holder = useRef<HTMLDivElement>(null);
  const done = useRef(false);
  const [ov, setOv] = useState<Overlay | null>(null);
  const [shown, setShown] = useState(false);
  const finish = useRef(onDone); finish.current = onDone;
  // fade out over the screen underneath, then carry on
  const end = () => { if (!done.current) { done.current = true; setShown(false); setTimeout(() => finish.current(), FADE_MS); } };

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    let dead = false, dir: Director | null = null;
    (async () => {
      try {
        const { createDirector } = await import("@/lib/star/cutscene/director");
        const base = storyScene(id, ctx);
        const script = from ? withHandover(base, from).script : base;
        // handed over from the talk: the script's own shots (the film pass would open on an establishing shot)
        const d = await createDirector(el, script, { career, camera: from ? "old" : undefined, onOverlay: (o) => setOv(o), onEnd: () => end() });
        if (dead) { d.dispose(); return; }
        dir = d;
        if (startAt && startAt > 0 && startAt < 1) d.seek(startAt * d.duration);
        d.play();
        requestAnimationFrame(() => setShown(true));
      } catch (e) {
        console.error("Story cut scene: failed", e);
        end();
      }
    })();
    return () => { dead = true; dir?.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => { holdMusic("cutscene", true); return () => holdMusic("cutscene", false); }, []);

  return (
    <div className="absolute inset-0 z-40 overflow-hidden" style={{ opacity: shown ? 1 : 0, transition: `opacity ${FADE_MS}ms ease` }} data-story-cutscene={id}>
      <div ref={holder} className="absolute inset-0" />
      {ov && ov.captions.map((c, i) => (
        <div key={i} className={`pointer-events-none absolute inset-x-4 z-20 text-center font-bold text-white ${c.style === "lower-third" ? "top-[12%] text-left text-[14px] uppercase tracking-wide" : "bottom-[13%] text-[16px]"}`} style={{ textShadow: "0 2px 6px #000, 0 0 2px #000" }}>
          {c.speaker && c.style !== "lower-third" && <span className="text-amber-300">{c.speaker}: </span>}{c.text}
        </div>
      ))}
      <button type="button" onClick={end} className="absolute right-3 top-3 z-30 h-[32px] rounded-full border border-white/25 bg-black/40 px-3 text-[12px] font-extrabold text-white" aria-label={`Skip ${storySceneInfo(id)?.name ?? "the cut scene"}`}>Skip ›</button>
    </div>
  );
}
