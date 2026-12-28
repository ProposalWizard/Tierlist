import type { CareerState } from "./types";
import { mulberry32 } from "./season";
import { leadingScorer } from "./recognition";

/**
 * WHAT THEY ARE SAYING ABOUT YOU
 *
 * The `fans` relationship moved up and down for fifteen seasons and the player
 * never once heard from them. It fed an achievement at 90 and nothing else.
 *
 * This is the cheapest possible fix and it is the right one: a feed, generated
 * entirely from state that already exists, that tells you what your standing
 * actually FEELS like. Nothing here is interactive and nothing here changes a
 * number — it is a mirror, and the point of a mirror is that it cannot lie.
 *
 * The tone follows the relationship, the volume follows fame, and the subjects
 * come from what genuinely just happened. A supporter who adores you says so;
 * one who does not says that instead.
 */

export interface FanPost {
  handle: string;
  text: string;
  /** -1 hostile, 0 neutral, +1 adoring. Drives the colour of the card. */
  mood: number;
}

const HANDLES = [
  "@terrace_tom", "@northbank_nia", "@ninetyminutes", "@ClaretAndBlue", "@matchday_mo",
  "@stand_side", "@thekop_ken", "@awaydays_al", "@programme_pat", "@halfway_line",
];

const ADORING = [
  "best thing to happen to us in years. and we've had a new toilet block",
  "got his name on the back of my shirt. they've spelled it wrong. wearing it anyway",
  "whatever they're paying him it isn't enough",
  "he can have my parking space. it's all i've got",
  "my lad's got him on his wall. so have i. i'm 46",
];

const WARM = [
  "he's having a good season you know. nobody tell him",
  "does all the boring stuff. i clapped him for it once. just me",
  "took me a while with him. that's on me. i don't like change",
  "no complaints. i've been looking for one",
];

const COOL = [
  "not seen much of him lately. is he alright",
  "needs to do more in the big games. and the small ones",
  "jury's out. they've sent for sandwiches",
  "i could run about more than that. and i've got a hip",
];

const HOSTILE = [
  "what are we paying him for. can somebody tell me what for",
  "playing hide and seek out there. he's winning",
  "i'll drive him to the station myself",
  "wouldn't get in our sunday side. our keeper's 54",
];

/**
 * The feed.
 *
 * Seeded off the week so it is stable while you are looking at it and different
 * next time. Deliberately short — a wall of generated text reads as filler, and
 * five posts read as a room.
 */
export function fanFeed(career: CareerState, count = 5): FanPost[] {
  const rng = mulberry32(career.season * 977 + career.week * 43 + Math.round(career.relationships.fans));
  const fans = career.relationships.fans;
  const out: FanPost[] = [];

  // The things worth talking about, in the order a supporter would raise them.
  const topics: FanPost[] = [];
  const lastAward = (career.awards ?? [])[(career.awards ?? []).length - 1];
  if (lastAward) {
    topics.push({ handle: HANDLES[0], text: `${lastAward.kind}. i've told everyone at work. nobody asked 👏`, mood: 1 });
  }
  if (career.captain) {
    topics.push({ handle: HANDLES[1], text: "proper captain. he shouted at our whole row once. we deserved it", mood: 1 });
  }
  if (leadingScorer(career) && career.seasonStats.goals >= 5) {
    topics.push({ handle: HANDLES[2], text: `top scorer. in the whole league. him. ours`, mood: 1 });
  }
  const form = career.form.length ? career.form.reduce((s, r) => s + r, 0) / career.form.length : 6.5;
  if (career.form.length >= 3 && form < 6.2) {
    topics.push({ handle: HANDLES[3], text: "what's up with him. somebody ring his mum", mood: -1 });
  }
  if ((career.transfers ?? []).length > 0 && career.clubAppearances !== undefined && career.clubAppearances < 6) {
    topics.push({ handle: HANDLES[4], text: "still can't tell if he's any good. give me a week", mood: 0 });
  }
  if (career.managerNews) {
    topics.push({ handle: HANDLES[5], text: "new gaffer. i'd only just learned to spell the last one", mood: 0 });
  }

  // Whatever the feed is actually about goes first, then the general mood.
  for (const t of topics) {
    if (out.length >= count) break;
    out.push(t);
  }

  const pool = fans >= 78 ? ADORING : fans >= 58 ? WARM : fans >= 34 ? COOL : HOSTILE;
  const mood = fans >= 78 ? 1 : fans >= 58 ? 1 : fans >= 34 ? 0 : -1;
  const used = new Set(out.map(p => p.handle));

  while (out.length < count) {
    const handle = HANDLES[Math.floor(rng() * HANDLES.length)];
    if (used.has(handle)) { used.add(handle + out.length); }
    out.push({
      handle: used.has(handle) ? `${handle}_${out.length}` : handle,
      text: pool[Math.floor(rng() * pool.length)],
      mood,
    });
    used.add(handle);
  }

  return out.slice(0, count);
}

/** One line summing the room up, for the header. */
export function fanMood(career: CareerState): string {
  const f = career.relationships.fans;
  if (f >= 88) return "They sing your name.";
  if (f >= 72) return "The ground is behind you.";
  if (f >= 52) return "They think you're doing all right.";
  if (f >= 32) return "They want to see more.";
  return "They have turned.";
}
