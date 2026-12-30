"use client";
/** The thumb controls. Left: slide between the arrows; you walk near the middle and run at the edges. Right: jump (hold for higher), slam, spin, and only when they do something: pick up / put down / throw a seed, and the puff. Every button is one tap; nothing has to be held to keep hold of a friend. */
import { useEffect, useRef, type PointerEvent } from "react";
import type { Controls } from "@/lib/mb/controls";
import { Icon } from "./art";
export type Act = "" | "hand" | "put" | "leaf" | "pip";
const SAY: Record<Exclude<Act, "">, string> = { hand: "Pick up your friend", put: "Put them down", leaf: "Throw a leaf", pip: "Throw a hot seed" };
type Key = "jump" | "down" | "act" | "puff" | "spin";
export default function Touch({ keys, act, puff, carry }: { keys: Controls; act: Act; puff: boolean; carry: boolean }) {
  const pad = useRef<HTMLDivElement>(null), id = useRef(-1); useEffect(() => () => { keys.release(); }, [keys]); useEffect(() => { if (!act) keys.touch.act = false; if (!puff) keys.touch.puff = false; }, [act, puff, keys]);
  const slide = (e: PointerEvent) => { if (e.pointerId !== id.current) return; const b = pad.current!.getBoundingClientRect(), d = e.clientX - (b.left + b.width / 2), x = Math.abs(d) < 9 ? 0 : Math.sign(d); keys.touch.x = x; keys.touch.run = Math.abs(d) > 30; pad.current!.dataset.x = String(x); };
  const off = (e: PointerEvent) => { if (e.pointerId !== id.current) return; id.current = -1; keys.touch.x = 0; keys.touch.run = false; pad.current!.dataset.x = "0"; };
  const up = (k: Key) => (e: PointerEvent<HTMLDivElement>) => { keys.touch[k] = false; e.currentTarget.classList.remove("on"); };
  const hold = (k: Key) => ({ onPointerDown: (e: PointerEvent<HTMLDivElement>) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } keys.touch[k] = true; e.currentTarget.classList.add("on"); }, onPointerUp: up(k), onPointerCancel: up(k), onLostPointerCapture: up(k), onContextMenu: (e: { preventDefault(): void }) => e.preventDefault() });
  return <>
    <div ref={pad} className="mb-pad" role="group" aria-label="Move" onPointerDown={(e) => { e.preventDefault(); id.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } slide(e); }} onPointerMove={slide} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off} onContextMenu={(e) => e.preventDefault()}>{Icon.left}{Icon.right}</div>
    <div className="mb-act j" role="button" aria-label="Jump" {...hold("jump")}>{Icon.up}</div><div className="mb-act d" role="button" aria-label="Slam" {...hold("down")}>{Icon.down}</div><div className={`mb-act s ${carry ? "hot" : ""}`} role="button" aria-label={carry ? "Throw your friend" : "Spin"} {...hold("spin")}>{carry ? Icon.toss : Icon.spin}</div>
    {act && <div className="mb-act t" role="button" aria-label={SAY[act]} {...hold("act")}>{Icon[act]}</div>}{puff && <div className="mb-act p" role="button" aria-label="Puff up" {...hold("puff")}>{Icon.puff}</div>}
  </>;
}
