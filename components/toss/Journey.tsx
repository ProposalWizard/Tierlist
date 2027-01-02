"use client";
/** The way from the back garden to the stadium: one tall picture. You start at the bottom, on the lawn, and scroll up into the next world. */
import { type ReactElement, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { SetId } from "../../lib/toss/types";
import { ALL_OPEN, LEVELS, WORLDS } from "../../lib/toss/worlds";
import { asset } from "./asset";
import { Back, Locker, Star } from "./icons";
import { due, isOpen, locked, nearly, type Save, starsOf, towards } from "./save";
import { paidFor } from "./shell";
import { Beyond } from "./Beyond";
import { ART } from "./worlds";
import { isWide, wayWide } from "./worlds/art";

/** Paint on the ground from stop to stop: one line of dashes along the way you go, turning where the row turns, smaller as they go away from you. */
function paint(stops: [number, number][], open: number, w: number, h: number) {
  const out: ReactElement[] = [], at = (i: number) => { const [x, y] = stops[Math.min(stops.length - 1, Math.max(0, i))]; return [x * w, y * h]; };
  for (let i = 0; i < stops.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)], turn = Math.abs(p2[0] - p1[0]) < w * 0.12, side = p1[0] > w / 2 ? 1 : -1, cat = (k: number, t: number) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t), L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), gap = w < 600 ? 30 : 42, room = turn ? 0 : gap / L, n = turn ? 4 : Math.max(2, Math.round((L * (1 - 2 * room)) / (w < 600 ? 13 : 17)));
    for (let k = 0; k < n; k++) { const t = turn ? 0.12 + (k * 0.76) / (n - 1) : room + ((k + 0.5) * (1 - 2 * room)) / n, x = turn ? p1[0] + (p2[0] - p1[0]) * t + side * (w < 600 ? 30 : 38) * (1 + 0.6 * Math.sin(t * Math.PI)) : cat(0, t), y = turn ? p1[1] + (p2[1] - p1[1]) * t : cat(1, t), f = y / h; out.push(<ellipse key={`${i}.${k}`} cx={x} cy={y} rx={1.6 + f * 2.8} ry={0.9 + f * 1.4} fill="#fff8ea" opacity={i < open ? 0.95 : 0.34} />); }
  } return out;
}
/** The map is framed one way on a phone and another on a computer. */
function useWide(): [boolean, number, number] { const [s, set] = useState<[number, number]>(() => [innerWidth, innerHeight]); useLayoutEffect(() => { const f = () => set([innerWidth, innerHeight]); window.addEventListener("resize", f); return () => window.removeEventListener("resize", f); }, []); return [isWide(s[0], s[1]), s[0], s[1]]; }
/** Worlds that stand one after another from the garden are shown for real; the rest are shapes in the distance. */
const NEAR = (() => { let n = 0; while (n < WORLDS.length && !WORLDS[n].secret && WORLDS[n].levels.length && ART[WORLDS[n].id]) n++; return n; })();

export function Journey({ coming, show, save, here, live, total, open, go, home, canvas, away, all, locker, unlock }: { /** the place in view is being put up behind its picture */ coming: boolean; /** the map stands still here: put this place up */ show: (w: SetId) => void; /** to the till: a world that has to be paid for (app only) */ unlock: () => void; /** how many stars there are on the numbered way */ all: number; /** only once there is something in it */ locker?: () => void; save: Save; here: number; /** the world whose picture is moving behind the map */ live: SetId; total: number; open: (i: number) => void; go: (w: SetId) => void; home: () => void; canvas: HTMLElement; away: (on: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null), at = WORLDS.findIndex((w) => w.id === live), alone = !!WORLDS[at]?.secret /* the secret world has a map to itself */, up = alone ? 0 : at < NEAR ? at : -1;
  /** The world in view, and the one a tap is taking you to: a second tap counts on from there, even while the picture is still sliding. */
  const [see, setSee] = useState(Math.max(0, up)), [still, setStill] = useState(true), to = useRef(-1), been = useRef(false), seen = useRef(Math.max(0, up)), [wide, W, H] = useWide();
  useLayoutEffect(() => { // the live world slides with the rest of the picture
    const el = box.current!, put = () => { const y = el.scrollHeight - el.clientHeight - el.scrollTop - Math.max(0, up) * el.clientHeight; canvas.style.transform = y ? `translate3d(0, ${y}px, 0)` : ""; away(up < 0 || Math.abs(y) > el.clientHeight); const f = (el.scrollHeight - el.clientHeight - el.scrollTop) / el.clientHeight, n = Math.round(f); if (to.current >= 0) { if (Math.abs(f - to.current) < 0.02) to.current = -1; } else { setSee(n); setStill(Math.abs(f - n) < 0.06); } };
    const keep = () => { el.scrollTop = el.scrollHeight - el.clientHeight * (1 + seen.current); put(); }, start = () => { el.scrollTop = up < 0 ? 0 : el.scrollHeight - el.clientHeight * (1 + up); put(); }; const mine = () => { to.current = -1; }; if (been.current) put(); else { been.current = true; start(); } el.addEventListener("scroll", put, { passive: true }); el.addEventListener("touchmove", mine, { passive: true }); el.addEventListener("wheel", mine, { passive: true }); window.addEventListener("resize", keep); return () => { el.removeEventListener("scroll", put); el.removeEventListener("touchmove", mine); el.removeEventListener("wheel", mine); window.removeEventListener("resize", keep); canvas.style.transform = ""; away(false); };
  }, [canvas, away, up]);
  const near = alone ? [WORLDS[at]] : WORLDS.slice(0, NEAR), above = near[see + 1];
  const climb = (by: number) => { const el = box.current!, n = see + by; if (!near[n]) return; to.current = n; setSee(n); setStill(true); el.scrollTo({ top: el.scrollHeight - el.clientHeight * (n + 1), behavior: "smooth" }); };
  useEffect(() => { seen.current = see; if (alone || !still || coming || !near[see] || near[see].id === live) return; const id = near[see].id, t = setTimeout(() => show(id), 420); return () => clearTimeout(t); });
  useEffect(() => { const f = (e: KeyboardEvent) => { const by = e.key === "ArrowUp" || e.key === "PageUp" ? 1 : e.key === "ArrowDown" || e.key === "PageDown" ? -1 : 0; if (by) { e.preventDefault(); climb(by); } }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); });
  return <>
    <div ref={box} className="mw-map">
      {!alone && <Beyond next={NEAR} go={go} near={ALL_OPEN ? 1 : nearly(save)} />}
      {near.map((w, n) => { const M = ART[w.id]!.map, stops = wide ? M.wide ?? wayWide(w.levels.length) : M.stops, here_ = n === up && !coming, first = LEVELS.indexOf(w.levels[0]), last = Math.max(...w.levels.map((_, i) => (isOpen(save, first + i) ? i : 0)));
        return <div key={w.id} className="mw-near" data-wide={wide || undefined}><i className="mw-still" data-off={here_ || undefined} style={alone || Math.abs(n - see) > 1 ? undefined : { backgroundImage: `url(${asset(`/mind-the-window/${w.id}/map${wide ? "-wide" : ""}.webp`)})` }} /><h2 style={wide && M.name ? { top: `${M.name * 100}%` } : undefined}>{w.name}</h2>{!paidFor(WORLDS.indexOf(w)) ? <div className="mw-shut"><p>{w.levels.length} levels</p><button className="mw-buy" onClick={unlock}>Unlock</button></div> : <><svg aria-hidden>{paint(stops, last, W, H)}</svg>{w.levels.slice(0, stops.length).map((l, k) => { const i = first + k, ok = isOpen(save, i), shut = locked(save, i) && (k === 0 || isOpen(save, i - 1)), [x, y] = stops[k]; if (l.finale && shut) return <button key={l.id} className="mw-big" aria-label={`${l.name}, locked`} style={{ left: `${x * 100}%`, top: `${y * 100}%` }} onClick={() => open(i)}><svg viewBox="0 0 120 150" width="42" height="52" aria-hidden><path d="M30 66V44a30 30 0 0 1 60 0v22" fill="none" stroke="#fff8ea" strokeWidth="14" /><rect x="12" y="62" width="96" height="80" rx="13" fill="#fff8ea" /><path d="M60 76l8 18 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2z" fill="#2a1c0c" /></svg><u><i style={{ width: `${Math.max(6, towards(save, n) * 100)}%` }} /></u></button>; return <button key={l.id} disabled={!ok} data-here={i === here || undefined} aria-label={`${i + 1}. ${l.name}${ok ? "" : ", locked"}`} style={{ left: `${x * 100}%`, top: `${y * 100}%`, transform: `scale(${(0.55 + y * 0.5).toFixed(3)})` }} onClick={() => open(i)}><b>{i + 1}</b>{ok && <span>{[...starsOf(save, l.id)].sort((x, y) => Number(y) - Number(x)).map((on, j) => <Star key={j} size={19} on={on} />)}</span>}</button>; })}</>}</div>; }).reverse()}
    </div>
    {above && <nav className="mw-up" data-still={still || undefined}><button onClick={() => climb(1)}><Back />{above.name}</button></nav>}
    <div className="mw-top"><button className="mw-name" aria-label="Back" onClick={alone ? () => go(WORLDS[NEAR - 1].id) : home}><Back /></button><span>{total}/{all}<Star size={24} on />{locker && <button aria-label="Locker" data-due={due(save) || undefined} onClick={locker}><Locker /></button>}</span></div>
  </>;
}
