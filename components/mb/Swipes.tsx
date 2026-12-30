"use client";
/** Playing with no buttons (Mikey, 27 Dec 2026). The whole picture is the control: lib/mb/thumbs.ts reads the fingers, this only passes them on, draws the faint stick, and shows each move once, the first time it is useful. */
import { useEffect, useRef, useState } from "react";
import type { Did, Thumbs } from "@/lib/mb/thumbs";
import type { Act } from "./Touch";
export type Move = "run" | "up" | "down" | "side" | "tap" | "hold" | "throw" | "pair";
/** The order matters: a saved number has one bit for each. */
export const MOVES: Move[] = ["run", "up", "down", "side", "tap", "hold", "throw", "pair"];
/** A finger doing the move. */
export const Finger = ({ m }: { m: Move }) => <svg className={`mb-fg ${m}`} viewBox="0 0 64 64" aria-hidden>{m === "run" && <><circle cx="32" cy="32" r="25" /><path d="M10 32h-7m3-4-4 4 4 4M54 32h7m-3-4 4 4-4 4" /></>}{(m === "up" || m === "throw") && <path d="M32 52V10m-10 10 10-10 10 10" />}{m === "down" && <path d="M32 12v42m-10-10 10 10 10-10" />}{m === "side" && <path d="M8 32h48M18 22 8 32l10 10M46 22l10 10-10 10" />}{(m === "tap" || m === "hold") && <circle className="o" cx="32" cy="32" r="19" />}{m === "pair" ? <><circle className="d" cx="15" cy="32" r="9" /><circle className="d" cx="49" cy="32" r="9" /></> : <circle className="d" cx="32" cy="32" r="10" />}</svg>;
/** Hands every finger on `el` to `t`, at the moment it really moved. Stops the phone from scrolling, zooming, or going back a page. */
export function useThumbs(el: React.RefObject<HTMLDivElement>, t: Thumbs | null, big = false) {
  const knob = useRef<HTMLDivElement>(null);
  useEffect(() => { const e = el.current; if (!e || !t) return; const at = (p: PointerEvent) => (p.timeStamp > 0 && Math.abs(performance.now() - p.timeStamp) < 2000 ? p.timeStamp : performance.now()), skip = (p: PointerEvent) => big && p.pointerType === "mouse";
    const draw = () => { const k = knob.current, r = k?.parentElement, s = t.stick; if (!k || !r) return; r.style.display = s ? "grid" : "none"; if (!s) return; r.style.transform = `translate(${s.bx}px, ${s.by}px)`; const dx = s.x - s.bx, dy = s.y - s.by, l = Math.hypot(dx, dy) || 1, m = Math.min(1, 30 / l); k.style.transform = `translate(${dx * m}px, ${dy * m}px)`; };
    const down = (p: PointerEvent) => { if (skip(p)) return; p.preventDefault(); try { e.setPointerCapture(p.pointerId); } catch { /* gone already */ } t.start(p.pointerId, p.clientX, p.clientY, at(p), innerWidth); draw(); };
    const move = (p: PointerEvent) => { if (skip(p)) return; const l = p.getCoalescedEvents?.() ?? []; for (const q of l.length ? l : [p]) t.move(p.pointerId, q.clientX, q.clientY, at(q)); draw(); };
    const up = (p: PointerEvent) => { if (skip(p)) return; t.move(p.pointerId, p.clientX, p.clientY, at(p)); t.end(p.pointerId, at(p)); draw(); }, lost = (p: PointerEvent) => { if (skip(p)) return; t.end(p.pointerId, at(p), true); draw(); }, no = (p: Event) => { if (p.cancelable) p.preventDefault(); };
    e.addEventListener("pointerdown", down); e.addEventListener("pointermove", move); e.addEventListener("pointerup", up); e.addEventListener("pointercancel", lost); e.addEventListener("lostpointercapture", lost); e.addEventListener("contextmenu", no); e.addEventListener("touchstart", no, { passive: false }); e.addEventListener("touchmove", no, { passive: false });
    return () => { t.clear(); e.removeEventListener("pointerdown", down); e.removeEventListener("pointermove", move); e.removeEventListener("pointerup", up); e.removeEventListener("pointercancel", lost); e.removeEventListener("lostpointercapture", lost); e.removeEventListener("contextmenu", no); e.removeEventListener("touchstart", no); e.removeEventListener("touchmove", no); };
  }, [el, t, big]);
  return knob;
}
const BY: Partial<Record<Did, Move>> = { move: "run", up: "up", down: "down", side: "side", tap: "tap", drop: "hold", throw: "throw", pair: "pair" };
const SAY: Record<Move, string> = { run: "Slide to run", up: "Swipe up to jump", down: "Swipe down to slam or duck", side: "Swipe sideways to spin", tap: "Tap to throw", hold: "Hold to pick up your friend", throw: "Flick up as you let go to throw", pair: "Tap both thumbs to float to your friend" };
export default function Swipes({ thumbs, knows, onKnow, act, carry, form }: { thumbs: Thumbs; /** the moves already done once */ knows: number; onKnow: (bits: number) => void; act: Act; carry: boolean; form: string }) {
  const el = useRef<HTMLDivElement>(null), knob = useThumbs(el, thumbs), k = useRef({ knows, onKnow }), [, again] = useState(0), good = useRef<{ m: Move; at: number } | null>(null); k.current.onKnow = onKnow; if (knows > k.current.knows) k.current.knows = knows;
  useEffect(() => { thumbs.on = (d) => { const m = BY[d]; if (!m) return; const b = 1 << MOVES.indexOf(m), s = k.current; if (s.knows & b) return; s.knows |= b; good.current = { m, at: Date.now() }; s.onKnow(s.knows); again((n) => n + 1); }; return () => { thumbs.on = () => {}; }; }, [thumbs]);
  const need = (m: Move) => !(k.current.knows & (1 << MOVES.indexOf(m)));
  const next: Move | null = carry ? (need("throw") ? "throw" : null) : act === "hand" && need("hold") ? "hold" : need("run") ? "run" : need("up") ? "up" : (act === "leaf" || act === "pip") && need("tap") ? "tap" : form === "wing" && need("side") ? "side" : need("down") ? "down" : need("side") ? "side" : null;
  return <><div ref={el} className="mb-drag mb-swipe" aria-label="Left: slide to run. Right: swipe up to jump, down to slam, sideways to spin, tap to throw, hold to pick up your friend" /><div className="mb-stick"><div ref={knob} /></div>
    {next && <div key={next} className={`mb-learn ${next === "run" ? "l" : ""}`}><Finger m={next} /><b>{SAY[next]}</b></div>}</>;
}
/** In Settings and on the pause page: every move, drawn. */
export const Moves = ({ net }: { net: boolean }) => <div className="mb-moves">{([["run", "Slide, left side: walk, further to run"], ["up", "Swipe up: jump. Keep holding: higher"], ["down", "Swipe down: slam. Keep holding: duck, slide"], ["side", "Swipe sideways: spin"], ["tap", "Tap: throw a leaf or a hot seed"], ...(net ? [["hold", "Hold: carry your friend. Let go: put them down"], ["throw", "Flick up as you let go: throw them"], ["pair", "Tap both thumbs: float to your friend"]] : [])] as [Move, string][]).map(([m, t]) => { const [a, ...b] = t.split(": "); return <div key={m}><Finger m={m} /><span><b>{a}</b>{b.join(": ")}</span></div>; })}</div>;
