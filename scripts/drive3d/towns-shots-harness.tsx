/**
 * THE LIGHT PAGE for scripts/drive3d/towns-shots.mjs (towns, 3 Dec 2026). The test page's career drive
 * (app/star-drive3d-dev/CareerDrive.tsx: the real career screen, components/star/DriveToTraining.tsx) without
 * Next.js, so the stills need no 4 GB dev server.
 *
 *   ?move=1 · ?towns=3 · ?fog=0 · ?map=1 · ?start=in|back · ?q= · ?upkeep=0..4   the test page's own flags
 *   ?compound=<club>                                        the training ground of that club on its own (the re-skin)
 */
import React from "react";
import { createRoot } from "react-dom/client";
import CareerDrive from "@/app/star-drive3d-dev/CareerDrive";
import World3D from "@/components/star/World3D";
import { kitsOf } from "@/lib/star/kits";

const q = new URLSearchParams(window.location.search);
const compound = q.get("compound");
const host = createRoot(document.getElementById("host")!);
if (compound) {
  const k = kitsOf(compound).home;
  host.render(<div style={{ position: "fixed", inset: 0 }}><World3D options={{ place: "compound", number: 10, club: compound, kit: { shirt: k.shirt, trim: k.trim }, mates: [], arrive: { car: "hatch", mate: "", skip: true } } as any} noStatus onGo={() => {}} /></div>);
} else {
  const n = q.get("towns");
  const up = q.get("upkeep");
  host.render(<CareerDrive start={(q.get("start") as "in" | "back") ?? "in"} flags={{ move: q.get("move") === "1", towns: n ? Number(n) : undefined, fog: q.get("fog") === "0" ? false : undefined, map: q.get("map") === "1",
    q: (q.get("q") as "low" | "medium" | "high" | null) ?? undefined, upkeep: up ? Number(up) : undefined, club: q.get("club") ?? undefined, at: q.get("at") }} />);
}
