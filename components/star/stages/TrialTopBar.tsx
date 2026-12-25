"use client";
import { STAGE_LABEL, type TrialProgress, type TrialStage } from "@/lib/star/trial";

/**
 * The row above every trial drill: Main menu, a bar per drill, Settings.
 *
 * Main menu opens the game's own menu, not the website (cards G1 and K10):
 * finished drills are already saved, and Continue comes back to this drill.
 */
export default function TrialTopBar({ trial, stages, stage, onMainMenu, onSettings }: {
  trial: TrialProgress;
  stages: TrialStage[];
  stage: TrialStage | null;
  onMainMenu: () => void;
  onSettings: () => void;
}) {
  const done = stages.filter(s => trial.results[s]).length;
  return (
    <div className="mb-1 flex items-center gap-2 px-3 pt-1.5">
      <button
        type="button"
        onClick={onMainMenu}
        className="min-h-[44px] shrink-0 rounded-full bg-black/35 px-3 text-[11px] font-black uppercase tracking-wide text-white hover:bg-black/50"
      >
        ‹ Main menu
      </button>
      <div className="flex flex-1 items-center gap-1" role="img" aria-label={stage ? `Drill ${done + 1} of ${stages.length}: ${STAGE_LABEL[stage]}` : "All drills done"}>
        {stages.map(s => (
          <div
            key={s}
            className={`h-1.5 flex-1 rounded-full ${trial.results[s] ? "bg-emerald-500" : s === stage ? "bg-white" : "bg-white/20"}`}
          />
        ))}
      </div>
      <span className="shrink-0 text-[10px] font-black uppercase tabular-nums tracking-widest text-white/70">
        {stage ? `${done + 1}/${stages.length}` : "Done"}
      </span>
      <button
        type="button"
        onClick={onSettings}
        aria-label="Settings"
        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      </button>
    </div>
  );
}
