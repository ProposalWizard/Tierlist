import type { CareerState } from "./types";
import { formatMoney } from "./money";
import { tierWeeklyIncome } from "./economy";

/**
 * A dilemma's money, on the income ladder the rest of the game is priced
 * against.
 *
 * Every figure in this file was written before the 14 Sep 2026 rescale and
 * was missed by it, which made a "±3" a rounding error against a real wage.
 * The rescale that followed multiplied them by `MONEY_SCALE` — which fixed
 * that and left them derived from nothing, so they drifted straight back out
 * of proportion the moment economy.ts gave the game a real curve.
 *
 * They are now WEEKS OF INCOME: one unit is a tenth of a week, so the
 * match-fixing bribe (40) is four weeks' income and a signed shirt (3) is
 * about a third of one. Written as `cash(n)` exactly as before so the
 * original, hand-balanced RELATIVE values stay legible — a ±3 gesture is
 * still a small one next to a ±40 payday, which is the part that was
 * designed.
 *
 * ── THE ANCHOR, AND THE HONEST LIMITATION IN IT ──
 *
 * `DilemmaEffect.money` is static data — it is written into the catalogue
 * below and displayed by `DilemmaModal.tsx` without a career in hand — so it
 * has to be a real number of stars at the moment it is authored, which means
 * committing to ONE rung of a ladder that now runs 105x from bottom to top.
 * These are anchored at `elite` (Championship income), the point at which a
 * career is established enough for a billboard campaign or a casino night
 * with the squad to be plausible at all.
 *
 * The consequence, stated rather than hidden: a match-fixing offer reads as
 * genuinely life-changing to a lower-league player and merely useful to a
 * Premier League one. That is arguably right for a bribe and arguably wrong
 * for everything else, and the real fix is not a different anchor — it is to
 * make `money` a number of WEEKS, scale it in `applyEffects` (which does have
 * the career) and hand `DilemmaModal.tsx` the career so it can show a true
 * figure. That component is not this workstream's file, and dilemmas are
 * currently switched off (see app/star-dev/page.tsx), so this pass brings
 * them onto the curve and leaves that one step flagged.
 */
const DILEMMA_WEEKS_PER_UNIT = 0.1;
const cash = (n: number) =>
  Math.round(n * DILEMMA_WEEKS_PER_UNIT * tierWeeklyIncome("elite"));

export interface DilemmaEffect {
  money?: number;
  happiness?: number;
  matchFitness?: number;
  boss?: number;
  team?: number;
  fans?: number;
  sponsors?: number;
  fame?: number;
  /** Trust among the people who run football — see reputation.ts. */
  reputation?: number;
  /** A scandal: marks this season as not clean (costs the season-end
   *  reputation bonus). Scandals ADD fame — owners, 21 Sep 2026. */
  scandal?: boolean;
  pace?: number;
  power?: number;
  technique?: number;
  vision?: number;
  freeKick?: number;
}

export interface DilemmaChoice {
  label: string;
  effects: DilemmaEffect;
  narrative?: string;
}

export interface Dilemma {
  id: string;
  category: "team" | "manager" | "media" | "sponsor" | "partner" | "financial" | "training" | "fan" | "agent" | "lifestyle" | "charity";
  title: string;
  text: string;
  once?: boolean;
  when?: (c: CareerState) => boolean;
  choices: DilemmaChoice[];
}

export const DILEMMAS: Dilemma[] = [
  {
    id: "night-out",
    category: "team",
    title: "Taxi's At Eight",
    text: "\"You coming? You're coming. He's coming, lads.\" Nobody will tell you where. Nobody seems to know.",
    choices: [
      { label: "Get in the taxi", effects: { team: 8, boss: -3 }, narrative: "Home at four. You've got somebody else's shoe. The gaffer asks if you slept well. He asks twice." },
      { label: "Stay in", effects: { team: -3, boss: 2 }, narrative: "In bed by ten. Sixty-one messages. None of them make any sense." },
    ],
  },
  {
    id: "media-interview",
    category: "media",
    title: "Two Minutes",
    text: "A lad from the local paper has got you at the gate. \"Two minutes. So go on. Are you any good, then?\"",
    choices: [
      { label: "\"I'm learning. Slowly.\"", effects: { fans: 4, sponsors: 3, boss: 2 }, narrative: "The gaffer's read it. He's underlined \"slowly\"." },
      { label: "\"Best in the league, me.\"", effects: { fans: 6, sponsors: 5, team: -4, boss: -2 }, narrative: "It's up in the dressing room. They've drawn a crown on you. It's not a nice crown." },
      { label: "\"Got to go, sorry.\"", effects: { fans: -2 }, narrative: "It goes in anyway. It says you had to go." },
    ],
  },
  {
    id: "charity-appearance",
    category: "charity",
    title: "Forty Kids",
    text: "A kids' football charity wants you for a morning. Forty of them. One ball. They're trying to find another one.",
    choices: [
      { label: "Go down there", effects: { fans: 10, fame: 1, sponsors: 3, reputation: 2 }, narrative: "Your side loses 9-2. It's in the paper. One of them asks if you've thought about goal." },
      { label: "Send a signed shirt", effects: { money: cash(-3), fans: 3 }, narrative: "They've put it up in the hall. It's upside down, but it's up." },
      { label: "Say you can't", effects: { fans: -3, sponsors: -2 } },
    ],
  },
  {
    id: "manager-criticism",
    category: "manager",
    title: "Gaffer Wants A Word",
    text: "\"Shut the door. No, leave it. Do you like running?\" He's got a printout of you standing still.",
    choices: [
      { label: "\"I'll run more.\"", effects: { boss: 8 }, narrative: "\"Good. Keep the printout.\"" },
      { label: "\"I'm doing my job, gaffer.\"", effects: { boss: -8, team: 3 }, narrative: "\"Fine.\" He folds it up, very small. The lads heard. The lads are thrilled." },
    ],
  },
  {
    id: "sponsor-photoshoot",
    category: "sponsor",
    title: "Half A Day",
    text: "The boot people want you for some photos midweek. \"Half a day, tops.\" They've booked you a lunch and a tea.",
    when: (c) => c.relationships.sponsors > 20,
    choices: [
      { label: "Do the photos", effects: { money: cash(5), sponsors: 6, fame: 1 }, narrative: "Nine hours. Six of them were about a lace." },
      { label: "Cancel it", effects: { sponsors: -10, money: cash(-2) }, narrative: "\"No, that's fine. Honestly.\" They send you the bill for the lunch." },
    ],
  },
  {
    id: "bribe-offer",
    category: "financial",
    title: "A Man In The Car Park",
    text: "He knows your name and your car. \"Have a bad game next week. Everybody has one. You'd just be getting paid for yours.\"",
    choices: [
      { label: "Say no. Tell the club", effects: { boss: 8, fans: 6, fame: 1, reputation: 2 }, narrative: "Two people in suits ask you the same nine questions. It gets out by teatime." },
      { label: "Say nothing. Drive off", effects: {} },
      { label: "Take the money", effects: { money: cash(40), boss: -20, team: -15, fans: -25, fame: 3, reputation: -8, scandal: true }, narrative: "It's in a carrier bag. You keep checking the boot's locked." },
    ],
  },
  {
    id: "extra-training",
    category: "training",
    title: "Just You",
    text: "The technique coach stops you in the corridor. \"Extra hour this week. Just you. Bring your bad foot.\"",
    choices: [
      { label: "Go", effects: { technique: 2 }, narrative: "Two hundred balls, all with the wrong foot. He says well done once." },
      { label: "\"Not this week.\"", effects: {} },
    ],
  },
  {
    id: "fan-selfie",
    category: "fan",
    title: "At The Gate",
    text: "Nine kids at the training ground gate. Between them they've got one pen.",
    choices: [
      { label: "Stop and sign", effects: { fans: 8 }, narrative: "You sign eight shirts and a bus ticket. You've gone home with the pen." },
      { label: "Wave and keep going", effects: { fans: -3 } },
    ],
  },
  {
    id: "agent-transfer-talk",
    category: "agent",
    title: "Your Agent Rings",
    text: "\"Can you talk? Don't talk, just listen. There's a club. I'm not saying who. Shall I ring them back?\"",
    when: (c) => c.starRating >= 3,
    choices: [
      { label: "\"Go on. Ring them.\"", effects: { boss: -5, fame: 1, reputation: -2 }, narrative: "The gaffer knows by lunch. \"Nice chat with your agent?\"" },
      { label: "\"No. I'm all right here.\"", effects: { boss: 4, team: 2 } },
    ],
  },
  {
    id: "partner-dinner",
    category: "partner",
    title: "A Table",
    text: "\"I'm not annoyed. I'm just asking. When did we last eat at a table?\"",
    when: (c) => c.girlfriend !== null,
    choices: [
      { label: "Book somewhere", effects: { money: cash(-4), happiness: 10 }, narrative: "You both have the fish. Nobody gets a phone out till the bill." },
      { label: "\"Next week. Promise.\"", effects: { happiness: -8 }, narrative: "\"Fine.\"" },
    ],
  },
  {
    id: "financial-advisor",
    category: "financial",
    title: "The Money Man",
    text: "He's brought a folder with your name on it. \"Put a bit away. Forget about it. That's the whole trick.\"",
    when: (c) => c.money >= 30,
    choices: [
      { label: `Invest ${formatMoney(cash(20))}`, effects: { money: cash(-20), happiness: 3 }, narrative: "You sign in three places. You've forgotten about it by the car." },
      { label: "Keep it where it is", effects: {} },
    ],
  },
  {
    id: "young-fan-hospital",
    category: "charity",
    title: "The Children's Ward",
    text: "A lad on the children's ward wants to meet you. His mum's rung the club three times. She's sorry to keep ringing.",
    choices: [
      { label: "Go and see him", effects: { fans: 15, fame: 2, happiness: 8, reputation: 2 }, narrative: "He wants to know why you never pass. He's drawn it. A nurse puts the photo online." },
      { label: "Send a signed shirt", effects: { money: cash(-2), fans: 5 } },
    ],
  },
  {
    id: "training-injury",
    category: "training",
    title: "A Knock",
    text: "You've gone over in training. The physio's got hold of your foot. \"Does that hurt? Don't look at the gaffer. Look at me.\"",
    choices: [
      { label: "\"It's fine.\" Carry on", effects: { matchFitness: 4, technique: 1 } },
      { label: "\"Yeah. It hurts.\" Ice it", effects: { matchFitness: -8, boss: -2 } },
    ],
  },
  {
    id: "captain-argument",
    category: "team",
    title: "The Captain",
    text: "\"I'm not having a go. How far did you run today? I'm only asking. I ran eleven K. I'm 34.\"",
    when: (c) => c.relationships.team < 60,
    choices: [
      { label: "\"Sorry. I'll run.\"", effects: { team: 10 }, narrative: "\"Good lad.\" He's told everybody you said sorry before you've got your boots off." },
      { label: "\"I ran plenty.\"", effects: { team: -8, boss: -2 } },
    ],
  },
  {
    id: "gambling-invite",
    category: "lifestyle",
    title: "Card Night",
    text: "\"Round mine, after. Few of the lads. Bring some cash. Not loads. Actually, bring loads.\"",
    choices: [
      { label: "Play a few hands", effects: { money: cash(-5), team: 4 }, narrative: "You lose it all to a goalkeeper. He's wearing sunglasses. In his own kitchen." },
      { label: "\"I'm busy.\"", effects: { team: -2 } },
    ],
  },
  {
    id: "sponsor-launch",
    category: "sponsor",
    title: "Near The Boot",
    text: "There's a new boot and they want your face on it. \"Not on it. Near it.\" They've sent a drawing.",
    when: (c) => c.relationships.sponsors > 40,
    choices: [
      { label: "Do it", effects: { money: cash(20), sponsors: 10, fame: 2 }, narrative: "You're on the side of a bus. Your mum missed her stop looking at it." },
      { label: "Not this one", effects: { sponsors: -8 } },
    ],
  },
  {
    id: "manager-praise",
    category: "manager",
    title: "The Meeting Room",
    text: "The gaffer stops the meeting. \"See him? That's how you train.\" Everybody turns round. Somebody claps, slowly.",
    choices: [
      { label: "\"Cheers, gaffer.\"", effects: { boss: 6, happiness: 4 } },
    ],
  },
  {
    id: "media-controversy",
    category: "media",
    title: "You Never Said It",
    text: "The back page says you called a team-mate lazy. You didn't. He's read it. He's sat opposite you, eating a banana.",
    choices: [
      { label: "Tell everyone it's rubbish", effects: { fame: 1, team: 3, sponsors: -2 }, narrative: "They print that as well. Page 40. Under the crossword." },
      { label: "Say nothing. It'll go away", effects: { team: -6, fans: -3 } },
      { label: "Ring a solicitor", effects: { money: cash(-8), fame: 2, sponsors: -4 } },
    ],
  },
  {
    id: "fan-abuse",
    category: "fan",
    title: "In The Tunnel",
    text: "A man leans over the rail and tells you what he thinks of you. He's got a list. There's a camera on you.",
    choices: [
      { label: "Keep walking", effects: { fans: 3 } },
      { label: "Tell him what you think", effects: { boss: -6, fans: -8, fame: 2, sponsors: -3, reputation: -3, scandal: true } },
    ],
  },
  {
    id: "video-game-launch",
    category: "sponsor",
    title: "On The Cover",
    text: "A football game wants you on the front. One region only. \"Which region?\" \"We're still deciding.\"",
    when: (c) => c.starRating >= 3.5,
    choices: [
      { label: "Say yes", effects: { money: cash(25), fame: 3, sponsors: 8 }, narrative: "You're on billboards. They've given you somebody else's hair." },
      { label: "\"No, you're all right.\"", effects: {} },
    ],
  },
  {
    id: "sleep-issue",
    category: "lifestyle",
    title: "Two Hours' Sleep",
    text: "You've got your top on backwards. The gaffer hasn't said a word about it. He's just walking next to you.",
    choices: [
      { label: "Coffee. Get on with it", effects: { boss: -1 } },
      { label: "Ask to sit this one out", effects: { boss: -6 } },
    ],
  },
  {
    id: "youth-team-visit",
    category: "team",
    title: "Ten Minutes",
    text: "The academy want you to talk to the young ones. \"Ten minutes. Just tell them what it's like.\" There's twenty of them.",
    choices: [
      { label: "Go and talk to them", effects: { boss: 5, fans: 4 } },
      { label: "Send a message", effects: { boss: -1 } },
    ],
  },
];

export function pickDilemma(career: CareerState, rng: () => number): Dilemma | null {
  const eligible = DILEMMAS.filter((d) => {
    if (d.once && career.seenDilemmas.includes(d.id)) return false;
    if (d.when && !d.when(career)) return false;
    return true;
  });
  if (eligible.length === 0) return null;
  return eligible[Math.floor(rng() * eligible.length)];
}

export function applyEffects(career: CareerState, effects: DilemmaEffect): CareerState {
  const clamp = (n: number) => Math.max(0, Math.min(100, n));
  const next: CareerState = { ...career };
  if (effects.money !== undefined) next.money = Math.max(0, next.money + effects.money);
  if (effects.happiness !== undefined) next.happiness = clamp(next.happiness + effects.happiness);
  if (effects.matchFitness !== undefined) next.matchFitness = clamp(next.matchFitness + effects.matchFitness);
  if (effects.fame !== undefined) next.fame = Math.max(0, Math.min(100, next.fame + effects.fame));
  if (effects.reputation !== undefined) next.reputation = Math.max(0, Math.min(100, next.reputation + effects.reputation));
  if (effects.scandal) next.lastScandalSeason = next.season;
  next.relationships = { ...next.relationships };
  if (effects.boss !== undefined) next.relationships.boss = clamp(next.relationships.boss + effects.boss);
  if (effects.team !== undefined) next.relationships.team = clamp(next.relationships.team + effects.team);
  if (effects.fans !== undefined) next.relationships.fans = clamp(next.relationships.fans + effects.fans);
  if (effects.sponsors !== undefined) next.relationships.sponsors = clamp(next.relationships.sponsors + effects.sponsors);
  next.skills = { ...next.skills };
  if (effects.pace !== undefined) next.skills.pace = clamp(next.skills.pace + effects.pace);
  if (effects.power !== undefined) next.skills.power = clamp(next.skills.power + effects.power);
  if (effects.technique !== undefined) next.skills.technique = clamp(next.skills.technique + effects.technique);
  if (effects.vision !== undefined) next.skills.vision = clamp(next.skills.vision + effects.vision);
  if (effects.freeKick !== undefined) next.skills.freeKick = clamp(next.skills.freeKick + effects.freeKick);
  return next;
}
