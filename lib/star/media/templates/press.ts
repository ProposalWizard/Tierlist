import type { Template } from "./index";

/**
 * THE PRESS.
 *
 * Two registers that have to be audibly different or the whole voice system is
 * decoration: the broadsheet writes sentences with subordinate clauses and never
 * shouts, the tabloid writes four words and shouts all of them.
 *
 * `tests/star/media.mts` measures this — mean length, caps rate and exclamation
 * rate per archetype — because "they feel different" is not a thing you can
 * assert and "the tabloid is 40% shorter and shouts eight times as often" is.
 */

export const PRESS_TEMPLATES: Template[] = [
  // ── Broadsheet ────────────────────────────────────────────────────────────
  {
    id: "bs-report-win", archetype: "broadsheet", events: ["win", "rout"], frames: ["analyse", "report"],
    body: "{club} beat {opponent} {score} {venue}. The manager says there are things to work on. He was asked which things, and he said most of them.",
    weight: 2,
  },
  {
    id: "bs-report-loss", archetype: "broadsheet", events: ["loss", "hammered"], frames: ["analyse", "report"],
    body: "{club} {lossVerb} {venue}. {opponent} deserved the {score}, and I met nobody on the way out who wanted to argue about it.",
    weight: 2,
  },
  {
    id: "bs-rout", archetype: "broadsheet", events: ["rout"], requires: ["margin"],
    body: "{club} {bigWin} {venue}. {margin} clear, and by the end {opponent} were looking at the clock rather more than they were looking at the ball.",
  },
  {
    id: "bs-hammered", archetype: "broadsheet", events: ["hammered", "embarrassed"], requires: ["margin"],
    body: "{club} {bigLoss}. It finished {score}, and the people who left early to beat the traffic were, by some distance, the happiest I spoke to.",
  },
  {
    // `subject: "you"` — without it this also matched TEAMMATE_HAUL (same
    // "goal" tag, `goals` fact present, no `matches` fact), narrating a
    // team-mate's brace as "{player} took {goals}" using YOUR OWN name from
    // `base()`. See templates/index.ts's doc comment on the field.
    id: "bs-goal", archetype: "broadsheet", tags: ["goal"], subject: "you", requires: ["goals"], excludes: ["matches"],
    body: "{player} took {goals}, and was asked about it afterwards for rather longer than it had taken him.",
    threadBody: "{player} has {thread.goals} goals in {thread.matches} matches, and the man next to me in the press box has started saying he always knew.",
    weight: 2,
  },
  {
    id: "bs-hall-record", archetype: "broadsheet", events: ["hall-record"], subject: "you", requires: ["holder", "was", "now"],
    body: "{holder} had the record for {recordLower}, at {was}. {player} has gone past it. It is {now} now, and somebody has been sent to find the ladder and change the board.",
    weight: 3,
  },
  {
    id: "bs-screamer", archetype: "broadsheet", events: ["screamer"], requires: ["distance"],
    body: "The goal came from {distance} yards: {greatGoal}. I was writing something down at the time, and had to ask the man next to me.",
  },
  {
    id: "bs-comeback", archetype: "broadsheet", events: ["comeback"], requires: ["deficit"],
    body: "{club} were {deficit} down, and people had started putting their coats on. It finished {score}, and they all had to sit down again.",
  },
  {
    id: "bs-upset", archetype: "broadsheet", events: ["upset", "cup-shock", "embarrassed"], requires: ["gap"],
    body: "There were {gap} points between these two on paper, which is the sort of thing people like me write down beforehand and then have to cross out.",
    weight: 2,
  },
  {
    id: "bs-run", archetype: "broadsheet", tags: ["streak"], requires: ["matches"],
    body: "{matches} matches. Everybody at {club} says they have not been counting. Everybody at {club} gave me the same number.",
    weight: 2,
  },
  {
    id: "bs-individual", archetype: "broadsheet", tags: ["opinion"], subject: "you", requires: ["player"],
    body: "They gave me half a page for {player} this week, and then took most of it back to sell sofas.",
    weight: 2,
  },
  {
    id: "bs-title", archetype: "broadsheet", events: ["title-race", "went-top", "lost-top"], requires: ["left", "position"],
    body: "With {left} matches to go, {club} are {position|ordinal}. The manager says he never looks at the table. He told me the goal difference without being asked.",
    weight: 2,
  },
  {
    id: "bs-relegation", archetype: "broadsheet", events: ["relegation-fight", "into-the-drop"], requires: ["left"],
    body: "{club} have {left} matches left to stay up. I have done the sums on the back of a programme, and I would not show them to anybody at the club.",
  },
  {
    id: "bs-manager", archetype: "broadsheet", tags: ["manager"], requires: ["manager"],
    body: "{manager} has left {club}. The statement wished him well, as they do, and spelled his name right, which they do not always.",
  },
  {
    id: "bs-transfer", archetype: "broadsheet", tags: ["transfer"], requires: ["to"],
    body: "{player} has signed for {to}. He held up the shirt, he did the thumbs up, and he was asked four times if he was happy. He was happy.",
  },
  {
    id: "bs-champions", archetype: "broadsheet", events: ["champions", "trophy"],
    body: "{club} are champions. The trophy has already got a dent in it, and nobody on the pitch would tell me who did it.",
    weight: 3,
  },
  {
    id: "bs-form", archetype: "broadsheet", events: ["in-form", "out-of-form"], requires: ["average"],
    body: "{player} is averaging {average} over his last {matches}. He says he does not read the marks. Then he says one of them was wrong.",
  },
  // Taken off for a bad day ("hooked"). Its own lines, because the event also
  // carries the "manager" tag, and the lines written for a sacked manager
  // ("AXED! ... GOES") used to answer it.
  {
    id: "bs-hooked", archetype: "broadsheet", events: ["hooked"], subject: "you", requires: ["player", "manager"],
    body: "{player} came off early. He looked at the bench, and the bench looked at the pitch. {manager} was asked about it three times and talked about the travel.",
    weight: 3,
  },
  {
    id: "bs-hooked-2", archetype: "broadsheet", events: ["hooked"], subject: "you", requires: ["player", "manager", "minutes"],
    body: "{player} was taken off after {minutes} minutes. {manager} says it was always the plan. He was asked whose, and took the next question.",
    weight: 3,
  },
  {
    id: "bs-generic", archetype: "broadsheet",
    body: "{club} {score} {opponent}. I have been asked for eight hundred words on it, and I would like it known that I asked for fewer.",
    weight: 0.5,
  },

  // ── Tabloid ───────────────────────────────────────────────────────────────
  {
    id: "tb-hall-record", archetype: "tabloid", events: ["hall-record"], subject: "you", requires: ["short", "holderShort"],
    body: "HISTORY! {short} SMASHES {holderShort}'S RECORD",
    weight: 3,
  },
  {
    id: "tb-hattrick", archetype: "tabloid", events: ["hat-trick", "four-goals", "five-goals"],
    requires: ["goals", "short"],
    body: "{short|caps} {goals|caps}!",
    graphic: "breaking", weight: 4,
  },
  {
    id: "tb-late", archetype: "tabloid", events: ["late-winner"], requires: ["short", "minute"],
    body: "{short|caps} SINKS THEM AT {minute}!",
    graphic: "breaking", weight: 4,
  },
  {
    id: "tb-screamer", archetype: "tabloid", events: ["screamer"], requires: ["short", "distance"],
    body: "{distance} YARDS! {short|caps} WITH A ROCKET",
    graphic: "breaking", weight: 3,
  },
  {
    // `subject: "you"` — without it this also matched TEAMMATE_GOAL (same
    // "goal" tag, `short` present via base()), shouting "{short|caps} DOES IT
    // AGAIN" using YOUR OWN short name about a team-mate's goal.
    id: "tb-goal", archetype: "tabloid", tags: ["goal"], subject: "you", requires: ["short"], frames: ["hype"],
    body: "{short|caps} DOES IT AGAIN",
    threadBody: "{thread.goals} IN {thread.matches}. WHO'S GOING TO STOP {short|caps}?",
    weight: 2,
  },
  {
    id: "tb-derby", archetype: "tabloid", events: ["derby-win"], requires: ["short"],
    excludes: ["derbyName"],
    body: "THE CITY IS THEIRS! {club|caps} DO THE DERBY",
    graphic: "breaking", weight: 3,
  },
  {
    id: "tb-derby-named", archetype: "tabloid", events: ["derby-win"], requires: ["short", "derbyName"],
    body: "{club|caps} OWN THE {derbyName|caps}!",
    graphic: "breaking", weight: 3,
  },
  {
    id: "tb-derby-loss", archetype: "tabloid", events: ["derby-loss"], frames: ["mock"],
    excludes: ["derbyName"],
    body: "DERBY DAY MISERY FOR {club|caps}",
    weight: 2,
  },
  {
    id: "tb-derby-loss-named", archetype: "tabloid", events: ["derby-loss"], frames: ["mock"],
    requires: ["derbyName"],
    body: "{derbyName|caps} HUMILIATION FOR {club|caps}",
    weight: 2,
  },
  {
    id: "tb-shame", archetype: "tabloid", tags: ["shame"], frames: ["mock"], requires: ["margin"],
    body: "{margin}-GOAL SHOCKER! {club|caps} FANS WANT THEIR MONEY BACK",
    graphic: "breaking", weight: 2,
  },
  {
    id: "tb-collapse", archetype: "tabloid", events: ["collapse"], requires: ["lead"],
    body: "BOTTLED IT! {lead} UP AND THEY THREW IT AWAY",
    graphic: "breaking",
  },
  {
    id: "tb-crisis", archetype: "tabloid", events: ["losing-run", "drought"], requires: ["matches"],
    body: "CRISIS: {matches} AND COUNTING",
    weight: 2,
  },
  {
    id: "tb-manager", archetype: "tabloid", tags: ["manager"], requires: ["manager"],
    body: "AXED! {manager|caps} GOES",
    graphic: "breaking", weight: 3,
  },
  {
    id: "tb-transfer", archetype: "tabloid", tags: ["transfer", "rumour"], requires: ["to"],
    body: "DONE DEAL! {short|caps} TO {to|caps}",
    graphic: "transfer", weight: 3,
  },
  {
    id: "tb-trophy", archetype: "tabloid", events: ["trophy", "champions"],
    body: "{club|caps} ARE CHAMPIONS!",
    graphic: "trophy", weight: 4,
  },
  {
    id: "tb-relegated", archetype: "tabloid", events: ["relegated"],
    body: "DOWN. {club|caps} ARE RELEGATED",
    graphic: "breaking", weight: 4,
  },
  {
    id: "tb-hooked", archetype: "tabloid", events: ["hooked"], subject: "you", requires: ["short", "minutes"],
    body: "HOOKED! {short|caps} TAKEN OFF AFTER {minutes} MINUTES",
    graphic: "breaking", weight: 3,
  },
  {
    id: "tb-hooked-2", archetype: "tabloid", events: ["hooked"], subject: "you", requires: ["short", "manager"],
    body: "{manager|caps} HAS SEEN ENOUGH: {short|caps} HAULED OFF",
    graphic: "breaking", weight: 3,
  },
  {
    id: "tb-generic", archetype: "tabloid",
    body: "{club|caps} {us}-{them} {opponent|caps}",
    weight: 0.5,
  },
];
