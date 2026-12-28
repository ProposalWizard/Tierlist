/**
 * THE TOTAL SCORE IN A SECOND LEG (walkthrough card M55, Harry, Dec 2026).
 * One place that knows the first leg's score, whichever competition the tie
 * is in: the League Cup semi-final, Europe, the play-offs, an international.
 */
import type { CareerState, Fixture } from "./types";
import { currentTie, currentLeg } from "./euro";

/** Your goals and theirs in the first leg. */
export interface FirstLeg { us: number; them: number }

/** The first leg behind this match, or null when it is not a second leg. */
export function firstLegOf(career: CareerState | null | undefined, f: Fixture | null | undefined): FirstLeg | null {
  if (!career || !f) return null;
  if (f.intlKo?.firstLeg) return f.intlKo.firstLeg;
  const you = career.player.club;
  if (f.kind === "cup" && f.leg === 2) {
    const st = career.cupState?.find((c) => c.competition === f.competition && !c.winner);
    const tie = st?.rounds[st.rounds.length - 1]?.ties.find((t) => t.home === you || t.away === you);
    const l = tie?.legs?.[0];
    return tie && l ? (tie.home === you ? { us: l.hs, them: l.as } : { us: l.as, them: l.hs }) : null;
  }
  const euro = career.euroState;
  if (f.kind === "europe" && euro && euro.competition === f.competition) {
    const tie = currentTie(euro);
    if (!tie || tie.legs.length < 2 || currentLeg(euro) !== 1) return null;
    const l = tie.legs[0];
    return l.us !== undefined && l.them !== undefined ? { us: l.us, them: l.them } : null;
  }
  if (f.kind === "playoff" && /second leg/i.test(f.round ?? "")) {
    const tie = career.playOffState?.semis.find((t) => t.home === you || t.away === you);
    const l = tie?.legs[0];
    return tie && l ? (tie.home === you ? { us: l.hs, them: l.as } : { us: l.as, them: l.hs }) : null;
  }
  return null;
}

/** "LEVEL 2-2 ON AGGREGATE" / "ARSENAL LEAD 3-2 ON AGGREGATE", from the first leg and tonight's score. */
export function aggregateWords(first: FirstLeg, us: number, them: number, usName: string, themName: string): string {
  const a = first.us + us, b = first.them + them;
  if (a === b) return `Level ${a}-${b} on aggregate`;
  return a > b ? `${usName} lead ${a}-${b} on aggregate` : `${themName} lead ${b}-${a} on aggregate`;
}

/** The first leg's score in the order of tonight's scoreboard (home side first). */
export function firstLegScore(first: FirstLeg, youAreHome: boolean): string {
  return youAreHome ? `${first.us}-${first.them}` : `${first.them}-${first.us}`;
}
