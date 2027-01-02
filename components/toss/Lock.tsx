/** What stands in front of the picture between worlds, and the lock on the last level of one. */
import { useEffect, useState } from "react";
import type { Cover } from "../../lib/toss/joins";
import { asset } from "./asset";
import { Back, Star } from "./icons";

/** The big one is there, in the dark, behind a star. The bar fills; nobody says how many. */
export function Lock({ from, to, name, back, go }: { from: number; to: number; name: string; back: object; go: object }) {
  const [k, set] = useState(from); useEffect(() => { const t = setTimeout(() => set(to), 260); return () => clearTimeout(t); }, [to]);
  return <div className="mw-lock" data-open={to >= 1 || undefined}>
    <header className="mw-head"><button className="mw-name" aria-label="All levels" {...back}><Back /></button></header>
    <div><svg viewBox="0 0 120 150" aria-hidden><path className="bow" d="M30 66V44a30 30 0 0 1 60 0v22" /><rect x="12" y="62" width="96" height="80" rx="13" /></svg><Star size={58} on={to >= 1} /></div>
    <h2>{name}</h2>
    <p role="progressbar" aria-label="Stars for the last level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(to * 100)}><i style={{ width: `${Math.max(3, k * 100)}%` }} /></p>
    {to < 1 && <footer><button className="mw-go" {...go}>Win a star</button></footer>}
  </div>;
}

/** Bricks going by in the dark, snow, the sun, or cloud. It moves by itself, so it keeps going while the phone is busy with the new world. */
export function CoverUp({ kind, at, slow, ball, levels }: { kind: Cover; at: "on" | "off"; slow?: boolean; ball: string; levels: object }) {
  return <div className="mw-cover" data-kind={kind} data-at={at}>
    {kind === "soot" && [0, 1, 2, 3, 4, 5].map((i) => <i key={i} className="ring" style={{ animationDelay: `${-i * 0.2}s` }} />)}
    {(kind === "snow" || kind === "sky" || kind === "sun") && [0, 1, 2].map((i) => <i key={i} className="flow" style={{ animationDelay: `${-i * 0.37}s`, animationDuration: `${1.1 + i * 0.5}s` }} />)}
    <img src={asset(`/mind-the-window/balls/${ball}.webp`)} alt="" draggable={false} />
    {slow && at === "on" && <button className="mw-text" {...levels}>Still flying. Start again?</button>}
  </div>;
}

/** Over the last picture of all. */
const BANGS = [[24, 40, 1, "#ffc24a"], [72, 34, 1.3, "#ff8a5c"], [48, 52, 0.8, "#fff1cf"], [82, 58, 0.9, "#ffc24a"], [16, 62, 1.1, "#ff6f7d"], [58, 30, 1.2, "#ffe08a"]] as const, RAYS = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * Math.PI * 2, r = 74 + ((i * 37) % 23); return [Math.cos(a) * r, Math.sin(a) * r * 0.94 + 9]; });
export function Fireworks() {
  return <div className="mw-fire" aria-hidden>{BANGS.map(([x, y, s, c], i) => <svg key={i} viewBox="-100 -100 200 200" style={{ left: `${x}%`, top: `${y}%`, width: `${58 * s}vw`, animationDelay: `${i * 0.62}s`, color: c }}>{RAYS.map(([a, b], k) => <path key={k} d={`M0 0Q${a * 0.6} ${b * 0.6 - 9} ${a} ${b}`} pathLength={1} style={{ animationDelay: `${i * 0.62}s` }} />)}</svg>)}</div>;
}
