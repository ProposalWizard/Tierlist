/**
 * SIDE MISSION 1: "YOUR BOOTS ARE AT HOME" (city build, step 1b, 31 Dec 2026; docs/plans/CITY_BUILD.md). The kit man
 * rings: your boots are still at your house and the manager names the team soon. Drive home, get out, take the boots off
 * your garden wall, drive back. In time: you start. A little late: the bench. Later still: he has picked another.
 * Or say no and play in borrowed boots.
 *
 * Pure numbers and words, no three.js and no React: played over free driving by components/star/DriveJobHud.tsx, tested
 * in tests/star/driveJob.mts. The time comes from the length of the road there and back, so every town is as fair.
 */
export type JobStage = "call" | "fetch" | "back" | "done";
/** What the manager does. */
export type JobEnd = "starts" | "bench" | "another" | "borrowed";
export interface Job { stage: JobStage; /** when the clock started (the drive's own seconds) */ t0: number; /** seconds you have */ allowed: number; /** how long it took, once done */ took: number; end: JobEnd | null }

export const BOOTS = {
  /** The pace the clock asks for along the road (m/s: about 27 mph, corners and all). */
  pace: 12,
  /** On top: getting out, picking the boots up, getting back in. */
  hands: 22,
  /** This late you are only on the bench; later still he has picked another. */
  grace: 20,
  /** On foot, this near the boots you have them (m). */
  reach: 1.4,
} as const;

/** Seconds for this road (metres, one way), in fives. */
export const timeFor = (oneWay: number): number => Math.round(((2 * oneWay) / BOOTS.pace + BOOTS.hands) / 5) * 5;

export const newJob = (): Job => ({ stage: "call", t0: 0, allowed: 0, took: 0, end: null });

export function answerJob(j: Job, yes: boolean, t: number, oneWay: number): Job {
  if (j.stage !== "call") return j;
  return yes ? { ...j, stage: "fetch", t0: t, allowed: timeFor(oneWay) } : { ...j, stage: "done", end: "borrowed" };
}

/** You gave it up on the way: the same borrowed boots. */
export const dropJob = (j: Job): Job => (j.stage === "fetch" || j.stage === "back" ? { ...j, stage: "done", end: "borrowed" } : j);

export interface JobNow { t: number; /** you, on foot, this far from the boots (null: not on foot) */ bagM: number | null; /** stopped at the training ground */ atGround: boolean }
export function stepJob(j: Job, n: JobNow): Job {
  if (j.stage === "fetch" && n.bagM !== null && n.bagM <= BOOTS.reach) return { ...j, stage: "back" };
  if (j.stage === "back" && n.atGround) { const took = n.t - j.t0, late = took - j.allowed; return { ...j, stage: "done", took, end: late <= 0 ? "starts" : late <= BOOTS.grace ? "bench" : "another" }; }
  return j;
}

/** Seconds left (under 0: late). */
export const leftOf = (j: Job, t: number): number => j.allowed - (t - j.t0);
export const clockOf = (s: number): string => { const n = Math.max(0, Math.ceil(s)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };

export const JOB_WORDS = {
  who: "The kit man",
  call: "Your boots aren't in the bag. They're still at your house, on the garden wall. The manager names his team soon.",
  yes: "I'll fetch them", no: "Lend me a pair",
  fetch: "Get your boots", back: "Back to training",
  end: {
    starts: { title: "You start", line: "Boots on, with time to spare. The kit man owes you one." },
    bench: { title: "You're on the bench", line: "The team was already on the wall when you ran in." },
    another: { title: "He picked another", line: "You were too late. Your shirt went to someone else today." },
    borrowed: { title: "You start, in borrowed boots", line: "Half a size too big. Your touch will feel it." },
  } as Record<JobEnd, { title: string; line: string }>,
};
