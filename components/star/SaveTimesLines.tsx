"use client";
import { useEffect, useState } from "react";
import type { CareerState } from "@/lib/star/types";
import { saveTimes, thisDeviceKind, type SaveTimes } from "@/lib/star/storage";
import { timeAgo } from "@/lib/star/saveClash";
import { PACKED_APP } from "@/lib/app/packed";
import { appBackupOn } from "@/lib/app/signInState";

/**
 * WHEN THIS CAREER WAS LAST SAVED (card D2, 24 Dec 2026): "On this phone:
 * saved just now" and "Online: saved 2 min ago", at the top of Saves, so you
 * know it is safe before you pick up another device. The online line turns
 * amber when it is behind. The facts are storage.ts saveTimes.
 */
const AGAIN_MS = 4000;

export default function SaveTimesLines({ accountScope, slot, career, now: fixedNow, read }: {
  accountScope: string;
  slot: number;
  career: CareerState;
  /** Test pages: a fixed clock, and an answer without a save. */
  now?: number;
  read?: () => SaveTimes;
}) {
  const [times, setTimes] = useState<SaveTimes | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => {
    const look = () => {
      const t = fixedNow ?? Date.now();
      setNow(t);
      setTimes(read ? read() : saveTimes(accountScope, slot, career, t));
    };
    look();
    const id = setInterval(look, AGAIN_MS);
    return () => clearInterval(id);
  }, [accountScope, slot, career, fixedNow, read]);
  if (!times) return null;

  const here = thisDeviceKind();
  const o = PACKED_APP && !appBackupOn() ? null : times.online;
  const bad = times.device === null || o?.state === "behind";
  const last = o?.at ? timeAgo(o.at, now) : null;
  return (
    <div
      data-save-times={o?.state ?? "device"}
      className="mt-2 space-y-1 rounded-xl px-3 py-2.5"
      style={bad
        ? { background: "rgba(245,158,11,.16)", boxShadow: "inset 0 0 0 1px rgba(251,191,36,.6)" }
        : { background: "rgba(16,185,129,.14)", boxShadow: "inset 0 0 0 1px rgba(52,211,153,.5)" }}
    >
      <Line ok={times.device !== null}>On this {here}: {times.device === null ? "not saving" : `saved ${timeAgo(times.device, now)}`}</Line>
      {o && (
        <Line ok={o.state !== "behind"} wait={o.state === "sending"}>
          {o.state === "safe" ? `Online: saved${last ? ` ${last}` : ""}`
            : o.state === "sending" ? "Online: sending your latest now"
              : last ? `Online: behind, last saved ${last}` : "Online: not saved yet"}
        </Line>
      )}
      {o?.state === "behind" && (
        <p className="pl-5 text-[11px] font-bold leading-snug text-amber-100">Keep the game open with signal before you play on another device.</p>
      )}
    </div>
  );
}

function Line({ ok, wait, children }: { ok: boolean; wait?: boolean; children: React.ReactNode }) {
  return (
    <div className={`flex items-baseline gap-2 text-[13px] font-black leading-snug ${ok ? "text-white" : "text-amber-200"}`}>
      <span aria-hidden className="w-3 shrink-0 text-center">{!ok ? "!" : wait ? "↑" : "✓"}</span>
      <span className="min-w-0">{children}</span>
    </div>
  );
}
