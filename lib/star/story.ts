/**
 * THE FIRST HOUR AS A STORY (Mikey, 23 Oct 2026). A new career opens one
 * thing at a time, each one brought in by a person at the right moment:
 *
 *   0  Signing day   Home: your player, energy, Play. League and Play open.
 *                    "Your first game is next. You're in the squad. Tap Play."
 *   1  After game 1  The gaffer: "Come and see me" → his office (the talk).
 *                    Then "Time to train": Training opens, and the
 *                    training day is Power and Technique, free, one by one (Mikey, 24 Oct).
 *                    Then "You're ready for the next game" → Play.
 *   2  After game 2  Energy is low: a free Basic can, and USE it on Home.
 *                    A team-mate gives you his cracked old phone: the Phone
 *                    opens (Messages, Fixtures, Squad, Relations); the first
 *                    message is from your agent.
 *   3  After game 3  The chairman: "Wages are in, the lads are off to the
 *                    shop." The Shop opens.
 *   First goal       Stats and Achievements open on your card.
 *   Star level 2     "You levelled up, claim your reward" → the Star Pass.
 *   First offer      Sponsors (the usual unlock pop-up).
 *
 * Only a career started from this build has `unlocks.story`. Every older save
 * keeps its own order (lib/star/unlocks.ts). Pure.
 */
import type { CareerState, CareerUnlocks } from "./types";
import type { Feature } from "./unlocks";
import { BOOTS_CATALOGUE, KIB_CANS, kibCanPrice } from "./shopData";
import { formatMoney, MONEY_SIGN } from "./money";

export type Beat = "boots" | "boss" | "training" | "ready" | "candeal" | "can" | "phone" | "shop" | "stats" | "starpass" | "sponsor";

/** The two drills of the training day (Mikey, 24 Oct 2026: "only do 2 drills, the power and technique"), in the order the pointer shows them. */
export const TRAINING_DAY: string[] = ["power", "technique"];

/** The order the beats come in. The first one that is due and not seen shows. */
// "boss" and "ready" are retired (Mikey's playtest, 24 Oct 2026: no boss talk
// after game 1, and no "you're ready" before game 2). Kept in the type so an
// old save that saw them still reads.
const ORDER: Beat[] = ["boots", "training", "candeal", "starpass", "can", "phone", "shop", "stats", "sponsor"];

type C = Pick<CareerState, "unlocks" | "achievements" | "careerStats" | "fixtures" | "brands">;

export function isStory(c: Pick<CareerState, "unlocks">): boolean {
  return !!c.unlocks?.story;
}

function games(c: C): number {
  return Math.max(c.careerStats?.appearances ?? 0, (c.fixtures ?? []).filter((f) => f.played).length);
}

/** Drills of the training day still to do, in order. */
export function trainingDayLeft(c: Pick<CareerState, "unlocks">): string[] {
  if (!isStory(c)) return [];
  const done = c.unlocks!.trainingDay ?? [];
  return TRAINING_DAY.filter((s) => !done.includes(s));
}

/** The training day is on: Training is open and drills cost nothing. */
export function trainingDayOn(c: Pick<CareerState, "unlocks">): boolean {
  return isStory(c) && (c.unlocks!.open.includes("training")) && trainingDayLeft(c).length > 0;
}

/** Is this beat due now (its moment has come)? */
function due(c: C, b: Beat, stars: number): boolean {
  const n = games(c);
  switch (b) {
    case "boots": return n === 0;
    case "boss": return n >= 1 && !c.achievements.includes("boss-meeting");
    case "training": return n >= 1;
    // Both drills done: the club shop's half-price first KIB can.
    case "candeal": return seenBeat(c, "training") && trainingDayLeft(c).length === 0;
    case "ready": return seenBeat(c, "training") && trainingDayLeft(c).length === 0 && n < 2;
    case "starpass": return stars >= 2 && n >= 1;
    case "can": return n >= 2;
    case "phone": return n >= 2;
    case "shop": return n >= 3;
    case "stats": return (c.careerStats?.goals ?? 0) >= 1;
    // The offer is in your messages, so it comes once you have a phone.
    case "sponsor": return seenBeat(c, "phone") && ((c.brands?.offers.length ?? 0) > 0 || (c.brands?.deals.length ?? 0) > 0);
  }
}

export function seenBeat(c: Pick<CareerState, "unlocks">, b: Beat): boolean {
  return !!c.unlocks?.seen.includes(`beat-${b}`);
}

/** The beat to show now, or null. `stars` = your star level (starsNow). */
export function storyBeat(c: C, stars: number): Beat | null {
  if (!isStory(c)) return null;
  for (const b of ORDER) if (!seenBeat(c, b) && due(c, b, stars)) return b;
  return null;
}

/** What each beat opens. */
const OPENS: Partial<Record<Beat, Feature[]>> = {
  training: ["training"],
  phone: ["phone", "relations"],
  shop: ["shop"],
  stats: ["stats", "achievements"],
  sponsor: ["sponsors"],
};

/** The beat was shown and its button pressed: mark it, open what it opens,
 *  and hand over what it gives (the can, the phone). */
export function ackBeat(c: CareerState, b: Beat): CareerState {
  if (!c.unlocks) return c;
  const opens = OPENS[b] ?? [];
  const u: CareerUnlocks = {
    ...c.unlocks,
    seen: [...c.unlocks.seen.filter((k) => k !== `beat-${b}`), `beat-${b}`,
      // The phone opens with no tour inside it; your card with no tour on it.
      ...(b === "phone" ? ["phone-tour", "help-phone"] : []), ...(b === "stats" ? ["help-stats"] : [])],
    open: [...c.unlocks.open, ...opens.filter((f) => !c.unlocks!.open.includes(f))],
  };
  let out: CareerState = { ...c, unlocks: u };
  if (b === "boots") out = { ...out, currentBoot: storyBoots() };
  if (b === "candeal") {
    const price = Math.min(Math.floor(out.money), firstCanDealPrice(out));
    out = { ...out, money: out.money - price, kibCans: { ...out.kibCans, basic: (out.kibCans?.basic ?? 0) + 1 } };
  }
  if (b === "can") out = { ...out, kibCans: { ...out.kibCans, basic: (out.kibCans?.basic ?? 0) + 1 } };
  if (b === "phone" && !out.achievements.includes("buy-phone")) out = { ...out, achievements: [...out.achievements, "buy-phone"] };
  return out;
}

/**
 * WHAT HOME LEAVES OUT AT THE VERY START (I2, Harry, 25 Dec 2026: "hide boxes,
 * cans and locked links"). A new player sees one clear job: tap Play.
 *   stats  the four number boxes, until your first game is played;
 *   cans   the three cans, until you get your first one (or the Shop opens,
 *          where you can buy one).
 * The Stats and Shop links follow their own locks (page.tsx). A career from
 * before the unlock order (no `unlocks`) always shows everything.
 */
export function homeHides(c: C & Pick<CareerState, "kibCans">): { stats: boolean; cans: boolean } {
  if (!c.unlocks) return { stats: false, cans: false };
  const cans = c.kibCans ?? { basic: 0, premium: 0, elite: 0 };
  const hadOne = seenBeat(c, "candeal") || seenBeat(c, "can") || cans.basic + cans.premium + cans.elite > 0;
  return { stats: games(c) === 0, cans: isStory(c) && !hadOne && !c.unlocks.open.includes("shop") };
}

/** A training-day drill was finished. */
export function recordTrainingDayDrill(c: CareerState, skill: string): CareerState {
  if (!trainingDayOn(c) || !TRAINING_DAY.includes(skill)) return c;
  const done = c.unlocks!.trainingDay ?? [];
  if (done.includes(skill)) return c;
  return { ...c, unlocks: { ...c.unlocks!, trainingDay: [...done, skill] } };
}

/** The first KIB can at half price: a Basic can is two weeks' wage, so half
 *  is one week's, which game 1 has just paid you (Mikey, 24 Oct 2026). */
export function firstCanDealPrice(c: Pick<CareerState, "contract">): number {
  return Math.max(1, Math.round(kibCanPrice(KIB_CANS[0], c.contract.wage) / 2));
}

/** The person, their words and the button, for the beat's sheet. */
/** The team-mate's old boots: the starter pair, 5 games left (Mikey, 24 Oct 2026). */
export const STORY_BOOT_GAMES = 5;
export function storyBoots(): CareerState["currentBoot"] {
  return { ...BOOTS_CATALOGUE[0], matches: STORY_BOOT_GAMES };
}

/** Who can stand behind a story card (I3, lib/star/storyPeople.ts). */
export type BeatPerson = "mate" | "gaffer" | "physio" | "chairman" | "agent";

export interface BeatText {
  /** The person talking: he stands behind the card and `line` is what he says, in quotes. */
  person?: BeatPerson;
  who: string; icon: string; title: string; line: string; button: string;
  /** A pair of boots to show, with what they give (the "boots" beat). */
  boot?: { name: string; pic: string; stats: string[]; games: number };
}

/** `day`: the day of your next match ("Saturday"), when the screen knows it. */
export function beatText(c: CareerState, b: Beat, day?: string): BeatText {
  const gaffer = c.manager?.name ? `The gaffer, ${c.manager.name}` : "The gaffer";
  const mate = teamMateName(c);
  switch (b) {
    case "boots": {
      const b = storyBoots();
      const stats = [b.power ? `Power +${b.power}` : "", b.technique ? `Technique +${b.technique}` : ""].filter(Boolean);
      return {
        person: "mate", who: mate, icon: "👟", title: "Have my old boots",
        line: `First game ${day ? `on ${day}` : "coming up"}? Have my old boots. They've got ${STORY_BOOT_GAMES} games left in them. Don't smell them.`,
        button: "Thanks!",
        boot: { name: b.name, pic: `/star/shop2d/items/boot-${b.baseId ?? b.id}-L${b.level ?? 1}.webp`, stats, games: STORY_BOOT_GAMES },
      };
    }
    case "boss": return { person: "gaffer", who: gaffer, icon: "🧢", title: "Come and see me", line: "You got through that, then. Come to my office. No, it's nothing bad. Just come to my office.", button: "Go to his office" };
    case "training": return { person: "gaffer", who: gaffer, icon: "🧢", title: "Time to train", line: "Right. Training. Two drills, Power and Technique. I just want to have a look at something.", button: "Go to training" };
    case "candeal": return { who: "The club shop", icon: "🥫", title: "Half price for you", line: "You look done in, love. First KIB can's half price today. It tops your energy up.", button: `Buy it for ${MONEY_SIGN}${formatMoney(firstCanDealPrice(c))}` };
    case "ready": return { person: "gaffer", who: gaffer, icon: "🧢", title: "You're ready", line: "That'll do. You're ready for the next one. Go on.", button: "Play" };
    // "Claim your reward" once the Star Pass has a reward at level 2 (the
    // level ladder is the next build); until then it shows the Pass.
    case "starpass": return { who: "Star Pass", icon: "⭐", title: "You levelled up", line: "", button: "Take a look" };
    // It comes after game 2 whatever your energy: it said "your energy is low" at 79 (sweep, 29 Oct 2026).
    // Already full (Mikey's phone test, 11 Nov 2026: "why do I have to use the can, I'm at full
    // energy"): the can is a gift to keep, not one to drink now.
    case "can": return (c.energy ?? 100) >= 100
      ? { person: "physio", who: "The physio", icon: "🩺", title: "One on the house", line: "Games take it out of you. Here, have a KIB can, it's free. Keep it for when you're tired. It tops your energy up.", button: "Thanks!" }
      : { person: "physio", who: "The physio", icon: "🩺", title: "One on the house", line: "Games take it out of you. Here, free KIB can. Drink it, it tops your energy up.", button: "Use the can" };
    case "phone": return { person: "mate", who: mate, icon: "📱", title: "Have my old phone", line: `${c.player.firstName}, I've got a new phone. D'you want my old one? It's only a bit cracked.`, button: "Thanks!" };
    case "shop": return { person: "chairman", who: "The chairman", icon: "💷", title: "Wages are in", line: "That's the wages in. The lads are all off to the shop. Go with them. Don't buy a boat.", button: "Tag along" };
    case "stats": return { person: "gaffer", who: gaffer, icon: "⚽", title: "Your first goal", line: "That's one. It's on your card. Your stats, records and achievements are open now.", button: "Got it" };
    case "sponsor": {
      const brand = c.brands?.offers[0]?.brand ?? "A brand";
      return { person: "agent", who: "Your agent", icon: "💼", title: "A brand wants you", line: `${brand} want to sponsor you. I said, who doesn't? The offer's in your messages, champ.`, button: "Open the phone" };
    }
  }
}

/** The team-mate who looks after you in the first hour (the boots, the phone). */
export function storyMate(c: CareerState) {
  const me = `${c.player.firstName} ${c.player.lastName}`;
  const mates = (c.squad ?? []).filter((p) => p.name !== me);
  return mates.length ? mates[3 % mates.length] : null;
}

function teamMateName(c: CareerState): string {
  const m = storyMate(c);
  return m ? `${m.shortName || m.name}, your team-mate` : "A team-mate";
}

/** The lock line for a feature on the story order (null = use the usual one). */
export function storyLockHint(c: Pick<CareerState, "unlocks">, f: Feature): string | null {
  if (!isStory(c)) return null;
  const hints: Partial<Record<Feature, string>> = {
    training: "After your first game",
    phone: "After your second game",
    relations: "After your second game",
    shop: "After your third game",
    stats: "Score your first goal",
    achievements: "Score your first goal",
  };
  return hints[f] ?? null;
}

/** Your agent's hello: the phone's first message on the story order. */
export function agentHello(c: Pick<CareerState, "unlocks" | "player">): string | null {
  if (!isStory(c) || !c.unlocks!.open.includes("phone")) return null;
  return `${c.player.firstName}! It's me. I'm your agent. Contracts, sponsors, all that, you don't touch it. You just play. Is this a bad time?`;
}
