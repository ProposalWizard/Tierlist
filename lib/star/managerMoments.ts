/**
 * TWO MANAGER MOMENTS THAT HAD NO SCREEN (Harry, 7 Oct 2026, MANAGER_PLAN.md §2).
 *
 *   1. MADE CAPTAIN. The armband used to be given silently (careerFlow.ts,
 *      `captaincyEarned`). Now careerFlow also sets `captainMomentPending`,
 *      and the next time you reach Home the manager tells you, once.
 *      The owner path (clubPowers.ts `appointSelfCaptain`) sets no flag: an
 *      owner who appoints himself needs no speech from his manager.
 *   2. DROPPED TO THE BENCH. Your last club match you started; this one
 *      the manager has you on the bench. On the pre-match screen he says why,
 *      with the real reason when there is one (energy, back from injury,
 *      a rival who has the shirt, your form, him).
 *
 * Pure rules and words only. The screens are in components/star/ManagerMoments.tsx.
 */
import type { CareerState, MatchStats } from "./types";
import type { SelectionVerdict } from "./selection";
import { MIN_ENERGY_TO_START, recentForm, shirtRival, shirtWon } from "./selection";
import { managerTalkStyle, type TalkStyle } from "./bossTalk";

export type LastPick = NonNullable<CareerState["lastPick"]>;
export type PickStatus = LastPick["status"];

// ── Recording what you were picked as ───────────────────────────────────────

/** After a club match you played in: did you start it, or come off the bench? */
export function pickAfterMatch(stats: Pick<MatchStats, "cameo" | "minutes">): LastPick {
  const fromBench = !!stats.cameo || (stats.minutes ?? 90) <= 0;
  return { status: fromBench ? "Substitute" : "1st Team" };
}

/** After a club match you missed. Injured: what you were stays, and we note
 *  you were out. Left out of the squad: you were "Squad". */
export function pickAfterMissed(prev: LastPick | undefined, injured: boolean): LastPick | undefined {
  if (injured) return prev ? { ...prev, injuredSince: true } : prev;
  return { status: "Squad" };
}

// ── 1. Made captain ─────────────────────────────────────────────────────────

/** The armband has just been given and he hasn't told you yet. */
export function captainMomentDue(career: Pick<CareerState, "captain" | "captainMomentPending">): boolean {
  return !!career.captain && !!career.captainMomentPending;
}

const CAPTAIN_LINES: Record<TalkStyle, string[]> = {
  press: [
    "You're my captain. Don't make a speech. Just be the last one running. If you stop, they all stop. I've seen it happen.",
    "The armband's yours. Don't lose it, we've only got the two. And get stuck in early. I want them all to see you do it.",
  ],
  possession: [
    "You're my captain. When it all goes daft out there, get on the ball. Just have it. Have it till they've calmed down.",
    "The armband's yours. You've got to talk now. You don't talk, do you? Well, start with the full-backs. They're easy.",
  ],
  low: [
    "You're my captain. If one of them wanders off, go and get him. You're like a sheepdog. I mean that nicely.",
    "The armband's yours. Ninety minutes, I want them all stood where I put them. You don't have to shout. You can point.",
  ],
  mid: [
    "You're my captain. You turn up, you do it, you go home. I've got lads who can manage one of those. Toss the coin, shake the hand, that's it.",
    "The armband's yours. I'm not making a fuss about it. You don't, so I won't. There's a form. Can you sign the form?",
  ],
};

/** His words when he gives you the armband. Fixed per career moment. */
export function captainLine(career: Pick<CareerState, "manager" | "season" | "week">): string {
  const style = managerTalkStyle(career.manager?.name ?? "The manager");
  const lines = CAPTAIN_LINES[style];
  return lines[(career.season * 7 + career.week) % lines.length];
}

// ── 2. Dropped to the bench ─────────────────────────────────────────────────

export type BenchReason = "injury" | "energy" | "rival" | "boss" | "form";

/** A fixture's own key, so the moment shows once even if you go Back and Play again. */
export function fixtureMomentKey(career: Pick<CareerState, "season">, f: { week: number; kind?: string; opponent: string }): string {
  return `${career.season}:${f.week}:${f.kind ?? "league"}:${f.opponent}`;
}

/** Why he dropped you, in the same order selectionFor decides it. */
export function benchReason(career: CareerState, energy: number): BenchReason {
  if (career.lastPick?.injuredSince) return "injury";
  if (energy < MIN_ENERGY_TO_START) return "energy";
  if (!shirtWon(career) && shirtRival(career)) return "rival";
  if (career.relationships.boss < 40) return "boss";
  return "form";
}

const BENCH_LINES: Record<BenchReason, ((c: CareerState) => string)[]> = {
  injury: [
    () => "How's it feel? Good. Yeah. You're on the bench. You've been out, and I can't have you blowing after ten minutes.",
    () => "You're back. Good. Bench today. Don't pull that face, you've only just got your legs.",
  ],
  energy: [
    () => "Did you sleep? You look like you slept on a bus. You're on the bench. Have some water.",
    () => "I've seen your numbers. You're shattered. Bench today, and then go home and lie down.",
  ],
  rival: [
    (c) => `${shirtRival(c)?.name ?? "He"} starts. You're on the bench. He's been good, hasn't he? He has. Get on there and annoy him.`,
    (c) => `I'm going with ${shirtRival(c)?.name ?? "him"}. You're on the bench. I might be wrong. I'm not. But I might be.`,
  ],
  boss: [
    () => "You're on the bench. You know why. I'm not doing this now. Are you doing this now?",
    () => "Bench. No, I'm not angry. I'm fine. Bench.",
  ],
  form: [
    (c) => `You're on the bench. It's your last few (${recentForm(c.form).toFixed(1)} average). I had it checked.`,
    () => "How's your mum? Good. You're on the bench. It's not been great, has it? No. It's not been great.",
  ],
};

/** One closing line in his own voice (bossTalk's style off his name). */
const BENCH_TAIL: Record<TalkStyle, string> = {
  press: "When you come on, run at something.",
  possession: "When you come on, don't just boot it.",
  low: "When you come on, stand where he was stood.",
  mid: "When you come on, just be normal.",
};

export interface BenchMoment { key: string; reason: BenchReason; text: string }

/**
 * Fires only when the last club match you STARTED and this one has you on the
 * bench. Not sub → sub, not when you're injured or out of the squad, not for
 * an international (another manager), and not twice for one fixture.
 */
export function benchMomentFor(
  career: CareerState,
  verdict: Pick<SelectionVerdict, "status"> | null,
  fixture: { week: number; kind?: string; opponent: string },
  energy: number = career.energy,
): BenchMoment | null {
  if (!verdict || verdict.status !== "Substitute") return null;
  if (fixture.kind === "international") return null;
  if (career.lastPick?.status !== "1st Team") return null;
  const key = fixtureMomentKey(career, fixture);
  if (career.benchMomentSeen === key) return null;
  const reason = benchReason(career, energy);
  const lines = BENCH_LINES[reason];
  const line = lines[(career.season * 5 + fixture.week) % lines.length](career);
  const style = managerTalkStyle(career.manager?.name ?? "The manager");
  return { key, reason, text: `${line} ${BENCH_TAIL[style]}` };
}
