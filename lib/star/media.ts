import type { CareerState, Fixture, MatchStats } from "./types";

/**
 * THE PRESS
 *
 * The dilemma system fires on a timer and asks about your life. Nothing in the
 * game ever asked you about the match you had just played.
 *
 * A press question is a dilemma with a cause. It only exists because of
 * something that actually happened — a hat-trick, a derby, a thrashing, going
 * out of a cup — and what you say moves the three relationships that decide your
 * career. It is the cheapest possible way to make a result mean something beyond
 * the table, and the only place in the career where the player gets to have a
 * personality.
 *
 * Every question offers the same three shapes, which is what makes it a decision
 * rather than a quiz: back yourself (fans up, dressing room down), back the team
 * (dressing room up, fans down), or say nothing much (nobody moves far).
 */

export interface PressOption {
  label: string;
  boss: number;
  team: number;
  fans: number;
  happiness?: number;
  /** What the papers make of it. */
  outcome: string;
}

export interface PressQuestion {
  id: string;
  headline: string;
  question: string;
  options: PressOption[];
}

/** Back yourself / back the lads / give them nothing. Reused, weighted per story. */
function standard(
  id: string,
  headline: string,
  question: string,
  scale: number,
  bold: string,
  teamFirst: string,
  guarded: string,
): PressQuestion {
  const s = (n: number) => Math.round(n * scale);
  return {
    id,
    headline,
    question,
    options: [
      {
        label: bold,
        boss: s(-2), team: s(-4), fans: s(9), happiness: 2,
        outcome: "That's the back page. Somebody's stuck it up in the dressing room.",
      },
      {
        label: teamFirst,
        boss: s(4), team: s(8), fans: s(2),
        outcome: "Nobody says thanks. Somebody's made you a tea.",
      },
      {
        label: guarded,
        boss: s(2), team: s(1), fans: s(-2),
        outcome: "They all write it down. Then they all cross it out.",
      },
    ],
  };
}

/**
 * What the press want to talk about, if anything.
 *
 * Ordered by what would actually lead the bulletin: a derby beats a hat-trick
 * beats a thrashing. Most matches produce nothing at all, because a press
 * conference after every league fixture would be a chore rather than a moment.
 */
export function pressQuestionFor(
  career: CareerState,
  fixture: Fixture,
  stats: MatchStats,
  derby: boolean,
  rng: () => number,
): PressQuestion | null {
  const won = stats.homeScore > stats.awayScore;
  const lost = stats.homeScore < stats.awayScore;
  const margin = Math.abs(stats.homeScore - stats.awayScore);
  const knockout = !!fixture.kind && fixture.kind !== "league";

  if (derby) {
    return won
      ? standard("derby-win", "DERBY DAY", `You've beaten ${fixture.opponent}. How does it feel? No, how does it really feel?`, 1.4,
        "“They've gone very quiet, haven't they?”",
        "“Ask the lads. I was blowing after ten minutes.”",
        "“It's a win. Can I have my bag?”")
      : standard("derby-loss", "DERBY DAY", `No win against ${fixture.opponent}. I've got to ask. What went wrong?`, 1.3,
        "“I was all right. Ask the others.”",
        "“All of us. Me first.”",
        "“Dunno. We'll watch it back.”");
  }

  if (stats.goals >= 3) {
    return standard("hat-trick", "MATCHBALL", "All those goals. Which one are you ringing your mum about?", 1.2,
      "“All of them. Did you see them?”",
      "“The passes did it. I was just there.”",
      "“They went in, didn't they.”");
  }

  // A cheeky kick that didn't come off (see penaltyRunup.ts's cheekyStrike) —
  // the papers want to know if it was arrogance. It also costs a little
  // reputation (reputation.ts, `cheekyMiss`) whatever you say here.
  const cheeky = stats.cheekyMisses?.[0];
  if (cheeky) {
    const chip = cheeky.kind === "chip";
    return standard("cheeky-miss", chip ? "THE CHIP" : "SPOT OF BOTHER",
      chip
        ? "You tried to chip him and it's not come off. Was that arrogant? A bit arrogant?"
        : "Straight down the middle, and you've missed. What happened there?", 1.1,
      "“I'll do it again next week.”",
      "“That's on me. I've said sorry to them.”",
      chip ? "“Some go in, some don't. Is that it?”" : "“People miss penalties. Is that it?”");
  }

  if (knockout && lost) {
    return standard("cup-out", "OUT", `So that's you out of the ${fixture.competition}. Where does that leave you?`, 1.25,
      "“We weren't good enough. Put that in.”",
      "“Nobody stopped running. Nobody.”",
      "“It's a long season. What else can I say?”");
  }

  if (lost && margin >= 3) {
    return standard("thrashing", "TAKEN APART", `Beaten by ${margin}. What do you say to the people who paid for that?`, 1.3,
      "“I'd want my money back.”",
      "“They were good. We'll be all right.”",
      "“I'm not naming anybody.”");
  }

  if (won && margin >= 3) {
    return standard("rout", "RUTHLESS", `You've won by ${margin}. Is that a statement? Would you call it a statement?`, 1.0,
      "“Who's stopping us? Go on, who?”",
      "“One game. We've won nothing.”",
      "“It was all right, yeah.”");
  }

  // Anything else: occasionally, and only when there is something to say.
  if (stats.rating >= 8.4 && rng() < 0.3) {
    return standard("standout", "MAN OF THE MATCH", "You looked the best player out there. Would you say that? Would you say it yourself?", 0.9,
      "“I've been saying it for weeks.”",
      "“Give it the keeper. He never gets it.”",
      "“I don't do the marks. You do.”");
  }

  return null;
}
