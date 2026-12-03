"use client";

/**
 * TROLL FILMING — a filming-only test page (matchday video, 2 Dec 2026).
 *
 * "Can Man United score against a team with no players?" One chance of the
 * real match (EnginePlay, the one engine), United at home in red (seed 18),
 * with the opposition taken OFF the pitch: the keeper benched by the scene
 * (`scene.keeper = false`, scenePicture.ts) and the defenders left out of the
 * opening picture. Nothing about the ball, the drag, the strike or the flight
 * changes. Nothing is saved; the career game is untouched.
 *
 * URL: /star-troll-dev?kind=one_on_one&keeper=0&def=0&mates=0&seed=18&n=1
 *   kind   one of SCENARIO_KINDS (penalty, one_on_one, tight_angle, …)
 *   keeper 0 = no keeper (default 0)
 *   def    0 = no defenders (default 0)
 *   mates  0 = no team-mates (default 0)
 *   n      the picture's own roll (a different n = a different spot)
 * Driven by docs/marketing/videos/matchday-2026-12-02/troll/build/film.mjs.
 */

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import EnginePlay from "@/components/star/EnginePlay";
import { buildScenario, SCENARIO_KINDS, type ScenarioKind, type Scenario } from "@/lib/star/canvasEngine";
import { mulberry32 } from "@/lib/star/season";
import { DEFAULT_PLAY_SETTINGS, type PlaySettings } from "@/lib/star/playArea";
import type { ScenePicture } from "@/lib/star/scenePicture";

const SETTINGS: PlaySettings = { ...DEFAULT_PLAY_SETTINGS, weather: "clear", pressure: "off" };

function Troll() {
  const q = useSearchParams();
  const kindQ = q.get("kind") ?? "one_on_one";
  const kind: ScenarioKind = (SCENARIO_KINDS as readonly string[]).includes(kindQ) ? (kindQ as ScenarioKind) : "one_on_one";
  const keeper = q.get("keeper") === "1";
  const defs = q.get("def") === "1";
  const mates = q.get("mates") === "1";
  const seed = Number(q.get("seed") ?? 18) || 18;
  const n = Number(q.get("n") ?? 1) || 1;

  const openOn = useMemo(() => () => {
    const sc: Scenario = buildScenario(kind, mulberry32(n * 7919 + 13));
    if (!defs) sc.defenders = [];
    return sc;
  }, [kind, defs, n]);
  const scene: ScenePicture = useMemo(() => ({ keeper, teammates: mates }), [keeper, mates]);

  return (
    <div style={{ minHeight: "100vh", background: "#0b1220", padding: "8px 0" }}>
      <EnginePlay key={`${kind}-${n}-${keeper}-${defs}-${mates}`} settings={SETTINGS} seed={seed} openOn={openOn} scene={scene} />
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Troll /></Suspense>;
}
