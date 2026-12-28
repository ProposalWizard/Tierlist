"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EngineFeature, useRealMatchWidth } from "@/components/star/EnginePlay";
import { VISION_SCENE, VisionClock, VisionCredit, VisionRings, visionRings, type VisionRing } from "@/components/star/visionMarks";
import { EngineFrameContext, type EngineFrame, type EngineFrameObserver } from "@/lib/star/engineFrame";
import { judgeTap, loadVisionMoments, tapPick, visionScenario, type VisionPicture, type VisionVerdict } from "@/lib/star/visionRound";
import { trialPassPictures } from "@/lib/star/trialPass";
import { REPS, attemptSeed, markTeachSeen, visionQuality, visionSetup, weightedQuality } from "@/lib/star/trialStages";
import type { TrialProgress } from "@/lib/star/trial";
import { TeachCard } from "./TrialPenalties";
import { TrialBoard, TrialCaption, TrialSlots, type SlotState } from "./TrialFrame";

/**
 * FIND THE PASS — training's Pick the Pass inside the trial's frame (card G6,
 * 28 Dec 2026). It was an old flat drawing of its own.
 *
 * Five goes on the real match pitch (`EngineFeature`), a new picture each
 * time: tap the man who should get the ball. The pictures and who is right are
 * training's (lib/star/visionRound.ts, picked by lib/star/trialPass.ts); the
 * clock is Harry's, 2.5 seconds down to half a second (`VISION_WINDOWS`).
 */

type Phase = "ready" | "live" | "reveal";

/** The first go counts down from this; the others get one beat to look up. */
const COUNT_FROM = 3;
const COUNT_MS = 600;
const BEAT_MS = 650;
/** The picture is up once the match has drawn it this many times (the first few are still black). */
const SEEN_FRAMES = 12;
/** How long the answer stays up. */
const REVEAL_MS = 1500;

const found = (q: number) => q >= 0.65;

export default function TrialPass({ trial, skills, onDone }: {
  trial: TrialProgress;
  skills: { power: number; technique: number };
  onDone: (quality: number) => void;
}) {
  // The real moments load the first time they are needed. The five are fixed
  // from then on: the trial being saved mid-drill must not change them.
  const [pics, setPics] = useState<VisionPicture[] | null>(null);
  const trialRef = useRef(trial);
  trialRef.current = trial;
  useEffect(() => {
    let here = true;
    void loadVisionMoments().then(() => { if (here) setPics(trialPassPictures(trialRef.current)); });
    return () => { here = false; };
  }, []);

  const [go, setGo] = useState(0);
  const [phase, setPhaseState] = useState<Phase>("ready");
  const phaseRef = useRef<Phase>("ready");
  const setPhase = useCallback((p: Phase) => { phaseRef.current = p; setPhaseState(p); }, []);
  const [count, setCount] = useState(COUNT_FROM);
  const [left, setLeft] = useState(1);
  const [scores, setScores] = useState<number[]>([]);
  const [verdict, setVerdict] = useState<VisionVerdict | null>(null);
  const [rings, setRings] = useState<VisionRing[]>([]);
  /** The first go waits for a tap on the card (Mikey, 28 Sep 2026: "I didn't even get to read the tutorial"). */
  const [read, setRead] = useState(false);
  /** The match has drawn this go's picture: only then may its clock run. */
  const [drawn, setDrawn] = useState(-1);
  const drawnRef = useRef({ go: -1, frames: 0 });

  const pic = pics?.[Math.min(go, pics.length - 1)];
  const { window: seconds } = visionSetup(trial, go);
  const picRef = useRef(pic);
  picRef.current = pic;
  const startedRef = useRef(0);
  const frameRef = useRef<EngineFrame | null>(null);
  const pitchRef = useRef<HTMLDivElement | null>(null);
  const mineRef = useRef<HTMLDivElement>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  // Ready, then live: 3-2-1 on the first go, one beat on the rest.
  const counting = go === 0;
  useEffect(() => {
    if (phase !== "ready" || drawn !== go || (counting && !read)) return;
    const t = window.setTimeout(() => {
      if (counting && count > 1) { setCount(count - 1); return; }
      startedRef.current = performance.now();
      setLeft(1);
      setPhase("live");
    }, counting ? COUNT_MS : BEAT_MS);
    return () => window.clearTimeout(t);
  }, [phase, drawn, go, counting, read, count, setPhase]);

  const settle = useCallback((picked: number | null) => {
    const p = picRef.current;
    if (!p || phaseRef.current !== "live") return;
    const took = (performance.now() - startedRef.current) / 1000;
    setPhase("reveal");
    setVerdict(judgeTap(p, picked));
    setScores(s => [...s, visionQuality(picked === null ? null : picked === p.best, seconds, took)]);
    if (frameRef.current) setRings(visionRings(p, frameRef.current, picked, pitchRef.current, mineRef.current));
  }, [seconds, setPhase]);

  // The clock. Out of time is an answer too, and scores nothing.
  useEffect(() => {
    if (phase !== "live") return;
    const t = window.setInterval(() => {
      const spent = (performance.now() - startedRef.current) / 1000;
      setLeft(Math.max(0, 1 - spent / seconds));
      if (spent >= seconds) settle(null);
    }, 33);
    return () => window.clearInterval(t);
  }, [phase, seconds, settle]);

  // The answer, then the next go, or the end of the drill.
  useEffect(() => {
    if (phase !== "reveal") return;
    const t = window.setTimeout(() => {
      // The later goes are the harder ones and count for more.
      if (go + 1 >= REPS.vision) { onDoneRef.current(weightedQuality(scores)); return; }
      setVerdict(null);
      setRings([]);
      setGo(go + 1);
      setPhase("ready");
    }, REVEAL_MS);
    return () => window.clearTimeout(t);
  }, [phase, go, scores, setPhase]);

  // The match stands still but for the live clock, so the men you read are the men you tap.
  const hold = drawn === go && phase !== "live";
  const observer = useMemo((): EngineFrameObserver => ({
    hold,
    attach: wrap => { pitchRef.current = wrap; },
    onFrame: f => {
      frameRef.current = f;
      const d = drawnRef.current;
      if (d.go !== go) { d.go = go; d.frames = 0; }
      if (f.figures.length && ++d.frames === SEEN_FRAMES) setDrawn(go);
    },
  }), [hold, go]);

  const seed = (attemptSeed(trial) + go * 7919) >>> 0;
  const openOn = useCallback(() => visionScenario(picRef.current!, seed), [seed]);

  const tap = (e: React.PointerEvent) => {
    const p = picRef.current, f = frameRef.current, box = pitchRef.current;
    if (!p || !f || !box || phaseRef.current !== "live") return;
    const r = box.getBoundingClientRect();
    const i = tapPick(f.cam, p.options, e.clientX - r.left - box.clientLeft, e.clientY - r.top - box.clientTop);
    if (i >= 0) settle(i);
  };

  const width = useRealMatchWidth();
  const teaching = go === 0 && !read;
  const slots: SlotState[] = scores.map(q => (found(q) ? "scored" : "missed"));

  return (
    // data-pitch-fit: the frame's own 56 px (TrialFrame.tsx) and the credit's two lines under a real moment.
    <div className="w-full" data-trial-pass={phase} data-trial-pass-go={go} data-pitch-fit="86">
      <TrialBoard
        title="You"
        left={<TrialSlots states={slots} total={REPS.vision} />}
        centreLabel="Find the pass"
        centreValue={`${scores.filter(found).length}/${REPS.vision}`}
        right={
          <>
            <div className="text-[9px] font-black uppercase tracking-[0.2em] text-white/60">Go</div>
            <div className="text-[15px] font-black tabular-nums leading-tight text-white">{go + 1}/{REPS.vision}</div>
          </>
        }
        footer={pic ? `${pic.options.length} options · ${seconds.toFixed(1)}s` : ""}
      />
      <div ref={mineRef} className="relative mx-auto" style={{ width, maxWidth: "100%" }}>
        {pic ? (
          <EngineFrameContext.Provider value={observer}>
            <EngineFeature key={go} openOn={openOn} skills={skills} seed={seed} scene={VISION_SCENE} />
          </EngineFrameContext.Provider>
        ) : (
          <div className="grid w-full place-items-center text-[13px] font-black text-white/70" style={{ aspectRatio: "9 / 14" }}>
            {pics ? "" : "Getting the pictures ready"}
          </div>
        )}
        {/* The pitch answers a tap, never a drag. */}
        {pic && <div className="absolute inset-0 z-20 touch-none" onPointerDown={tap} data-trial-pass-tap />}
        {phase === "live" && <VisionClock left={left} />}
        {phase === "reveal" && <VisionRings rings={rings} />}
        {teaching && pic && (
          <TeachCard
            gesture="tap"
            headline="Who gets the pass? Tap him."
            lines={["Find the free man before the bar runs out."]}
            onDismiss={() => { markTeachSeen("vision"); setRead(true); }}
          />
        )}
        {pic && phase === "ready" && !teaching && (
          <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center rounded-xl bg-black/45 text-center [text-shadow:0_2px_10px_rgba(0,0,0,.6)]">
            {counting
              ? <div key={count} className="text-7xl font-black tabular-nums text-emerald-300">{count}</div>
              : <div className="text-2xl font-black text-white">Who&apos;s free?</div>}
          </div>
        )}
      </div>
      <TrialCaption
        line={verdict ? verdict.line : ""}
        prompt={verdict ? verdict.word : teaching ? "" : "Who gets the pass? Tap him."}
      />
      {pic?.source === "real" && <VisionCredit pic={pic} told={phase === "reveal"} />}
    </div>
  );
}
