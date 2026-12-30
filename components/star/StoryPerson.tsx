"use client";

import { useEffect, useState } from "react";
import { headshotKey, type HeadshotLook } from "@/lib/star/headshot3d/look";
import { headshotFromMemory } from "@/lib/star/headshot3d/store";
import { stillOfLook, stillUrl } from "@/lib/star/still3d/still";
import { lightMode } from "@/lib/star/three3d/webglProbe";

/**
 * THE PERSON BEHIND A STORY CARD (I3, Harry, 25 Dec 2026): head to waist in
 * his kit, the card's top edge across his waist. One picture from the headshot
 * maker, kept on this device like every other one, so no 3D stays open here.
 *
 * undefined = still being made (his space is kept, so the card never moves),
 * null = no 3D on this phone (the card shows its small picture instead).
 */
export function useStoryPerson(p?: { id: string; look: HeadshotLook } | null): string | null | undefined {
  const key = p ? headshotKey(p.id, p.look, "talk") : null;
  const [got, setGot] = useState<{ key: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!p || !key || headshotFromMemory(key)) return;
    let dead = false;
    // no 3D here: the ready-made picture of him (a man in a suit has none: the card's small picture)
    if (lightMode()) { const ask = stillOfLook(p.look, "talk"); void (ask ? stillUrl(ask) : Promise.resolve(null)).then((url) => { if (!dead) setGot({ key, url }); }); return () => { dead = true; }; }
    void import("@/lib/star/headshot3d/maker")
      .then(({ makeHeadshot }) => makeHeadshot(p.id, p.look, "talk"))
      .catch(() => null)
      .then((url) => { if (!dead) setGot({ key, url }); });
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  if (!key) return null;
  return headshotFromMemory(key) ?? (got?.key === key ? got.url : undefined);
}

/** His space above the card. He rises into it when his picture is ready. */
export default function StoryPerson({ url, name }: { url: string | undefined; name: string }) {
  return (
    // No pointer events: he is a picture, the card's button is the only thing to press.
    <div data-story-person={url ? "ready" : "waiting"} className="pointer-events-none relative w-full min-h-0 flex-1" style={{ maxHeight: 305, marginBottom: -14 }}>
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={name} draggable={false} className="kit-rise absolute inset-0 h-full w-full select-none object-contain object-bottom drop-shadow-[0_8px_22px_rgba(0,0,0,.7)]" />
      )}
    </div>
  );
}
