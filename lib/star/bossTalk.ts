import type { CareerState } from "./types";
import { mulberry32 } from "./season";
import { playstyleForManager, playstyleForClub, type Playstyle } from "./playstyle";
import { bossGain, BOSS_KICKS } from "./bossPenalties";

/**
 * OFFICE TALK — one of the three manager games (Harry, 6 Oct 2026:
 * "all 3 choices for manager"; MANAGER_PLAN.md).
 *
 * The old chat (bossChat.ts) was dropped by Mikey for being "too easy to
 * read": one reply always sounded like the one he'd like. This one fixes that
 * by tying the right answer to WHO the manager is, not to which reply sounds
 * nicest.
 *
 *  - His STYLE comes from how he sets his side up (playstyle.ts): a famous
 *    name's own style, otherwise a fixed roll off his name — the same man
 *    always wants the same thing, so it can be learnt about HIM.
 *  - Each style VALUES one thing:
 *      high press        → effort        (run, chase, more)
 *      possession        → ideas         (see it, think, find the pass)
 *      low block/counter → discipline    (do your job, stick to the plan)
 *      mid-block         → professional  (steady, reliable, no drama)
 *  - 3 rounds. Each round he says a line that hints at his style without
 *    naming it. You get 3 replies, each one of those values: the one he
 *    values (+1), a neutral one (0), and the one that clashes with him (−1).
 *    Every value is the best answer for exactly one style and the clash for
 *    another, so no reply wording is "the nice one".
 *  - Your last match shifts one round: after a poor game he tests how you
 *    take it; after a good one, whether it went to your head.
 *  - Score = max(0, total). It goes through the penalties' own scale
 *    (bossGain): 3 → +6, 2 → +4, 1 → +2, 0 → −2.
 *
 * Pure: the screen is components/star/relgames/BossChat.tsx.
 */

export type BossValue = "effort" | "ideas" | "discipline" | "professional";
export type TalkStyle = "press" | "possession" | "low" | "mid";
export type Grade = "best" | "neutral" | "clash";

export const TALK_ROUNDS = BOSS_KICKS;

export const STYLE_VALUE: Record<TalkStyle, BossValue> = {
  press: "effort",
  possession: "ideas",
  low: "discipline",
  mid: "professional",
};

/** What each style can't stand: the reply that goes down worst. */
export const STYLE_CLASH: Record<TalkStyle, BossValue> = {
  press: "ideas",          // "give me freedom" — he wants you chasing
  possession: "discipline", // "nothing more, nothing less" — he wants a footballer
  low: "effort",           // "I'll chase everything" — that breaks his shape
  mid: "ideas",            // hero ball — he wants reliable
};

export const GRADE_POINTS: Record<Grade, number> = { best: 1, neutral: 0, clash: -1 };

export function styleFromPlaystyle(p: Playstyle): TalkStyle {
  if (p === "high-press") return "press";
  if (p === "possession") return "possession";
  if (p === "mid-block") return "mid";
  return "low"; // low-block and counter both sit off and want the job done
}

/** The manager's style: a famous name's real style, else a fixed roll off his name. */
export function managerTalkStyle(name: string): TalkStyle {
  const known = playstyleForManager(name);
  if (known) return styleFromPlaystyle(known.id);
  return styleFromPlaystyle(playstyleForClub(`manager:${name}`).id);
}

export type TalkTopic = "training" | "role" | "teammate" | "tactics" | "media" | "bad-game" | "good-game";
const OPEN_TOPICS: TalkTopic[] = ["training", "role", "teammate", "tactics", "media"];

/** His lines: two per style per topic. They hint; they never name the style. */
const HINTS: Record<TalkTopic, Record<TalkStyle, [string, string]>> = {
  training: {
    press: ["Did anybody sweat today? I went round after and checked the bibs.", "That was flat, that. It was like watching people look for their keys. Nobody ran."],
    possession: ["I stopped it twice today. I said, what can you see? He said, the ball. The ball!", "You look down when you get it. What's down there? Have you dropped something?"],
    low: ["I put a cone where I wanted him. He moved the cone.", "An hour, we did on the back line. An hour. I could have done two."],
    mid: ["Nobody's rung me this week. Nobody's late, nobody's crying. Lovely.", "Same breakfast every day, me. Nineteen years. What did you have?"],
  },
  role: {
    press: ["When we lose it, what d'you do? Only I've seen you have a little look round.", "My lad's eight. He chases the bin lorry. Right down to the main road, he goes."],
    possession: ["If it's tight, I still want you asking for it. What's the worst that happens?", "I had a lad once, you could throw him a brick and he'd pass it back to you."],
    low: ["If I say stand there, where are you stood?", "There'll be a lovely big space out there. I know. I can see it as well. Leave it."],
    mid: ["I don't want fireworks. We had a firework at home. It went in next door's pond.", "You know what I like? Knowing. I like knowing what I'm getting."],
  },
  teammate: {
    press: ["One of them was walking today. In a sprint. I thought he'd been hurt.", "I let them race to the minibus. Half of them didn't know it was a race."],
    possession: ["One of them just kicks it. He gets it, he kicks it. Where's it going? He doesn't know.", "The young ones never ask me anything. They nod. What are they nodding at?"],
    low: ["Somebody was four minutes late for the bus. I'd fine my own mum for two.", "One of them's got his own ideas. Lovely. He can have them on the bench."],
    mid: ["Two of them aren't talking. It's over a parking space. I just want my dinner in peace.", "It's been loud this week. Have you noticed? I don't like loud."],
  },
  tactics: {
    press: ["This next lot don't like being rushed. I don't either. That's how I know.", "First ten minutes, I want them to think there's fifteen of us."],
    possession: ["If we've got the ball, what have they got? Go on. What have they got?", "They'll all be stood in their box like it's raining. So how do we get in?"],
    low: ["Let them have it. Let them pass it about. They'll get bored. I've got a flask.", "Nil-nil after an hour, that's me happy. Are you happy?"],
    mid: ["There's no big plan. If it rains, it rains. Have you got your long studs?", "They might do this, they might do that. We'll see. What's the traffic like your way?"],
  },
  media: {
    press: ["Some fella's written that we get tired. Do I look tired? Do you look tired?", "There's a man on the radio counting our running. He's got it wrong. I rang him."],
    possession: ["'Too much sideways,' it says here. Forwards is where they're all stood. Does he not know that?", "There's a pundit says he fell asleep. Good. We've still got the ball."],
    low: ["They've called us horrible again. My wife's cut it out. It's on the fridge.", "'Negative,' he's put. I like a nil. I've always liked a nil."],
    mid: ["They want a story. I always do the weather. Give them the weather.", "If they ask you anything, you've got a train. You've always got a train."],
  },
  "bad-game": {
    press: ["I've watched it back. I counted when you were walking. I ran out of fingers.", "Did you sleep? You looked like you were saving it. What were you saving it for?"],
    possession: ["When you had it. What were you looking at? What could you see?", "You were in a rush. Was there a bus? You had ages."],
    low: ["I gave you a job. It was one job. I wrote it on the board. I underlined it.", "I looked up and I thought, where is he? Where were you?"],
    mid: ["That last one. Yeah. Anyway. Did you get home all right?", "Bad one, that. I've had worse. I had one in front of the in-laws."],
  },
  "good-game": {
    press: ["That was all right. You'd stopped running by the car park, mind.", "Good. I've got your numbers here. There's more in there. I can see it."],
    possession: ["They all saw the big bit. I liked the bit before. You had a look first.", "You saw it before I did. And I was stood up."],
    low: ["Good game. I looked for you, and you were where I'd left you.", "D'you know my favourite bit? Down your side. When nothing happened."],
    mid: ["Good game. Right. That's enough of that. What are you doing tomorrow?", "You were good. Don't ring anybody."],
  },
};

/** Your replies: one per value, per topic. All of them are reasonable things to say. */
const REPLIES: Record<TalkTopic, Record<BossValue, string>> = {
  training: {
    effort: "I'll stop out after. I'm not tired.",
    ideas: "There's a gap in that drill, you know.",
    discipline: "Just tell me where to stand.",
    professional: "I'm in at nine. Same as every day.",
  },
  role: {
    effort: "I'll chase it. I'll chase all of it.",
    ideas: "Let me wander a bit. I'll find something.",
    discipline: "I'll do the job. That's all I'll do.",
    professional: "You'll get what you always get.",
  },
  teammate: {
    effort: "Put them in the sprints with me.",
    ideas: "I'll sit them down. I'll draw it.",
    discipline: "Fine them. Rules are rules.",
    professional: "I'd leave it. I'm getting on with mine.",
  },
  tactics: {
    effort: "They won't get a minute's peace.",
    ideas: "Their full-back can't turn. I've watched him.",
    discipline: "I'll stay where you put me.",
    professional: "Whatever they do, I'm all right.",
  },
  media: {
    effort: "Tell them to come and run with me.",
    ideas: "They've not worked out what we're doing.",
    discipline: "I don't read it. I've got you for that.",
    professional: "I told them it was windy. That's all.",
  },
  "bad-game": {
    effort: "I'll run till I'm sick this week.",
    ideas: "I saw it. I just picked the wrong one.",
    discipline: "I was out of position. I know.",
    professional: "Bad day. It's gone. Who's next?",
  },
  "good-game": {
    effort: "I could've played another half.",
    ideas: "I could see it all before it happened.",
    discipline: "I only did what you told me.",
    professional: "Ta. Who've we got next?",
  },
};

/** What he says back. Two per style per grade, so it is a reaction, not a code. */
const ANSWERS: Record<TalkStyle, Record<Grade, [string, string]>> = {
  press: {
    best: ["Go on, then. Where's your boots?", "Good. Bring a bucket."],
    neutral: ["Hm. Fine.", "Right. Shut the door, will you?"],
    clash: ["Very nice. Are you running or not?", "Have a think while you're running."],
  },
  possession: {
    best: ["Oh, good. Somebody's awake.", "Come here. Show me on the board."],
    neutral: ["Yeah. Okay. Fine.", "Right. Mind the plant on your way out."],
    clash: ["And what do you think? You. What do you think?", "That's not what I asked you."],
  },
  low: {
    best: ["That's all I want. That's all I've ever wanted.", "Good lad. Sit where you like. No, there."],
    neutral: ["Hm. We'll see.", "Right. Okay."],
    clash: ["I didn't say run. Did I say run?", "Sit down. You're making me tired."],
  },
  mid: {
    best: ["Lovely. D'you want a biscuit?", "Good. That's what I like. Nothing."],
    neutral: ["Okay. Yeah.", "Right. We'll see."],
    clash: ["Let's not get clever.", "No. No ideas. I've had ideas before."],
  },
};

export interface TalkReply {
  text: string;
  value: BossValue;
  grade: Grade;
  answer: string;
}

export interface TalkRound {
  topic: TalkTopic;
  line: string;
  /** In the order they're shown (shuffled). */
  replies: TalkReply[];
}

export interface BossTalk {
  style: TalkStyle;
  rounds: TalkRound[];
}

const ALL_VALUES: BossValue[] = ["effort", "ideas", "discipline", "professional"];

export function gradeOf(style: TalkStyle, value: BossValue): Grade {
  if (STYLE_VALUE[style] === value) return "best";
  if (STYLE_CLASH[style] === value) return "clash";
  return "neutral";
}

/** Which round your last match takes over (if any): poor → accountability, good → humility. */
export function formTopic(lastRating: number | undefined): TalkTopic | null {
  if (lastRating === undefined || !Number.isFinite(lastRating) || lastRating <= 0) return null;
  if (lastRating < 6) return "bad-game";
  if (lastRating >= 7.5) return "good-game";
  return null;
}

function nameHash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Build one talk. Pure: the same inputs and seed give the same talk. */
export function buildTalk(opts: { managerName: string; lastRating?: number; seed: number }): BossTalk {
  const style = managerTalkStyle(opts.managerName);
  const rng = mulberry32((opts.seed ^ nameHash(opts.managerName)) >>> 0);
  const pool = [...OPEN_TOPICS];
  const topics: TalkTopic[] = [];
  while (topics.length < TALK_ROUNDS) topics.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  const ft = formTopic(opts.lastRating);
  if (ft) topics[1] = ft; // the middle round: after he's settled in

  const best = STYLE_VALUE[style];
  const clash = STYLE_CLASH[style];
  const others = ALL_VALUES.filter((v) => v !== best && v !== clash);
  const rounds: TalkRound[] = topics.map((topic) => {
    const neutral = others[Math.floor(rng() * others.length)];
    const replies: TalkReply[] = [best, neutral, clash].map((value) => {
      const grade = gradeOf(style, value);
      const pair = ANSWERS[style][grade];
      return { text: REPLIES[topic][value], value, grade, answer: pair[Math.floor(rng() * 2)] };
    });
    for (let i = replies.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [replies[i], replies[j]] = [replies[j], replies[i]];
    }
    const hints = HINTS[topic][style];
    return { topic, line: hints[Math.floor(rng() * 2)], replies };
  });
  return { style, rounds };
}

/** The talk for this week of this career. */
export function talkFor(career: Pick<CareerState, "manager" | "form" | "season" | "week">, salt = 0): BossTalk {
  return buildTalk({
    managerName: career.manager?.name ?? "The manager",
    lastRating: career.form?.[0],
    seed: career.season * 7307 + career.week * 131 + salt,
  });
}

/** Points for a set of picked grades → the boss bar's move (the penalties' scale). */
export function talkHits(grades: Grade[]): number {
  return Math.max(0, grades.reduce((s, g) => s + GRADE_POINTS[g], 0));
}
export function talkGain(grades: Grade[]): number {
  return bossGain(talkHits(grades));
}
