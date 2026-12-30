"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { EngineFeature } from "@/components/star/EnginePlay";
import Match3DLayer from "@/components/star/Match3DLayer";
import type { DribbleDrill } from "@/lib/star/dribbleDrill";
import { REASONS, type TakeOnReason } from "@/lib/star/takeOn";
import { MATCH_VIEW_3D_KEY, matchView3d, matchView3dStored, setMatchView3d } from "@/lib/star/matchView3d";

/**
 * TAKE HIM ON: the new dribble (lib/star/takeOn.ts), one man at a time, in the real match (EngineFeature). Get past him
 * and you play the chance it earned; then the next man. Nothing is saved, and the match and training do not have it yet.
 */
const WHO = [["Weak", 40, 50], ["Middle", 65, 65], ["Strong", 90, 85]] as const;
const MEN = [["Easy man", 45], ["Normal man", 65], ["Top man", 85]] as const;
const WHY: [TakeOnReason | null, string][] = [[null, "Any"], ["box", REASONS.box.line], ["byline", REASONS.byline.line], ["press", REASONS.press.line]];

export default function TakeOnTest({ onOlder }: { onOlder: () => void }) {
  const [who, setWho] = useState(1), [man, setMan] = useState(1), [why, setWhy] = useState(0), [three, setThree] = useState(true), [run, setRun] = useState(0);
  const [tally, setTally] = useState({ past: 0, fouled: 0, lost: 0 });
  // 3D while here, the phone's own choice back after
  useEffect(() => {
    const had = matchView3dStored(), prev = matchView3d();
    return () => { setMatchView3d(prev); if (!had) { try { localStorage.removeItem(MATCH_VIEW_3D_KEY); } catch { /* private window */ } } };
  }, []);
  const [ready, setReady] = useState(false);
  useEffect(() => { setMatchView3d(three ? "on" : "off"); setReady(true); }, [three]);

  const onDone = useCallback((r: { cleared: boolean; fouled?: boolean }) => {
    setTally((t) => (r.cleared ? { ...t, past: t.past + 1 } : r.fouled ? { ...t, fouled: t.fouled + 1 } : { ...t, lost: t.lost + 1 }));
  }, []);
  const [, tech, pace] = WHO[who], opp = MEN[man][1], reason = WHY[why][0] ?? undefined;
  const drill = useMemo<DribbleDrill>(() => ({ waveSizes: [1], seed: 1, oppStrength: opp, mates: 0, playsOn: true, takeOn: { technique: tech, pace, opp, reason }, onDone }), [tech, pace, opp, reason, onDone]);
  const skills = useMemo(() => ({ power: 65, technique: tech }), [tech]);
  const key = `${who}-${man}-${why}-${three}-${run}`;
  const pick = (on: boolean, text: string, go: () => void) => (
    <button key={text} onClick={go} className={`min-h-[40px] flex-1 rounded-lg px-2 text-sm font-bold ${on ? "bg-emerald-500 text-emerald-950" : "bg-white/10 text-white/80"}`}>{text}</button>
  );
  return (
    <div className="mx-auto max-w-[430px] pb-24" data-take-on>
      {ready && (
        <Match3DLayer key={`3d-${key}`} tod="day">
          <EngineFeature key={key} skills={skills} seed={7 + run} dribbleOnly={drill} />
        </Match3DLayer>
      )}
      <div className="space-y-3 px-3 pt-3">
        <div className="flex justify-between text-sm font-bold"><span>Past him {tally.past}</span><span>Fouled {tally.fouled}</span><span>Lost it {tally.lost}</span></div>
        <ul className="space-y-1 text-sm text-white/80">
          <li><b className="text-white">He leans one way:</b> flick to the other side.</li>
          <li><b className="text-white">He dives in low:</b> flick back.</li>
          <li><b className="text-white">He sits back on his heels:</b> flick forward and run.</li>
          <li><b className="text-white">Not sure?</b> Hold still. Your body keeps him off it.</li>
        </ul>
        <div className="flex gap-2">{WHO.map(([n], i) => pick(who === i, n, () => setWho(i)))}</div>
        <div className="flex gap-2">{MEN.map(([n], i) => pick(man === i, n, () => setMan(i)))}</div>
        <div className="grid grid-cols-2 gap-2">{WHY.map(([, n], i) => pick(why === i, n, () => setWhy(i)))}</div>
        <div className="flex gap-2">{pick(three, "3D", () => setThree(true))}{pick(!three, "2D", () => setThree(false))}</div>
        <div className="flex gap-2">{pick(false, "Start again", () => { setRun((r) => r + 1); setTally({ past: 0, fouled: 0, lost: 0 }); })}{pick(false, "Older tries", onOlder)}</div>
      </div>
    </div>
  );
}
