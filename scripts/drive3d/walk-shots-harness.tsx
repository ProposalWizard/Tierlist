/**
 * THE LIGHT PAGE for scripts/drive3d/walk-shots.mjs. It opens the free drive full screen with the drive's real
 * screen (components/star/Drive3D.tsx: the same buttons, cards and mini-map) and the options the test page
 * /star-drive3d-dev?free=home gives it. No Next.js: the dev server needs about 4 GB for that page and the build
 * machine is shared; this bundle is made by esbuild in a few seconds.
 *
 * Only for stills and measuring. ?q=low|medium|high · ?film=1 · ?nofoot=1 · ?deadline=1 · ?start=home|compound|highstreet|casino
 */
import React from "react";
import { createRoot } from "react-dom/client";
import Drive3D from "@/components/star/Drive3D";
import { kitsOf } from "@/lib/star/kits";
import { DRIVE_CARS } from "@/lib/star/drive3d/cars";
import type { DriveSceneOptions } from "@/lib/star/drive3d/scene";

const q = new URLSearchParams(window.location.search);
const kit = kitsOf("Arsenal").home;
const start = (q.get("start") ?? "home") as "home" | "compound" | "highstreet" | "casino";
const options: DriveSceneOptions = {
  car: (q.get("car") ?? "hatch") as DriveSceneOptions["car"], leg: q.get("leg") === "back" ? "back" : "in", mode: "lanes", quality: (q.get("q") as any) || undefined, call: "none", event: "none", seed: 7, wage: 24000,
  free: q.get("guided") === "1" ? undefined : { start, unlocked: [], wanted: null, dest: (q.get("dest") as any) || null, noFoot: q.get("nofoot") === "1", storyDeadline: q.get("deadline") === "1" },
  names: { mate: "Kai", mate2: "Marcus", car: DRIVE_CARS.hatch.name.toLowerCase(), club: "Aston Villa" },
  kit: { shirt: kit.shirt, trim: kit.trim },
  film: q.get("film") === "1", area: (q.get("area") as any) || undefined,
};
createRoot(document.getElementById("host")!).render(<Drive3D options={options} job={q.get("job") === "boots" ? "boots" : undefined} />);
