/**
 * WHICH MUSIC A SCREEN OF THE CAREER HAS (card B6; Harry picked "Under the lights", 28 Dec 2026).
 *
 * The page (app/star-dev/page.tsx) tells this where the player is; this answers with the scene for lib/star/gameMusic.ts.
 * The match, the Golden Ball night, the season awards, the signature and the drive say their own on top while they run.
 * Pure: tests/star/gameMusic.mts.
 */
import type { CareerState, Fixture } from "./types";
import type { MusicScene } from "./gameMusic";
import { leagueNameFor, divisionOf } from "./calendar";

type Fix = Pick<Fixture, "round" | "competition" | "kind" | "home">;

/** A cup final or a play-off final. Not a semi-final, and not the season's first game (the Community Shield and the Super
 *  Cup are one match, called "Final" too). */
export const isFinal = (f: Pick<Fixture, "round" | "competition"> | null | undefined): boolean =>
  (f?.round === "Final" || f?.round === "Play-Off Final") && !/Shield|Super Cup/.test(f.competition ?? "");

/** Did the match just played put a trophy in your cabinet? */
export const cupWon = (career: CareerState, f: Fix | null): boolean =>
  !!f?.competition && f.kind !== "league" && (career.trophies ?? []).some((t) => t.season === career.season && t.competition === f.competition);

/** Is this season's league title yours (it is given out at the season awards)? */
export const titleWon = (career: CareerState): boolean =>
  (career.trophies ?? []).some((t) => t.season === (career.lastSeasonAwardStats?.season ?? career.season) && t.competition === leagueNameFor(divisionOf(career)));

export interface Where {
  signedIn: boolean;
  /** The main menu (or a screen opened from it) is up. */
  titleOpen: boolean;
  career: CareerState | null;
  phase: string;
  /** The match just played and its score, or null. */
  played: Fix | null;
  score: { home: number; away: number } | null;
  /** The next match. */
  next: Pick<Fixture, "round" | "competition"> | null | undefined;
}

export function careerScene({ signedIn, titleOpen, career, phase, played, score, next }: Where): MusicScene {
  if (!signedIn) return { kind: "none" };
  // the main menu and making your player: the main theme, whatever screen the career will open on
  if (titleOpen || !career || phase === "profile-setup") return { kind: "title" };
  switch (phase) {
    case "match": case "ballon-dor": return { kind: "none" };
    case "pre-match": return { kind: "matchday", final: isFinal(next) };
    case "trial-reward": case "transfer-signing": return { kind: "signing", signed: false };
    case "season-awards": return { kind: "awards", won: titleWon(career) ? true : null };
    case "relegation-move": return { kind: "relegation" };
    case "retirement": case "farewell-result": case "legacy": return { kind: "retirement" };
    case "ladder":
      if (career.ladderNews?.yourMove) return { kind: career.ladderNews.yourMove === "promoted" ? "promotion" : "relegation" };
      break;
    case "playoff-roundup":
      if (career.playOffState?.promoted === career.player.club) return { kind: "promotion" };
      break;
    case "post-match": case "media":
      if (!played || !score) break;
      if (played.kind === "playoff" && career.playOffState?.promoted === career.player.club) return { kind: "promotion" };
      if (cupWon(career, played)) return { kind: "trophy" };
      return played.home !== false ? { kind: "full-time", us: score.home, them: score.away } : { kind: "full-time", us: score.away, them: score.home };
  }
  // the farewell match has its own sound until its last whistle
  if (phase.startsWith("farewell-")) return { kind: "none" };
  if (phase === "training" || phase === "skills" || phase === "training-3d" || phase === "gym-3d" || phase.startsWith("trial")) return { kind: "practice" };
  if (phase.startsWith("shop-") || phase === "store") return { kind: "shop" };
  if (phase.startsWith("casino-")) return { kind: "casino" };
  if (phase === "garden" || phase === "home-3d") return { kind: "garden" };
  return { kind: "home" };
}
