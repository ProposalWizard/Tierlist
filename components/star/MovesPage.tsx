"use client";
import { INPUTS, SKILL_START, type SkillInput } from "@/lib/star/skillInputs";

/** One drawing, as the thumb makes it: from the dot to the arrow head. */
function Drawing({ input, dim }: { input: SkillInput; dim: boolean }) {
  const way = (w: number, l: number) => [Math.sin((w * Math.PI) / 4) * l, -Math.cos((w * Math.PI) / 4) * l];
  const pts: number[][] = [[0, 0]];
  // there and back along one line would lie on itself: the way back is a step to the side
  if (input.round) for (let i = 1; i <= 24; i++) { const a = (i / 24) * Math.PI; pts.push([-(1 - Math.cos(a)) * 15, Math.sin(a) * 28]); }
  else input.strokes.forEach((w, i) => { const e = pts[pts.length - 1], [x, y] = way(w, 32), back = i > 0 && (input.strokes[i - 1] + 4) % 8 === w; if (back) { const [sx, sy] = way((w + 2) % 8, 9); pts.push([e[0] + sx, e[1] + sy]); pts.push([e[0] + sx + x, e[1] + sy + y]); } else pts.push([e[0] + x, e[1] + y]); });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), ox = 32 - (Math.min(...xs) + Math.max(...xs)) / 2, oy = 32 - (Math.min(...ys) + Math.max(...ys)) / 2;
  const at = pts.map(([x, y]) => [x + ox, y + oy]), e = at[at.length - 1], p = at[at.length - 2], a = Math.atan2(e[1] - p[1], e[0] - p[0]);
  const wing = (k: number) => `${e[0] + Math.cos(a + k) * 10},${e[1] + Math.sin(a + k) * 10}`;
  return (
    <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden className={`shrink-0 ${dim ? "text-white/40" : "text-white"}`} fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points={at.map((q) => q.join(",")).join(" ")} />
      <polyline points={`${wing(2.6)} ${e.join(",")} ${wing(-2.6)}`} />
      <circle cx={at[0][0]} cy={at[0][1]} r="4.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** Every skill and what to draw for it. Yours are bright; the others are darker, with a bar for how close you are. */
export default function MovesPage({ technique, onClose }: { technique: number; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[80] overflow-y-auto bg-[#0d1a14] text-white" data-moves-page>
      <div className="sticky top-0 flex items-center justify-between bg-[#0d1a14] px-4 py-3">
        <h1 className="text-xl font-normal">Moves</h1>
        <button onClick={onClose} aria-label="Close" className="h-11 w-11 text-2xl leading-none">✕</button>
      </div>
      <p className="px-4 pb-2 text-sm text-white/70">Draw with your right thumb. Up is always up the screen. Draw it the other way round to go to the other side.</p>
      <ul className="mx-auto max-w-[430px] pb-20">
        {INPUTS.map((i) => {
          const mine = technique >= i.needs, part = Math.max(0.04, Math.min(1, (technique - SKILL_START) / (i.needs - SKILL_START)));
          return (
            <li key={i.id} className="flex items-center gap-4 border-t border-white/10 px-4 py-2" data-move={i.id} data-mine={mine}>
              <Drawing input={i} dim={!mine} />
              <div className="min-w-0 flex-1">
                <div className={`text-base ${mine ? "" : "text-white/55"}`}>{i.name}</div>
                <div className={`text-sm ${mine ? "text-white/70" : "text-white/55"}`}>{i.line}</div>
                {!mine && <div className="mt-2 h-1.5 w-full bg-white/15"><div className="h-full bg-emerald-500" style={{ width: `${Math.round(part * 100)}%` }} /></div>}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
