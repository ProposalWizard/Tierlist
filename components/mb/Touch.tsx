"use client";
/** The thumb controls. Left: slide between the arrows; you walk near the middle and run at the edges. Right: jump (hold for higher), slam, one button that carries your friend (let go to throw them) or throws a leaf, and the puff. */
import { useEffect, useRef, type PointerEvent } from "react";
import type { Controls } from "@/lib/mb/controls";
import { Icon } from "./art";
export default function Touch({ keys, act, puff }: { keys: Controls; act: "" | "hand" | "leaf"; puff: boolean }) {
  const pad = useRef<HTMLDivElement>(null), id = useRef(-1); useEffect(() => () => { keys.release(); }, [keys]);
  const slide = (e: PointerEvent) => { if (e.pointerId !== id.current) return; const b = pad.current!.getBoundingClientRect(), d = e.clientX - (b.left + b.width / 2), x = Math.abs(d) < 9 ? 0 : Math.sign(d); keys.touch.x = x; keys.touch.run = Math.abs(d) > 30; pad.current!.dataset.x = String(x); };
  const off = (e: PointerEvent) => { if (e.pointerId !== id.current) return; id.current = -1; keys.touch.x = 0; keys.touch.run = false; pad.current!.dataset.x = "0"; };
  const hold = (k: "jump" | "down" | "act" | "puff") => ({ onPointerDown: (e: PointerEvent<HTMLDivElement>) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } keys.touch[k] = true; e.currentTarget.classList.add("on"); }, onPointerUp: up(k), onPointerCancel: up(k), onLostPointerCapture: up(k), onContextMenu: (e: { preventDefault(): void }) => e.preventDefault() }), up = (k: "jump" | "down" | "act" | "puff") => (e: PointerEvent<HTMLDivElement>) => { keys.touch[k] = false; e.currentTarget.classList.remove("on"); };
  return <>
    <div ref={pad} className="mb-pad" role="group" aria-label="Move" onPointerDown={(e) => { e.preventDefault(); id.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } slide(e); }} onPointerMove={slide} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off} onContextMenu={(e) => e.preventDefault()}>{Icon.left}{Icon.right}</div>
    <div className="mb-act j" role="button" aria-label="Jump" {...hold("jump")}>{Icon.up}</div><div className="mb-act d" role="button" aria-label="Slam" {...hold("down")}>{Icon.down}</div>{act && <div className="mb-act t" role="button" aria-label={act === "hand" ? "Hold to carry, let go to throw" : "Throw a leaf"} {...hold("act")}>{Icon[act]}</div>}{puff && <div className="mb-act p" role="button" aria-label="Puff up" {...hold("puff")}>{Icon.puff}</div>}
  </>;
}
