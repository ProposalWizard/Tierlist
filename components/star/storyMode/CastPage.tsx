"use client";
/**
 * EVERYBODY IN THE STORY, SIX AT A TIME, IN ONE LIGHT (the test page's ?page=cast&n=0|1|2, &ch=chapter for what they
 * wear then): can each be told from the others at the size of a phone?
 */
import { useEffect, useRef, useState } from "react";
import { LOCATIONS } from "@/lib/star/cutscene/presets/locations";
import type { LocationPreset } from "@/lib/star/cutscene/presets/locations";
import type { Vec3 } from "@/lib/star/cutscene/types";
import type { Stand } from "@/lib/star/storyMode/blocking";
import { CAST_IDS } from "@/lib/star/storyMode/cast";
import type { StoryScene } from "@/lib/star/storyMode/types";
import { StoryStage } from "./StoryStage";

const NAMES: Record<string, string> = { you: "Jamie" };

export default function CastPage({ n: first, ch, turn = 0 }: { n: number; ch: number; /** Seen from the side: 90. */ turn?: number }) {
  const [n, setN] = useState(first);
  const el = useRef<HTMLDivElement>(null), [ready, setReady] = useState(false);
  const ids = CAST_IDS.slice(n * 6, n * 6 + 6);
  useEffect(() => {
    if (!el.current) return;
    setReady(false);
    const stage = new StoryStage(el.current), E = (LOCATIONS as Record<string, LocationPreset>)["city-training"].establish;
    const yaw = Math.atan2(E.look[0] - E.pos[0], E.look[2] - E.pos[2]), fx = Math.sin(yaw), fz = Math.cos(yaw), tall = el.current.clientHeight > el.current.clientWidth;
    const stands = new Map<string, Stand>(ids.map((id, i) => {
      // two rows of three on an upright phone, one line on a wide one
      const row = tall ? Math.floor(i / 3) : 0, across = tall ? (i % 3) - 1 + row * 0.45 - 0.22 : i - 2.5, far = 4.4 + row * 1.5;
      const pos: Vec3 = [E.pos[0] + fx * far + fz * across * -0.72, 0, E.pos[2] + fz * far - fx * across * -0.72];
      return [id, { pos, yaw: (yaw * 180) / Math.PI + 180 + turn + across * 8, off: false, mark: "" }];
    }));
    const scene: StoryScene = { id: `cast-${n}`, chapter: ch, place: "training-ground", mood: "overcast", card: "", cast: ids.map((id) => ({ id })), steps: [] };
    void stage.gallery(scene, stands, { pos: [E.pos[0], 1.6, E.pos[2]], look: [E.pos[0] + fx * 6, tall ? 0.75 : 1.0, E.pos[2] + fz * 6], lens: tall ? 32 : 30 }).then(() => setReady(true));
    return () => stage.dispose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, ch]);
  return (
    <div style={{ position: "fixed", inset: 0, background: "#000" }} data-sty-page="cast" data-ready={ready} onClick={() => setN((x) => (x + 1) % 3)}>
      <div ref={el} style={{ position: "absolute", inset: 0 }} />
      <p style={{ position: "absolute", left: 12, right: 12, bottom: 14, margin: 0, color: "#fff", fontSize: 13, textShadow: "0 1px 4px #000" }}>{ids.map((id) => NAMES[id] ?? id[0].toUpperCase() + id.slice(1)).join(" · ")}</p>
    </div>
  );
}
