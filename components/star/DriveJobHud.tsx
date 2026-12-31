"use client";
/**
 * A SIDE MISSION'S WORDS over free driving (lib/star/drive3d/job.ts): the call, the clock, how it ended. The scene does
 * the driving, the walking and the boots; this asks it where you are a few times a second and moves the job on.
 */
import { useEffect, useRef, useState } from "react";
import type { DriveController, DriveUi } from "@/lib/star/drive3d/scene";
import { JOB_WORDS as W, answerJob, clockOf, dropJob, leftOf, newJob, stepJob, type Job, type JobEnd } from "@/lib/star/drive3d/job";

const btn = (main: boolean): React.CSSProperties => ({ flex: main ? 1.4 : 1, minHeight: 46, borderRadius: 12, border: main ? "none" : "1px solid rgba(255,255,255,.28)", background: main ? "#facc15" : "transparent", color: main ? "#111" : "#f8fafc", fontWeight: 900, fontSize: 15, cursor: "pointer" });
const card: React.CSSProperties = { position: "absolute", left: 12, right: 12, bottom: 18, maxWidth: 420, margin: "0 auto", padding: "14px 15px", borderRadius: 16, background: "rgba(8,10,16,.93)", color: "#f8fafc", borderTop: "3px solid #facc15", boxShadow: "0 10px 30px rgba(0,0,0,.45)" };
const stop = (e: React.PointerEvent) => e.stopPropagation();

export default function DriveJobHud({ c, ui, onEnd, onCard }: { c: DriveController; ui: DriveUi; onEnd?: (end: JobEnd) => void; /** a card is up: nothing else is said */ onCard?: (up: boolean) => void }) {
  const [job, setJob] = useState<Job>(newJob);
  const [shut, setShut] = useState(false);
  const bag = useRef<{ x: number; z: number } | null>(null);
  const t = ui.t, foot = ui.free?.foot?.mode === "foot";

  // one step each time the drive tells the screen how it is getting on
  useEffect(() => {
    if (job.stage !== "fetch" && job.stage !== "back") return;
    const p = c.pose(), b = bag.current;
    const next = stepJob(job, { t, bagM: foot && p && b ? Math.hypot(p.x - b.x, p.z - b.z) : null, atGround: ui.free?.at === "compound" });
    if (next === job) return;
    if (next.stage === "back") { c.boots("with-you"); c.dest("compound"); }
    if (next.stage === "done") { c.boots("gone"); c.dest(null); }
    setJob(next);
  }, [t, foot, job, c, ui.free?.at]);
  const { stage, end } = job, up = !shut && (stage === "call" || stage === "done");
  const say = useRef(onCard); say.current = onCard;
  useEffect(() => { say.current?.(up); }, [up]);
  const tell = useRef(onEnd); tell.current = onEnd;
  useEffect(() => { if (stage === "done" && end) tell.current?.(end); }, [stage, end]);

  const answer = (yes: boolean) => {
    const far = c.map()?.distTo?.("home") ?? 300;
    if (yes) { bag.current = c.boots("home"); c.dest("home"); }
    setJob(answerJob(job, yes, t, far));
  };
  if (shut) return null;
  if (stage === "call") return (
    <div data-job="call" onPointerDown={stop} style={card}>
      <div style={{ fontSize: 13, fontWeight: 900, color: "#facc15" }}>📞 {W.who}</div>
      <div style={{ fontSize: 15.5, fontWeight: 700, lineHeight: 1.4, marginTop: 5 }}>{W.call}</div>
      <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
        <button data-job-no onClick={() => answer(false)} style={btn(false)}>{W.no}</button>
        <button data-job-yes onClick={() => answer(true)} style={btn(true)}>{W.yes}</button>
      </div>
    </div>
  );
  if (stage === "done") { const w = W.end[end!]; return (
    <div data-job="done" data-job-end={end!} onPointerDown={stop} style={card}>
      <div style={{ fontSize: 21, fontWeight: 900 }}>{w.title}</div>
      <div style={{ fontSize: 14.5, lineHeight: 1.4, marginTop: 4, color: "#cbd5e1" }}>{w.line}</div>
      {end !== "borrowed" && <div style={{ fontSize: 13, fontWeight: 900, marginTop: 6, color: end === "starts" ? "#86efac" : "#fdba74" }}>{clockOf(job.took)} of {clockOf(job.allowed)}</div>}
      <button data-job-ok onClick={() => setShut(true)} style={{ ...btn(true), width: "100%", marginTop: 12 }}>OK</button>
    </div>
  ); }
  const left = leftOf(job, t), late = left <= 0;
  return (
    <div data-job={stage} style={{ position: "absolute", top: 82, left: 12, display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6, pointerEvents: "none" }}>
      <span style={{ padding: "7px 12px", borderRadius: 14, background: late ? "#991b1b" : left < 15 ? "#c2410c" : "rgba(8,10,16,.78)", color: "#fff", fontWeight: 900 }}>
        <span data-job-clock style={{ fontSize: 22, fontVariantNumeric: "tabular-nums" }}>{late ? `+${clockOf(-left)}` : clockOf(left)}</span>
        <span style={{ display: "block", fontSize: 12 }}>{stage === "fetch" ? W.fetch : W.back}</span>
      </span>
      <button data-job-drop onPointerDown={stop} onClick={() => { c.boots("gone"); c.dest(null); setJob(dropJob(job)); }} style={{ pointerEvents: "auto", padding: "8px 11px", borderRadius: 999, border: "none", background: "rgba(8,10,16,.5)", color: "#f8fafc", fontSize: 11, fontWeight: 900, cursor: "pointer" }}>Give up ›</button>
    </div>
  );
}
