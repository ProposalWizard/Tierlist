"use client";
import { REAL_CREDIT } from "@/lib/star/realMoments/types";
import type { EngineFrame } from "@/lib/star/engineFrame";
import type { ScenePicture } from "@/lib/star/scenePicture";
import { camToBox, type VisionPicture } from "@/lib/star/visionRound";

/**
 * What "who gets the pass?" draws OVER the match: the clock, the rings on the
 * right man and the wrong one, and where a real moment's data came from.
 * Shared by training's Pick the Pass (TrainingMinigame.tsx) and the trial's
 * Find the pass (stages/TrialPass.tsx).
 */

/** The picture on the match: everything on, but the drill says what happened (no GOAL / PASS / OFFSIDE text). */
export const VISION_SCENE: ScenePicture = { banners: false };

/** Where the match's pitch box sits inside our own box, for the overlays. */
function boxOffset(pitch: HTMLDivElement | null, mine: HTMLDivElement | null): { x: number; y: number } {
  if (!pitch || !mine) return { x: 0, y: 0 };
  const a = pitch.getBoundingClientRect(), b = mine.getBoundingClientRect();
  return { x: a.left + pitch.clientLeft - b.left, y: a.top + pitch.clientTop - b.top };
}

export interface VisionRing { x: number; y: number; good: boolean }

/** The right man (and the wrong man you picked), where the match drew them. */
export function visionRings(p: VisionPicture, f: EngineFrame, picked: number | null, pitch: HTMLDivElement | null, mine: HTMLDivElement | null): VisionRing[] {
  const off = boxOffset(pitch, mine);
  const at = (i: number) => {
    const fig = f.figures.find((g) => g.sid === `run${i}`);
    const q = camToBox(f.cam, fig ? { x: fig.x, y: fig.y } : p.options[i]);
    return { x: off.x + q.x, y: off.y + q.y };
  };
  const out = [{ ...at(p.best), good: true }];
  if (picked !== null && picked !== p.best) out.push({ ...at(picked), good: false });
  return out;
}

/** The right man (green) and the wrong one you picked (red). */
export function VisionRings({ rings }: { rings: VisionRing[] }) {
  return (
    <>
      {rings.map((g, i) => (
        <div key={i} className="pointer-events-none absolute z-30" style={{ left: g.x, top: g.y }}>
          <div className="absolute -translate-x-1/2 -translate-y-1/2 rounded-[50%]"
            style={{ width: 46, height: 20, border: `3px solid ${g.good ? "#34d399" : "#ef4444"}`, boxShadow: `0 0 14px ${g.good ? "#34d399" : "#ef4444"}` }} />
          {/* A badge just above his head, so it reads as his and not as a mark on the pitch. */}
          <div className="absolute flex h-5 w-5 -translate-x-1/2 items-center justify-center rounded-full text-[12px] font-black leading-none text-white"
            style={{ top: -44, background: g.good ? "#10b981" : "#ef4444", boxShadow: "0 1px 4px rgba(0,0,0,.6)" }}>
            {g.good ? "✓" : "✗"}
          </div>
        </div>
      ))}
    </>
  );
}

/** The clock: a bar along the top of the pitch, `left` 1 to 0. */
export function VisionClock({ left }: { left: number }) {
  return (
    <div className="pointer-events-none absolute inset-x-2 top-2 z-30 h-1.5 overflow-hidden rounded-full bg-black/45">
      <div className={`h-full rounded-full ${left > 0.4 ? "bg-emerald-400" : "bg-red-400"}`} style={{ width: `${left * 100}%` }} />
    </div>
  );
}

/** Where a real moment comes from; which match it was once you have answered (`told`). */
export function VisionCredit({ pic, told }: { pic: VisionPicture; told: boolean }) {
  return (
    <div className="mt-1 px-1 text-center text-[9.5px] leading-tight text-white/55" data-vision-credit>
      {told && pic.match ? `${pic.match}, ${pic.minute}'. ` : "A real moment. "}
      {REAL_CREDIT[(pic.src ?? "dfl") as keyof typeof REAL_CREDIT] ?? ""}
    </div>
  );
}
