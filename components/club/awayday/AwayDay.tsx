"use client";
/** STADIUM ROYALE, AWAY DAY: get your five into their ground, then play them with whoever made it. A test on its own; it touches no save of the main game. Nothing here may import from next/*: it runs as a plain folder (tools/club/awayday-page.mjs). */
import { useEffect, useReducer, useRef, useState } from "react";
import { asset } from "@/lib/gameAsset";
import { MINE, type Footballer } from "@/lib/club/awayday/teams";
import { Finger, Star } from "../icons";
import { Day } from "./day";
import { Runner, Thumb } from "@/lib/club/awayday/bots";
import { RED } from "./view/men";
import "./awayday.css";

let fonts = false;
function useFonts() { useEffect(() => { if (fonts || typeof FontFace === "undefined") return; fonts = true; for (const [n, f, w] of [["AdSofia", "sofia-700", "700"], ["AdSofia", "sofia-900", "900"], ["AdArchivo", "archivo-900", "900"]] as const) new FontFace(n, `url(${asset(`/unsaveable/fonts/${f}.woff2`)})`, { weight: w }).load().then((x) => document.fonts.add(x)).catch(() => undefined); }, []); }

export default function AwayDay() { const [go, again] = useState(0); return <Game key={go} retry={() => again(go + 1)} />; }
function Game({ retry }: { retry: () => void }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [day, setDay] = useState<Day | null>(null), [, redraw] = useReducer((n: number) => n + 1, 0); useFonts();
  useEffect(() => {
    const el = canvas.current!, d = new Day(el), fit = () => { const r = root.current!.getBoundingClientRect(); d.fit(r.width, r.height); }; fit(); setDay(d); const off = d.on(redraw); if (new URLSearchParams(location.search).has("test")) Object.assign(window, { day: d, Runner, Thumb }); void d.open(); const ro = new ResizeObserver(fit); ro.observe(root.current!);
    const on: [EventTarget, string, (e: never) => void][] = [[el, "pointerdown", (e: PointerEvent) => { e.preventDefault(); d.press(e.pointerId, e.clientX, e.clientY); }], [window, "pointermove", (e: PointerEvent) => d.move(e.pointerId, e.clientX, e.clientY)], [window, "pointerup", (e: PointerEvent) => d.lift(e.pointerId, e.clientX, e.clientY)], [window, "pointercancel", (e: PointerEvent) => d.lift(e.pointerId, e.clientX, e.clientY, true)], [document, "visibilitychange", () => d.hidden(document.hidden)], [el, "contextmenu", (e: Event) => e.preventDefault()], [el, "webglcontextlost", (e: Event) => { e.preventDefault(); d.phase = "broken"; d.say(); }]]; for (const [t, n, f] of on) t.addEventListener(n, f as EventListener);
    return () => { off(); ro.disconnect(); for (const [t, n, f] of on) t.removeEventListener(n, f as EventListener); d.dispose(); };
  }, []);
  return <div ref={root} className="ad" data-phase={day?.phase ?? "load"}><canvas ref={canvas} aria-label="The ground" />{day && <Over d={day} retry={retry} />}</div>;
}
function Over({ d, retry }: { d: Day; retry: () => void }) {
  if (d.phase === "load") return <div className="ad-load"><b>Away day</b><i><u style={{ transform: `scaleX(${0.06 + d.loaded * 0.94})` }} /></i><span>Driving to the ground</span></div>;
  if (d.phase === "broken") return <div className="ad-load"><b>The coach broke down</b><span>A part of the ground did not arrive. Check your signal and try again.</span><button className="ad-go" onClick={retry}>Try again</button></div>;
  if (d.phase === "start") return <Start d={d} />; if (d.phase === "in") return <><TopIn d={d} /><Say d={d} /><Stick d={d} /><Hand d={d} /></>; if (d.phase === "walk") return <Walk d={d} />; if (d.phase === "match") return <><TopMatch d={d} /><Say d={d} /><Hand d={d} /></>; return <Result d={d} />;
}
const Shirt = ({ on, col = RED[0], trim = RED[1], keeper = false, s = 34 }: { on: "here" | "out" | "in"; col?: string; trim?: string; keeper?: boolean; s?: number }) => { const c = on === "out" ? "#4b5464" : keeper ? "#37c978" : col, t = on === "out" ? "#6b7484" : keeper ? "#0f3324" : trim; return <svg width={s} height={s} viewBox="0 0 34 34" aria-hidden><path d="M11.500 4 4 8.200 1.800 15l5.400 1.700.9-2.300V30h17.800V14.400l.9 2.300 5.400-1.700L30 8.200 22.500 4c-.7 2.300-2.800 3.700-5.500 3.700S12.200 6.300 11.500 4Z" fill={c} stroke="#0a1020" strokeWidth="1.800" strokeLinejoin="round" /><path d="M8.300 21.500h17.400v3.600H8.300z" fill={t} />{on === "in" && <path d="m10.500 16.500 4.500 4.700 9-10" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}{on === "out" && <path d="m9 11 16 16M25 11 9 27" stroke="#ff7a68" strokeWidth="3.600" strokeLinecap="round" />}</svg>; };
const Skill = { Shooting: "shot", Speed: "pace", Passing: "pass", Tackling: "tackle", Saves: "keep" } as const;
const skill = (f: Footballer) => f.skills[Skill[f.good as keyof typeof Skill]];
/** A sheet at the bottom: the picture moves up so nothing that matters is behind it. */
function useSheet(d: Day) { const ref = useRef<HTMLDivElement>(null); useEffect(() => { const f = () => { if (d.stage && ref.current) d.stage.under = ref.current.offsetHeight / (window.innerHeight || 1); }; f(); const r = new ResizeObserver(f); r.observe(ref.current!); return () => { r.disconnect(); if (d.stage) d.stage.under = 0; }; }, [d]); return ref; }
function Start({ d }: { d: Day }) {
  const ref = useSheet(d), g = d.ground;
  return <div className="ad-sheet" ref={ref}><header><i style={{ background: `linear-gradient(115deg, ${g.kit[0]} 55%, ${g.kit[1]} 55%)` }} /><h1>{g.club}<small>Away at {g.town}</small></h1></header>
    <ul>{MINE.map((f) => <li key={f.id}><Shirt on="here" keeper={f.keeper} s={28} /><b>{f.name}</b><span>{f.good}</span><i><u style={{ width: `${skill(f)}%` }} /></i></li>)}</ul>
    <button className="ad-go" onClick={() => d.go()}>Get in</button></div>;
}
function TopIn({ d }: { d: Day }) {
  const bar = useRef<HTMLElement>(null); useEffect(() => { let id = 0; const f = () => { id = requestAnimationFrame(f); const k = Math.max(0, d.s.left / d.ground.time); if (bar.current) { bar.current.style.transform = `scaleX(${k})`; bar.current.style.background = k < 0.25 ? "#ff5a43" : k < 0.5 ? "#ffc531" : "#e6ff4d"; } }; f(); return () => cancelAnimationFrame(id); }, [d]);
  return <div className="ad-top"><div className="ad-five">{d.s.men.map((m) => <span key={m.i} data-on={m.state === "led" || m.state === "sat" ? "out" : m.state === "in" ? "in" : "here"}><Shirt on={m.state === "run" ? "here" : m.state === "in" ? "in" : "out"} keeper={MINE[m.i].keeper} /><b>{MINE[m.i].short}</b></span>)}</div><i className="ad-time" aria-label="Time left"><u ref={bar} /></i></div>;
}
function Say({ d }: { d: Day }) { const w = d.word; return w ? <div className="ad-word" key={w.text + (w.small ?? "") + d.m?.go} data-tone={w.tone}><b>{w.text}</b>{w.small && <span>{w.small}</span>}</div> : null; }
/** The thumb's own ring, where it went down. */
function Stick({ d }: { d: Day }) { const a = useRef<HTMLDivElement>(null), b = useRef<HTMLElement>(null); useEffect(() => { let id = 0; const f = () => { id = requestAnimationFrame(f); const t = d.thumb, e = a.current; if (!e) return; e.style.opacity = t ? "1" : "0"; if (t) { e.style.transform = `translate(${t.x}px, ${t.y}px)`; b.current!.style.transform = `translate(${t.dx}px, ${t.dy}px)`; } }; f(); return () => cancelAnimationFrame(id); }, [d]); return <div className="ad-stick" ref={a}><i ref={b} /></div>; }
function Hand({ d }: { d: Day }) {
  const a = useRef<HTMLDivElement>(null); useEffect(() => { let id = 0, t0 = performance.now(); const f = (t: number) => { id = requestAnimationFrame(f); const p = d.point(), e = a.current; if (!e) return; if (!p) { e.style.opacity = "0"; t0 = t; return; } const c = ((t - t0) / 1000) % 1.5, k = p.to ? Math.min(1, Math.max(0, (c - 0.25) / 0.7)) : 0, s = p.to ? 1 : 1 - Math.max(0, Math.sin(c * 4.2 * 2)) * 0.18, m = k * k * (3 - 2 * k); e.style.opacity = c > 1.3 && p.to ? "0" : "1"; e.style.transform = `translate(${p.x + (p.to?.[0] ?? 0) * m - 20}px, ${p.y + (p.to?.[1] ?? 0) * m - 4}px) scale(${s})`; }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [d]);
  const say = { run: "Drag to run. Let go to stop", pass: "Tap a team-mate to pass", pull: "Pull back, let go to shoot", dive: "Swipe to dive" }; return <><div className="ad-hand" ref={a}><Finger /></div>{d.show && <p className="ad-tell">{say[d.show]}</p>}</>;
}
function Walk({ d }: { d: Day }) { const n = d.us.length; return <button className="ad-walk" onClick={() => d.skip()} aria-label="Skip"><span><b>{n}</b><u>v</u><b>5</b></span></button>; }
function TopMatch({ d }: { d: Day }) {
  const m = d.m!, g = d.ground; return <div className="ad-top ad-score"><div className="ad-plate"><span style={{ background: RED[0], color: "#fff" }}>Riverside</span><b>{m.score[0]}</b><b>{m.score[1]}</b><span style={{ background: g.kit[0], color: "#fff" }}>{g.club.split(" ")[0]}</span></div>
    <div className="ad-goes">{m.list.map((q, i) => <i key={i} data-now={i === m.go || undefined} data-mine={q.mine || undefined} data-end={q.end ? (q.end === "goal" ? "goal" : "no") : undefined} style={{ ["--c" as string]: q.mine ? RED[0] : g.kit[0] }} />)}<b>{m.now.mine ? "Attack" : "Defend"}</b></div></div>;
}
function Result({ d }: { d: Day }) {
  const ref = useSheet(d), m = d.m, none = d.phase === "nobody", s = m?.score ?? [0, 0], won = s[0] > s[1], goals = m?.list.filter((g) => g.end === "goal") ?? [];
  return <div className="ad-end" ref={ref}><h1>{none ? "Nobody made it" : won ? "You won" : s[0] === s[1] ? "All square" : "They won"}</h1>
    {none ? <p>All five were stopped before the pitch. No men, no match.</p> : <><div className="ad-stars">{[1, 2, 3].map((n) => <span key={n} data-on={d.stars >= n || undefined} style={{ animationDelay: `${n * 0.18}s` }}><Star s={62} on={d.stars >= n} /></span>)}</div><div className="ad-final"><span>Riverside</span><b>{s[0]}</b><b>{s[1]}</b><span>{d.ground.club}</span></div><ul>{goals.map((g, i) => <li key={i} data-mine={g.mine || undefined}>{g.scorer?.name}</li>)}</ul></>}
    <div className="ad-five">{d.s.men.map((q) => <span key={q.i} data-on={q.state === "in" ? "in" : "out"}><Shirt on={q.state === "in" ? "in" : "out"} keeper={MINE[q.i].keeper} /><b>{MINE[q.i].short}</b></span>)}</div>
    <div className="ad-acts"><button className="ad-go" onClick={() => d.go()}>Play again</button><button className="ad-next" onClick={() => d.another()}>New away day</button></div></div>;
}
