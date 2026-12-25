"use client";
/** The way from the back garden to the stadium: one tall picture. You start at the bottom, on the lawn. */
import { type ReactElement, useLayoutEffect, useRef } from "react";
import { LEVELS, WORLDS } from "../../lib/toss/worlds";
import { Back, Star } from "./icons";
import { isOpen, type Save, starsOf } from "./save";
import { Beyond } from "./Beyond";

/** Where the garden's stops stand, in shares of the screen: a path that winds up the lawn to the back gate. */
const STOPS: [number, number][] = [[0.2, 0.9], [0.5, 0.925], [0.8, 0.875], [0.79, 0.765], [0.5, 0.79], [0.21, 0.755], [0.22, 0.645], [0.5, 0.665], [0.78, 0.635], [0.75, 0.525], [0.5, 0.545], [0.26, 0.51]];

/** Paint on the grass between the stops: flat dashes, smaller as they go away from you. */
function paint(open: number) {
  const out: ReactElement[] = []; for (let i = 0; i < STOPS.length - 1; i++) { const [ax, ay] = STOPS[i], [bx, by] = STOPS[i + 1], n = Math.abs(ax - bx) > 0.1 ? 4 : 2; for (let k = 1; k <= n; k++) { const f = (Math.abs(ax - bx) > 0.1 ? 0.33 : 0.42) + (k - 1) * (Math.abs(ax - bx) > 0.1 ? 0.113 : 0.16), y = ay + (by - ay) * f; out.push(<ellipse key={`${i}.${k}`} cx={`${(ax + (bx - ax) * f) * 100}%`} cy={`${y * 100}%`} rx={1.5 + y * 2.6} ry={0.8 + y * 1.2} fill="#fff8ea" opacity={i < open ? 0.85 : 0.3} />); } } return out;
}

export function Journey({ save, here, total, open, home, canvas, away }: { save: Save; here: number; total: number; open: (i: number) => void; home: () => void; canvas: HTMLElement; away: (on: boolean) => void }) {
  const ids = LEVELS.map((l) => l.id), box = useRef<HTMLDivElement>(null), last = Math.max(...ids.map((_, i) => (isOpen(save, ids, i) ? i : 0)));
  useLayoutEffect(() => { // the garden is the live picture: it slides down as you look further on
    const el = box.current!, at = () => { const up = Math.max(0, el.scrollHeight - el.clientHeight - el.scrollTop); canvas.style.transform = up > 0 ? `translate3d(0, ${up}px, 0)` : ""; away(up > el.clientHeight); };
    const start = () => { el.scrollTop = el.scrollHeight; at(); }; start(); el.addEventListener("scroll", at, { passive: true }); window.addEventListener("resize", start); return () => { el.removeEventListener("scroll", at); window.removeEventListener("resize", start); canvas.style.transform = ""; away(false); };
  }, [canvas, away]);
  return <>
    <div ref={box} className="mw-map">
      <Beyond names={WORLDS.slice(1).map((w) => w.name)} />
      <div className="mw-near"><h2>{WORLDS[0].name}</h2><svg aria-hidden>{paint(last)}</svg>{LEVELS.slice(0, STOPS.length).map((l, i) => { const ok = isOpen(save, ids, i), [x, y] = STOPS[i]; return <button key={l.id} disabled={!ok} data-here={i === here || undefined} aria-label={`${i + 1}. ${l.name}${ok ? "" : ", locked"}`} style={{ left: `${x * 100}%`, top: `${y * 100}%`, transform: `scale(${(0.55 + y * 0.5).toFixed(3)})` }} onClick={() => open(i)}><b>{i + 1}</b>{ok && <span>{starsOf(save, l.id).map((on, k) => <Star key={k} size={19} on={on} />)}</span>}</button>; })}</div>
    </div>
    <div className="mw-top"><button className="mw-name" aria-label="Back" onClick={home}><Back /></button><span>{total}/{LEVELS.length * 3}<Star size={24} on /></span></div>
  </>;
}
