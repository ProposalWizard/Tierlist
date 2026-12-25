"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Play } from "../../lib/wetTuesday/play";
import type { Ev, Match, Raid as Rec, Setup, Why } from "../../lib/wetTuesday/sim";
import type { View } from "../../lib/wetTuesday/view/scene";
import type { Sound } from "../../lib/wetTuesday/sound";
import { TrickIcon } from "./Icons";

const SAID: Record<Why, string> = { tackle: "Tackled", cut: "Cut out", saved: "Keeper's ball", out: "Out of play", wide: "Wide", flag: "Offside", clear: "Cleared", mud: "Stuck" };
const HINTS = [["Drag to run", "run"], ["Swipe to pass", "pass"], ["Swipe at goal to shoot", "shot"]] as const;
export interface Result { goals: number; raid: Rec; left: number }
export const short = (n: string) => n.replace(/^(The|Royal|Much|Upper|Low|St) /, "").slice(0, 3).toUpperCase();
/** Ninety seconds. Everything that moves is drawn by the view; this is the score, the clock and the words on top. */
export default function Raid({ view, sound, setup, club, rec, hints, home, onEnd, onQuit }: { view: View; sound: Sound; setup: Setup; club: string; rec?: Rec; hints?: boolean; /** the side being raided is yours */ home?: string; onEnd: (r: Result) => void; onQuit: () => void }) {
  const pad = useRef<HTMLDivElement>(null), game = useRef<Play | null>(null), bar = useRef<HTMLElement>(null), min = useRef<HTMLSpanElement>(null), fog = useRef<HTMLDivElement>(null), end = useRef(onEnd); end.current = onEnd;
  const [goals, setGoals] = useState(0), [say, setSay] = useState<{ t: string; s?: string; k: number; big?: boolean; bad?: boolean } | null>(null), [wipe, setWipe] = useState(0), [tr, setTr] = useState([true, true, true]), [hint, setHint] = useState(hints ? 0 : -1), [last, setLast] = useState(false), [fast, setFast] = useState(1), [stop, setStop] = useState(false);
  useEffect(() => {
    let n = 0, dead = false, ended = false, raf = 0, t0 = performance.now(), later: { t: number; f: () => void }[] = []; const after = (ms: number, f: () => void) => later.push({ t: ms / 1000, f });
    const tell = (e: Ev, m: Match) => {
      if (e.e === "goal") { setGoals(m.goals); setSay({ t: "GOAL", s: m.goals === 3 ? "That's three. Job done" : undefined, k: ++n, big: true }); after(2300, () => { setSay(null); if (m.goals < 3) setWipe(++n); }); }
      else if (e.e === "lost") { setSay({ t: SAID[e.why], s: e.cost ? `+${Math.round(e.cost)}` + (e.boys ? " Ball Boys" : "") : undefined, k: ++n, bad: true }); after(520, () => m.clock + m.owe < 90 && setWipe(++n)); after(1250, () => setSay(null)); }
      else if (e.e === "post") setSay({ t: "Off the post!", k: ++n }); else if (e.e === "last") { setLast(true); setSay({ t: "Last attack", k: ++n }); after(1300, () => setSay(null)); } else if (e.e === "trick") setTr([...m.tricks]);
    };
    const p = (game.current = new Play(view, sound, setup, tell, rec)); if (pad.current) p.hands(pad.current); view.cast(p.m, view["info"]?.mine ?? ["#e6ff4d", "#10203f"]); view.shot = "raid"; view.snap = true; view.reach = 0.42;
    const go = (dt: number) => { p.tick(dt); if (dead) return; if (!p.paused) { for (const q of later) q.t -= dt; const due = later.filter((q) => q.t <= 0); later = later.filter((q) => q.t > 0); due.forEach((q) => q.f()); } const m = p.m, c = Math.min(90, m.clock); if (bar.current) bar.current.style.transform = `scaleX(${1 - c / 90})`; if (min.current) min.current.textContent = `${Math.floor(c)}'`; if (fog.current) fog.current.style.opacity = p.slow ? "1" : "0"; if (hints && m.phase === "play") { const a = m.att[Math.max(0, m.ball.own)]; setHint((h) => (h === 0 && p.used.run > 0.7 ? 1 : h === 1 && p.used.pass > 0 ? (a.y < 13 ? 2 : -2) : h === -2 && m.ball.own >= 0 && a.y < 12 ? 2 : h === 2 && p.used.shot > 0 ? -1 : h)); } if (p.over && !ended) { ended = true; after(rec ? 500 : 900, () => end.current({ goals: m.goals, raid: rec ?? p.raid(), left: Math.max(0, 90 - m.clock) })); } };
    const w = window as unknown as { __wt?: unknown; __wtStep?: (n: number, dt?: number) => void }, film = /[?&]film/.test(location.search); w.__wt = p; w.__wtStep = (k, dt = 1 / 60) => { for (let i = 0; i < k; i++) go(dt); };
    const loop = (t: number) => { raf = requestAnimationFrame(loop); const dt = Math.min(0.1, (t - t0) / 1000); t0 = t; if (!film) go(dt); }; raf = requestAnimationFrame(loop); const hide = () => { if (document.hidden && !rec) { p.paused = true; setStop(true); } }; document.addEventListener("visibilitychange", hide);
    return () => { dead = true; cancelAnimationFrame(raf); later = []; document.removeEventListener("visibilitychange", hide); p.free(); view.uncast(); sound.air(0.5, 0.05); };
    // One raid is one mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const pause = (v: boolean) => { if (game.current) game.current.paused = v; setStop(v); };
  return (
    <div className={`wt-raid${say?.big ? " joy" : ""}`}>
      <div ref={pad} className="wt-pad" aria-label="Pitch" />
      <div ref={fog} className="wt-slow" />
      <header className="wt-bug">
        <div className="wt-bug-in"><b>{home ? short(club) : "YOU"}</b><i key={goals}>{goals}</i><em>{home ? "YOU" : short(club)}</em><span ref={min} className={last ? "last" : ""}>0&apos;</span></div>
        <div className="wt-bar"><i ref={bar as RefObject<HTMLElement>} /></div>
      </header>
      <button className="wt-corner" aria-label="Pause" onClick={() => pause(true)}><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" /></svg></button>
      {say && <div key={say.k} className={`wt-say${say.big ? " big" : ""}${say.bad ? " bad" : ""}`}><b>{say.t}</b>{say.s && <span>{say.s}</span>}</div>}
      {wipe > 0 && <div key={wipe} className="wt-wipe" onAnimationEnd={() => setWipe(0)}><i /><i /><i /></div>}
      {hint >= 0 && !say && <div className={`wt-hint ${HINTS[hint][1]}`} key={hint}><svg viewBox="0 0 120 90"><path className="t" d={hint === 0 ? "M60 70C60 50 40 46 34 26" : hint === 1 ? "M40 72L78 26" : "M44 74Q30 44 70 14"} /><g className="h"><circle r="13" /><circle r="6" /></g></svg><b>{HINTS[hint][0]}</b></div>}
      {rec ? <div className="wt-watch"><button className="wt-b dark" onClick={() => { const s = fast === 1 ? 2 : fast === 2 ? 4 : 1; setFast(s); if (game.current) game.current.speed = s; }}>{fast}x</button><button className="wt-b" onClick={() => onEnd({ goals: -1, raid: rec, left: 0 })}>Skip</button></div>
        : <div className="wt-tricks">{["Switch It", "Step-Over", "Sing Up"].map((n, i) => <button key={n} disabled={!tr[i]} aria-label={n} onPointerDown={(e) => { e.preventDefault(); sound.wake(); game.current?.trick(i); }}><TrickIcon n={i} /><small>{n}</small></button>)}</div>}
      {stop && <div className="wt-pause"><b>Paused</b><button className="wt-b" onClick={() => pause(false)}>Carry on</button><button className="wt-b dark" onClick={onQuit}>{rec ? "Leave" : "Give up"}</button></div>}
    </div>
  );
}
