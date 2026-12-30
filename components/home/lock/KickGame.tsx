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
 * is saved. Always the 3D match, at night (Harry, 29 Dec 2026: "one kick has to be
 * up to date though"), whatever the phone's own setting; 2D if it cannot draw 3D.
 * The match itself serves the next one after a miss; the card over it
 * says what happened and waits for "Go again". A goal goes back to the page.
 */
const SETTINGS: PlaySettings = { ...DEFAULT_PLAY_SETTINGS, power: 80, technique: 85, weather: "clear", realKeeper: false, keeperStrength: 35, pressure: "off" };

const MISS: Partial<Record<ChanceResolved["outcome"], [string, string]>> = {
  saved: ["Saved!", "Aim for a corner."], caught: ["Saved!", "Hit it harder."], tipped: ["Saved!", "So close."],
  over: ["Over the bar!", "Strike the middle of the ball."], post: ["Off the post!", "So close."], wide: ["Wide!", "Bring it in a little."],
};

export default function KickGame({ onEnd }: { onEnd: (goal: boolean, tries: number) => void }) {
  const [tries, setTries] = useState(0);
  const [miss, setMiss] = useState<[string, string] | null>(null);
  const [goal, setGoal] = useState(false);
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
    if ((r.outcome === "goal" || r.outcome === "rebound") && r.youShot) { setGoal(true); timer.current = window.setTimeout(() => onEnd(true, t), 2000); }
    else timer.current = window.setTimeout(() => setMiss(MISS[r.outcome] ?? ["No goal!", "One more."]), 900);
  }, [onEnd]);
  // On the body, over the whole page (the first screen is its own layer).
  return createPortal(
    <div className={`kk-game star-root ${pitchFont.variable}`} role="dialog" aria-modal aria-label="Take one kick">
      <ModeFrame activity="one-kick" place="ground" title={goal ? "Goal!" : tries ? "Go again" : "One kick"} sub="Score, then join the queue" canStop onStop={() => onEnd(false, tries)} engine>
        <Match3DLayer always wide tod="night"><EnginePlay bare inGame seed={seed} settings={SETTINGS} openOn={openOn} onChanceResolved={onResolved} /></Match3DLayer>
      </ModeFrame>
      {miss && (
        <div className="kk-miss" role="alertdialog" aria-labelledby="kk-miss">
          <b id="kk-miss">{miss[0]}</b>
          <p>{miss[1]}</p>
          <button type="button" autoFocus onClick={() => setMiss(null)} data-go-again>Go again</button>
          <button type="button" className="kk-skip" onClick={() => onEnd(false, tries)}>Join the queue</button>
        </div>
      )}
    </div>,
    document.body,
  );
}
