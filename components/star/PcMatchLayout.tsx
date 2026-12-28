"use client";

/**
 * The match on a computer (M3): the match at its own width on the left, the
 * whole pitch live on the right, the keys under it. With the 3D picture on, the
 * match fills the window instead (Match3DLayer), and the map is a small panel
 * in its bottom right corner. A phone gets exactly the column it always had.
 * What the map knows: lib/star/pcMatch.ts.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PC_MATCH_QUERY, PcMatchStore, PcMatchTap, pcKeys, ticksUpTo } from "@/lib/star/pcMatch";
import type { EngineFrame } from "@/lib/star/engineFrame";
import type { CareerState } from "@/lib/star/types";
import ElevenRadar, { toRadar, type ChancePicture, type RadarMan } from "./ElevenRadar";

export default function PcMatchLayout({ career, children }: { career: CareerState; children: ReactNode }) {
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(PC_MATCH_QUERY).matches);
  useEffect(() => {
    const q = window.matchMedia(PC_MATCH_QUERY);
    const on = () => setWide(q.matches);
    on();
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  const [store] = useState(() => new PcMatchStore());
  // One tree for both, so a window dragged wider or narrower never restarts the match.
  return (
    <div data-pc-match={wide ? "on" : undefined} className={wide ? "mx-auto flex max-w-[1240px] items-start justify-center gap-10" : "max-w-sm mx-auto"}>
      <div className={wide ? "w-[384px] shrink-0" : undefined}>
        <PcMatchTap.Provider value={wide ? store : null}>{children}</PcMatchTap.Provider>
      </div>
      {wide && <WholePitch store={store} career={career} />}
    </div>
  );
}

/** A chance as the map draws it, off the frame the match has just drawn. */
export function chancePicture(f: EngineFrame, side: "us" | "them", trail: { x: number; y: number }[]): ChancePicture {
  const men: RadarMan[] = f.figures.map((g) => ({ ...toRadar(g, side), team: g.team, you: g.sid === "you" || !!g.star }));
  if (f.keeper) men.push({ ...toRadar(f.keeper, side), team: side === "us" ? "them" : "us", keeper: true });
  const v = f.cam.viewport, a = toRadar({ x: v.x1, y: v.y1 }, side), b = toRadar({ x: v.x2, y: v.y2 }, side);
  return {
    kind: f.kind, men, side,
    ball: f.ball ? { ...toRadar(f.ball, side), z: f.ball.z } : null,
    trail: trail.slice(0, -1).map((p) => toRadar(p, side)),
    cam: { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), y0: Math.min(a.y, b.y), y1: Math.max(a.y, b.y) },
  };
}

/** Redraws on its own clock, about 30 times a second, never the match's. */
function WholePitch({ store, career }: { store: PcMatchStore; career: CareerState }) {
  const [, force] = useState(0);
  const seen = useRef(-1);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (store.version !== seen.current) { seen.current = store.version; force((n) => n + 1); }
    }, 33);
    return () => window.clearInterval(id);
  }, [store]);
  const r = store.reading, corner = store.corner;
  // In 3D the match's view reaches the edges of the window, so its frame is left off the map.
  const chance = store.frame ? chancePicture(store.frame, store.side, store.trail) : null;
  const map = (
    <ElevenRadar
      ticks={r ? ticksUpTo(r.trace, r.minute) : []} minute={r?.minute ?? 0} stepMs={r?.stepMs ?? 1000}
      chance={chance && corner ? { ...chance, cam: null } : chance}
      usShort={r?.us.short ?? "You"} themShort={r?.them.short ?? "Them"} usColour={r?.us.colour} themColour={r?.them.colour}
    />
  );
  const keys = pcKeys(career);
  if (corner) {
    return (
      // Beside the words in the middle (440 px, Match3DLayer STAGE_CSS), never over them.
      <div data-pc-side="corner" className="pointer-events-none fixed bottom-3 right-3 z-20 text-white" style={{ width: "min(340px, calc((100vw - 480px) / 2 - 24px))" }}>
        <div data-pc-map className="rounded-lg border border-white/20 bg-black/45 p-1 opacity-90">{map}</div>
        <div className="mt-1.5 rounded-lg bg-black/60 px-2.5 py-1.5 text-[12px] font-bold leading-snug text-white/90">
          {keys.filter((k) => k.key !== "Mouse" && !k.opens).map((k) => <span key={k.key} className="mr-3 inline-block"><b className="font-black text-amber-300">{k.key}</b> {k.what.replace(/\.$/, "")}</span>)}
        </div>
      </div>
    );
  }
  return (
    // As wide as the room, but never so tall that the keys leave the screen.
    <div data-pc-side className="min-w-0 flex-1 text-white" style={{ maxWidth: "max(420px, calc((100vh - 215px) * 1.53))" }}>
      <h2 className="mb-4 text-[30px] font-black leading-tight" style={{ textShadow: "0 2px 6px rgba(0,0,0,.45)" }}>
        The whole pitch, live {r && <span className="tabular-nums">{r.label}&apos;</span>}
      </h2>
      <div data-pc-map className="rounded-xl border border-white/15 bg-black/40 p-2">{map}</div>
      <div className="mt-4 grid grid-cols-5 gap-2.5">
        {keys.map((k) => (
          <div key={k.key} className={`rounded-lg bg-black/55 px-3 py-2.5 ${k.opens ? "opacity-75" : ""}`}>
            <div className="text-[17px] font-black leading-tight">{k.key}</div>
            <div className="mt-1 text-[13px] font-bold leading-snug text-emerald-100">{k.what}</div>
            {k.opens && <div className="mt-1 text-[12px] font-bold leading-snug text-amber-300">{k.opens}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}
