/**
 * THE PICTURE OF EACH KICK: a drawn chance as the game serves it → the story's (moments.ts says who stays). Pure.
 * The finished pictures are baked into pictures.json; `pictureFor` hands out a fresh copy every time, because the
 * match moves the men about in the one it is given.
 */
import type { Defender, Receiver, Runner, Scenario } from "../../canvasEngine";
import { CX } from "../../pitch";
import type { Extra, MomentPlan } from "./moments";
import { CAST, type CastId } from "./people";

const flipX = <T extends { x: number }>(p: T): T => ({ ...p, x: 2 * CX - p.x });
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/** The same drawing in a mirror (left becomes right). */
export function flipChance(s: Scenario): Scenario {
  const run = (r: Runner): Runner => ({ ...r, pos: flipX(r.pos), to: flipX(r.to) });
  const k = s.keeper;
  return {
    ...s,
    ball: flipX(s.ball), player: flipX(s.player), defenders: s.defenders.map(flipX), teammates: s.teammates.map(flipX), follower: flipX(s.follower),
    keeper: { ...k, x: 2 * CX - k.x, startX: 2 * CX - k.startX, targetX: 2 * CX - k.targetX },
    runner: s.runner ? run(s.runner) : null, secondaryRunners: s.secondaryRunners.map(run), passTarget: s.passTarget ? flipX(s.passTarget) : null,
    viewport: { ...s.viewport, x1: 2 * CX - s.viewport.x2, x2: 2 * CX - s.viewport.x1 },
    ...(s.facing === "left" ? { facing: "right" as const } : s.facing === "right" ? { facing: "left" as const } : {}),
  };
}

/** Off the pitch: where the engine itself parks a poacher it does not want. */
const PARKED = { x: -400, y: 400 };
/** Never a second picture laid off by itself: each kick of the story is one kick. */
const NO_CHAIN = 99;

const at = (s: Scenario, name: string): { x: number; y: number } | null =>
  name === "run" ? s.runner?.pos ?? null : name === "fol" ? s.follower : s.secondaryRunners[Number(name.slice(3))]?.pos ?? null;

/** The chance as the game serves it → the kick of the story. */
export function buildPicture(served: Scenario, plan: MomentPlan): Scenario {
  const s = plan.flip ? flipChance(clone(served)) : clone(served);
  const defenders: Defender[] = plan.def.filter((i) => s.defenders[i]).map((i) => {
    const p = plan.put?.[i];
    return p ? { ...s.defenders[i], x: p[0], y: p[1] } : s.defenders[i];
  });
  const mates: Runner[] = (plan.mates ?? []).flatMap((m) => {
    const p = m.put ? { x: m.put[0], y: m.put[1] } : at(s, m.at);
    if (!p) return [];
    return [{ pos: { x: p.x, y: p.y }, to: { x: p.x, y: p.y }, speed: 7, moving: false, role: "support" as const, sprint: false, ...(m.go ? { commandedTo: { x: m.go[0], y: m.go[1] } } : {}) }];
  });
  const k = s.keeper, kp = Array.isArray(plan.keeper) ? plan.keeper : [k.x, k.y];
  const receiver: Receiver | null = plan.finish === undefined ? s.receiver : plan.finish > 0 ? { skill: plan.finish, roleLabel: "the striker" } : null;
  return {
    ...s,
    ...(plan.you ? { player: { ...s.player, x: plan.you[0], y: plan.you[1] } } : {}),
    defenders, teammates: s.kind === "penalty" ? s.teammates : [],
    runner: mates[0] ?? null, secondaryRunners: mates.slice(1),
    passTarget: mates[0] && s.passTarget ? { ...mates[0].pos } : null,
    follower: { ...s.follower, ...PARKED, active: false, shot: false },
    keeper: { ...k, x: kp[0], y: kp[1], startX: kp[0], targetX: kp[0], ...(plan.rooted ? { done: true } : {}) },
    receiver, chainDepth: NO_CHAIN,
  };
}

/** Two decimals: a centimetre. A picture is about 1.2 KB. */
export function roundPicture(s: Scenario): Scenario {
  return JSON.parse(JSON.stringify(s, (_k, v) => (typeof v === "number" ? Math.round(v * 100) / 100 : v))) as Scenario;
}

export type PictureBook = Record<string, Scenario>;
let book: PictureBook | null = null;
/** The baked pictures, fetched once, before the kick-off card lifts. */
export async function loadPictures(): Promise<PictureBook> {
  if (!book) book = (await import("./pictures.json")).default as unknown as PictureBook;
  return book;
}
export const picturesReady = (): boolean => !!book;

/** A fresh copy of a moment's picture. */
export function pictureFor(matchId: string, momentId: string): Scenario | null {
  if (!book) return null;
  const s = book[`${matchId}.${momentId}`] ?? book["debut.left"];
  return s ? clone(s) : null;
}

/** The 3D's name for each man of a picture → the story man he is ("run0" → Marv's own name, which rolls Marv's face). */
export function namesOf(plan: MomentPlan): Record<string, string> {
  const out: Record<string, string> = {};
  (plan.mates ?? []).forEach((m, i) => { if (m.who) out[`run${i}`] = CAST[m.who].sid; });
  plan.def.forEach((d, i) => { const w = plan.foe?.[d]; if (w) out[`def${i}`] = CAST[w].sid; });
  return out;
}
export const extraSid = (e: Extra, i: number): string => (e.who ? CAST[e.who].sid : `watch${i}`);
/** Which team-mate (by the chance's own name) is this man? */
export const mateSid = (plan: MomentPlan, who: CastId): string | null => { const i = (plan.mates ?? []).findIndex((m) => m.who === who); return i < 0 ? null : `run${i}`; };
