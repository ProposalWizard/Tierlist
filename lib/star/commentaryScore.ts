/**
 * COMMENTARY THAT KNOWS THE SCORE (card M14, Dec 2026).
 *
 * Every line here is only read out when it is true: the bank is picked by how
 * the side it is about stands right now, and by whether it is late on. One
 * bank serves both sides, because `{club}` is filled in with whoever the line
 * is about (CanvasMatch attributeClub). The voice is docs/life/HOW_PEOPLE_TALK.md.
 */

export type ScoreState = "nil" | "level" | "up1" | "up2" | "down1" | "down2";

/** Late enough for a line about the clock. */
export const LATE_LINES_FROM = 78;
/** Before this a goalless game is just a game that has started. */
export const NIL_LINES_FROM = 20;
/** Of the lines that could know the score, how many do. */
export const SCORE_LINE_SHARE = 0.34;

export const SCORE_QUIET: Record<ScoreState, string[]> = {
  nil: [
    "Still nil-nil. {club} throw. You can hear people unwrapping things.",
    "Nil-nil. {club} have it, for what that's worth.",
    "{club} on the ball. No goals yet. Not many signs of one.",
    "Nil-nil, and {club} are in no hurry. Somebody should be.",
  ],
  level: [
    "All square. {club} look like they'd take that.",
    "All level. {club} have got it.",
    "{club} want the next one. You can tell.",
    "Level again if you've just sat down. {club} have the ball.",
  ],
  up1: [
    "{club} are one up, and they're walking everywhere.",
    "It's only the one. {club} know it's only the one.",
    "{club} keep it. They're winning. Why wouldn't they?",
    "{club} lead by a goal. Nobody on that bench is sitting down.",
  ],
  up2: [
    "{club} are passing it about for fun now.",
    "They're doing olés. {club} fans. Olés, already.",
    "This is comfy for {club}. Very comfy.",
    "{club} could do this in slippers.",
  ],
  down1: [
    "{club} need one. They're going sideways.",
    "One down, {club}. Come on, somebody.",
    "{club} are a goal down, and they're rushing it.",
    "{club} want it back quickly. The ball boy's having a think.",
  ],
  down2: [
    "{club} heads are down. All of them.",
    "{club} have the ball. They haven't got much else.",
    "Somebody's shouting at {club}. It's one of {club}.",
    "{club} go long. It's got to that.",
  ],
};

export const SCORE_QUIET_LATE: Record<ScoreState, string[]> = {
  nil: [
    "Late on, still no goals. {club} have it. Careful...",
    "This has got nil-nil all over it. {club} throw.",
  ],
  level: [
    "Next one wins it. {club} come forward...",
    "{club} are looking at the clock. Everybody is.",
  ],
  up1: [
    "{club} take it to the corner flag. Somebody boos.",
    "{club} throw. He's taking a while over it. Quite a while.",
    "The {club} bench are pointing at their watches. All of them.",
  ],
  up2: [
    "There's people off to the car park. Not {club} people.",
    "{club} are seeing this out. Easily.",
  ],
  down1: [
    "{club} have got everybody up. Everybody.",
    "Not long left. {club} need something. Anything.",
    "{club} launch it. And again. And again.",
  ],
  down2: [
    "There's people leaving. {club} people.",
    "{club} are only playing for the shower now.",
  ],
};

export const SCORE_MISS: Record<ScoreState, string[]> = {
  nil: [
    "{club}, that's the one! No. Over. Still nil-nil.",
    "That was the first goal, that. {club} have put it wide.",
    "Oh, {club}. Sitter. Still nil-nil.",
  ],
  level: [
    "Past the post! {club} were nearly in front there.",
    "{club} had the lead. They had it... saved!",
    "Still level! {club} can't believe he's kept that out.",
  ],
  up1: [
    "That would've been two clear. {club}... wide.",
    "{club} could've finished it there. The keeper's got it.",
    "Bit of breathing space for {club}... no. Over.",
  ],
  up2: [
    "{club} are getting greedy. Over the bar.",
    "Greedy, that. {club} from forty yards. Into the stand.",
    "{club} again! No. He's got to it. Leave him alone.",
  ],
  down1: [
    "That's the equaliser! It's... no. Saved. Oh, {club}.",
    "{club} head it down... wide! That was it. That was the goal back.",
    "How have {club} not levelled that?",
  ],
  down2: [
    "{club} hit the post. Of course they did.",
    "Something for {club} to cheer... no. Over.",
    "{club} are in... saved. It's one of those days.",
  ],
};

export const SCORE_MISS_LATE: Record<ScoreState, string[]> = {
  nil: ["One goal does it! {club}... over! Heads in hands, everybody."],
  level: [
    "That would've won it! {club}... wide!",
    "{club}, this late... saved! He's saved it!",
  ],
  up1: ["That's the game if it goes in. {club}... wide."],
  up2: ["{club} go for another. Bit much. Over."],
  down1: [
    "{club} had it! They had it! Cleared off the line!",
    "Everybody's up for {club}... headed over! Oh no.",
  ],
  down2: ["{club} nearly get one back. Nearly. Too late, mind."],
};

export function scoreState(own: number, other: number): ScoreState {
  const d = own - other;
  if (d === 0) return own === 0 ? "nil" : "level";
  return d === 1 ? "up1" : d > 1 ? "up2" : d === -1 ? "down1" : "down2";
}

/** The lines that are true now, for the side the line is about. Empty: none. */
export function scoreLines(what: "quiet" | "miss", own: number, other: number, minute: number): string[] {
  const s = scoreState(own, other);
  if (s === "nil" && minute < NIL_LINES_FROM) return [];
  const late = minute >= LATE_LINES_FROM;
  const [base, end] = what === "quiet" ? [SCORE_QUIET, SCORE_QUIET_LATE] : [SCORE_MISS, SCORE_MISS_LATE];
  return late ? [...end[s], ...base[s]] : base[s];
}

export const ALL_SCORE_LINES: string[] = [SCORE_QUIET, SCORE_QUIET_LATE, SCORE_MISS, SCORE_MISS_LATE].flatMap((b) => Object.values(b).flat());
export const SCORE_MISS_LINES: string[] = [SCORE_MISS, SCORE_MISS_LATE].flatMap((b) => Object.values(b).flat());
