"use client";

/**
 * YOUR STORY PATH (job W, rule 6, 28 Nov 2026): the tree of a finished career's stories, shown only at the
 * very end (FinalWhistle's "Your story path" button, and /star-life-dev?path=1). A trunk of seasons; off it,
 * every story you met: the ending you got in gold, the endings you never got greyed, the words you said
 * with the ones you did not say greyed, the story it led to, and who still remembers. Data: careerPath.ts.
 */
import { useMemo, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import { careerPath, type CareerPath, type PathStory } from "@/lib/star/life/careerPath";

const GOLD = "#fbbf24";

function Story({ s, side, byId }: { s: PathStory; side: "l" | "r"; byId: Map<string, PathStory> }) {
  return (
    <div className={`relative w-[calc(50%-14px)] ${side === "l" ? "mr-auto pr-1 text-right" : "ml-auto pl-1 text-left"}`} data-path-story={s.arc}>
      <span className="absolute top-3 h-[2px] w-[12px]" style={{ background: s.ending ? GOLD : "rgba(255,255,255,.35)", [side === "l" ? "right" : "left"]: -13 }} />
      <div className="rounded-[6px] px-2 py-1.5" style={{ background: "rgba(255,255,255,.06)", boxShadow: `inset 0 0 0 1px ${s.ending ? "rgba(251,191,36,.45)" : "rgba(255,255,255,.14)"}` }}>
        <div className="text-[12.5px] font-black leading-tight text-white">{s.spineAct ? `Act ${s.spineAct} · ` : ""}{s.title}</div>
        {s.who && <div className="mt-0.5 text-[10.5px] font-bold text-white/60">{s.who}{s.remembered ? " · remembers" : ""}</div>}
        {s.choices.map((ch, i) => (
          <div key={i} className="mt-1 text-[11px] leading-snug">
            <div className="font-bold text-sky-200">{ch.said}</div>
            {ch.notSaid.map((x, j) => <div key={j} className="text-white/30 line-through decoration-white/20">{x}</div>)}
          </div>
        ))}
        {s.ending
          ? <div className="mt-1 text-[11.5px] font-black leading-tight" style={{ color: GOLD }}>{s.ending.title}</div>
          : <div className="mt-1 text-[11px] font-bold text-white/50">Still going when you retired</div>}
        {s.notTaken.length > 0 && (
          <div className={`mt-0.5 flex flex-wrap gap-1 ${side === "l" ? "justify-end" : ""}`}>
            {s.notTaken.slice(0, 4).map((e) => <span key={e.id} className="rounded-[3px] px-1 text-[9.5px] font-bold text-white/35" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,.12)" }}>{e.title}</span>)}
          </div>
        )}
        {s.ledTo.map((id) => <div key={id} className="mt-1 text-[10.5px] font-bold text-emerald-300">↳ led to {byId.get(id)?.title ?? "another story"}</div>)}
      </div>
    </div>
  );
}

/** The tree itself (also drawn on the test page). */
export function CareerPathTree({ path }: { path: CareerPath }) {
  const byId = useMemo(() => new Map(path.seasons.flatMap((s) => s.stories).map((s) => [s.arc, s])), [path]);
  let n = 0;
  return (
    <div className="relative px-4 pb-10" data-career-path>
      <div className="mb-3 text-center">
        <div className="text-[26px] font-black uppercase leading-none text-white">Your story path</div>
        <div className="mt-1 text-[12px] font-bold text-white/65">{path.stories} stories · {path.endings} endings you got · {path.notTaken} you never saw</div>
      </div>
      <div className="relative">
        <div className="absolute bottom-0 left-1/2 top-0 w-[3px] -translate-x-1/2 rounded" style={{ background: "linear-gradient(#fde68a, #92400e)" }} />
        {path.seasons.map((se) => (
          <div key={se.season} className="relative mb-2">
            <div className="relative z-10 mx-auto mb-1.5 w-fit rounded-full px-2.5 py-0.5 text-[10.5px] font-black uppercase tracking-wider text-black" style={{ background: GOLD }}>
              Season {se.season} · age {se.age}{se.spine.length ? ` · act ${se.spine.join(", ")}` : ""}
            </div>
            <div className="flex flex-col gap-1.5">
              {se.stories.map((s) => <Story key={s.arc} s={s} side={n++ % 2 ? "r" : "l"} byId={byId} />)}
            </div>
          </div>
        ))}
      </div>
      {path.people.length > 0 && (
        <div className="mt-4 rounded-[6px] px-3 py-2.5" style={{ background: "rgba(255,255,255,.05)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.12)" }}>
          <div className="text-[12px] font-black uppercase tracking-wider text-amber-200">Who remembers</div>
          {path.people.map((p) => (
            <div key={p.name} className="mt-1 text-[12px] leading-snug text-white"><b>{p.name}</b> <span className="text-white/60">· {p.lines.join(" · ")}</span></div>
          ))}
        </div>
      )}
    </div>
  );
}

/** FinalWhistle's button: only when the career met stories (they are off in real careers for now). */
export function CareerPathButton({ career }: { career: CareerState }) {
  const [open, setOpen] = useState(false);
  const path = useMemo(() => careerPath(career), [career]);
  if (!path.stories) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="mt-2 w-full rounded-[4px] px-3 py-2.5 text-[13px] font-black uppercase tracking-wider text-black" style={{ background: GOLD }} data-path-open>
        🌳 Your story path · {path.stories} stories
      </button>
      {open && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[#0b0f1a] pt-4" data-path-overlay>
          <button type="button" onClick={() => setOpen(false)} className="sticky top-0 z-20 ml-auto mr-3 block rounded-full bg-white/10 px-3 py-1 text-[13px] font-black text-white">✕</button>
          <CareerPathTree path={path} />
        </div>
      )}
    </>
  );
}
