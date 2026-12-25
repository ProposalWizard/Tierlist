import type { CareerState } from "./types";
import type { Role } from "./formations";
import { FREE_AGENTS_CLUB } from "./leagueSquads";

/**
 * WHAT DEADLINE DAY LEADS WITH (Everything Left N3, Harry's session, 25 Dec 2026).
 *
 * The round-up used to open on a wall of every club in the division with your own picked, and in 9 windows of 10
 * your club had done nothing: twenty buttons over "No incomings. No outgoings." The news was there, one tap per club
 * away. Now the screen opens on what a reader wants first: your club's business, then the three biggest deals in your
 * division. Every club, quiet ones too, is still one tap further on (components/star/DeadlineDayRoundup.tsx).
 */
export interface HeadlineDeal {
  player: string; from: string; to: string; overall: number; position: Role; fee: number;
  /** A loan, not a sale: `back` is the season he comes home for. */
  loan: boolean; back?: number;
}
export interface DeadlineHeadlines {
  /** Your club's own deals: signings first, then the biggest fee. */
  yours: HeadlineDeal[];
  /** The biggest deals between the others (yours are above already), dearest first. */
  top: HeadlineDeal[];
  /** Every deal with a club of your division in it, and what they cost together. */
  deals: number; spend: number;
}

export function deadlineHeadlines(career: CareerState, most = 3): DeadlineHeadlines {
  const you = career.player.club, here = new Set(career.league.map(t => t.name));
  const all: HeadlineDeal[] = [
    ...(career.leagueTransferNews ?? []).map(m => ({ player: m.player, from: m.from, to: m.to, overall: m.overall, position: m.position, fee: m.fee, loan: false })),
    ...(career.leagueLoanNews ?? []).map(l => ({ player: l.player, from: l.parentClub, to: l.loanClub, overall: l.overall, position: l.position, fee: 0, loan: true, back: l.returnSeason })),
  ].filter(d => here.has(d.from) || here.has(d.to));
  const dearest = (a: HeadlineDeal, b: HeadlineDeal) => b.fee - a.fee || Number(a.loan) - Number(b.loan) || b.overall - a.overall;
  const mine = (d: HeadlineDeal) => d.from === you || d.to === you;
  return {
    yours: all.filter(mine).sort((a, b) => Number(b.to === you) - Number(a.to === you) || dearest(a, b)),
    // A man going to or from nobody (the free-agents pool) is no headline.
    top: all.filter(d => !mine(d) && d.from !== FREE_AGENTS_CLUB && d.to !== FREE_AGENTS_CLUB).sort(dearest).slice(0, most),
    deals: all.length,
    spend: Math.round(all.reduce((s, d) => s + d.fee, 0)),
  };
}
