"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EngineFeature } from "@/components/star/EnginePlay";
import type { DribbleDrill } from "@/lib/star/dribbleDrill";
import { attemptSeed, dribbleQuality, dribbleSetup, markTeachSeen, teachSeen } from "@/lib/star/trialStages";
import type { TrialProgress } from "@/lib/star/trial";
import { TeachCard } from "./TrialPenalties";
import { TrialBoard, TrialCaption, TrialSlots } from "./TrialFrame";

/**
 * TAKE HIM ON — the match's own dribble from above, inside the trial's frame
 * (card G5, 25 Dec 2026). It was the first-person run, which no match uses.
 *
 * One go at three men, one after another. The run is the real match's
 * (`EngineFeature` → CanvasMatch, `dribbleOnly`); the trial only says who is in
 * front of you (`dribbleSetup`) and marks how it ended (`dribbleQuality`).
 */

/** How you run with the ball in a match: the thumb stick, or the keys on a computer. */
const HOW_THUMB = "Left thumb: run. Flick it sideways to knock it past him.";
const HOW_KEYS = "W A S D: run. Space: knock it past him.";

/** How long the end of the run stays on screen before the trial moves on. */
const RESULT_HOLD_MS = 1400;

export default function TrialDribble({ trial, skills, onDone }: {
  trial: TrialProgress;
  skills: { power: number; technique: number };
  onDone: (quality: number) => void;
}) {
  const setup = useMemo(() => dribbleSetup(trial), [trial]);
  const [ended, setEnded] = useState<{ cleared: boolean; beaten: number } | null>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const finish = useCallback((r: { cleared: boolean; beaten: number }) => {
    setEnded(r);
    window.setTimeout(() => onDoneRef.current(dribbleQuality(r, setup)), RESULT_HOLD_MS);
  }, [setup]);
  const drill = useMemo<DribbleDrill>(() => ({
    waveSizes: setup.waveSizes, oppStrength: setup.oppStrength, mates: 0, seed: attemptSeed(trial), onDone: finish,
  }), [setup, trial, finish]);

  // Read on mount, not in the initialiser: there is no `localStorage` in Next's server render.
  const [teach, setTeach] = useState(false);
  const [how, setHow] = useState(HOW_THUMB);
  useEffect(() => {
    setTeach(!teachSeen("dribbling"));
    if (window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) setHow(HOW_KEYS);
  }, []);
  const dismissTeach = useCallback(() => { markTeachSeen("dribbling"); setTeach(false); }, []);

  const line = !ended ? ""
    : ended.cleared ? "Past the lot of them!"
      : ended.beaten > 0 ? `You beat ${ended.beaten} of ${setup.defenders}, then lost it.`
        : "Stopped before you got past him.";

  return (
    <div className="w-full" data-trial-dribble>
      <TrialBoard
        title="You"
        left={<TrialSlots states={ended ? [ended.cleared ? "scored" : ended.beaten > 0 ? "close" : "missed"] : []} total={1} />}
        centreLabel="Take him on"
        centreValue={`${ended?.cleared ? 1 : 0}/1`}
        footer={`${setup.defenders} men to get past`}
      />
      <div className="relative">
        <EngineFeature skills={skills} seed={trial.seed} dribbleOnly={drill} />
        {teach && (
          <TeachCard
            headline={`Get past all ${setup.defenders === 3 ? "three" : setup.defenders} men.`}
            lines={[how]}
            gesture="flick"
            onDismiss={dismissTeach}
          />
        )}
      </div>
      <TrialCaption line={line} prompt={ended || teach ? "" : how} />
    </div>
  );
}
