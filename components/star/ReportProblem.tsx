"use client";
/**
 * "REPORT A PROBLEM" (X37, Harry 30 Dec 2026): one button, on Settings and on the page a crash shows. It opens the card the
 * careers page already has and sends through the way in that exists (lib/star/tellUs.ts), with the save's facts, the last
 * screens and the phone (lib/star/problemReport.ts). No career handed over: the one on screen last.
 */
import { useEffect, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import { noteBroke, nowPlaying, PROBLEM_WORDS, problemNow } from "@/lib/star/problemReport";
import { sendReport, TEAM_EMAIL } from "@/lib/star/tellUs";
import { ProblemCard } from "./careers/parts";
import "./menu/mainMenu.css";
import "./careers/careers.css";

export default function ReportProblem({ career, slot, broke, className = "" }: { career?: CareerState | null; slot?: number; broke?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { if (broke) noteBroke(broke); }, [broke]);
  const send = (words: string) => sendReport(problemNow(words, career ?? nowPlaying().career, slot ?? nowPlaying().slot));
  return (
    <>
      <button type="button" data-report-problem onClick={() => setOpen(true)} className={className || "mt-2 flex min-h-[48px] w-full items-center justify-between rounded-xl bg-white/10 px-4 text-[16px] font-black text-white ring-1 ring-white/20"}>
        Report a problem <span aria-hidden>›</span>
      </button>
      {open && <ProblemCard name="" line="A few words are enough. Your career and phone type go with it." max={PROBLEM_WORDS} email={TEAM_EMAIL} onSend={send} onClose={() => setOpen(false)} />}
    </>
  );
}
