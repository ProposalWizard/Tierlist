"use client";
/**
 * THE HEADS YOU CAN CHOOSE (card F2): the same pictures in the player maker and in
 * Settings → Your look, so the head you tap is the head you get. Each is a
 * face and a haircut modelled together (lib/star/style3d/toon/bodies.ts).
 * A new head needs its picture: scripts/people3d/head-pictures.mjs (tests/star/headPictures.mts fails without it).
 */
import { useState } from "react";
import { SILHOUETTE_SRC } from "@/lib/silhouette";
import { TOON_PLAYER_HEADS, TOON_HEAD_LABEL, toonHeadPicture, type ToonHead } from "@/lib/star/style3d/toon/bodies";

const TONES = {
  setup: { on: "border-emerald-300 bg-emerald-500", off: "border-white/10 bg-black/25 hover:bg-black/40" },
  settings: { on: "border-white bg-white/15", off: "border-white/15 bg-black/20" },
} as const;

/** A head's picture; the game's plain "no photo" outline when the file is missing or will not load, never a broken picture. */
function HeadPicture({ head, className }: { head: ToonHead; className: string }) {
  const [gone, setGone] = useState(false);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={gone ? SILHOUETTE_SRC : toonHeadPicture(head)} alt="" data-no-picture={gone || undefined}
      ref={(el) => { if (el?.complete && !el.naturalWidth) setGone(true); }} // (it failed before this page was listening)
      onError={() => setGone(true)} className={`${className} bg-[#d9d9da]`} />
  );
}

export default function HeadPicker({ value, onPick, tone }: { value: ToonHead; onPick: (h: ToonHead) => void; tone: keyof typeof TONES }) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {TOON_PLAYER_HEADS.map((h) => (
        <button
          key={h}
          type="button"
          data-head={h}
          aria-pressed={h === value}
          onClick={() => onPick(h)}
          className={`flex flex-col items-center rounded-xl border-2 p-1 transition ${h === value ? TONES[tone].on : TONES[tone].off}`}
        >
          <HeadPicture head={h} className={`${tone === "setup" ? "h-14 w-14" : "h-16 w-16"} rounded-lg object-cover`} />
          <span className="mt-1 text-[11px] font-black text-white">{TOON_HEAD_LABEL[h]}</span>
        </button>
      ))}
    </div>
  );
}
