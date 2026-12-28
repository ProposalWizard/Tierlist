import { PITCH_W, HALF_LEN } from "./pitch";
import { viewportFor, type Facing } from "./scenarioRender";

/**
 * HAND-BUILT MATCH SCENARIOS — THE DATA MODEL, NOTHING WIRED UP YET.
 *
 * Asked directly, and asked to build ONLY the authoring side first: could a
 * camera framing and a set of teammate/opponent positions be hand-placed,
 * saved, and later drawn from at random the way a corner or a free kick
 * already picks a starting shape? The answer worked out yes — the pieces
 * this needs already exist and agree with each other (a pool of authored
 * content, chosen from at random at runtime, is the exact same idea
 * `lib/star/media/templates.ts`'s post templates and `lib/star/dilemmas.ts`
 * already are) — but nothing here is READ by the real match engine. This is
 * the editor's own save format, built so you can place one scenario
 * completely, save it, and see it played back, before any of the hundred
 * are actually built or the game is asked to draw from any of them.
 *
 * Coordinates deliberately reuse `pitch.ts`'s own real-metre system (x: 0 at
 * the left touchline to PITCH_W=68 at the right; y: 0 at the goal line this
 * scenario faces, growing upfield) rather than a separate 0-100 scale
 * invented for the editor — that file is already "the single source of
 * truth... scenario building and rendering all read from here", so a
 * scenario built against real pitch metres is the one shape that could
 * eventually be handed straight to the real renderer with no translation
 * step, if this is ever actually wired in.
 */

export type ScenarioSide = "you" | "teammate" | "opponent";

/** What moment this scenario is a starting shape FOR. A different list from
 *  canvasEngineTest.ts's own SCENARIO_KINDS on purpose — that one names
 *  KINDS OF CHANCE (a volley, a cutback, a long-range strike), all of which
 *  start from open play already under way; this one names the dead-ball
 *  and kickoff MOMENTS a hand-placed starting shape actually makes sense
 *  for, which is a different question entirely. */
export const SCENARIO_KINDS = [
  "corner", "free_kick", "throw_in", "kickoff", "open_play",
] as const;
export type ScenarioMomentKind = (typeof SCENARIO_KINDS)[number];

export interface ScenarioPlayer {
  id: string;
  side: ScenarioSide;
  /** Metres from the left touchline, 0-68. */
  x: number;
  /** Metres from the goal line this scenario faces, growing upfield. */
  y: number;
  /** A free-text label only — "GK", "far post", whatever the editor finds
   *  useful when placing. Never read by anything that matters. */
  label?: string;
}

/**
 * The framing this scenario is viewed through — a rectangle over the real
 * pitch, exactly the shape canvasEngine.ts's own `Viewport` is (see
 * `scenarioRender.ts`, which shares its `Viewport`/`Facing` types with the
 * real match engine's own model on purpose). Requested directly, once the
 * editor started drawing the pitch the way a real match actually looks: a
 * free rotation angle had nothing to match it against, because the real
 * camera only ever turns in the three ways `facing` names below, never a
 * free degree — so an arbitrary tilt could show a scenario built at an
 * angle the game would never actually film it at.
 */
export interface ScenarioCamera {
  /** Centre of the framed view, in the same pitch metres as the players. */
  centerX: number;
  centerY: number;
  /** How much pitch the frame shows, in metres, along the LONGER (y) axis
   *  — the shorter axis is derived from the editor/canvas's own aspect
   *  ratio so the frame is never stretched. Smaller is a tighter shot. */
  viewHeight: number;
  /** "up" is the ordinary view (goal in front of you); "left"/"right" are
   *  the same quarter-turn a crossing situation is watched from in a real
   *  match — see canvasEngine.ts's own Facing. */
  facing: Facing;
}

export interface MatchScenario {
  id: string;
  /** Whatever the person building it wants to call it — "back post corner",
   *  "wide free kick, right side", nothing this reads structurally. */
  name: string;
  kind: ScenarioMomentKind;
  camera: ScenarioCamera;
  /** Kept in the save format for whenever this is actually wired into the
   *  real game — but in the editor itself it is never independently placed
   *  or selected: it always mirrors the "you" player's own position, kept
   *  in sync the moment he moves (ScenarioEditor.tsx), the same way the
   *  ball genuinely is at your feet a moment before you strike it. */
  ball: { x: number; y: number };
  players: ScenarioPlayer[];
  /** When this scenario was last saved — for sorting the list, nothing more. */
  updatedAt: number;
  /**
   * Where this shape was authored, when it was NOT hand-placed in the
   * Scenario Builder. Optional and purely informational — nothing reads it
   * to decide how to draw or play a scenario.
   *
   * The one real user today is the Scenario Gallery's base-scenario cards
   * (app/star-gallery-dev/page.tsx): those start from a REAL `buildScenario`
   * output at a fixed seed, so saving one has to remember which chance kind
   * and which seed it came from — `kind` above names dead-ball/kickoff
   * MOMENTS, a deliberately different list (see SCENARIO_KINDS' own note),
   * and cannot carry "this is the cutback at seed 1003". Keeping it here
   * rather than in a second table is what lets both tools share one pool.
   */
  source?: {
    /** "gallery" — the Scenario Gallery's version screen; "highlights" —
     *  Infinite Highlights' own editor. Each indexes only its OWN rows (by
     *  tool AND by id prefix), so the two pools never read each other's. */
    tool: "gallery" | "highlights";
    /** The canvasEngine chance kind this was built from. */
    kind: string;
    seed: number | null;
    /**
     * For a SIMULATED scenario (the gallery's Simulate button), the
     * `ChancePlan.id` the chance formula rolled — the other half of what it
     * takes to rebuild that exact picture from `{ kind, seed }` alone.
     * Absent on a hand-picked base version, which has no plan.
     */
    planId?: string | null;
    /**
     * A drawing Claude made that Harry has not picked yet: the list item it was
     * made for ("M18"). In the game only while that item is on in
     * authoredScenarios.ts's NEW_DRAWINGS. Approved = delete this field.
     */
    newFrom?: string;
  };
}

export function newScenarioId(): string {
  return `sc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/** A goal-line-facing scenario's usual working area: the attacking third,
 *  centred on goal. A sensible starting camera and a sensible starting
 *  spot for the ball and the You marker — all freely moved from there. */
/**
 * The one view height every scenario is framed at, hand-built or generated.
 *
 * Reported directly: "the goal and camera angle of the goal always need to be
 * the same... it should move up, down, left, right, but it should never really
 * change how it looks." 42 m is the engine's own frame (`VIEW_MIN_H` equals
 * `VIEW_MAX_H` there) and the chance formula's `FIXED_VIEW_H`, so all three now
 * agree. The camera still moves anywhere; it just never zooms.
 */
export const SCENARIO_VIEW_H = 42;

/**
 * Force a stored scenario back onto the one view height.
 *
 * A row saved before the camera was locked carries whatever zoom it was
 * authored at — anywhere from 10 m to 52.5 m — and would otherwise keep
 * drawing its goal at its own size forever. Applied on the way IN, at every
 * load, so there is nothing to migrate and a hand-edited JSON file cannot
 * reintroduce the bug either.
 */
export function normaliseScenarioCamera<T extends MatchScenario>(sc: T): T {
  if (sc.camera.viewHeight === SCENARIO_VIEW_H) return sc;
  return { ...sc, camera: { ...sc.camera, viewHeight: SCENARIO_VIEW_H } };
}

export function blankScenario(kind: ScenarioMomentKind = "corner"): MatchScenario {
  const nearGoal = kind === "corner" || kind === "free_kick" || kind === "throw_in";
  const ballY = kind === "kickoff" ? HALF_LEN : nearGoal ? 8 : HALF_LEN - 15;
  return {
    id: newScenarioId(),
    name: "Untitled scenario",
    kind,
    camera: {
      centerX: PITCH_W / 2,
      centerY: nearGoal ? 16 : ballY,
      // ONE VIEW HEIGHT, ALWAYS — see SCENARIO_VIEW_H. It used to be 40 near
      // goal and 55 elsewhere, and the Builder then let it be dragged anywhere
      // from 10 to 52.5, so every hand-built scenario had its own goal size.
      viewHeight: SCENARIO_VIEW_H,
      facing: "up",
    },
    ball: { x: kind === "corner" ? 2 : PITCH_W / 2, y: ballY },
    players: [
      { id: "you", side: "you", x: PITCH_W / 2, y: nearGoal ? 12 : ballY },
    ],
    updatedAt: Date.now(),
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Add one more body to the pitch, spread out so a freshly-added dot is
 * never sitting exactly on top of another one.
 *
 * Placed relative to the CURRENT CAMERA'S OWN FRAME, not the ball. Used to
 * be offset from `scenario.ball.x/y` — which, reported directly, made every
 * added player invisible and undraggable for a scenario (a corner, say)
 * whose ball sits nowhere near where the camera is actually centred: the
 * corner flag is at the touchline (x=2) while the default corner camera is
 * centred on the goalmouth (x=34), so the old offset math never landed
 * anywhere near the visible frame. A new player has to show up somewhere
 * you can actually see and drag him, so this is anchored to the viewport's
 * own centre instead, which is visible by construction.
 */
export function addPlayer(scenario: MatchScenario, side: ScenarioSide): MatchScenario {
  const cam = scenario.camera;
  const vp = viewportFor(cam.centerX, cam.centerY, cam.viewHeight, cam.facing ?? "up");
  const n = scenario.players.filter(p => p.side === side).length;
  const spread = (n % 5) - 2;
  const midX = (vp.x1 + vp.x2) / 2;
  const midY = (vp.y1 + vp.y2) / 2;
  const stepX = (vp.x2 - vp.x1) * 0.1;
  const sideOffset = (vp.x2 - vp.x1) * (side === "opponent" ? 0.15 : -0.15);
  return {
    ...scenario,
    players: [
      ...scenario.players,
      {
        id: newScenarioId(),
        side,
        x: clamp(midX + sideOffset + spread * stepX, 1, PITCH_W - 1),
        y: clamp(midY + (vp.y2 - vp.y1) * 0.08 + Math.floor(n / 5) * 3, 1, HALF_LEN * 2 - 1),
      },
    ],
  };
}
