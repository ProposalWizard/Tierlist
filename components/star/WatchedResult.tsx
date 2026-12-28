"use client";

/**
 * YOU WATCHED FROM THE STANDS: the score (card K19, 25 Dec 2026). Watching
 * used to drop you on Home with nothing said. Now one short card, then the
 * same screens a played match goes on to (page.tsx `continueAfterMatch`: the
 * cup results, the draw, a contract offer) and Home.
 *
 * Under the score, card L3: who scored, why you were out and the way back
 * (lib/star/missedMatch.ts).
 */
import type { CareerState, Fixture } from "@/lib/star/types";
import type { MissedGoals, WhyOut } from "@/lib/star/missedMatch";
import { shortClub, surname } from "@/lib/star/media/grammar";
import ClubBadge from "./ClubBadge";
import { ClubCard, PressButton, RiseIn, clubTheme } from "./ui";
import { Kicker, Screen } from "./ui/Screen";

export interface WatchedMatch {
  fixture: Fixture; myTeam: string; competition: string;
  /** You were away with your country, not in the stands. */
  away?: boolean;
  goals?: MissedGoals;
  /** Read before the match was counted (whyOut). */
  why?: WhyOut | null;
}

const glowFor = (club: string, career: CareerState) => clubTheme(club, career).glow;

export default function WatchedResult({ career, match, onContinue }: {
  career: CareerState; match: WatchedMatch; onContinue: () => void;
}) {
  const { fixture: f, myTeam } = match;
  const home = f.home ? myTeam : f.opponent, away = f.home ? f.opponent : myTeam;
  const hs = f.homeScore ?? 0, as = f.awayScore ?? 0;
  const us = f.home ? hs : as, them = f.home ? as : hs;
  const [word, tone] = us > them ? ["Win", "#6ee7b7"] : us < them ? ["Defeat", "#fca5a5"] : ["Draw", "#fde68a"];
  // Through, out, or a first leg: said by the tie itself, so penalties read right.
  const tie = f.kind && f.kind !== "league" ? career.knockoutMessage : null;
  const ours = (match.goals?.goalEvents ?? []).map((g) => ({ minute: g.minute, name: g.scorer }));
  const theirs = (match.goals?.oppGoalEvents ?? []).map((g) => ({ minute: g.minute, name: g.scorer }));
  const [homeGoals, awayGoals] = f.home ? [ours, theirs] : [theirs, ours];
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
            {homeGoals.length + awayGoals.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-4 border-t border-white/10 pt-2.5" data-watched-scorers>
                <Scorers goals={homeGoals} right={false} />
                <Scorers goals={awayGoals} right />
              </div>
            )}
            {tie && <div className="mt-3 border-t border-white/10 pt-2.5 text-center text-[13px] font-bold text-white" data-watched-tie>{tie}</div>}
          </ClubCard>
        </RiseIn>
        {match.why && (
          <RiseIn index={2}>
            <div data-watched-why className="space-y-2 rounded-2xl bg-black/55 p-4 text-[14px] font-bold leading-snug text-white" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,.2)" }}>
              <p><span className="font-black text-amber-300">Why you were out: </span>{match.why.why}</p>
              {match.why.back && <p><span className="font-black text-amber-300">Way back: </span>{match.why.back}</p>}
            </div>
          </RiseIn>
        )}
        <RiseIn index={3}>
          <PressButton variant="primary" size="lg" pulse onClick={onContinue} className="w-full">Continue</PressButton>
        </RiseIn>
      </div>
    </Screen>
  );
}

/** One side's goals: a man once, with all his minutes. */
function Scorers({ goals, right }: { goals: { minute: number; name: string }[]; right: boolean }) {
  const men = new Map<string, number[]>();
  for (const g of goals) men.set(g.name, [...(men.get(g.name) ?? []), g.minute]);
  return (
    <ul className={`min-w-0 space-y-0.5 text-[13px] font-bold leading-snug text-white ${right ? "text-right" : ""}`}>
      {Array.from(men).map(([name, at]) => (
        <li key={name}>{surname(name)} <span className="tabular-nums text-white/75">{at.map((m) => `${m}'`).join(", ")}</span></li>
      ))}
    </ul>
  );
}
