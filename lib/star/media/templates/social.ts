import type { Template } from "./index";

/**
 * SUPPORTERS.
 *
 * The accounts with no editorial standards, which is what makes them the ones
 * that read like people. A fan account does not report a result; it has a
 * feeling about it, in lower case, without a full stop.
 *
 * The rival is the same machinery with the sign flipped — see `allegiance()` in
 * select.ts, which inverts their interest so they show up for your bad
 * afternoons and stay away from the good ones. Almost everything that makes them
 * feel like rivals is that one flip, not the words here.
 */

export const SOCIAL_TEMPLATES: Template[] = [
  // ── Your supporters ───────────────────────────────────────────────────────
  {
    // `subject: "you"` — see the field's own doc comment in templates/index.ts.
    // Without it, this matched TEAMMATE_GOAL just as happily (same "goal" tag,
    // `short` is always present via base()) and addressed a team-mate's goal
    // as if it were yours.
    id: "fan-goal", archetype: "fan", tags: ["goal"], subject: "you", frames: ["celebrate", "hype"], requires: ["short"],
    body: "{short} you absolute beauty",
    // Filmed on their phone in the stand, when the goal was recorded.
    graphic: "goalVideo", weight: 3,
  },
  {
    id: "fan-goal-video-2", archetype: "fan", tags: ["goal"], subject: "you", frames: ["celebrate", "hype"], requires: ["short"],
    body: "filmed this from the stand and im still not over it. {short} 😭",
    graphic: "goalVideo", weight: 2,
  },
  {
    id: "fan-mate-goal", archetype: "fan", events: ["teammate-goal"], requires: ["scorer"], frames: ["celebrate", "hype"],
    body: "{scorer} WHAT A FINISH 🎥",
    graphic: "goalVideo", weight: 2,
  },
  {
    id: "fan-goal-2", archetype: "fan", tags: ["goal"], subject: "you", frames: ["celebrate", "hype"],
    body: "im actually shaking. what a player",
    weight: 2,
  },
  {
    id: "fan-hall-record", archetype: "fan", events: ["hall-record"], subject: "you", requires: ["short", "holderShort"],
    body: "{short} breaking {holderShort}'s record. we are watching a legend",
    weight: 3,
  },
  {
    id: "fan-hattrick", archetype: "fan", events: ["hat-trick", "four-goals", "five-goals"],
    requires: ["short"],
    body: "{short|caps}!!!! get in!!! best in the league. fight me",
    weight: 4,
  },
  {
    id: "fan-late", archetype: "fan", events: ["late-winner"], requires: ["minute"],
    body: "{minute}th minute. i have lost my voice. worth it",
    weight: 4,
  },
  {
    id: "fan-screamer", archetype: "fan", events: ["screamer", "special-goal"],
    body: "have you SEEN that goal. have you though. ring your dad",
    weight: 3,
  },
  {
    id: "fan-derby", archetype: "fan", events: ["derby-win"], excludes: ["derbyName"],
    body: "there is no better feeling than beating that lot. none",
    weight: 4,
  },
  {
    id: "fan-derby-named", archetype: "fan", events: ["derby-win"], requires: ["derbyName"],
    body: "WE'VE WON THE {derbyName|caps}. i am never getting over this",
    weight: 4,
  },
  {
    id: "fan-derby-loss", archetype: "fan", events: ["derby-loss"], frames: ["lament"],
    excludes: ["derbyName"],
    body: "not talking to anyone until next season",
    weight: 3,
  },
  {
    id: "fan-derby-loss-named", archetype: "fan", events: ["derby-loss"], frames: ["lament"],
    requires: ["derbyName"],
    body: "losing the {derbyName|lower} to THEM. i can't be seen in public",
    weight: 3,
  },
  {
    id: "fan-comeback", archetype: "fan", events: ["comeback"], requires: ["deficit"],
    body: "{deficit} down. {deficit} DOWN. and we won. this club will kill me",
    weight: 3,
  },
  {
    id: "fan-loss", archetype: "fan", events: ["loss", "hammered", "collapse"], frames: ["lament"],
    body: "same every year. every single year",
    weight: 2,
  },
  {
    id: "fan-crisis", archetype: "fan", events: ["losing-run", "into-the-drop"], frames: ["lament"],
    requires: ["matches"],
    body: "{matches} in a row now. someone do something",
  },
  // Relegation day (Mikey, 8 Oct 2026: "sad fan posts, stuff like that").
  {
    id: "fan-relegated-1", archetype: "fan", events: ["relegated"], frames: ["lament"],
    body: "relegated. cant even look at the table",
    weight: 4,
  },
  {
    id: "fan-relegated-2", archetype: "fan", events: ["relegated"], frames: ["lament"],
    body: "gutted. absolutely gutted. see you next season whatever league it is",
    weight: 3,
  },
  {
    id: "fan-relegated-3", archetype: "fan", events: ["relegated"], frames: ["lament"],
    body: "some of them should be ashamed. not all of them. most of them",
    weight: 3,
  },
  {
    id: "fan-relegated-4", archetype: "fan", events: ["relegated"], frames: ["lament"],
    body: "renewed my season ticket. dont ask me why 💔",
    weight: 3,
  },
  {
    id: "fan-relegated-5", archetype: "fan", events: ["relegated"], frames: ["lament"],
    body: "my dad cried. i havent seen my dad cry since 1998",
    weight: 2,
  },
  {
    id: "fan-top", archetype: "fan", events: ["went-top", "champions"],
    body: "TOP OF THE LEAGUE. dont care if its temporary. framing it",
    weight: 3,
  },
  {
    id: "fan-debut", archetype: "fan", events: ["debut", "club-debut"],
    body: "who is THIS. who is this lad. why has nobody told me",
  },
  {
    id: "fan-milestone", archetype: "fan", tags: ["milestone"], requires: ["milestone"],
    body: "{milestone} for this man. getting the shirt printed",
  },
  {
    id: "fan-trophy", archetype: "fan", events: ["trophy", "champions"],
    body: "WE WON IT. WE ACTUALLY WON IT",
    weight: 4,
  },
  {
    id: "fan-transfer", archetype: "fan", events: ["unveiling", "transfer-done"],
    body: "signing done. right. now we're talking",
  },
  {
    id: "fan-farewell", archetype: "fan", events: ["farewell"],
    body: "gutted. genuinely gutted. all the best {short} 💔",
  },
  {
    id: "fan-generic", archetype: "fan",
    // Not on another club's goal event, which has no score of ours: "-. on to
    // the next one" (found 8 Oct 2026).
    requires: ["us", "them"],
    body: "{us}-{them}. on to the next one",
    weight: 0.5,
  },

  // ── When you were genuinely poor ──────────────────────────────────────────
  //
  // Requested directly: "how is that relevant to the game unless they were
  // making fun of me — that's actually pretty interesting, I like the fact
  // that you could have hate comments." A blank, zero-goal, zero-assist, low
  // rating afternoon (see detect/personal.ts's POOR_SHOWING) is real fodder
  // for a fan account being sarcastic rather than a bland "on to the next
  // one" — the exact worked example given back was "im actually shaking,
  // what a player" over the real 0-goal/0-assist/5.4 numbers, which is the
  // mirror image of `fan-goal-2` above turned mocking rather than adoring.
  // `subject: "you"` (see templates/index.ts) keeps this pinned to your own
  // bad afternoon — it can never fire off a team-mate's.
  {
    id: "fan-mock-flop", archetype: "fan", events: ["poor-showing"], subject: "you",
    requires: ["goalsN", "assists", "rating"],
    body: "im actually shaking. what a player. {goalsN} goals, {assists} assists, {rating} rating",
    weight: 3,
  },
  {
    id: "fan-mock-flop-2", archetype: "fan", events: ["poor-showing"], subject: "you",
    requires: ["short", "rating"],
    body: "{short} couldn't hit a barn door today. {rating} and hooked in my head",
    weight: 2,
  },
  {
    id: "fan-mock-flop-3", archetype: "fan", events: ["poor-showing"], subject: "you",
    requires: ["rating"],
    body: "not a single goal, not a single assist, {rating} rating. embarrassing",
    weight: 2,
  },

  // ── Theirs ────────────────────────────────────────────────────────────────
  {
    id: "rival-shame", archetype: "rivalFan", tags: ["shame"], frames: ["mock"], requires: ["margin"],
    body: "{margin} goals 😂 and they were talking about europe in august",
    weight: 3,
  },
  {
    id: "rival-loss", archetype: "rivalFan", events: ["loss", "hammered", "embarrassed"], frames: ["mock"],
    body: "lost again. never gets old",
    weight: 2,
  },
  {
    id: "rival-collapse", archetype: "rivalFan", events: ["collapse"], requires: ["lead"],
    body: "{lead} up and they still found a way. textbook",
    weight: 3,
  },
  {
    id: "rival-derby", archetype: "rivalFan", events: ["derby-loss"], frames: ["mock", "joke"],
    excludes: ["derbyName"],
    body: "sing about the derby again lads. go on",
    weight: 4,
  },
  {
    id: "rival-derby-named", archetype: "rivalFan", events: ["derby-loss"], frames: ["mock", "joke"],
    requires: ["derbyName"],
    body: "another {derbyName|lower} to add to the pile. keep counting",
    weight: 4,
  },
  {
    id: "rival-derby-win", archetype: "rivalFan", events: ["derby-win"], frames: ["mock"],
    excludes: ["derbyName"],
    body: "one win in how many. behave",
  },
  {
    id: "rival-derby-win-named", archetype: "rivalFan", events: ["derby-win"], frames: ["mock"],
    requires: ["derbyName"],
    body: "one {derbyName|lower} in how many years. behave",
  },
  {
    id: "rival-drop", archetype: "rivalFan", events: ["into-the-drop", "relegated", "losing-run"], frames: ["mock"],
    body: "enjoy the trip down 👋",
    weight: 3,
  },
  {
    id: "rival-hype", archetype: "rivalFan", tags: ["goal", "award"], frames: ["mock"],
    body: "one good game and it's golden ball talk again",
    weight: 2,
  },
  {
    id: "rival-drought", archetype: "rivalFan", events: ["drought", "out-of-form", "anonymous"],
    frames: ["mock"], requires: ["matches"],
    body: "{matches} games without a goal. worth every penny that",
  },
  {
    id: "rival-slip", archetype: "rivalFan", events: ["lost-top", "out-of-europe", "collapse", "run-ended"],
    frames: ["mock", "joke"],
    body: "and just like that the title talk goes quiet again 🤫",
    weight: 3,
  },
  {
    id: "rival-table", archetype: "rivalFan", tags: ["table", "title"], requires: ["position"],
    body: "{position|ordinal}. remind me what they were shouting about in august",
    weight: 2,
  },
  {
    id: "rival-quiet", archetype: "rivalFan", tags: ["table", "title", "shame", "streak"],
    body: "quiet on here tonight isn't it 👀",
    weight: 2,
  },
  {
    id: "rival-generic", archetype: "rivalFan",
    body: "not our problem 😌",
    weight: 0.5,
  },

  // ── You ──────────────────────────────────────────────────────────────────
  //
  // Archetype "teammate" is now only ever your own account — buildRoster no
  // longer creates one for a real squad player (see accounts.ts and
  // tests/star/noRealPlayerAccounts.mts): a real, currently-playing
  // footballer does not consent to a fictional social account putting words
  // in his mouth. These used to be written as one team-mate reacting to
  // someone ELSE's goal/trophy/debut in third person — which read, once this
  // became the only account left using the archetype, as your own account
  // congratulating YOU, using your own surname, in the third person.
  // Reported directly, with a real example: your own account posting "big
  // three points" about yourself the same afternoon you actually lost.
  // Rewritten in first person throughout, and never says your own name — you
  // do not refer to yourself by it — and a personal goal now reads
  // differently depending on whether it actually helped you win.
  {
    // `subject: "you"` on every tag-only goal line here — see templates/
    // index.ts's doc comment. This is YOUR OWN account, first person; without
    // the gate it matched TEAMMATE_GOAL/TEAMMATE_HAUL too (same "goal" tag)
    // and posted "buzzing to get on the scoresheet today" about a goal a
    // team-mate scored, not you.
    id: "self-goal", archetype: "teammate", tags: ["goal"], subject: "you",
    body: "buzzing to get on the scoresheet today ⚽",
    weight: 2,
  },
  {
    id: "self-goal-video", archetype: "teammate", tags: ["goal"], subject: "you", requires: ["short"],
    body: "had to post this one 🎥🔥",
    graphic: "goalVideo", weight: 2,
  },
  {
    id: "self-goal-win", archetype: "teammate", tags: ["goal"], subject: "you", result: "win",
    body: "buzzing to score and get the three points 🔥",
    weight: 3,
  },
  {
    id: "self-goal-draw", archetype: "teammate", tags: ["goal"], subject: "you", result: "draw",
    body: "happy to chip in with a goal. not the three points, but we take the point.",
    weight: 3,
  },
  {
    id: "self-goal-loss", archetype: "teammate", tags: ["goal"], subject: "you", result: "loss",
    body: "gutted we didn't get the result today, but happy to chip in with a goal. we go again.",
    weight: 3,
  },
  {
    id: "self-hattrick", archetype: "teammate", events: ["hat-trick", "four-goals", "five-goals"],
    body: "buzzing with the matchball today 🎯 what a feeling",
    weight: 3,
  },
  {
    id: "self-win", archetype: "teammate", events: ["win", "rout", "derby-win"],
    body: "get in! job done. onto the next one 💪",
    weight: 2,
  },
  {
    id: "self-loss", archetype: "teammate", events: ["loss", "hammered"],
    body: "not good enough from us today. we'll be better. thanks for coming out and supporting us 🙏",
  },
  {
    id: "self-milestone", archetype: "teammate", tags: ["milestone", "award"], subject: "you",
    body: "buzzing to reach that one. couldn't do it without the lads 🤝",
    weight: 2,
  },
  {
    id: "self-trophy", archetype: "teammate", events: ["trophy", "champions"],
    body: "CHAMPIONS 🏆🏆🏆 what a group to do it with",
    weight: 4,
  },
  {
    id: "self-debut", archetype: "teammate", events: ["debut", "club-debut"],
    body: "buzzing for my debut today 🤝 first of many",
  },
  {
    id: "self-generic", archetype: "teammate",
    body: "onto the next one 💪",
    weight: 0.5,
  },

  // ── The meme page ─────────────────────────────────────────────────────────
  {
    id: "meme-poll-shame", archetype: "meme", tags: ["shame"], frames: ["joke", "mock"],
    body: "Who is to blame for that?",
    graphic: "poll", weight: 3,
  },
  {
    id: "meme-poll-form", archetype: "meme", events: ["in-form", "red-hot", "scoring-run"], frames: ["joke"],
    body: "Best player in the league right now?",
    graphic: "poll", weight: 2,
  },
  {
    id: "meme-thumb", archetype: "meme", tags: ["drama"], frames: ["joke", "mock"],
    body: "the {opponent} defence watching that go in:",
    graphic: "thumbnail", weight: 2,
  },
  {
    id: "meme-collapse", archetype: "meme", events: ["collapse", "hammered"], frames: ["joke"],
    body: "nobody:\n{club} defending:",
    weight: 2,
  },
  {
    id: "meme-manager", archetype: "meme", tags: ["manager"], frames: ["joke"],
    body: "{manager} clearing his desk like:",
    graphic: "thumbnail",
  },
  {
    id: "meme-hooked", archetype: "meme", events: ["hooked"], subject: "you", requires: ["short"],
    body: "{short} on the bench like 🧍",
    weight: 3,
  },
  {
    id: "meme-hooked-2", archetype: "meme", events: ["hooked"], subject: "you", requires: ["short"],
    body: "{short} seeing his own number go up:\n\n🙂\n😐\n😑",
    weight: 3,
  },
  {
    id: "meme-generic", archetype: "meme", frames: ["joke", "mock"],
    body: "football is a simple game and then {club} play it",
    weight: 0.5,
  },

  // ── The kids ─────────────────────────────────────────────────────────────
  {
    id: "fan-wonderkid", archetype: "fan", events: ["wonderkid-hype"], requires: ["player"],
    body: "been telling everyone about this {player} kid at {club}. nobody listens to me",
    weight: 2,
  },
];
