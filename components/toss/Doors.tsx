/** The names over the doors above the clouds. They hang in the picture (game.ts says where), and a tap on one kicks the ball there. */
import { useEffect, useRef } from "react";
import { DOORS } from "../../lib/toss/sets/hall.plan";
import type { Snap, Toss } from "./game";
import { Back, Loud, Star } from "./icons";
import { NUMBERED, starsAll } from "./save";
import { shell } from "./shell";

/** Over the point of each arch. */
const TOP = DOORS.map((d) => [d.at[0], d.at[1] + d.h + d.w / 2 + 0.85, d.at[2]] as const);
export function Doors({ game, s, back }: { game: Toss; s: Snap; back: object }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { game.onDoors = (at) => { const el = box.current; if (!el) return; const W = el.clientWidth, H = el.clientHeight; (Array.from(el.children) as HTMLElement[]).forEach((b, i) => { const q = at(...TOP[i]), w = b.offsetWidth / 2, h = b.offsetHeight; b.style.visibility = q.on ? "visible" : "hidden"; b.style.transform = `translate3d(${Math.min(W - w - 10, Math.max(w + 10, q.x)) - w}px, ${Math.min(H - 20, Math.max(h + 58, q.y)) - h}px, 0)`; }); }; return () => { game.onDoors = null; }; }, [game]);
  return <>
    {!s.gone && <header className="mw-head"><button className="mw-name" aria-label="Back" {...back}><Back /></button><span><button aria-label={s.muted ? "Sound on" : "Sound off"} onClick={() => { game.sound.wake(); game.mute(); }}><Loud on={!s.muted} /></button></span></header>}
    <div ref={box} className="mw-doors" data-on={!s.gone || undefined}>{DOORS.map((d, i) => <button key={d.id} data-open={d.open || undefined} onClick={() => { game.sound.wake(); game.knock(i); }}><b>World {i + 1}</b>{d.open ? <span>{starsAll(s.save)}/{NUMBERED.length * 3}<Star size={22} on /></span> : /* the shops do not take an app that names things it has not got */ shell() ? null : <span>Coming soon</span>}</button>)}</div>
  </>;
}
