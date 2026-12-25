"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Play } from "../../lib/wetTuesday/play";
import type { Ev, Match, Raid as Rec, Setup, Why } from "../../lib/wetTuesday/sim";
import type { View } from "../../lib/wetTuesday/view/scene";
import type { Sound } from "../../lib/wetTuesday/sound";
import { TrickIcon } from "./Icons";

const SAID: Record<Why, string> = { tackle: "Tackled", cut: "Cut out", saved: "Keeper's ball", out: "Out of play", wide: "Wide", flag: "Offside", clear: "Cleared", mud: "Stuck" };
const HINTS = [["Drag to run", "run"], ["Flick to pass", "pass"], ["Flick at goal to shoot", "shot"]] as const, TOLD = "kib-wet-tuesday-hints";
/** Things you have done once. Never shown again on this phone. */
const known = (): Set<string> => { try { return new Set(JSON.parse(localStorage.getItem(TOLD) ?? "[]")); } catch { return new Set(); } };
/** What went on, for the word at the end. */
export interface Story { lost: Partial<Record<Why, number>>; shots: number; saved: number; post: number; near: number; blocked: number }
export interface Result { goals: number; raid: Rec; left: number; story?: Story }
export const short = (n: string) => n.replace(/^(The|Royal|Much|Upper|Low|St) /, "").slice(0, 3).toUpperCase();
/** Ninety seconds. Everything that moves is drawn by the view; this is the score, the clock and the words on top. */
export default function Raid({ view, sound, setup, club, rec, home, onEnd, onQuit }: { view: View; sound: Sound; setup: Setup; club: string; rec?: Rec; /** the side being raided is yours */ home?: string; onEnd: (r: Result) => void; onQuit: () => void }) {
  const pad = useRef<HTMLDivElement>(null), game = useRef<Play | null>(null), bar = useRef<HTMLElement>(null), min = useRef<HTMLSpanElement>(null), fog = useRef<HTMLDivElement>(null), end = useRef(onEnd); end.current = onEnd;
  const [goals, setGoals] = useState(0), [say, setSay] = useState<{ t: string; s?: string; k: number; big?: boolean; bad?: boolean } | null>(null), [wipe, setWipe] = useState(0), [tr, setTr] = useState([true, true, true]), [hint, setHint] = useState(-1), [last, setLast] = useState(false), [fast, setFast] = useState(1), [stop, setStop] = useState(false), [cost, setCost] = useState<{ n: number; k: number; boys: boolean } | null>(null);
  useEffect(() => {
    const done = known(), up = [0, 0, 0], story: Story = { lost: {}, shots: 0, saved: 0, post: 0, near: 99, blocked: 0 }; let n = 0, dead = false, ended = false, raf = 0, t0 = performance.now(), later: { t: number; f: () => void }[] = []; const after = (ms: number, f: () => void) => later.push({ t: ms / 1000, f });
    const tell = (e: Ev, m: Match) => {
      if (e.e === "goal") { setGoals(m.goals); setSay({ t: "GOAL", s: m.goals === 3 ? "That's three. Job done" : undefined, k: ++n, big: true }); after(2300, () => { setSay(null); if (m.goals < 3) setWipe(++n); }); }
      else if (e.e === "lost") { setSay({ t: SAID[e.why], s: e.boys ? "Ball Boys take their time" : undefined, k: ++n, bad: true }); story.lost[e.why] = (story.lost[e.why] ?? 0) + 1; if (e.cost) { setCost({ n: Math.round(e.cost), k: ++n, boys: e.boys }); after(1500, () => setCost(null)); } after(520, () => m.clock + m.owe < 90 && setWipe(++n)); after(1250, () => setSay(null)); }
      else if (e.e === "post") { story.post++; setSay({ t: "Off the post!", k: ++n }); after(900, () => setSay(null)); } else if (e.e === "save") story.saved++; else if (e.e === "block") story.blocked++; else if (e.e === "kick") { if (/shot|chip|^head$/.test(e.kind)) story.shots++; } else if (e.e === "last") { setLast(true); setSay({ t: "Last attack", k: ++n }); after(1300, () => setSay(null)); } else if (e.e === "trick") setTr([...m.tricks]);
    };
    const p = (game.current = new Play(view, sound, setup, tell, rec)); if (pad.current) p.hands(pad.current); view.cast(p.m, view["info"]?.mine ?? ["#e6ff4d", "#10203f"]); view.shot = "raid"; view.snap = true; view.reach = 0.42;
    const go = (dt: number) => { p.tick(dt); if (dead) return; if (!p.paused) { for (const q of later) q.t -= dt; const due = later.filter((q) => q.t <= 0); later = later.filter((q) => q.t > 0); due.forEach((q) => q.f()); } const m = p.m, c = Math.min(90, m.clock); if (bar.current) bar.current.style.transform = `scaleX(${1 - c / 90})`; if (min.current) { const q = Math.ceil(90 - c); min.current.textContent = `${Math.floor(q / 60)}:${String(q % 60).padStart(2, "0")}`; } if (fog.current) fog.current.style.opacity = p.slow ? "1" : "0"; const b = m.ball.own; if (b >= 0) story.near = Math.min(story.near, m.att[b].y);
      if (!rec) { for (const [k, ok] of [["run", p.used.run > 0.5], ["pass", p.used.pass > 0], ["shot", p.used.shot > 0]] as const) if (ok && !done.has(k)) { done.add(k); try { localStorage.setItem(TOLD, JSON.stringify([...Array.from(done)])); } catch { /* fine */ } } const w = m.phase !== "play" || b < 0 ? -1 : !done.has("shot") && m.att[b].y < 12 ? 2 : !done.has("run") ? 0 : !done.has("pass") ? 1 : -1, h = w >= 0 && up[w] < 9 ? w : -1; if (h >= 0) up[h] += dt; setHint(h); } if (p.over && !ended) { ended = true; after(rec ? 500 : 900, () => end.current({ goals: m.goals, raid: rec ?? p.raid(), left: Math.max(0, 90 - m.clock), story })); } };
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
        <div className="wt-bug-in"><b>{home ? short(club) : "YOU"}</b><i key={goals}>{goals}</i><em>{home ? "YOU" : short(club)}</em><span ref={min} className={last ? "last" : ""}>1:30</span></div>
        <div className="wt-bar"><i ref={bar as RefObject<HTMLElement>} /></div>
        {cost && <div className="wt-cost" key={cost.k}><svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" /></svg>{cost.n} seconds lost</div>}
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
