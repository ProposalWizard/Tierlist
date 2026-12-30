"use client";

/**
 * The place you are going into: a real still of it, and its name (Harry, 30 Dec 2026: "this loading screen with
 * the kick ups has to go aswell"). No ball, no count, nothing to tap: the keepie-uppies that sat here are gone.
 *
 * The still does not move on purpose: a whole-screen layer that moves makes the phone redraw the whole screen every
 * frame (measured on the garden: 18.3 s to ready with it moving, 15.2 s without).
 */
import type { LoadSection, LoadVariant } from "@/lib/star/loading/pick";

const PLACE: Partial<Record<LoadSection, string>> = {
  garden: "The garden", house: "Your house", shop: "The shop", casino: "The casino", gym: "The gym", street: "High Street", drive: "Your car", compound: "The training ground",
};

export default function Place({ variant, section }: { variant: LoadVariant; section: LoadSection }) {
  return (
    <div className="absolute inset-0">
      <div className="lc-pl-bg" style={{ backgroundImage: `url(/star/loading/${variant.still}.webp)` }} />
      {variant.weather === "rain" && <div className="lc-wx lc-wx-rain"><div className="lc-drops" /><div className="lc-drops b" /><div className="lc-splash" /></div>}
      {variant.weather === "night" && <div className="lc-wx lc-wx-night" />}
      {variant.weather === "lamp" && <div className="lc-wx lc-wx-lamp" />}
      {variant.weather === "neon" && <div className="lc-wx lc-wx-neon" />}
      <div className="lc-pl-shade" />
      <div className="lc-pl-name lc-display">{PLACE[section] ?? ""}</div>
    </div>
  );
}
