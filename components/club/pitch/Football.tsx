"use client";
/** THE FOOTBALL: a match at a ground you have broken into, or a drill at home. Fills the screen, plays it, and says how it went. Nothing here may import from next/*. */
import { useEffect, useReducer, useRef, useState } from "react";
import { asset } from "../asset";
import { Finger } from "../icons";
import { Day, type Fixture } from "./day";
import { Thumb } from "@/lib/club/pitch/bots";
import "./pitch.css";
export type { Fixture } from "./day";

let fonts = false;
function useFonts() { useEffect(() => { if (fonts || typeof FontFace === "undefined") return; fonts = true; for (const [n, f, w] of [["AdSofia", "sofia-700", "700"], ["AdSofia", "sofia-900", "900"], ["AdArchivo", "archivo-900", "900"]] as const) new FontFace(n, `url(${asset(`/unsaveable/fonts/${f}.woff2`)})`, { weight: w }).load().then((x) => document.fonts.add(x)).catch(() => undefined); }, []); }

interface Props { fix: Fixture; /** goals for and against, and how many goes counted */ done: (score: [number, number], good: number) => void; leave: () => void }
export default function Football(p: Props) { const [go, again] = useState(0); return <Game key={go} {...p} retry={() => again(go + 1)} />; }
function Game({ fix, done, leave, retry }: Props & { retry: () => void }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [day, setDay] = useState<Day | null>(null), [, redraw] = useReducer((n: number) => n + 1, 0); useFonts(); const end = useRef(done); end.current = done;
  useEffect(() => {
    const el = canvas.current!, d = new Day(el, fix, (a, b) => end.current(a, b)), fit = () => { const r = root.current!.getBoundingClientRect(); d.fit(r.width, r.height); }; fit(); setDay(d); const off = d.on(redraw); if (new URLSearchParams(location.search).has("test")) Object.assign(window, { day: d, Thumb }); void d.open(); const ro = new ResizeObserver(fit); ro.observe(root.current!);
    const on: [EventTarget, string, (e: never) => void][] = [[el, "pointerdown", (e: PointerEvent) => { e.preventDefault(); d.press(e.pointerId, e.clientX, e.clientY); }], [window, "pointermove", (e: PointerEvent) => d.move(e.pointerId, e.clientX, e.clientY)], [window, "pointerup", (e: PointerEvent) => d.lift(e.pointerId, e.clientX, e.clientY)], [window, "pointercancel", (e: PointerEvent) => d.lift(e.pointerId, e.clientX, e.clientY, true)], [document, "visibilitychange", () => d.hidden(document.hidden)], [el, "contextmenu", (e: Event) => e.preventDefault()], [el, "webglcontextlost", (e: Event) => { e.preventDefault(); d.phase = "broken"; d.say(); }]]; for (const [t, n, f] of on) t.addEventListener(n, f as EventListener);
    return () => { off(); ro.disconnect(); for (const [t, n, f] of on) t.removeEventListener(n, f as EventListener); d.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one match, start to finish
  }, []);
  return <div ref={root} className="ad" data-phase={day?.phase ?? "load"}><canvas ref={canvas} aria-label="The ground" />{day && <Over d={day} retry={retry} leave={leave} />}</div>;
}
function Over({ d, retry, leave }: { d: Day; retry: () => void; leave: () => void }) {
  const q = d.fix.drill; if (d.phase === "load") return <div className="ad-load"><b>{q ? q.name : "You're in"}</b><span>{q ? q.say : "Now beat their team"}</span></div>;
  if (d.phase === "broken") return <div className="ad-load"><b>The pitch did not load</b><span>Check your signal and try again.</span><button className="ad-go" onClick={retry}>Try again</button><button className="ad-next" onClick={leave}>Leave</button></div>;
  if (d.phase === "walk") return <button className="ad-walk" onClick={() => d.skip()} aria-label="Kick off"><span><b>{d.fix.names[0]}</b><u>v</u><b>{d.fix.names[1]}</b></span></button>;
  return <><Top d={d} leave={leave} /><Say d={d} />{d.phase === "match" && <Hand d={d} />}</>;
}
function Say({ d }: { d: Day }) { const w = d.word; return w ? <div className="ad-word" key={w.text + (w.small ?? "") + d.m.go} data-tone={w.tone}><b>{w.text}</b>{w.small && <span>{w.small}</span>}</div> : null; }
function Hand({ d }: { d: Day }) {
  const a = useRef<HTMLDivElement>(null); useEffect(() => { let id = 0, t0 = performance.now(); const f = (t: number) => { id = requestAnimationFrame(f); const p = d.point(), e = a.current; if (!e) return; if (!p) { e.style.opacity = "0"; t0 = t; return; } const c = ((t - t0) / 1000) % 1.5, k = p.to ? Math.min(1, Math.max(0, (c - 0.25) / 0.7)) : 0, s = p.to ? 1 : 1 - Math.max(0, Math.sin(c * 4.2 * 2)) * 0.18, m = k * k * (3 - 2 * k); e.style.opacity = c > 1.3 && p.to ? "0" : "1"; e.style.transform = `translate(${p.x + (p.to?.[0] ?? 0) * m - 20}px, ${p.y + (p.to?.[1] ?? 0) * m - 4}px) scale(${s})`; }; id = requestAnimationFrame(f); return () => cancelAnimationFrame(id); }, [d]);
  const say = { pass: "Tap a team-mate to pass", pull: "Pull back, let go to shoot", dive: "Swipe to dive" }; return <><div className="ad-hand" ref={a}><Finger /></div>{d.show && <p className="ad-tell">{say[d.show]}</p>}</>;
}
function Top({ d, leave }: { d: Day; leave: () => void }) {
  const m = d.m, { names, kits, drill } = d.fix, now = m.now ?? m.list[m.list.length - 1];
  const goes = <div className="ad-goes">{m.list.map((q, i) => <i key={i} data-now={(i === m.go && d.phase === "match") || undefined} data-end={q.end ? (d.good(q.end, q.mine) ? "goal" : "no") : undefined} style={{ ["--c" as string]: q.mine ? kits[0][0] : kits[1][0] }} />)}<b>{d.phase === "over" ? "Full time" : now.mine ? "Attack" : "Defend"}</b></div>;
  if (drill) return <div className="ad-top"><div className="ad-drill"><button onClick={leave}>Leave</button><b>{drill.name}</b></div>{goes}</div>;
  return <div className="ad-top"><div className="ad-plate"><span style={{ background: kits[0][0], color: kits[0][1] }}>{names[0]}</span><b>{m.score[0]}</b><b>{m.score[1]}</b><span style={{ background: kits[1][0], color: kits[1][1] }}>{names[1]}</span></div>{goes}</div>;
}
