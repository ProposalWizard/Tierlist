"use client";

/**
 * THE SAVE WARNINGS, ONE AT A TIME (card D1; cards D3, D5): the same news the red and amber bars gave (SaveBars.tsx),
 * on the one save card, and never during a match: whatever happens in one waits for the final whistle. The most serious
 * first. Nothing here changes a save; Choose reloads the game, which asks which one to keep, as it always has.
 */
import { useEffect, useState } from "react";
import {
  getOtherDeviceWarning, getSaveFailure, getStaleSave, onOtherDeviceWarningChange, onSaveCorrected, onSaveFailureChange, onStaleSaveChange, thisDeviceKind,
  type SaveFailure, type StaleSave,
} from "@/lib/star/storage";
import type { OtherDeviceWarning } from "@/lib/star/saveClash";
import { matchRunning, onMatchRunningChange } from "@/lib/star/matchMark";
import { mustChoose, notSaving, otherDevice, putBack, type Message } from "@/lib/star/myCareers/messages";
import { sendReport } from "@/lib/star/tellUs";
import SaveMessage from "./SaveMessage";

/** "Choose" for two careers in one place opens My careers (app/star-dev/page.tsx listens). */
export const OPEN_CAREERS = "star-open-my-careers";
/** "Not now" comes back in ten minutes, or after the next match. */
const LATER_MS = 10 * 60_000;

export default function SaveMessages() {
  const [stale, setStale] = useState<StaleSave | null>(null);
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const [other, setOther] = useState<OtherDeviceWarning | null>(null);
  const [corrected, setCorrected] = useState<Message | null>(null);
  const [inMatch, setInMatch] = useState(false);
  const [later, setLater] = useState(false);
  const [doneId, setDoneId] = useState<number | null>(null);
  /** No signal is said once per visit; My careers keeps the line under the career. */
  const [signalSaid, setSignalSaid] = useState(false);
  const [doneOther, setDoneOther] = useState<OtherDeviceWarning | null>(null);
  const [told, setTold] = useState<string | null>(null);

  useEffect(() => {
    setStale(getStaleSave()); setFailure(getSaveFailure()); setOther(getOtherDeviceWarning()); setInMatch(matchRunning());
    const off = [
      onStaleSaveChange(setStale), onSaveFailureChange(setFailure), onOtherDeviceWarningChange(setOther),
      onSaveCorrected((_slot, career, what) => { setTold(null); setCorrected(putBack(what, career.money)); }),
      onMatchRunningChange((on) => { setInMatch(on); if (!on) setLater(false); }),
    ];
    return () => off.forEach((f) => f());
  }, []);
  useEffect(() => {
    if (!later || inMatch) return;
    const t = setTimeout(() => setLater(false), LATER_MS);
    return () => clearTimeout(t);
  }, [later, inMatch]);

  if (inMatch) return null;
  if (stale && !later) return <SaveMessage m={mustChoose(true)} onMain={() => { try { window.location.reload(); } catch { /* stays */ } }} onQuiet={() => setLater(true)} />;
  if (failure && failure.id !== doneId && !(failure.reason === "cloud" && signalSaid) && !(failure.reason === "slot-taken" && later)) {
    const m = notSaving(failure, thisDeviceKind(), "Your career");
    const shut = () => { if (failure.reason === "cloud") setSignalSaid(true); if (failure.reason === "slot-taken") setLater(true); else setDoneId(failure.id); };
    return <SaveMessage m={m} onQuiet={shut} onMain={() => { shut(); if (failure.reason === "slot-taken" || m.main === "Try again") window.dispatchEvent(new CustomEvent(OPEN_CAREERS)); }} />;
  }
  if (corrected) return (
    <SaveMessage m={told ? { ...corrected, quiet: undefined } : corrected} note={told} onMain={() => setCorrected(null)}
      onQuiet={() => { void sendReport(`Road to the Golden Ball: a player says a save correction was wrong. "${corrected.title}. ${corrected.safe}"`).then((ok) => setTold(ok ? "Thanks, we have been told." : "Couldn't send that. Try again later.")); }} />
  );
  if (other && other !== doneOther) return <SaveMessage m={otherDevice(other)} onMain={() => setDoneOther(other)} />;
  return null;
}
