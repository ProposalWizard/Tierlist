"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import EnginePlay from "@/components/star/EnginePlay";
import Match3DLayer from "@/components/star/Match3DLayer";
import ModeFrame from "@/components/star/life/ModeFrame";
import type { ChanceResolved } from "@/components/star/CanvasMatch";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { buildScenario, initDefenders, type Scenario } from "@/lib/star/canvasEngine";
import { clearForShootout } from "@/lib/star/penaltyTaking";
import { stageScene } from "@/lib/star/scenePicture";
import { DEFAULT_PLAY_SETTINGS, type PlaySettings } from "@/lib/star/playArea";
import { mulberry32 } from "@/lib/star/season";
import "@/components/star/ui/flat.css";

/**
 * ONE PENALTY ON THE REAL MATCH, for the closed beta page (Kick.tsx). The one
 * engine, mounted the approved way (EnginePlay) at the real match's own size;
 * nothing about the ball, the keeper or the result is decided here, and nothing
 * is saved. A miss serves the next one; a goal goes back to the page.
 */
const SETTINGS: PlaySettings = { ...DEFAULT_PLAY_SETTINGS, power: 80, technique: 85, weather: "clear", realKeeper: false, keeperStrength: 35, pressure: "off" };

export default function KickGame({ onEnd }: { onEnd: (goal: boolean, tries: number) => void }) {
  const [tries, setTries] = useState(0);
  const [seed] = useState(() => (Date.now() & 0xffff) + 1);
  const n = useRef(0), timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const openOn = useCallback((): Scenario => {
    const rng = mulberry32((seed * 7919 + n.current * 2654435761) >>> 0);
    const sc = buildScenario("penalty", rng, SETTINGS.keeperStrength, 60, 55);
    initDefenders(sc, rng);
    stageScene(sc, { teammates: false });
    clearForShootout(sc);
    return sc;
  }, [seed]);
  const onResolved = useCallback((r: ChanceResolved) => {
    const t = ++n.current;
    setTries(t);
    // The net moves and the crowd goes up before the page comes back.
    if ((r.outcome === "goal" || r.outcome === "rebound") && r.youShot) timer.current = window.setTimeout(() => onEnd(true, t), 2000);
  }, [onEnd]);
  // On the body, over the whole page (the first screen is its own layer).
  return createPortal(
    <div className={`kk-game star-root ${pitchFont.variable}`} role="dialog" aria-modal aria-label="Take one kick">
      <ModeFrame activity="one-kick" place="ground" title={tries ? "Go again" : "One kick"} sub="Score, then join the queue" canStop onStop={() => onEnd(false, tries)} engine>
        <Match3DLayer><EnginePlay bare inGame seed={seed} settings={SETTINGS} openOn={openOn} onChanceResolved={onResolved} /></Match3DLayer>
      </ModeFrame>
    </div>,
    document.body,
  );
}
