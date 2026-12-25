"use client";
/** The way from the back garden to the stadium: one tall picture. You start at the bottom, on the lawn, and scroll up into the next world. */
import { type ReactElement, useLayoutEffect, useRef, useState } from "react";
import type { SetId } from "../../lib/toss/types";
import { LEVELS, WORLDS } from "../../lib/toss/worlds";
import { asset } from "./asset";
import { Back, Star } from "./icons";
import { isOpen, type Save, starsOf } from "./save";
import { Beyond } from "./Beyond";
import { ART } from "./worlds";

/** Paint on the ground between the stops: flat dashes, smaller as they go away from you. */
function paint(stops: [number, number][], open: number) {
  const out: ReactElement[] = []; for (let i = 0; i < stops.length - 1; i++) { const [ax, ay] = stops[i], [bx, by] = stops[i + 1], n = Math.abs(ax - bx) > 0.1 ? 4 : 2; for (let k = 1; k <= n; k++) { const f = (Math.abs(ax - bx) > 0.1 ? 0.33 : 0.42) + (k - 1) * (Math.abs(ax - bx) > 0.1 ? 0.113 : 0.16), y = ay + (by - ay) * f; out.push(<ellipse key={`${i}.${k}`} cx={`${(ax + (bx - ax) * f) * 100}%`} cy={`${y * 100}%`} rx={1.5 + y * 2.6} ry={0.8 + y * 1.2} fill="#fff8ea" opacity={i < open ? 0.85 : 0.3} />); } } return out;
}
/** Worlds that stand one after another from the garden are shown for real; the rest are shapes in the distance. */
const NEAR = (() => { let n = 0; while (n < WORLDS.length && WORLDS[n].levels.length && ART[WORLDS[n].id]) n++; return n; })();

export function Journey({ save, here, live, total, open, go, home, canvas, away }: { save: Save; here: number; /** the world whose picture is moving behind the map */ live: SetId; total: number; open: (i: number) => void; go: (w: SetId) => void; home: () => void; canvas: HTMLElement; away: (on: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null), at = WORLDS.findIndex((w) => w.id === live), up = at < NEAR ? at : -1;
  /** The world in view, and the one a tap is taking you to: a second tap counts on from there, even while the picture is still sliding. */
  const [see, setSee] = useState(Math.max(0, up)), [still, setStill] = useState(true), to = useRef(-1);
  useLayoutEffect(() => { // the live world slides with the rest of the picture
    const el = box.current!, put = () => { const y = el.scrollHeight - el.clientHeight - el.scrollTop - Math.max(0, up) * el.clientHeight; canvas.style.transform = y ? `translate3d(0, ${y}px, 0)` : ""; away(up < 0 || Math.abs(y) > el.clientHeight); const f = (el.scrollHeight - el.clientHeight - el.scrollTop) / el.clientHeight, n = Math.round(f); if (to.current >= 0) { if (Math.abs(f - to.current) < 0.02) to.current = -1; } else { setSee(n); setStill(Math.abs(f - n) < 0.06); } };
    const start = () => { el.scrollTop = up < 0 ? 0 : el.scrollHeight - el.clientHeight * (1 + up); put(); }; const mine = () => { to.current = -1; }; start(); el.addEventListener("scroll", put, { passive: true }); el.addEventListener("touchmove", mine, { passive: true }); el.addEventListener("wheel", mine, { passive: true }); window.addEventListener("resize", start); return () => { el.removeEventListener("scroll", put); el.removeEventListener("touchmove", mine); el.removeEventListener("wheel", mine); window.removeEventListener("resize", start); canvas.style.transform = ""; away(false); };
  }, [canvas, away, up]);
  const near = WORLDS.slice(0, NEAR), above = near[see + 1];
  const climb = () => { const el = box.current!; to.current = see + 1; setSee(see + 1); setStill(true); el.scrollTo({ top: el.scrollHeight - el.clientHeight * (see + 2), behavior: "smooth" }); };
  return <>
    <div ref={box} className="mw-map">
      <Beyond skip={NEAR - 1} go={go} />
      {near.map((w, n) => { const { stops } = ART[w.id]!.map, first = LEVELS.indexOf(w.levels[0]), last = Math.max(...w.levels.map((_, i) => (isOpen(save, first + i) ? i : 0)));
        return <div key={w.id} className="mw-near" data-live={n === up || undefined} style={n === up ? undefined : { backgroundImage: `url(${asset(`/mind-the-window/${w.id}/map.webp`)})` }}><h2>{w.name}</h2><svg aria-hidden>{paint(stops, last)}</svg>{w.levels.slice(0, stops.length).map((l, k) => { const i = first + k, ok = isOpen(save, i), [x, y] = stops[k]; return <button key={l.id} disabled={!ok} data-here={i === here || undefined} aria-label={`${k + 1}. ${l.name}${ok ? "" : ", locked"}`} style={{ left: `${x * 100}%`, top: `${y * 100}%`, transform: `scale(${(0.55 + y * 0.5).toFixed(3)})` }} onClick={() => open(i)}><b>{k + 1}</b>{ok && <span>{starsOf(save, l.id).map((on, j) => <Star key={j} size={19} on={on} />)}</span>}</button>; })}</div>; }).reverse()}
    </div>
    {above && <nav className="mw-up" data-still={still || undefined}><button onClick={climb}><Back />{above.name}</button></nav>}
    <div className="mw-top"><button className="mw-name" aria-label="Back" onClick={home}><Back /></button><span>{total}/{LEVELS.length * 3}<Star size={24} on /></span></div>
  </>;
}
