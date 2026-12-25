"use client";
/** The thumb controls. Left: slide between the arrows; you walk near the middle and run at the edges. Right: jump (hold for higher), slam, and throw when you have the leaf sling. */
import { useEffect, useRef, type PointerEvent } from "react";
import type { Controls } from "@/lib/mb/controls";
import { Icon } from "./art";
export default function Touch({ keys, sling }: { keys: Controls; sling: boolean }) {
  const pad = useRef<HTMLDivElement>(null), id = useRef(-1); useEffect(() => () => { keys.release(); }, [keys]);
  const slide = (e: PointerEvent) => { if (e.pointerId !== id.current) return; const b = pad.current!.getBoundingClientRect(), d = e.clientX - (b.left + b.width / 2), x = Math.abs(d) < 9 ? 0 : Math.sign(d); keys.touch.x = x; keys.touch.run = Math.abs(d) > 30; pad.current!.dataset.x = String(x); };
  const off = (e: PointerEvent) => { if (e.pointerId !== id.current) return; id.current = -1; keys.touch.x = 0; keys.touch.run = false; pad.current!.dataset.x = "0"; };
  const hold = (k: "jump" | "down" | "act") => ({ onPointerDown: (e: PointerEvent<HTMLDivElement>) => { e.preventDefault(); try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } keys.touch[k] = true; e.currentTarget.classList.add("on"); }, onPointerUp: up(k), onPointerCancel: up(k), onLostPointerCapture: up(k), onContextMenu: (e: { preventDefault(): void }) => e.preventDefault() }), up = (k: "jump" | "down" | "act") => (e: PointerEvent<HTMLDivElement>) => { keys.touch[k] = false; e.currentTarget.classList.remove("on"); };
  return <>
    <div ref={pad} className="mb-pad" role="group" aria-label="Move" onPointerDown={(e) => { e.preventDefault(); id.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* gone already */ } slide(e); }} onPointerMove={slide} onPointerUp={off} onPointerCancel={off} onLostPointerCapture={off} onContextMenu={(e) => e.preventDefault()}>{Icon.left}{Icon.right}</div>
    <div className="mb-act j" role="button" aria-label="Jump" {...hold("jump")}>{Icon.up}</div><div className="mb-act d" role="button" aria-label="Slam" {...hold("down")}>{Icon.down}</div>{sling && <div className="mb-act t" role="button" aria-label="Throw" {...hold("act")}>{Icon.leaf}</div>}
  </>;
}
