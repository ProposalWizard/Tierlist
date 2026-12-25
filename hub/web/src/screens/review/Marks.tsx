/** Everything drawn on the picture: points, pen lines, boxes and arrows. Also the hand that draws them. */
import { useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import { MOST_POINTS, MOST_SHAPES, thin, type Ink, type Shape } from "../../../../shared/notes";
import css from "./review.module.css";
import type { Draft, Tool } from "./room";

export const INK: Record<Ink, string> = { red: "#ff453a", yellow: "#ffd60a", blue: "#3d9bff", white: "#ffffff" };
export function useSize<E extends HTMLElement>(): [RefObject<E | null>, { w: number; h: number }] {
  const ref = useRef<E>(null), [s, setS] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => { const el = ref.current; if (!el) return; const look = () => setS((o) => (o.w === el.clientWidth && o.h === el.clientHeight ? o : { w: el.clientWidth, h: el.clientHeight })), r = new ResizeObserver(look); r.observe(el); look(); return () => r.disconnect(); }, []);
  return [ref, s];
}

function pathOf(s: Shape, w: number, h: number): string {
  const p = s.p.map(([x, y]) => [x * w, y * h] as const), n = (v: number) => v.toFixed(1), [a, b] = [p[0]!, p[p.length - 1]!];
  if (s.k === "box") return `M${n(a[0])} ${n(a[1])}H${n(b[0])}V${n(b[1])}H${n(a[0])}Z`;
  if (s.k === "arrow") { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), turn = Math.atan2(b[1] - a[1], b[0] - a[0]), head = Math.max(9, Math.min(20, long * 0.3)), side = (d: number) => `${n(b[0] - head * Math.cos(turn + d))} ${n(b[1] - head * Math.sin(turn + d))}`; return `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}M${side(0.5)}L${n(b[0])} ${n(b[1])}L${side(-0.5)}`; }
  let d = `M${n(a[0])} ${n(a[1])}`; for (let i = 1; i < p.length - 1; i++) { const q = p[i]!, next = p[i + 1]!; d += `Q${n(q[0])} ${n(q[1])} ${n((q[0] + next[0]) / 2)} ${n((q[1] + next[1]) / 2)}`; } return `${d}L${n(b[0])} ${n(b[1])}`;
}
/** The drawing of one note, at the size the picture is now. */
export function Drawn({ shapes, x, y, w, h }: { shapes: readonly Shape[]; x: number | null; y: number | null; w: number; h: number }) {
  if (!w) return null;
  return (
    <svg className={css.drawn} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden>
      {shapes.map((s, i) => { const d = pathOf(s, w, h); return <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round"><path d={d} stroke="#000" strokeOpacity=".5" strokeWidth="6.5" /><path d={d} stroke={INK[s.c]} strokeWidth="3.5" /></g>; })}
      {x !== null && y !== null && <g transform={`translate(${x * w} ${y * h})`} fill="none"><circle r="13" stroke="#000" strokeOpacity=".5" strokeWidth="6.5" /><circle r="13" stroke="var(--pop)" strokeWidth="3.5" /><circle r="3.5" fill="var(--pop)" stroke="#000" strokeOpacity=".5" /></g>}
    </svg>
  );
}

/** Lies over the picture while a tool is in hand. */
export function Hand({ tool, ink, draft, onDraft, w, h }: { tool: Tool; ink: Ink; draft: Draft; onDraft: (p: Partial<Draft>) => void; w: number; h: number }) {
  const [live, setLive] = useState<Shape | null>(null), now = useRef<Shape | null>(null), put = (s: Shape | null) => { now.current = s; setLive(s); };
  const at = (e: PointerEvent<HTMLDivElement>): [number, number] => { const r = e.currentTarget.getBoundingClientRect(), k = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 1e4) / 1e4; return [k((e.clientX - r.left) / r.width), k((e.clientY - r.top) / r.height)]; };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return; const p = at(e); if (tool === "point") { onDraft({ x: p[0], y: p[1] }); return; }
    const s = now.current; if (!s) return; put({ ...s, p: tool === "pen" ? [...s.p, ...(e.nativeEvent.getCoalescedEvents?.() ?? []).slice(0, -1).map((c) => at({ ...e, clientX: c.clientX, clientY: c.clientY, currentTarget: e.currentTarget } as PointerEvent<HTMLDivElement>)), p] : [s.p[0]!, p] });
  };
  const end = () => {
    const s = now.current; put(null); if (!s) return; const a = s.p[0]!, far = Math.max(...s.p.map((q) => Math.hypot((q[0] - a[0]) * w, (q[1] - a[1]) * h))); if (far < 5 || draft.shapes.length >= MOST_SHAPES) return;
    let p = s.k === "pen" ? thin(s.p) : s.p; for (let slack = 0.004; p.length > MOST_POINTS; slack *= 2) p = thin(s.p, slack); onDraft({ shapes: [...draft.shapes, { ...s, p }] });
  };
  return (
    <div className={css.hand} onPointerDown={(e) => { if (e.button) return; e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); const p = at(e); if (tool === "point") onDraft({ x: p[0], y: p[1] }); else put({ k: tool, c: ink, p: [p] }); }} onPointerMove={move} onPointerUp={end} onPointerCancel={() => put(null)}>
      {live && live.p.length > 1 && <Drawn shapes={[live]} x={null} y={null} w={w} h={h} />}
    </div>
  );
}
