"use client";

/**
 * THE PICTURE OF A THING YOU OWN OR CAN BUY.
 *
 * The shop sells one of each thing (Harry, 28 Nov 2026), and each has one picture (lib/star/shopPicsLook.ts onePic).
 * A career from before that still owns things that came in five levels ("Family Estate", "Rusty Moped"): those keep
 * the picture of the level they are (StylePicture), so nobody's old car turns into another one. A thing won on the
 * Star Pass keeps the picture on its card (lib/star/passThings.ts).
 */
import { useState } from "react";
import type { OwnedItem } from "@/lib/star/types";
import { baseIdOf, isOneOfEach } from "@/lib/star/shopData";
import { giftPic } from "@/lib/star/passThings";
import { onePic } from "@/lib/star/shopPicsLook";
import StylePicture from "./StylePicture";

export default function ThingPicture({ item, className = "" }: { item: Pick<OwnedItem, "id" | "baseId" | "level">; className?: string }) {
  const base = baseIdOf(item), level = item.level ?? 1;
  const [bad, setBad] = useState(false);
  const won = giftPic(item);
  if ((!won && !isOneOfEach(item)) || bad) return <StylePicture base={base} level={level} className={className} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={won ?? onePic(base)} alt="" draggable={false} decoding="async" className={className} style={{ objectFit: "contain" }} onError={() => setBad(true)} />;
}
