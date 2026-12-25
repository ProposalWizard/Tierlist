/**
 * THE GARDEN IS A GIFT (card K7): your agent's words when season 1 is over,
 * shown on Home in the story's own sheet (StoryBeatPop). It is for every
 * career with an App Store, on the story order or an older one, so it is not
 * one of story.ts's beats. The rule and the giving are in unlocks.ts.
 */
import type { CareerState } from "./types";
import type { BeatText } from "./story";

export function gardenGiftText(c: Pick<CareerState, "season">): BeatText {
  const first = c.season === 2;
  return {
    who: "Your agent", icon: "🌳",
    title: first ? "Season 1 complete" : "A garden of your own",
    line: `${first ? "What a first season. " : ""}I've found you a place with a garden. It's yours, no charge.`,
    button: "See your garden",
  };
}
