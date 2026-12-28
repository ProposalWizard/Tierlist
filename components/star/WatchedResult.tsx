"use client";

/**
 * YOU WATCHED FROM THE STANDS: the score (card K19, 25 Dec 2026). Watching
 * used to drop you on Home with nothing said. Now one short card, then the
 * same screens a played match goes on to (page.tsx `continueAfterMatch`: the
 * cup results, the draw, a contract offer) and Home.
 *
 * `children` sits under the score, for more about the match: scorers, why you
 * were out, the way back (card L3).
 */
import type React from "react";
import type { CareerState, Fixture } from "@/lib/star/types";
import { shortClub } from "@/lib/star/media/grammar";
import ClubBadge from "./ClubBadge";
import { ClubCard, PressButton, RiseIn, clubTheme } from "./ui";
import { Kicker, Screen } from "./ui/Screen";

export interface WatchedMatch {
  fixture: Fixture; myTeam: string; competition: string;
  /** You were away with your country, not in the stands. */
  away?: boolean;
}

const glowFor = (club: string, career: CareerState) => clubTheme(club, career).glow;

export default function WatchedResult({ career, match, onContinue, children }: {
  career: CareerState; match: WatchedMatch; onContinue: () => void; children?: React.ReactNode;
}) {
  const { fixture: f, myTeam } = match;
  const home = f.home ? myTeam : f.opponent, away = f.home ? f.opponent : myTeam;
  const hs = f.homeScore ?? 0, as = f.awayScore ?? 0;
  const us = f.home ? hs : as, them = f.home ? as : hs;
  const [word, tone] = us > them ? ["Win", "#6ee7b7"] : us < them ? ["Defeat", "#fca5a5"] : ["Draw", "#fde68a"];
  // Through, out, or a first leg: said by the tie itself, so penalties read right.
  const tie = f.kind && f.kind !== "league" ? career.knockoutMessage : null;
  const side = (club: string) => (
    <div className="flex min-w-0 flex-col items-center gap-2">
      <ClubBadge club={club} size={56} />
      <span className="text-center text-[14px] font-black leading-tight text-white">{shortClub(club)}</span>
    </div>
  );
  return (
    <Screen glow={glowFor(myTeam, career)} center className="max-w-sm px-4 py-5">
      <div data-watched-result className="space-y-3">
        <RiseIn index={0}>
          <div className="text-center">
            <Kicker>{match.away ? "Full time · While you were away" : "Full time · You watched"}</Kicker>
            <div className="mt-2 text-[12px] font-bold text-white/85">{match.competition}</div>
          </div>
        </RiseIn>
        <RiseIn index={1}>
          <ClubCard duel={[glowFor(home, career), glowFor(away, career)]} className="p-4">
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
              {side(home)}
              <div className="text-center">
                <div className="text-[42px] font-black leading-none tabular-nums text-white" data-watched-score>{hs}-{as}</div>
                <div className="mt-1.5 text-[12px] font-black uppercase tracking-[0.18em]" style={{ color: tone }}>{word}</div>
              </div>
              {side(away)}
            </div>
            {tie && <div className="mt-3 border-t border-white/10 pt-2.5 text-center text-[13px] font-bold text-white" data-watched-tie>{tie}</div>}
          </ClubCard>
        </RiseIn>
        {children}
        <RiseIn index={2}>
          <PressButton variant="primary" size="lg" pulse onClick={onContinue} className="w-full">Continue</PressButton>
        </RiseIn>
      </div>
    </Screen>
  );
}
