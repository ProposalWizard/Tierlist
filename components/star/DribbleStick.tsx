"use client";

/**
 * The thumb stick you run with the ball on (M29, 25 Dec 2026). A picture only:
 * the pitch under it takes every touch (CanvasMatch tdStickInput). In the page,
 * not on the canvas, so it shows over the 3D match too, where the canvas is hidden.
 */
import { useEffect, useRef } from "react";

export interface StickLook { cx: number; cy: number; vx: number; vy: number }

/** Where it rests, as a share of the pitch: bottom left, above the line of help. */
const REST_X = 0.22, REST_Y = 0.76;
/** Its radius, as a share of the pitch's shorter side (the same as the touch's). */
export const STICK_R = 0.13;

export default function DribbleStick({ get, keys }: { get: () => StickLook | null; keys: boolean }) {
  const root = useRef<HTMLDivElement>(null), base = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null), word = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const r = root.current?.getBoundingClientRect(), b = base.current, k = knob.current;
      if (!r || !b || !k) return;
      const s = get(), rr = Math.min(r.width, r.height) * STICK_R;
      const x = s ? s.cx - r.left : r.width * REST_X, y = s ? s.cy - r.top : r.height * REST_Y;
      b.style.width = b.style.height = `${rr * 2}px`;
      b.style.transform = `translate(${x - rr}px, ${y - rr}px)`;
      b.style.opacity = s ? "1" : "0.7";
      const kr = rr * 0.42;
      k.style.width = k.style.height = `${kr * 2}px`;
      k.style.transform = `translate(${rr - kr - 2 + (s ? s.vx : 0) * rr}px, ${rr - kr - 2 + (s ? s.vy : 0) * rr}px)`;
      if (word.current) word.current.style.opacity = s ? "0" : "1";
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [get]);
  if (keys) return null;
  return (
    <div ref={root} className="pointer-events-none absolute inset-0 z-20 overflow-hidden" data-dribble-stick>
      <div ref={base} className="absolute left-0 top-0 rounded-full border-2 border-white/70 bg-black/35">
        <div ref={knob} className="absolute left-0 top-0 rounded-full bg-white/85" />
        <div ref={word} className="absolute inset-x-0 -top-6 text-center text-[13px] font-black" style={{ color: "#fff", textShadow: "0 1px 3px #000" }}>Run</div>
      </div>
    </div>
  );
}
