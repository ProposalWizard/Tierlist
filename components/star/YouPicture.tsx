"use client";

/**
 * YOU, AT YOUR GROUND: your own 3D player as he is in one save, in front of the ground that career has reached (Harry,
 * 29 Dec 2026, card D1). One picture, used by the career cards, the "two versions" message and the Settings row, and
 * ready for any other screen:
 *     <YouPicture career={career} painted={<whatever stood there before>} />
 * Give it a box (it fills it); `--you-tall`, `--you-x` and `--you-top` on the box place him. The ground is there at once
 * and he comes in when his picture is ready (made once per look and kept: lib/star/youPicture). A phone that cannot make
 * one, or is slow over it, gets `painted`.
 */
import { useEffect, useState, type ReactNode } from "react";
import "./youPicture.css";
import type { CareerState } from "@/lib/star/types";
import type { Stage } from "@/lib/star/menu/career/look";
import { STAND_IN_MS } from "@/lib/star/menu/menuPlayerTry";
import { youPicture } from "@/lib/star/youPicture/make";
import { youLook, type YouLook } from "@/lib/star/youPicture/look";
import { stillOfYou, stillUrl, YOU_CUT } from "@/lib/star/still3d/still";
import { youPictureFromMemory } from "@/lib/star/youPicture/store";

/** His picture's address; "wait" while it is made; null when there will not be one (soon enough: `slowMs`). */
export function useYouPicture(look: YouLook | null, slowMs = STAND_IN_MS): string | "wait" | null {
  const key = look?.key ?? "";
  const [got, setGot] = useState<{ key: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!look) return;
    let live = true;
    // slow: the painted player stands in, and gives way if the picture still comes
    // (E8, 30 Dec 2026: the stand-in is the ready-made picture of the same 3D man, in the same frame; painted only if that cannot come)
    const ready = () => stillUrl(stillOfYou(look, "home", { cut: YOU_CUT }));
    const slow = setTimeout(() => { void ready().then((url) => { if (live) setGot((g) => (g?.key === key ? g : { key, url })); }); }, slowMs);
    void youPicture(look).then(async (made) => { clearTimeout(slow); const url = made ?? (await ready()); if (live) setGot({ key, url }); });
    return () => { live = false; clearTimeout(slow); };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!look) return null;
  return youPictureFromMemory(key) ?? (got?.key === key ? got.url : "wait");
}

export default function YouPicture({ career, ground, painted = null, className = "" }: { career: CareerState | null; ground?: Stage; painted?: ReactNode; className?: string }) {
  const look = youLook(career, ground), pic = useYouPicture(look), at = look?.ground ?? ground ?? "new";
  // (a career still on its way from your account: its ground, and he comes when it does)
  if (career && pic === null) return <>{painted}</>;
  return (
    <div className={`you-pic ${className}`} data-you={!pic || pic === "wait" ? "wait" : "ready"} data-ground={at} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="you-ground" src={`/star/grounds/${at}.webp`} alt="" draggable={false} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {pic && pic !== "wait" && <img className="you-him" src={pic} alt="" draggable={false} />}
    </div>
  );
}
