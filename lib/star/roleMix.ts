/**
 * THE KIND OF CHANCE YOUR POSITION REALLY GETS (card M5, Dec 2026).
 *
 * Harry picked the real striker's mix on 21 Oct 2026; Mikey, 9 Oct: "Kane would
 * get less chances for one-on-ones … but gets the ball in deeper situations far
 * more often". Until now the match offered whatever suited the area the move
 * had reached, so three chances in ten were close in.
 *
 * Now an open-play chance is picked from your position's own mix first, and the
 * ball is put where that kind happens: a deep pass finds you in midfield, a
 * tight angle finds you in the box. The area, the side and the line of
 * commentary all move with it, so the radar and the picture still agree.
 *
 * Left alone: a set piece, a run with the ball, a break with space ahead and the
 * late charge, which are moments of their own. Your play style still tilts it
 * (the same tilt as the even deck, kindMix.ts DECK_STYLE), and so do your stats
 * and the gap to the other side, gently, as before.
 *
 * No position or no context (older callers): nothing here runs. It draws no
 * number from the match's own stream, so minutes and scores before your first
 * chance are the ones they always were.
 */
import type { ScenarioKind } from "./canvasEngine";
import type { HiddenMatchInputs, HiddenMatchState, Lane, ScenarioRequest, Zone } from "./hiddenMatch";
import { gapKindWeight, kindsForZone, skillKindWeight } from "./hiddenMatch";
import { DECK_STYLE, REAL_MIX } from "./kindMix";
import { newChancesOn } from "./newChances";
import { mulberry32 } from "./season";
import { isSwitchedOff } from "./switchedOffKinds";

type Mix = Partial<Record<ScenarioKind, number>>;
export type Role = "striker" | "winger" | "midfielder";

/**
 * Copies of each kind in one round. Deep = midfield pass, build-up, through ball.
 * Real touches (Wyscout public data, 35 m+ from goal / 18 to 35 m / nearer):
 *   central forward 58 / 30 / 12, wide forward 68 / 25 / 7
 *   (data/opendata/wyscout_shot_outcomes.json forward_touches_by_area),
 *   midfielder 71 / 22 / 6 (data/opendata/wyscout_roles.json, on_ball.MD).
 * The rounds below: striker 53 / 26 / 21 with headers and volleys counted as
 * near; winger 62 / 24 / 14; midfielder 67 / 24 / 10. A little more near goal
 * than the real game, so nobody goes a match without a shot.
 */
export const ROLE_MIX: Record<Role, Mix> = {
  striker: REAL_MIX,
  winger: {
    midfield_pass: 5, buildup: 4, through_ball: 4,
    byline_cross: 2, cutback: 2, long_range: 1,
    tight_angle: 1, one_on_one: 1, volley: 1,
  },
  midfielder: {
    midfield_pass: 6, buildup: 5, through_ball: 3,
    long_range: 3, cutback: 1, byline_cross: 1,
    one_on_one: 1, header: 1,
  },
};

export function roleOf(position: string | undefined): Role | null {
  switch ((position ?? "").toUpperCase()) {
    case "ST": case "CF": case "SS": return "striker";
    case "LW": case "RW": case "LM": case "RM": return "winger";
    case "CAM": case "AM": case "CM": case "CDM": case "DM": return "midfielder";
    default: return null;
  }
}

/**
 * The tilt on top of the even deck's, so a style shows inside one match (card
 * M64, Dec 2026: "too small to notice"). Defensive: you are on the ball deep,
 * mostly to keep it, and hardly ever in the box. Attacking: the box. Measured
 * with scripts/playstyle-measure.mts (striker, even sides): chances near goal a
 * match 1.4 / 1.8 / 2.0 before, about 1.1 / 1.8 / 2.3 with it.
 */
const STYLE_TILT: Record<string, Mix> = {
  defensive: { midfield_pass: 2.4, buildup: 2.4, through_ball: 1.2, one_on_one: 0.45, tight_angle: 0.45, cutback: 0.8, header: 0.6, volley: 0.6 },
  attacking: { one_on_one: 1.8, tight_angle: 1.7, cutback: 1.2, header: 1.3, volley: 1.3 },
};
const DEEP: ReadonlySet<ScenarioKind> = new Set<ScenarioKind>(["midfield_pass", "buildup", "through_ball"]);

/** Never the same kind twice running takes a little off the common kinds, which are
 *  the deep ones; this puts it back, so a striker comes out at the 53 in 100 meant. */
const DEEP_LIFT = 1.3;

/** Your play style's tilt on a kind: the even deck's copies against Balanced. */
export function styleTilt(style: string | undefined, kind: ScenarioKind): number {
  const own = style ? STYLE_TILT[style]?.[kind] : undefined;
  if (own !== undefined) return own;
  const s = (style && DECK_STYLE[style]) || {}, b = DECK_STYLE.balanced;
  return (s[kind] ?? 2) / (b[kind] ?? 2);
}

/** The weight of every kind for a role and a play style, switched-off kinds out. */
export function roleWeights(role: Role, style?: string, exclude: readonly ScenarioKind[] = []): [ScenarioKind, number][] {
  return (Object.entries(ROLE_MIX[role]) as [ScenarioKind, number][])
    .filter(([k]) => !isSwitchedOff(k) && !exclude.includes(k))
    .map(([k, w]): [ScenarioKind, number] => [k, w * styleTilt(style, k) * (DEEP.has(k) ? DEEP_LIFT : 1)])
    .filter(([, w]) => w > 0);
}

const ZONES: Zone[] = ["own_box", "defensive", "middle", "attacking", "box"];

/** The area nearest the ball where this kind happens, and the side it is on. */
export function placeFor(kind: ScenarioKind, zone: Zone, lane: Lane, wideLane: Lane): { zone: Zone; lane: Lane } {
  const at = ZONES.indexOf(zone);
  const near = ZONES.map((z, i) => ({ z, d: Math.abs(i - at) })).sort((a, b) => a.d - b.d);
  for (const { z } of near) {
    if (kindsForZone(z, lane).includes(kind)) return { zone: z, lane };
    const other: Lane = lane === "centre" ? wideLane : "centre";
    if (kindsForZone(z, other).includes(kind)) return { zone: z, lane: other };
  }
  return { zone, lane };
}

/** What you read before it, when the ball had to come to you somewhere else. */
export function movedLine(zone: Zone): string {
  switch (zone) {
    case "box": return "They work it into the box and find you";
    case "attacking": return "It comes to you around the edge of the area";
    default: return "You drop deep and get on the ball";
  }
}

/** A roll of its own, from where the match stands: the match's stream is untouched. */
function ownRoll(state: HiddenMatchState, inputs: HiddenMatchInputs): () => number {
  const m = Math.floor((state.momentum + 2) * 1e6);
  const h = (Math.imul(state.minute + 1, 0x9e3779b1) ^ Math.imul(m, 0x85ebca6b)
    ^ Math.imul(Math.round(inputs.teamStrength * 101 + inputs.oppStrength * 211 + state.userScore * 17 + state.oppScore * 31), 0xc2b2ae35)) >>> 0;
  return mulberry32(h);
}

/** The request as your position gets it, or null to leave it as it is. */
export function roleRequest(
  state: HiddenMatchState, inputs: HiddenMatchInputs, req: ScenarioRequest, style: string | undefined,
): ScenarioRequest | null {
  const role = roleOf(inputs.position);
  if (!role || !inputs.context || !newChancesOn()) return null;
  if (req.dribble || req.penaltyWon || req.lateCharge || req.kinds.length <= 1) return null;
  // A break with grass ahead of you stays a break (it can become a run with the
  // ball, dribbleDeal.ts); one that has already reached the box is dealt like the rest.
  if (req.pattern === "set_piece" || (req.pattern === "transition" && req.zone !== "box")) return null;
  const quality = Math.max(-1, Math.min(1, (inputs.teamStrength - inputs.oppStrength) / 40));
  const last = state.recentKinds?.[state.recentKinds.length - 1];
  const pool = roleWeights(role, style, req.deal?.exclude)
    .filter(([k]) => k !== last)
    .map(([k, w]): [ScenarioKind, number] => [k, w * gapKindWeight(k, quality) * skillKindWeight(k, inputs.context!.skills)]);
  if (!pool.length) return null;
  const roll = ownRoll(state, inputs);
  let x = roll() * pool.reduce((s, [, w]) => s + w, 0);
  let kind = pool[pool.length - 1][0];
  for (const [k, w] of pool) { x -= w; if (x <= 0) { kind = k; break; } }
  const pos = (inputs.position ?? "").toUpperCase();
  const wide: Lane = pos.startsWith("L") ? "left" : pos.startsWith("R") ? "right" : roll() < 0.5 ? "left" : "right";
  // Won back further up than where you get it: it was played back to you, so the
  // build-up you see does not start with that tackle.
  const at = placeFor(kind, req.zone, req.lane ?? "centre", wide);
  return {
    ...req, ...(req.regain && ZONES.indexOf(at.zone) < ZONES.indexOf(req.regain.zone) ? { regain: undefined } : {}),
    ...(at.zone !== req.zone && req.pattern ? { pattern: "settled" as const } : {}), zone: at.zone, lane: at.lane, kinds: [kind, kind],
    reason: at.zone === req.zone ? req.reason : movedLine(at.zone),
  };
}
