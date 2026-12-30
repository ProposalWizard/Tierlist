"use client";
/**
 * A 3D PLACE WITHOUT 3D (Harry, 30 Dec 2026, card E8: "the game can't look trash as soon as 3d is off"): a picture of the real
 * room (the loading screens' own, public/star/loading) with your player standing in it, and its doors as buttons. In place of
 * "could not open its 3D on this phone". A phone that only lost its 3D for a moment also gets the button that brings it back.
 */
import { useState } from "react";
import { homeSkyFor } from "@/lib/star/kickoff";
import { nextFixtureFor } from "@/lib/star/competitions";
import { stillOf } from "@/lib/star/still3d/still";
import { lightMode } from "@/lib/star/three3d/webglProbe";
import type { CareerState } from "@/lib/star/types";
import Reload3dPill from "./Reload3d";
import StillPlayer from "./StillPlayer";
import { pitchFont } from "./ui/pitchFont";

export type PlaceDoor = { id: string; label: string; go?: () => void };

/** The garden's picture at the time of your next kick-off, as Home's own sky. */
export function gardenPicture(career: CareerState): string {
  try {
    const sky = homeSkyFor(career, nextFixtureFor(career));
    return `garden-${sky === "night" || sky === "sunset" ? sky : "day"}`;
  } catch { return "garden-day"; }
}

export default function StillPlace({ career, picture, title, doors = [], onBack, backLabel, onReload, embedded = false, id }: {
  career?: CareerState | null; /** A file in public/star/loading. */ picture: string; title: string; doors?: PlaceDoor[]; onBack: () => void; backLabel: string; onReload?: () => void; /** "inside": laid over the place's own bar; its clock stays, where the title would be. */ embedded?: boolean | "inside"; id: string;
}) {
  const [light] = useState(lightMode), h = "min(52vh, 480px)";
  return (
    <div data-still-place={id} style={{ position: embedded ? "absolute" : "fixed", inset: 0, zIndex: embedded === "inside" ? 5 : embedded ? 1 : 80, background: `#15110d url(/star/loading/${picture}.webp) 50% 40% / cover no-repeat`, color: "#f8fafc", overflow: "hidden", display: "flex", flexDirection: "column", fontFamily: "system-ui, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "max(12px, env(safe-area-inset-top)) 12px 26px", background: "linear-gradient(180deg, rgba(0,0,0,.6), transparent)" }}>
        <button type="button" onClick={onBack} style={{ minHeight: 44, padding: "0 16px", borderRadius: 999, border: 0, boxShadow: "inset 0 0 0 1px rgba(255,226,160,.4)", background: "rgba(24,14,6,.82)", color: "#fff3d6", fontWeight: 800, fontSize: 15, cursor: "pointer" }}>&#8249; {backLabel}</button>
        {embedded !== "inside" && <div className={pitchFont.className} style={{ fontSize: 28, letterSpacing: ".01em", textTransform: "uppercase", color: "#ffd24a", textShadow: "0 2px 6px rgba(0,0,0,.8)" }}>{title}</div>}
      </div>
      <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "flex-end", justifyContent: "center", paddingBottom: 6 }}>
        <div style={{ height: h, maxHeight: "100%", aspectRatio: "26 / 45", filter: "drop-shadow(0 6px 10px rgba(0,0,0,.35))" }}>{career && <StillPlayer ask={stillOf(career, "home", { ground: true })} />}</div>
      </div>
      <div style={{ padding: "14px 14px max(18px, env(safe-area-inset-bottom))", background: "linear-gradient(0deg, rgba(0,0,0,.72) 55%, transparent)", display: "grid", gap: 8, gridTemplateColumns: "repeat(2, minmax(0, 1fr))", maxWidth: 460, width: "100%", margin: "0 auto", boxSizing: "border-box" }}>
        {doors.map((d, i) => (
          <button key={d.id} type="button" data-place-door={d.id} data-flat-door={d.id} disabled={!d.go} onClick={d.go}
            style={{ minHeight: 50, padding: "0 10px", borderRadius: 14, border: 0, boxShadow: d.go ? "inset 0 0 0 1.5px rgba(255,210,90,.75), 0 6px 14px -6px #000" : "inset 0 0 0 1px rgba(255,226,160,.3)", background: "linear-gradient(180deg, rgba(52,32,14,.94), rgba(24,14,6,.94))", color: "#fff3d6", fontWeight: 900, fontSize: 16, cursor: d.go ? "pointer" : "default", opacity: d.go ? 1 : 0.6, gridColumn: doors.length % 2 && i === doors.length - 1 ? "1 / -1" : undefined }}>{d.label}</button>
        ))}
        {!light && onReload && <div style={{ gridColumn: "1 / -1", textAlign: "center" }}><Reload3dPill floating={false} onReload={onReload} /></div>}
      </div>
    </div>
  );
}
