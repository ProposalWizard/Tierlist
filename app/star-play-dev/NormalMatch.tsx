"use client";

/**
 * A NORMAL MATCH IN 3D (Harry, 30 Dec 2026: "give me a playable normal match in 3d"). /star-play-dev?match=3d
 *
 * The real match (EnginePlay, the one engine) for ninety minutes, full screen, with a career's build-ups and none of
 * the play area's tools. Nothing is saved. 3D is on while it is open; the phone's own choice comes back after.
 */
import { useEffect, useMemo, useState } from "react";
import EnginePlay from "@/components/star/EnginePlay";
import Match3DLayer from "@/components/star/Match3DLayer";
import { useFhrBuildUps } from "@/components/star/FhrAdjust";
import { DEFAULT_PLAY_SETTINGS } from "@/lib/star/playArea";
import { MATCH_VIEW_3D_KEY, matchView3d, matchView3dStored, setMatchView3d } from "@/lib/star/matchView3d";

export default function NormalMatch() {
  const [seed, setSeed] = useState(0), [over, setOver] = useState(false), [on, setOn] = useState(false);
  const builds = useFhrBuildUps();
  const settings = useMemo(() => ({ ...DEFAULT_PLAY_SETTINGS, matchMinutes: 90 }), []);
  useEffect(() => {
    const had = matchView3dStored(), prev = matchView3d();
    setMatchView3d("on");
    setSeed(1 + (Date.now() % 9000));
    setOn(true);
    return () => { setMatchView3d(prev); if (!had) { try { localStorage.removeItem(MATCH_VIEW_3D_KEY); } catch { /* private window */ } } };
  }, []);
  if (!on) return <div style={{ position: "fixed", inset: 0, background: "#0d1420" }} />;
  return (
    <div className="star-root" data-normal-match style={{ position: "fixed", inset: 0, zIndex: 70, background: "#0d1420", overflow: "auto", padding: "8px 12px" }}>
      <div style={{ width: "min(100%, 440px)", margin: "0 auto" }}>
        <Match3DLayer key={`3d-${seed}`} wide>
          <EnginePlay key={seed} inGame seed={seed} settings={settings} leadIn={builds.builder} onComplete={() => setOver(true)} />
        </Match3DLayer>
      </div>
      {over && (
        <div style={{ position: "fixed", inset: 0, zIndex: 90, display: "grid", placeItems: "center", background: "rgba(8,12,20,0.78)" }}>
          <button onClick={() => { setOver(false); setSeed((s) => s + 1); }}
            style={{ minHeight: 56, padding: "0 34px", borderRadius: 8, border: 0, background: "#22c55e", color: "#04130a", fontSize: 20, fontWeight: 900 }}>Play another match</button>
        </div>
      )}
    </div>
  );
}
