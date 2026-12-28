import type { CareerState } from "./types";
import type { ManagerStyle } from "./manager";
import { recentForm } from "./selection";

/**
 * TALK TO YOUR MANAGER — the boss's relationship game.
 *
 * v1 (Mikey, 4 Oct 2026): he raises your real situation, you pick one of
 * three replies, and whether it lands was fixed by your form and his style.
 *
 * v2 (Mikey, 5 Oct 2026): "it's too obvious which one he will like… there's no
 * benefit to picking one that is obviously going to worsen your relationship."
 * It also showed him agreeing with you ("your numbers say you might be right")
 * and then the bar going down. Now:
 *  - Each talk he is in a hidden MOOD: fired up, calm, or all business. His
 *    style makes some moods likelier (a demanding boss is often fired up), and
 *    so does your form.
 *  - Each reply has a TRAIT: hungry, humble or bold. Which one he wants
 *    depends on his mood, not on which reply sounds nicest.
 *  - The only clue is how he opens. Each mood has its own way of speaking
 *    (fired up: short and sharp; calm: "come in, take a seat"; business: "two
 *    minutes", numbers). Two openers per mood per situation, so it is a read,
 *    not a memorised line.
 *  - Nothing is certain: the right read lands 85% of the time, a half-right
 *    one 45%, the wrong one 10%.
 *  - His answer always matches the result.
 *  - The replies come in a random order.
 *
 * Pure given `rng`: the screen is components/star/relgames/BossChat.tsx.
 */

export type Topic = "benched" | "flying" | "slump" | "settling";
export type Mood = "fired" | "calm" | "business";
export type Trait = "hungry" | "humble" | "bold";

export interface Reply {
  text: string;
  trait: Trait;
  /** The chance it lands, given his mood (shown to nobody; for tests). */
  chance: number;
  /** Does it land this time? */
  lands: boolean;
  /** What he says back — always matching `lands`. */
  answer: string;
}

export interface Chat {
  topic: Topic;
  mood: Mood;
  opener: string;
  replies: Reply[];
}

/** What he wants to talk about: your last few matches and your place. */
export function topicFor(career: Pick<CareerState, "status" | "form">): Topic {
  const form = recentForm(career.form);
  if (career.status === "Substitute" || career.status === "Squad") return "benched";
  if (form >= 7.5) return "flying";
  if (form > 0 && form < 6) return "slump";
  return "settling";
}

/** How likely each mood is, before your form nudges it. */
const MOOD_ODDS: Record<ManagerStyle, Record<Mood, number>> = {
  demanding: { fired: 0.55, calm: 0.2, business: 0.25 },
  trusting: { fired: 0.2, calm: 0.45, business: 0.35 },
  rotational: { fired: 0.25, calm: 0.5, business: 0.25 },
};

/** For each mood: the trait he wants, the one that half-works, the wrong one. */
const WANTS: Record<Mood, { best: Trait; ok: Trait }> = {
  fired: { best: "hungry", ok: "bold" },
  calm: { best: "humble", ok: "hungry" },
  business: { best: "bold", ok: "humble" },
};
export const LAND_BEST = 0.85;
export const LAND_OK = 0.45;
export const LAND_WRONG = 0.1;

export function landChance(mood: Mood, trait: Trait): number {
  const w = WANTS[mood];
  return trait === w.best ? LAND_BEST : trait === w.ok ? LAND_OK : LAND_WRONG;
}

export function moodFor(style: ManagerStyle, topic: Topic, roll: number): Mood {
  const odds = { ...MOOD_ODDS[style] };
  // A slump makes any boss more likely to be fired up; a good spell, more
  // likely to talk business.
  if (topic === "slump") odds.fired += 0.15;
  if (topic === "flying") odds.business += 0.15;
  const total = odds.fired + odds.calm + odds.business;
  let r = roll * total;
  for (const m of ["fired", "calm", "business"] as Mood[]) {
    r -= odds[m];
    if (r < 0) return m;
  }
  return "business";
}

type Line = { text: string; trait: Trait; yes: string; no: string };

const REPLIES: Record<Topic, Line[]> = {
  benched: [
    { trait: "hungry", text: "Watch me in training. Just watch.", yes: "Go on, then. I'm watching.", no: "I watch you every day. That's the trouble." },
    { trait: "humble", text: "Whatever you think, gaffer.", yes: "Good. It won't be long.", no: "What I think? I think you're asleep." },
    { trait: "bold", text: "I should be playing. You know I should.", yes: "Might be right. Don't tell anyone I said.", no: "Do I? Do I know that?" },
  ],
  flying: [
    { trait: "humble", text: "It's the lads. I just stand there.", yes: "Good. Buy them a drink.", no: "No, it isn't. Stop that." },
    { trait: "bold", text: "Can we have a look at my contract?", yes: "Go on. Leave it with me.", no: "Now? I've not had my lunch." },
    { trait: "hungry", text: "There's more in me. Push me.", yes: "Oh, I'm going to.", no: "Sit down before you pull something." },
  ],
  slump: [
    { trait: "humble", text: "I know. It's been rubbish.", yes: "It has. Right. Good.", no: "I know it has. I was there." },
    { trait: "bold", text: "The way we play doesn't suit me.", yes: "No. It doesn't, does it? Leave it with me.", no: "It suits the other ten." },
    { trait: "hungry", text: "Give me a run of games.", yes: "Go on, then. Don't make me look daft.", no: "You've had a run of games. That was them." },
  ],
  settling: [
    { trait: "humble", text: "I'm all right. I'll do whatever.", yes: "Good. Lovely.", no: "Whatever? What's whatever?" },
    { trait: "bold", text: "Where do I stand?", yes: "Fair question. Keep going and you're in.", no: "About there. On my carpet." },
    { trait: "hungry", text: "I want more of the ball.", yes: "Well, shout for it.", no: "So do the other twenty." },
  ],
};

/** How he opens: the only clue to his mood. `{n}` is your first name. */
const OPENERS: Record<Topic, Record<Mood, [string, string]>> = {
  benched: {
    fired: ["{n}. Bench again. D'you like it there?", "Sit down, {n}. Actually, don't. You've been sat down all week."],
    calm: ["Come in, {n}. How's your mum? How's the bench?", "Take a seat, {n}. You've been good about it. The bench."],
    business: ["Two minutes, {n}. The bench. I've got it written down why.", "{n}. The bench. I've got your numbers here somewhere."],
  },
  flying: {
    fired: ["{n}! Good. Don't stop. Why have you stopped?", "Good spell, {n}. Is that it? Is that all there is?"],
    calm: ["Come in, {n}. Everybody's being nice about you. Is it horrible?", "Take a seat, {n}. You've been lovely to watch. Tea?"],
    business: ["{n}. Good numbers, these. What's next?", "Two minutes, {n}. I've had three phone calls about you."],
  },
  slump: {
    fired: ["{n}. What was that? What's all that been?", "Sit down, {n}. I watched it back. I had to turn it off."],
    calm: ["Take a seat, {n}. Rough few weeks. Are you eating?", "Come in, {n}. It happens. How's things at home?"],
    business: ["{n}. Your numbers have dropped. Two minutes.", "{n}. Your last few. I've printed them off."],
  },
  settling: {
    fired: ["{n}. Are you awake? Are you with us?", "{n}! That was flat, that. That was horrible."],
    calm: ["How are you getting on, {n}? Found a house?", "Come in, {n}. Are they looking after you?"],
    business: ["{n}. Quick one. Where d'you think you stand?", "Two minutes, {n}. I've got a list. You're on it."],
  },
};

export function chatFor(career: Pick<CareerState, "status" | "form" | "manager" | "player">, rng: () => number = Math.random): Chat {
  const topic = topicFor(career);
  const style: ManagerStyle = career.manager?.style ?? "trusting";
  const mood = moodFor(style, topic, rng());
  const name = career.player.firstName;
  const opener = OPENERS[topic][mood][rng() < 0.5 ? 0 : 1].replace("{n}", name);
  const replies: Reply[] = REPLIES[topic].map((l) => {
    const chance = landChance(mood, l.trait);
    const lands = rng() < chance;
    return { text: l.text, trait: l.trait, chance, lands, answer: lands ? l.yes : l.no };
  });
  // Random order, so the position gives nothing away.
  for (let i = replies.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [replies[i], replies[j]] = [replies[j], replies[i]];
  }
  return { topic, mood, opener, replies };
}
