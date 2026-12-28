"use client";

import { useEffect, useState } from "react";
import { getStaleSave, onStaleSaveChange, type StaleSave } from "@/lib/star/storage";
import { matchRunning, onMatchRunningChange } from "@/lib/star/matchMark";
import { twoVersionsWords } from "@/lib/star/saveBarWords";
import SaveBar from "./SaveBar";

/**
 * "You have two versions of this career" — Mikey, 27 Nov 2026.
 *
 * The server refuses an upload that was not built on the cloud copy it would
 * replace (app/api/star/career/route.ts, lib/star/saveClash.ts
 * mayReplaceCloud). saveCareerToCloud then holds this save's uploads and
 * publishes it here. Nothing is lost: this device keeps playing its own copy
 * and the other device's copy stays in the cloud. "Choose now" reloads,
 * which runs the normal load: it either takes the newer copy or asks which
 * progress to keep.
 *
 * A reload during a match loses the match, so in one the other button is
 * "After this match" (card D5): the bar comes back at full time. Anywhere
 * else it is "Later": back in ten minutes, or after the next match.
 */
const LATER_MS = 10 * 60_000;

export default function StaleSaveBanner() {
  const [stale, setStale] = useState<StaleSave | null>(null);
  const [inMatch, setInMatch] = useState(false);
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    setStale(getStaleSave());
    return onStaleSaveChange(setStale);
  }, []);
  useEffect(() => {
    setInMatch(matchRunning());
    return onMatchRunningChange((on) => { setInMatch(on); if (!on) setWaiting(false); });
  }, []);
  useEffect(() => {
    if (!waiting || inMatch) return;
    const t = setTimeout(() => setWaiting(false), LATER_MS);
    return () => clearTimeout(t);
  }, [waiting, inMatch]);

  if (!stale || waiting) return null;
  const words = twoVersionsWords(inMatch);
  return (
    <SaveBar
      words={words}
      testid="stale-save-banner"
      alert
      buttons={[
        { label: "Choose now", main: true, onClick: () => { try { window.location.reload(); } catch {} }, testid: "stale-save-reload" },
        { label: words.later, onClick: () => setWaiting(true), testid: "stale-save-later" },
      ]}
    />
  );
}
