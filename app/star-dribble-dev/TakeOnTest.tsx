"use client";
import { setActiveFoot } from "@/lib/star/kickFoot";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MovesPage from "@/components/star/MovesPage";
import EnginePlay from "@/components/star/EnginePlay";
import Match3DLayer from "@/components/star/Match3DLayer";
import type { Scenario } from "@/lib/star/canvasEngine";
import type { LeadIn, LeadMoment } from "@/lib/star/leadIn";
import { fillTeams, roomToRun, setCarryTest } from "@/lib/star/carry";
import { runIsComing } from "@/lib/star/dribblePitch";
import { setVisitSalt } from "@/lib/star/chanceMaker";
import { fhrBuildUpFor, fhrWantsBuildUp } from "@/lib/star/fhr/buildUp";
import { servedChances, type ServedChance } from "@/lib/star/fhr/servedChances";
import { MATCH_VIEW_3D_KEY, matchView3d, matchView3dStored, setMatchView3d } from "@/lib/star/matchView3d";
import { loadPlaySettings, sanitizePlaySettings } from "@/lib/star/playArea";
import { mulberry32 } from "@/lib/star/season";

/**
 * RUNNING WITH THE BALL (lib/star/carry.ts): the match's own chances from well outside the box with grass in front, each after its build-up, in the
 * real match (EnginePlay). The pass reaches you and you are already running, with everybody there; you kick whenever you
 * like. Nothing is saved. The match serves the same run (lib/star/runChance.ts), with your own numbers.
 */
const WHO = [["Weak", 40, 50], ["Middle", 65, 65], ["Strong", 90, 85]] as const;
const MEN = [["Easy men", 45], ["Normal men", 65], ["Top men", 85]] as const;

export default function TakeOnTest({ onOlder }: { onOlder: () => void }) {
  const [who, setWho] = useState(1), [men, setMen] = useState(1), [three, setThree] = useState(true), [at, setAt] = useState(0), [run, setRun] = useState(0), [moves, setMoves] = useState(false);
  const [pool, setPool] = useState<ServedChance[]>([]), [ready, setReady] = useState(false);
  // 3D while here, the phone's own choice back after
  useEffect(() => {
    const had = matchView3dStored(), prev = matchView3d();
    return () => { setMatchView3d(prev); setCarryTest(null); setActiveFoot(undefined); if (!had) { try { localStorage.removeItem(MATCH_VIEW_3D_KEY); } catch { /* private window */ } } };
  }, []);
  useEffect(() => { setMatchView3d(three ? "on" : "off"); setReady(true); }, [three]);
  useEffect(() => {
    setVisitSalt(0);
    setPool(servedChances({ count: 300, seed: 29 }).filter((c) => ["long_range", "through_ball", "midfield_pass", "buildup"].includes(c.sc.kind) && (c.sc.facing ?? "up") === "up" && roomToRun(c.sc) && fhrWantsBuildUp(c.sc.kind, c.moment)));
    setActiveFoot(new URLSearchParams(window.location.search).get("foot") === "left" ? "left" : undefined);
    const n = Number(new URLSearchParams(window.location.search).get("n")); if (n > 0) setAt(n); // (a film starts at a chance of its own)
  }, []);
  const [, technique, pace] = WHO[who], opp = MEN[men][1];
  // ?mix=nrn: chances one after another in ONE match, n an ordinary one and r a run with the ball, as the real match mixes them (the 3D
  // changes pitch at the cut). &ahead=0: nobody says a run is coming.
  const mix = useRef<{ plan: string; i: number; ahead: boolean } | null | undefined>(undefined);
  if (mix.current === undefined) { const q = typeof window === "undefined" ? null : new URLSearchParams(window.location.search), plan = q?.get("mix"); mix.current = plan ? { plan, i: -1, ahead: q!.get("ahead") !== "0" } : null; }
  if (!mix.current) setCarryTest({ technique, pace, opp });
  const chance = pool.length ? pool[at % pool.length] : null;
  const openOn = useMemo(() => () => {
    const sc = JSON.parse(JSON.stringify((chance ?? pool[0]).sc)) as Scenario;
    fillTeams(sc, mulberry32(700 + at));
    const m = mix.current;
    if (m) { m.i++; const run = (k: number) => m.plan[k % m.plan.length] === "r"; setCarryTest(run(m.i) ? { technique, pace, opp } : null); if (m.ahead && run(m.i + 1)) runIsComing(); }
    return sc;
  }, [chance, pool, at, technique, pace, opp]);
  // The build-up moves everybody, the men filled in too (openOn put them there first): he passes to them, and keeps them clear of you.
  const leadIn = useCallback((sc: Scenario, m?: LeadMoment): LeadIn | null => {
    void m;
    return chance && fhrBuildUpFor(sc, chance.moment);
  }, [chance]);
  const key = `${who}-${men}-${three}-${at}-${run}`, over = useRef(""), now = useRef(key); now.current = key;
  useEffect(() => {
    const f = () => { if (!mix.current && over.current === now.current) { over.current = ""; setAt((a) => a + 1); } }; // the same picture again: the next one instead
    window.addEventListener("kib-picture-opened", f);
    return () => window.removeEventListener("kib-picture-opened", f);
  }, []);
  const settings = useMemo(() => sanitizePlaySettings({ ...loadPlaySettings(), power: 65, technique }), [technique]);
  const pick = (on: boolean, text: string, go: () => void) => (
    <button key={text} onClick={go} className={`min-h-[40px] flex-1 rounded-lg px-2 text-sm font-bold ${on ? "bg-emerald-500 text-emerald-950" : "bg-white/10 text-white/80"}`}>{text}</button>
  );
  return (
    <div className="mx-auto max-w-[430px] pb-24" data-take-on>
      {ready && chance && (<div className="relative">
        <Match3DLayer key={`3d-${key}`} tod="day">
          <EnginePlay key={key} seed={11} bare openOn={openOn} leadIn={leadIn} settings={settings} onChanceResolved={() => { over.current = now.current; }} />
        </Match3DLayer>
      </div>)}
      <div className="space-y-3 px-3 pt-3">
        <div className="flex gap-2">{WHO.map(([n], i) => pick(who === i, n, () => setWho(i)))}</div>
        <div className="flex gap-2">{MEN.map(([n], i) => pick(men === i, n, () => setMen(i)))}</div>
        <div className="flex gap-2">{pick(false, "Moves", () => setMoves(true))}{pick(three, "3D", () => setThree(true))}{pick(!three, "2D", () => setThree(false))}</div>
        <div className="flex gap-2">{pick(false, "Next", () => setAt((a) => a + 1))}{pick(false, "Again", () => setRun((r) => r + 1))}{pick(false, "Older tries", onOlder)}</div>
      </div>
      {moves && <MovesPage technique={technique} onClose={() => setMoves(false)} />}
    </div>
  );
}
