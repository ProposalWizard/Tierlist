"use client";
import { useEffect, useState } from "react";
import type { CareerState, Fixture } from "@/lib/star/types";
import { clearLeftMatch, leftMatchOf, leftWords, type MatchMark } from "@/lib/star/matchMark";
import { shortClub } from "@/lib/star/media/grammar";
import { PressButton } from "./ui";
import { MY_CAREERS_LOOK } from "@/lib/star/myCareers/look";
import { matchLeft } from "@/lib/star/myCareers/messages";
import { menuClubName } from "@/lib/star/menu/mainMenu";
import { lazyScreen } from "@/lib/star/lazyScreen";

const SaveMessage = lazyScreen(() => import("./careers/SaveMessage"));

/**
 * "MATCH NOT FINISHED" (card D10, 24 Dec 2026). The page was refreshed or
 * closed during a match: the game opens on Home and says what happened,
 * once, instead of the match just being gone. Kick off again goes to the
 * same match the Play button does; Go to Home shuts it. The note it reads is
 * lib/star/matchMark.ts, which is never part of the save.
 */
export default function MatchNotFinished({ scope, career, next, onKickOff, show = true, onWaiting }: {
  scope: string;
  career: CareerState;
  next: Fixture | null;
  onKickOff: () => void;
  /** Its turn in Home's one queue (lib/star/homeQueue.ts, where it comes first). */
  show?: boolean;
  /** Tells the queue whether there is one to show. */
  onWaiting?: (waiting: boolean) => void;
}) {
  const [left, setLeft] = useState<MatchMark | null>(null);
  // Read when Home comes up for this save; not again while it is open.
  useEffect(() => { const m = leftMatchOf(scope, career, next); setLeft(m); onWaiting?.(!!m); }, [scope]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!left || !show) return null;
  const shut = () => { clearLeftMatch(scope); setLeft(null); onWaiting?.(false); };
  if (MY_CAREERS_LOOK) return <SaveMessage m={matchLeft(left.minute, menuClubName(left.opponent))} onMain={() => { shut(); onKickOff(); }} onQuiet={shut} />;
  const us = shortClub(left.us), them = shortClub(left.opponent);
  return (
    <div role="dialog" aria-modal="true" aria-label="Match not finished" data-match-not-finished className="fixed inset-0 z-[90] grid place-items-center bg-black/60 px-5">
      <div className="w-full max-w-sm rounded-2xl p-5 text-center text-white" style={{ background: "linear-gradient(180deg, #17223c, #0a1122)", boxShadow: "inset 0 1px 0 rgba(255,255,255,.12), inset 0 0 0 1px rgba(148,163,184,.4), 0 24px 60px -20px #000" }}>
        <div className="text-[12px] font-black uppercase tracking-[0.16em] text-emerald-300">
          {left.home ? us : them} <span className="lowercase">v</span> {left.home ? them : us}
        </div>
        <h2 className="mt-2 text-[24px] font-black leading-tight">Match not finished</h2>
        <p className="mx-auto mt-2 max-w-[300px] text-[15px] font-bold leading-snug text-white">
          {leftWords(left.minute)} It starts again from kick-off. Everything else is saved.
        </p>
        <PressButton data-match-kick-off-again variant="primary" size="none" onClick={() => { shut(); onKickOff(); }} className="mt-4 min-h-[48px] w-full rounded-xl text-[16px] font-black">
          Kick off again
        </PressButton>
        <PressButton data-match-go-home variant="secondary" size="none" onClick={shut} className="mt-2.5 min-h-[48px] w-full rounded-xl text-[16px] font-black">
          Go to Home
        </PressButton>
      </div>
    </div>
  );
}
