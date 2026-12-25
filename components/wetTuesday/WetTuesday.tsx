"use client";
import { useEffect, useRef, useState } from "react";
import "./wet-tuesday.css";
import { View } from "../../lib/wetTuesday/view/scene";
import { Sound } from "../../lib/wetTuesday/sound";
import { CLUBS } from "../../lib/wetTuesday/clubs";
import type { Role } from "../../lib/wetTuesday/sim";
import { endWords } from "../../lib/wetTuesday/words";
import Raid, { type Result } from "./Raid";

const MINE: [string, string] = ["#e6ff4d", "#10203f"], FIVE: Role[] = ["pass", "run", "boot", "air", "race"];
export default function WetTuesday() {
  const cv = useRef<HTMLCanvasElement>(null), view = useRef<View | null>(null), snd = useRef<Sound>(new Sound()), [ready, setReady] = useState(false), [at, setAt] = useState<"title" | "raid" | "end">("title"), [res, setRes] = useState<Result | null>(null), [n, setN] = useState(0), c = CLUBS[0];
  useEffect(() => { const v = new View(cv.current!); let off = false; view.current = v; void v.load().then(() => { if (off) return; v.setPlace({ level: 0, kit: c.kit, name: c.name, ground: c.ground, mine: MINE }); setReady(true); }); return () => { off = true; v.dispose(); view.current = null; }; }, [c]);
  useEffect(() => { if (!ready || at === "raid") return; let raf = 0, t0 = performance.now(); view.current!.shot = "menu"; view.current!.stand({ shirt: MINE[0], trim: MINE[1] }); view.current!.snap = true; const f = (t: number) => { raf = requestAnimationFrame(f); view.current?.frame(Math.min(0.1, (t - t0) / 1000), null); t0 = t; }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf); }, [ready, at]);
  const go = () => { snd.current.wake(); setN(n + 1); setAt("raid"); };
  return <div className="wt"><div className="wt-in"><canvas ref={cv} />
    {ready && at === "title" && <><div className="wt-shade" /><div className="wt-title"><small>Knowitball</small><h1>Stadium <i>Royale</i></h1><p>Away at {c.name}</p><button className="wt-b" onClick={go}><span>Kick off</span></button></div></>}
    {at === "raid" && <Raid key={n} view={view.current!} sound={snd.current} club={c.name} setup={{ seed: (Math.random() * 1e9) | 0, ground: c.ground, five: FIVE, lv: [1, c.lv] }} onEnd={(r) => { setRes(r); setAt("end"); }} onQuit={() => setAt("title")} />}
    {at === "end" && res && (() => { const w = endWords(res.goals, res.story); return <><div className="wt-shade" /><div className="wt-title wt-end"><h1 style={{ fontSize: 56 }}>{w.head}</h1><p>{w.line}</p>{w.tip && <p>{w.tip}</p>}<button className="wt-b" onClick={go}><span>Again</span></button></div></>; })()}
  </div></div>;
}
