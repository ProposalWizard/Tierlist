"use client";
/**
 * THE SPEED TEST, ON SCREEN (Harry, 28 Nov 2026: "just play the game for say 10 mins and u save all
 * findings needed - maybe have a guided/non guided test"). Loaded only once a test starts
 * (components/star/SpeedTestHost.tsx), in its own small React root on <body>, so it never re-renders the
 * game and survives every screen change.
 *   - While it records: a small dot and a timer, top right ("● 3:12", plus "2/8" in a guided test). Tap
 *     it: Stop, Keep playing, Move (top ↔ bottom), and in a guided test the checklist with Skip. A goal
 *     reached shows "✓ Go to the garden" for 2.5 s. Nothing else ever shows.
 *   - After the stop: the summary card. The grade (A–E) and why, the top 5 slowest moments with the
 *     screen and what was tapped, the slowest loading screens and jumps, then Copy for Claude (the whole
 *     session as text, and the terminal command) and Done.
 * The recording is lib/star/speedTestRun.ts; the findings and words lib/star/speedTest.ts.
 */
import { Fragment, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { createRoot, type Root } from "react-dom/client";
import { SPEED_GOALS, SPEED_TOUR, momentWords, screenWords, type SpeedSummary } from "@/lib/star/speedTest";
import {
  closeSpeedTest, resumeSpeedTest, skipGoal, speedCost, speedSubscribe, speedWhere, speedText, speedView, startSpeedTest, stopSpeedTest,
} from "@/lib/star/speedTestRun";

let root: Root | null = null;

export function mountSpeedTest(): void {
  if (root || typeof document === "undefined") return;
  const el = document.createElement("div");
  el.setAttribute("data-speedtest-root", "");
  document.body.appendChild(el);
  root = createRoot(el);
  root.render(<SpeedTestUi />);
}
export const start = startSpeedTest;
export const resume = resumeSpeedTest;

const Z = 2147482500;
const panel = "#0d1424";
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const serverView = () => speedView();

function SpeedTestUi() {
  const v = useSyncExternalStore(speedSubscribe, speedView, serverView);
  if (v.stage === "running") return <RecPill />;
  if (v.stage === "done" && v.summary) return <SummaryCard x={v.summary} />;
  return null;
}

// ── while it records ───────────────────────────────────────────────────────────

/**
 * Where the dot sits: the one of these that covers the least (spotCost, every 2.5 s, never while its
 * menu is open): top right, top centre, just above the middle of the right edge, top left, the left edge. Home's
 * Settings cog sits top right, so there it moves on by itself. ⇅ picks the next one by hand and keeps it.
 */
const SPOTS: { css: CSSProperties; right: boolean; centre?: boolean; at: (w: number, h: number, bw: number, bh: number) => { x: number; y: number } }[] = [
  { css: { top: "calc(env(safe-area-inset-top, 0px) + 4px)", right: 6 }, right: true, at: (w, _h, bw) => ({ x: w - 6 - bw, y: 4 }) },
  { css: { top: "calc(env(safe-area-inset-top, 0px) + 4px)", left: "50%", transform: "translateX(-50%)" }, right: false, centre: true, at: (w, _h, bw) => ({ x: (w - bw) / 2, y: 4 }) },
  { css: { top: "45%", right: 2 }, right: true, at: (w, h, bw) => ({ x: w - 2 - bw, y: h * 0.45 }) },
  { css: { top: "calc(env(safe-area-inset-top, 0px) + 4px)", left: 6 }, right: false, at: () => ({ x: 6, y: 4 }) },
  { css: { top: "45%", left: 2 }, right: false, at: (_w, h) => ({ x: 2, y: h * 0.45 }) },
];
const CONTROL = "button, a, input, select, textarea, label, [role=button], [role=slider]";

/**
 * How bad a spot is: each point of a grid every 8 px (a button narrower than the dot must not slip
 * between the points) scores what is under it: a control 100, a score (a bare number) 20, a match's
 * pitch 5, words (a name) 2, any other picture (the 3D world, Home's stadium) 1, nothing 0. The lowest total wins.
 */
function spotCost(i: number, bw: number, bh: number, inMatch: boolean): number {
  const { x, y } = SPOTS[i].at(window.innerWidth, window.innerHeight, bw, bh);
  let cost = 0;
  for (let px = x + 2; px <= x + bw - 2; px += 8) {
    for (const py of [y + 2, y + bh / 2, y + bh - 2]) {
      for (const el of document.elementsFromPoint(px, py)) {
        if (el.closest("[data-speedtest-root]")) continue;
        if (el.tagName === "CANVAS") cost += inMatch ? 5 : 1;
        else if (el.closest(CONTROL) || getComputedStyle(el).cursor === "pointer") cost += 100; // some controls are plain boxes with a tap
        else {
          const words = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent ?? "").join("").trim();
          if (words) cost += /^\d{1,3}$/.test(words) ? 20 : 2; // a bare number is a score: never hide it
        }
        break; // the topmost thing that is not the dot decides
      }
    }
  }
  return cost;
}

function RecPill() {
  const v = useSyncExternalStore(speedSubscribe, speedView, serverView);
  const [open, setOpen] = useState(v.mode === "guided" && !v.tour && v.elapsed < 3);
  const [spot, setSpot] = useState(0);
  const manual = useRef(false);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const place = () => {
      if (manual.current || open || document.hidden) return;
      const r = btn.current?.getBoundingClientRect();
      const bw = (r?.width ?? 60) + 4, bh = (r?.height ?? 20) + 4;
      const a = performance.now();
      const inMatch = speedWhere().phase === "match";
      const costs = SPOTS.map((_s, i) => spotCost(i, bw, bh, inMatch));
      const best = costs.indexOf(Math.min(...costs));
      setSpot((cur) => (costs[cur] <= costs[best] ? cur : best)); // stays put unless somewhere is better
      speedCost(performance.now() - a);
    };
    place();
    const id = window.setInterval(place, 2500);
    return () => window.clearInterval(id);
  }, [open]);
  const guided = v.mode === "guided";
  const done = Object.keys(v.goals).length;
  const sp = SPOTS[spot];
  return (
    <div data-speedtest-pill data-spot={spot} style={{ position: "fixed", zIndex: Z, display: "flex", flexDirection: "column", alignItems: sp.centre ? "center" : sp.right ? "flex-end" : "flex-start", gap: 4, maxWidth: "calc(100vw - 12px)", ...sp.css }}>
      {v.tour ? <style>{"[data-frame-meter]{display:none!important}"}</style> : null}
      <button
        ref={btn} type="button" data-perf="speed test dot" aria-label={`Speed test recording, ${mmss(v.elapsed)}. Tap for stop.`} aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="kib-press flex items-center gap-1 rounded-full px-2 py-[3px] text-[11px] font-black tabular-nums text-white"
        style={{ background: "rgba(0,0,0,.62)", boxShadow: "0 0 0 1px rgba(255,255,255,.18)", opacity: open ? 1 : 0.85 }}
      >
        {/* blinks with the once-a-second timer, no animation of its own (a CSS animation made a slow phone draw every frame) */}
        <span aria-hidden className="inline-block h-[7px] w-[7px] rounded-full" style={{ background: "#ef4444", opacity: v.elapsed % 2 ? 0.45 : 1 }} />
        {mmss(v.elapsed)}{guided && <span className="font-bold text-white/80">· {v.tour ? `${v.tour}/${SPEED_TOUR.length}` : `${done}/${SPEED_GOALS.length}`}</span>}
      </button>
      {v.toast && !open && (
        <div role="status" className="rounded-full px-2.5 py-1 text-[11px] font-black text-white" style={{ background: "rgba(22,163,74,.92)" }}>{v.toast}</div>
      )}
      {open && (
        <div data-speedtest-menu className="w-[240px] rounded-xl p-2 text-white shadow-2xl" style={{ background: panel, boxShadow: "0 0 0 1px rgba(255,255,255,.14), 0 10px 30px rgba(0,0,0,.5)" }}>
          <div className="px-1 text-[11px] font-black">Speed test{guided ? " · guided" : ""}</div>
          <div className="px-1 text-[10px] font-semibold text-white/75">{v.tour ? "Just play what you see. It moves on and ends by itself, about 3 minutes." : "Just play. It stops by itself at 15:00."}</div>
          {guided && (
            <ul className="mt-1.5 grid gap-0.5">
              {SPEED_GOALS.map((g, i) => {
                const st = v.goals[g.id];
                return (
                  <Fragment key={g.id}>
                  {(i === 0 || (g.more && !SPEED_GOALS[i - 1].more)) && <li className="px-1 pt-1 text-[10px] font-bold text-white/75">{g.more ? "If you have time" : "About 3 minutes. Any order."}</li>}
                  <li className="flex items-center gap-1.5 rounded-md px-1 py-0.5 text-[11px]" style={{ background: st ? "transparent" : "rgba(255,255,255,.05)" }}>
                    <span aria-hidden className="w-3 text-center font-black" style={{ color: st === "done" ? "#4ade80" : "rgba(255,255,255,.45)" }}>{st === "done" ? "✓" : st === "skipped" ? "–" : "○"}</span>
                    <span className={`min-w-0 flex-1 font-bold ${st ? "text-white/70 line-through" : "text-white"}`} title={g.hint}>{g.label}</span>
                    {!st && <button type="button" onClick={() => skipGoal(g.id)} className="kib-press rounded px-1.5 text-[10px] font-black text-white/75" style={{ background: "rgba(255,255,255,.08)" }}>Skip</button>}
                    {!st && g.go && <button type="button" data-speedtest-go={g.id} onClick={() => { window.location.href = g.go!; }} className="kib-press rounded px-2 py-0.5 text-[11px] font-black text-white" style={{ background: "#16a34a" }}>Go</button>}
                  </li>
                  </Fragment>
                );
              })}
            </ul>
          )}
          <div className="mt-2 grid grid-cols-[1fr_auto_auto] gap-1">
            <button type="button" data-speedtest-stop onClick={() => stopSpeedTest("stop")} className="kib-press rounded-lg py-2 text-[12px] font-black text-white" style={{ background: "#dc2626" }}>■ Stop test</button>
            <button type="button" onClick={() => setOpen(false)} className="kib-press rounded-lg px-2 text-[11px] font-black text-white" style={{ background: "rgba(255,255,255,.1)" }}>Play on</button>
            <button type="button" aria-label="Move the dot" onClick={() => { manual.current = true; setSpot((n) => (n + 1) % SPOTS.length); }} className="kib-press rounded-lg px-2 text-[12px] font-black text-white" style={{ background: "rgba(255,255,255,.1)" }}>⇅</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── after the stop ─────────────────────────────────────────────────────────────

const GRADE_COLOUR: Record<string, string> = { A: "#22c55e", B: "#84cc16", C: "#eab308", D: "#f97316", E: "#ef4444" };
const sec = (ms: number) => `${ms >= 10_000 ? Math.round(ms / 1000) : Math.round(ms / 100) / 10} s`;
const clock = (t: number) => mmss(t);

function SummaryCard({ x }: { x: SpeedSummary }) {
  const v = useSyncExternalStore(speedSubscribe, speedView, serverView);
  const [copied, setCopied] = useState(false);
  const d = x.device;
  const g = x.grade;
  const copy = async () => {
    const text = `${speedText()}\n\nRead it in the terminal: npx tsx scripts/perf-report.mts --session ${x.id}`;
    try { await navigator.clipboard.writeText(text); setCopied(true); } catch {
      // no clipboard (an old browser): select the text in a box instead
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); setCopied(true); } catch { /* nothing */ }
      ta.remove();
    }
  };
  const top5 = x.moments.slice(0, 5);
  return (
    <div role="dialog" aria-modal="true" aria-label="Speed test results" data-speedtest-card className="fixed inset-0 flex items-end justify-center bg-black/70 p-2 sm:items-center" style={{ zIndex: Z }}>
      {/* the speed numbers box (?fps=1) sat on this card's own buttons */}
      <style>{"[data-frame-meter]{display:none!important}"}</style>
      <div className="max-h-[92vh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-2xl p-4 text-white shadow-2xl" style={{ background: panel, boxShadow: "0 0 0 1px rgba(255,255,255,.14)", paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}>
        <div className="flex items-center gap-3">
          <div data-speedtest-grade className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-[30px] font-black" style={{ background: GRADE_COLOUR[g.letter], color: "#0b1220" }}>{g.letter}</div>
          <div className="min-w-0">
            <div className="text-[18px] font-black leading-tight">{g.word}</div>
            <div className="text-[12px] font-semibold text-white/80">{mmss(x.minutes * 60)} of {x.mode === "guided" ? "guided test" : "free play"}{d?.device ? ` · ${d.device}` : ""}{d?.browser ? ` · ${d.browser}` : ""}</div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {g.parts.map((p) => (
            <div key={p.name} className="rounded-lg px-2 py-1.5" style={{ background: "rgba(255,255,255,.06)" }}>
              <div className="text-[10px] font-black uppercase tracking-wide text-white/70">{p.name} <span style={{ color: GRADE_COLOUR[p.letter] }}>{p.letter}</span></div>
              <div className="text-[12px] font-black leading-tight">{p.value}</div>
            </div>
          ))}
        </div>

        <Head>Slowest moments</Head>
        {top5.length ? (
          <ol className="grid gap-1">
            {top5.map((m, i) => (
              <li key={i} className="flex gap-2 rounded-lg px-2 py-1.5" style={{ background: "rgba(255,255,255,.05)" }}>
                <span className="w-4 shrink-0 text-[12px] font-black text-white/75">{i + 1}</span>
                <span className="min-w-0 text-[12px] font-bold leading-snug">{momentWords(m)} <span className="font-semibold text-white/70">· {clock(m.t)}</span></span>
              </li>
            ))}
          </ol>
        ) : <Quiet>No freezes over 0.1 s. Smooth.</Quiet>}

        <Head>Slowest loading</Head>
        {x.loads.length ? (
          <div className="grid gap-0.5">
            {x.loads.slice(0, 3).map((l, i) => <Row key={i} left={l.section} right={sec(l.ms)} />)}
          </div>
        ) : <Quiet>No loading screens while you played.</Quiet>}

        {x.jumps.length > 0 && (<>
          <Head>Slowest jumps (tap → smooth)</Head>
          <div className="grid gap-0.5">
            {x.jumps.slice(0, 3).map((j, i) => <Row key={i} left={`${screenWords(j.from)} → ${screenWords(j.to)}`} right={`${sec(j.ms)}${j.settled ? "" : "+"}`} />)}
          </div>
        </>)}

        {x.goals && (
          <p className="mt-3 text-[11px] font-semibold text-white/80">Checklist: {x.goals.filter((q) => q.state === "done").length} of {x.goals.filter((q) => q.state !== "skipped" || !SPEED_GOALS.find((g) => g.id === q.id)?.more).length} reached{x.goals.some((q) => q.state === "open") ? ` · not reached: ${x.goals.filter((q) => q.state === "open").map((q) => q.label.toLowerCase()).join(", ")}` : ""}.</p>
        )}
        <p className="mt-2 text-[11px] font-semibold text-white/70">
          {x.counts.errors} errors · {x.counts.rungChanges} quality changes{x.heap ? ` · memory ${x.heap.start}→${x.heap.end} MB` : ""}{x.reloads ? ` · ${x.reloads} reloads` : ""} · the test used {x.overhead.pct}% of the time
        </p>

        <p data-speedtest-send className="mt-3 rounded-lg px-2.5 py-2 text-[12px] font-bold" style={{ background: v.send.status === "sent" ? "rgba(34,197,94,.15)" : "rgba(255,255,255,.06)" }}>
          {v.send.status === "sent" ? "✓ " : ""}{v.send.message}
        </p>
        <p className="mt-1 break-all font-mono text-[10px] text-white/75">npx tsx scripts/perf-report.mts --session {x.id}</p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" data-speedtest-copy onClick={copy} className="kib-press rounded-xl py-3 text-[13px] font-black text-white" style={{ background: "#2563eb" }}>{copied ? "✓ Copied" : "Copy for Claude"}</button>
          <button type="button" data-speedtest-done onClick={() => { closeSpeedTest(); root?.render(<SpeedTestUi />); }} className="kib-press rounded-xl py-3 text-[13px] font-black text-white" style={{ background: "rgba(255,255,255,.12)" }}>Done</button>
        </div>
      </div>
    </div>
  );
}

function Head({ children }: { children: React.ReactNode }) {
  return <div className="mb-1 mt-3.5 text-[11px] font-black uppercase tracking-[0.12em] text-white/85">{children}</div>;
}
function Quiet({ children }: { children: React.ReactNode }) {
  return <p className="text-[12px] font-semibold text-white/70">{children}</p>;
}
function Row({ left, right }: { left: string; right: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2 px-1 text-[12px]">
      <span className="min-w-0 truncate font-bold">{left}</span>
      <span className="shrink-0 font-black tabular-nums">{right}</span>
    </div>
  );
}
