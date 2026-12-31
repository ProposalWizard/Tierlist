"use client";

/**
 * THE JOYSTICK (RUL-3D-049): the one stick in the game, for every time you run him with your thumb (running with the
 * ball, and running on after a pass). A picture only: the pitch under it takes every touch (CanvasMatch). In the page,
 * not on the canvas, so it shows over the 3D match too, where the canvas is hidden. Half way out he jogs, all the way he
 * sprints (the rim turns gold). `get`: where the thumb has it (client px, push -1..1); null: at rest; undefined: not now.
 */
import { useEffect, useRef } from "react";
import { stickRest } from "@/lib/star/carryThumb";

export interface StickLook { cx: number; cy: number; vx: number; vy: number; /** Its radius, if not the usual. */ r?: number }

/** All the way out from here: a sprint. */
const FULL = 0.85;

export default function DribbleStick({ get, keys, word = "Run" }: { get: () => StickLook | null | undefined; keys: boolean; word?: string }) {
  const root = useRef<HTMLDivElement>(null), base = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null), label = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const r = root.current?.getBoundingClientRect(), b = base.current, k = knob.current;
      if (!r || !b || !k) return;
      const s = get();
      b.style.visibility = s === undefined ? "hidden" : "visible";
      if (s === undefined) return;
      const rest = stickRest(r.width, r.height, Math.max(0, parseFloat(getComputedStyle(root.current!).paddingLeft) - r.left)), rr = s?.r ?? rest.r;
      const x = s ? s.cx - r.left : rest.x, y = s ? s.cy - r.top : rest.y, push = s ? Math.hypot(s.vx, s.vy) : 0, l = Math.max(1, push);
      b.style.width = b.style.height = `${rr * 2}px`;
      b.style.transform = `translate(${x - rr}px, ${y - rr}px)`;
      b.style.opacity = s ? "1" : "0.75";
      b.style.borderColor = push >= FULL ? "#ffd54a" : "rgba(255,255,255,0.8)";
      const kr = rr * 0.42;
      k.style.width = k.style.height = `${kr * 2}px`;
      k.style.transform = `translate(${rr - kr - 2 + ((s ? s.vx : 0) / l) * rr * 0.8}px, ${rr - kr - 2 + ((s ? s.vy : 0) / l) * rr * 0.8}px)`;
      if (label.current) label.current.style.opacity = s ? "0" : "1";
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [get]);
  if (keys) return null;
  return (
    <div ref={root} className="pointer-events-none absolute inset-0 z-20 overflow-hidden" style={{ paddingLeft: "env(safe-area-inset-left, 0px)" }} data-dribble-stick>
      <div ref={base} className="absolute left-0 top-0 rounded-full border-2 bg-black/35" style={{ visibility: "hidden" }}>
        <div className="absolute inset-1/4 rounded-full border border-white/35" />
        <div ref={knob} className="absolute left-0 top-0 rounded-full bg-white/90" />
        <div ref={label} className="absolute inset-x-[-40px] -top-6 whitespace-nowrap text-center text-[13px] font-bold" style={{ color: "#fff", textShadow: "0 1px 3px #000" }}>{word}</div>
      </div>
    </div>
  );
}
