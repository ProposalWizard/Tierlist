"use client";
import { useEffect, useState } from "react";
import type { CareerState, Fixture } from "@/lib/star/types";
import { clearLeftMatch, leftMatchOf, type MatchMark } from "@/lib/star/matchMark";
import { matchLeft } from "@/lib/star/myCareers/messages";
import { menuClubName } from "@/lib/star/menu/mainMenu";
import { lazyScreen } from "@/lib/star/lazyScreen";

const YouArt = lazyScreen(() => import("./careers/pictures").then((m) => ({ default: m.YouArt })));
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
  return <SaveMessage art={<YouArt career={career} />} m={matchLeft(left.minute, menuClubName(left.opponent))} onMain={() => { shut(); onKickOff(); }} onQuiet={shut} />;
}
