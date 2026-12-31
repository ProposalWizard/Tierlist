"use client";

/**
 * ONE CHANCE AFTER ANOTHER IN 3D, FULL SCREEN (Harry, 31 Dec 2026: "majority of these test screens are old, don't work or
 * aren't showing movement"). /star-play-dev?match=header | volley | shot
 *
 * The match's own chances (servedChances), each after its build-up, in the real match (EnginePlay). No buttons, no list:
 * it plays as it opens, and the next one follows by itself. Nothing is saved. 3D is on while it is open.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import EnginePlay from "@/components/star/EnginePlay";
import Match3DLayer from "@/components/star/Match3DLayer";
import type { Scenario } from "@/lib/star/canvasEngine";
import type { LeadIn } from "@/lib/star/leadIn";
import { fhrBuildUpFor, fhrWantsBuildUp } from "@/lib/star/fhr/buildUp";
import { servedChances, type ServedChance } from "@/lib/star/fhr/servedChances";
import { MATCH_VIEW_3D_KEY, matchView3d, matchView3dStored, setMatchView3d } from "@/lib/star/matchView3d";
import { DEFAULT_PLAY_SETTINGS } from "@/lib/star/playArea";

export type RunKind = "header" | "volley" | "shot";
export const isRunKind = (v: string | null): v is RunKind => v === "header" || v === "volley" || v === "shot";
const SHOTS = ["one_on_one", "tight_angle", "long_range"];
const SAY: Record<RunKind, string> = {
  header: "Watch it in. Tap the ball as it reaches you.",
  volley: "Watch it in. Tap the ball as it reaches you.",
  shot: "Pull the ball back, let go, then hit it.",
};

export default function ChanceRun({ kind }: { kind: RunKind }) {
  const [pool, setPool] = useState<ServedChance[]>([]), [at, setAt] = useState(0);
  useEffect(() => {
    const had = matchView3dStored(), prev = matchView3d();
    setMatchView3d("on");
    setPool(servedChances({ count: 240, seed: 29 }).filter((c) => (kind === "shot" ? SHOTS.includes(c.sc.kind) : c.sc.kind === kind) && fhrWantsBuildUp(c.sc.kind, c.moment)));
    return () => { setMatchView3d(prev); if (!had) { try { localStorage.removeItem(MATCH_VIEW_3D_KEY); } catch { /* private window */ } } };
  }, [kind]);
  const chance = pool.length ? pool[at % pool.length] : null;
  const openOn = useMemo(() => () => JSON.parse(JSON.stringify(chance!.sc)) as Scenario, [chance]);
  const leadIn = useCallback((sc: Scenario): LeadIn | null => (chance ? fhrBuildUpFor(sc, chance.moment) : null), [chance]);
  // The next one comes when this one's picture is over and the match asks for another.
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!over) return;
    const f = () => { setOver(false); setAt((a) => a + 1); };
    window.addEventListener("kib-picture-opened", f);
    return () => window.removeEventListener("kib-picture-opened", f);
  }, [over]);
  return (
    <div className="star-root" data-chance-run={kind} style={{ position: "fixed", inset: 0, zIndex: 70, background: "#0d1420", overflow: "auto", padding: "8px 12px" }}>
      <div style={{ width: "min(100%, 440px)", margin: "0 auto" }}>
        {chance && (
          <Match3DLayer key={`3d-${at}`} wide>
            <EnginePlay key={at} seed={11 + at} bare openOn={openOn} leadIn={leadIn} settings={DEFAULT_PLAY_SETTINGS} onChanceResolved={() => setOver(true)} />
          </Match3DLayer>
        )}
        {at === 0 && <p style={{ margin: "10px 0 0", textAlign: "center", color: "#fff", fontSize: 16, fontWeight: 700 }}>{SAY[kind]}</p>}
      </div>
    </div>
  );
}
