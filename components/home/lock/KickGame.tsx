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
import { FrameTap, type Tap } from "@/components/star/storyMode/match/frameTap";
import { missWord, newMissWatch, watchBall } from "@/lib/beta/missWatch";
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
  short: ["Too soft!", "Pull back further."],
  over: ["Over the bar!", "Strike the middle of the ball."], post: ["Off the post!", "So close."], wide: ["Wide!", "Bring it in a little."],
};

const noPicture = () => {};

export default function KickGame({ onEnd }: { onEnd: (goal: boolean, tries: number) => void }) {
  const [tries, setTries] = useState(0);
  const [miss, setMiss] = useState<[string, string] | null>(null);
  const [goal, setGoal] = useState(false);
  const [seed] = useState(() => (Date.now() & 0xffff) + 1);
  /** "Go again" was pressed before the match had put the next ball down. */
  const [waiting, setWaiting] = useState(false);
  const n = useRef(0), timer = useRef(0);
  // The page calls a miss itself (lib/beta/missWatch.ts); the match then runs the loose ball out fast, behind the card.
  const watch = useRef(newMissWatch()), served = useRef<Scenario | null>(null), ready = useRef(true), wanted = useRef(false);
  const tap = useRef<Tap>({ seen: () => {}, dress: (f) => f, rate: () => (watch.current.over ? 8 : undefined), canvas: null });
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const openOn = useCallback((): Scenario => {
    const rng = mulberry32((seed * 7919 + n.current * 2654435761) >>> 0);
    const sc = buildScenario("penalty", rng, SETTINGS.keeperStrength, 60, 55);
    initDefenders(sc, rng);
    stageScene(sc, { teammates: false });
    clearForShootout(sc);
    served.current = sc; watch.current = newMissWatch(); ready.current = true;
    if (wanted.current) { wanted.current = false; window.setTimeout(() => { setWaiting(false); setMiss(null); }, 60); }
    return sc;
  }, [seed]);
  const missed = useCallback((o: ChanceResolved["outcome"], after: number) => {
    timer.current = window.setTimeout(() => setMiss(MISS[o] ?? ["No goal!", "One more."]), after);
  }, []);
  const onBallStep = useCallback((b: { x: number; y: number; z: number }) => {
    const sc = served.current;
    if (!sc || !watchBall(watch.current, b)) return;
    ready.current = false;
    setTries(n.current + 1);
    missed(missWord(watch.current, sc.goal, sc.crossbar), 250);
  }, [missed]);
  const onResolved = useCallback((r: ChanceResolved) => {
    const t = ++n.current;
    if (watch.current.over) return;
    ready.current = false;
    setTries(t);
    // The net moves and the crowd goes up before the page comes back (the match puts the next ball down at 1.8 s).
    if ((r.outcome === "goal" || r.outcome === "rebound") && r.youShot) { setGoal(true); timer.current = window.setTimeout(() => onEnd(true, t), 1650); }
    else missed(r.outcome, 900);
  }, [onEnd, missed]);
  const again = () => { if (ready.current) setMiss(null); else { wanted.current = true; setWaiting(true); } };
  // On the body, over the whole page (the first screen is its own layer).
  return createPortal(
    <div className={`kk-game star-root ${pitchFont.variable}`} role="dialog" aria-modal aria-label="Take one kick">
      <ModeFrame activity="one-kick" place="ground" title={goal ? "Goal!" : tries ? "Go again" : "One kick"} sub="Score, then join the queue" canStop onStop={() => onEnd(false, tries)} engine>
        <Match3DLayer always wide tod="night"><FrameTap tap={tap} onPicture={noPicture}><EnginePlay bare inGame seed={seed} settings={SETTINGS} openOn={openOn} onBallStep={onBallStep} onChanceResolved={onResolved} /></FrameTap></Match3DLayer>
      </ModeFrame>
      {miss && (
        <div className="kk-miss" role="alertdialog" aria-labelledby="kk-miss">
          <b id="kk-miss">{miss[0]}</b>
          <p>{miss[1]}</p>
          <button type="button" autoFocus disabled={waiting} onClick={again} data-go-again>{waiting ? "Putting the ball down" : "Go again"}</button>
          <button type="button" className="kk-skip" onClick={() => onEnd(false, tries)}>Join the queue</button>
        </div>
      )}
    </div>,
    document.body,
  );
}
