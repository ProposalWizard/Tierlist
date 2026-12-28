"use client";
import type { ReactNode } from "react";
import type { BarWords } from "@/lib/star/saveBarWords";

/**
 * THE SAVE BAR (card D5, 24 Dec 2026): one look for every save message. A
 * round icon, a short headline, one plain line, and one or two buttons.
 * Placed by SaveBars.tsx, never on its own.
 */
export interface BarButton { label: string; onClick: () => void; main?: boolean; testid?: string }

const TONE = {
  amber: { edge: "rgba(251,191,36,.75)", glow: "rgba(251,191,36,.18)", fill: "linear-gradient(180deg, #fcd34d, #fbbf24 60%, #f59e0b)", ink: "#1c1204" },
  red: { edge: "rgba(248,113,113,.8)", glow: "rgba(248,113,113,.18)", fill: "linear-gradient(180deg, #fca5a5, #f87171 60%, #ef4444)", ink: "#2a0505" },
} as const;

export default function SaveBar({ words, buttons, testid, alert = false, children }: {
  words: BarWords;
  buttons: BarButton[];
  testid: string;
  alert?: boolean;
  children?: ReactNode;
}) {
  const t = TONE[words.tone];
  return (
    <div
      role={alert ? "alert" : "status"}
      aria-live={alert ? "assertive" : "polite"}
      data-testid={testid}
      data-tone={words.tone}
      className="pointer-events-auto w-full rounded-2xl p-3 text-white"
      style={{ background: "linear-gradient(180deg, #14203a, #0a1122)", boxShadow: `inset 0 0 0 1.5px ${t.edge}, 0 14px 30px -12px rgba(0,0,0,.9)` }}
    >
      <div className="flex items-start gap-2.5">
        <div aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[17px]" style={{ background: t.glow, boxShadow: `inset 0 0 0 1px ${t.edge}` }}>{words.icon}</div>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-black leading-snug">{words.title}</div>
          <div className="mt-0.5 text-[13px] font-bold leading-snug text-white">{words.line}</div>
          {children}
        </div>
      </div>
      <div className="mt-2.5 grid gap-2" style={{ gridTemplateColumns: `repeat(${buttons.length}, minmax(0, 1fr))` }}>
        {buttons.map((b) => (
          <button
            key={b.label}
            data-testid={b.testid}
            onClick={b.onClick}
            className="kib-press min-h-[44px] rounded-xl px-2 text-[13.5px] font-black"
            style={b.main
              ? { background: t.fill, color: t.ink, boxShadow: "inset 0 1px 0 rgba(255,255,255,.5)" }
              : { background: "rgba(255,255,255,.1)", color: "#fff", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.2)" }}
          >
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );
}
