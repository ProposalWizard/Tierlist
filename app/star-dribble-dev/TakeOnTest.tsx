"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import EnginePlay from "@/components/star/EnginePlay";
import Match3DLayer from "@/components/star/Match3DLayer";
import type { Scenario } from "@/lib/star/canvasEngine";
import type { LeadIn, LeadMoment } from "@/lib/star/leadIn";
import { fillTeams, setCarryTest } from "@/lib/star/carry";
import { setVisitSalt } from "@/lib/star/chanceMaker";
import { fhrBuildUpFor, fhrWantsBuildUp } from "@/lib/star/fhr/buildUp";
import { servedChances, type ServedChance } from "@/lib/star/fhr/servedChances";
import { MATCH_VIEW_3D_KEY, matchView3d, matchView3dStored, setMatchView3d } from "@/lib/star/matchView3d";
import { loadPlaySettings, sanitizePlaySettings } from "@/lib/star/playArea";
import { mulberry32 } from "@/lib/star/season";

/**
 * RUNNING WITH THE BALL (lib/star/carry.ts): the match's own chances from outside the box, each after its build-up, in the
 * real match (EnginePlay). The pass reaches you and you are already running, with everybody there; you kick whenever you
 * like. Nothing is saved, and the match and training do not have it yet.
 */
const WHO = [["Weak", 40, 50], ["Middle", 65, 65], ["Strong", 90, 85]] as const;
const MEN = [["Easy men", 45], ["Normal men", 65], ["Top men", 85]] as const;

export default function TakeOnTest({ onOlder }: { onOlder: () => void }) {
  const [who, setWho] = useState(1), [men, setMen] = useState(1), [three, setThree] = useState(true), [at, setAt] = useState(0), [run, setRun] = useState(0);
  const [pool, setPool] = useState<ServedChance[]>([]), [ready, setReady] = useState(false);
  // 3D while here, the phone's own choice back after
  useEffect(() => {
    const had = matchView3dStored(), prev = matchView3d();
    return () => { setMatchView3d(prev); setCarryTest(null); if (!had) { try { localStorage.removeItem(MATCH_VIEW_3D_KEY); } catch { /* private window */ } } };
  }, []);
  useEffect(() => { setMatchView3d(three ? "on" : "off"); setReady(true); }, [three]);
  useEffect(() => {
    setVisitSalt(0);
    setPool(servedChances({ count: 300, seed: 29 }).filter((c) => ["long_range", "through_ball"].includes(c.sc.kind) && (c.sc.facing ?? "up") === "up" && c.sc.ball.y >= 23 && fhrWantsBuildUp(c.sc.kind, c.moment)));
    const n = Number(new URLSearchParams(window.location.search).get("n")); if (n > 0) setAt(n); // (a film starts at a chance of its own)
  }, []);
  const [, technique, pace] = WHO[who], opp = MEN[men][1];
  setCarryTest({ technique, pace, opp });
  const chance = pool.length ? pool[at % pool.length] : null;
  const had = useRef({ defenders: 99, mates: 99 });
  const openOn = useMemo(() => () => {
    const sc = JSON.parse(JSON.stringify((chance ?? pool[0]).sc)) as Scenario;
    had.current = fillTeams(sc, mulberry32(700 + at));
    return sc;
  }, [chance, pool, at]);
  // The build-up moves the chance's own men; the rest of both sides come up the pitch with the play.
  const leadIn = useCallback((sc: Scenario, m?: LeadMoment): LeadIn | null => {
    void m;
    const L = chance && fhrBuildUpFor(sc, chance.moment);
    if (!L) return null;
    const posAt = L.posAt.bind(L), h = had.current;
    return Object.assign(Object.create(Object.getPrototypeOf(L)), L, {
      posAt: (key: string, t: number) => {
        const i = /^(def|sec)(\d+)$/.exec(key), n = i ? +i[2] : -1, extra = i && n >= (i[1] === "def" ? h.defenders : h.mates);
        if (!extra) return posAt(key, t);
        const p = i[1] === "def" ? sc.defenders[n] : sc.secondaryRunners[n].pos, end = home(p);
        return { x: end.x + Math.sin(n * 2.1) * 0.25 * Math.max(0, L.durS - t), y: end.y + (i[1] === "def" ? 1.5 : 2.1) * Math.max(0, L.durS - t) };
      },
    });
  }, [chance]);
  const key = `${who}-${men}-${three}-${at}-${run}`, over = useRef(""), now = useRef(key); now.current = key;
  useEffect(() => {
    const f = () => { if (over.current === now.current) { over.current = ""; setAt((a) => a + 1); } }; // the same picture again: the next one instead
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
        {at + run === 0 && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-xl bg-black/75 px-3 py-2 text-center text-[15px] font-bold leading-snug text-white">
            Push your thumb to run. Snap it to beat a man.<br />Pull the ball back to shoot or pass, any time.
          </div>
        )}
      </div>)}
      <div className="space-y-3 px-3 pt-3">
        <ul className="space-y-1 text-sm text-white/80">
          <li><b className="text-white">Run:</b> hold a thumb on the grass and push. Leave it alone and he runs at goal.</li>
          <li><b className="text-white">Beat a man:</b> snap your thumb the way you want to go.</li>
          <li><b className="text-white">Shoot, cross or pass:</b> touch the ball, pull back, let go. Any time.</li>
        </ul>
        <div className="flex gap-2">{WHO.map(([n], i) => pick(who === i, n, () => setWho(i)))}</div>
        <div className="flex gap-2">{MEN.map(([n], i) => pick(men === i, n, () => setMen(i)))}</div>
        <div className="flex gap-2">{pick(three, "3D", () => setThree(true))}{pick(!three, "2D", () => setThree(false))}</div>
        <div className="flex gap-2">{pick(false, "Next", () => setAt((a) => a + 1))}{pick(false, "Again", () => setRun((r) => r + 1))}{pick(false, "Older tries", onOlder)}</div>
      </div>
    </div>
  );
}
const homes = new WeakMap<object, { x: number; y: number }>();
/** Where he stands when the pass arrives: his place the first time he is asked about. */
function home(p: { x: number; y: number }) { let h = homes.get(p); if (!h) homes.set(p, h = { x: p.x, y: p.y }); return h; }
