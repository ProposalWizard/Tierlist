"use client";

/**
 * "ON THE MAP": where a story puts a place on the driving map (3 Dec 2026; lib/star/life/mapMissions.ts,
 * lib/star/drive3d/placeDefs.ts). The drive's own full map (one 3D picture, the drive's), opened with the story's
 * place standing on it and picked: a temporary one with its clock and deadline, a permanent one as it stays.
 * A made-up town (Arsenal's streets); nothing is saved. Loaded only when a story's "On the map" is tapped, and it
 * never imports the story book.
 */
import { useMemo } from "react";
import Drive3D from "@/components/star/Drive3D";
import { kitsOf } from "@/lib/star/kits";
import { placeDefOf, type InlinePlaceDef } from "@/lib/star/drive3d/placeDefs";
import type { DriveSceneOptions } from "@/lib/star/drive3d/scene";
import { mapForCareer } from "@/lib/star/neighbourhood/forCareer";

export default function MapPreview({ title, spot, onClose }: { title: string; spot: { p: string | { id: string; name: string; icon: string; site: string }; n: string; k: "t" | "p"; l?: string }; onClose: () => void }) {
  const def = placeDefOf(spot.p as string | InlinePlaceDef);
  const key = def ? (spot.k === "t" ? `m-${def.id}` : def.id) : "";
  const options = useMemo<DriveSceneOptions | null>(() => {
    if (!def) return null;
    const kit = kitsOf("Arsenal").home, map = mapForCareer({ player: { club: "Arsenal" } });
    return {
      car: "hatch", leg: "in", mode: "lanes", seed: 7, wage: 24000, call: "none", event: "none",
      names: { mate: "Kai", mate2: "Marcus", car: "hatchback", club: "Arsenal" }, kit: { shirt: kit.shirt, trim: kit.trim },
      area: map.area, mapSeed: map.seed,
      free: {
        start: "home", dest: key,
        unlocked: spot.k === "p" && def.unlock ? [def.unlock] : [],
        places: spot.k === "t" ? [{ def: spot.p as string | InlinePlaceDef, key, name: spot.n || undefined, line: spot.l, opens: { kind: "story" }, wanted: true, temp: { by: "Be there by the story's day", left: "2 weeks left" } }] : [],
      },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <div data-map-preview={key} style={{ position: "fixed", inset: 0, zIndex: 75, background: "#0b0d12" }}>
      {options ? <Drive3D options={options} openMap mapSelect={key} onDone={() => { /* a preview: nowhere to go */ }} />
        : <div style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#fff", fontWeight: 800, padding: 24, textAlign: "center" }}>This story's place is not in the place list.</div>}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, zIndex: 90, display: "flex", alignItems: "center", gap: 8, minHeight: 62, boxSizing: "border-box", padding: "calc(env(safe-area-inset-top, 0px) + 12px) 12px 12px", background: "#0b0d12", borderBottom: "1px solid rgba(255,255,255,.08)", pointerEvents: "auto" }}>
        <button type="button" data-map-preview-close onClick={onClose} style={{ pointerEvents: "auto", height: 34, padding: "0 12px", borderRadius: 999, background: "rgba(8,10,16,.85)", color: "#f8fafc", fontWeight: 800, fontSize: 13, border: "1px solid rgba(255,255,255,.2)" }}>✕ Stories</button>
        <div style={{ color: "#f8fafc", fontWeight: 900, fontSize: 13, textShadow: "0 1px 4px #000", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}: on the map {spot.k === "t" ? "for a while" : "for good"}</div>
      </div>
    </div>
  );
}
