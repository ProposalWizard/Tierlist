/**
 * THE REAL MATCH, READ FRAME BY FRAME — "same brain, new camera".
 *
 * Harry, 9 Oct 2026: "the top down also is obviously not the real game — you
 * need to update the actual 3D of the real base 2D engine." So a 3D picture
 * of the real game must be drawn FROM the real game: CanvasMatch runs every
 * chance exactly as always (the ball, the drag, the keeper, the scoring) and,
 * when a screen asks, hands over what it has just drawn: every man where the
 * 2D picture put him, the keeper and his dive, the ball with its height, the
 * aim arrow, and the camera (the frame on the pitch, which way it faces, its
 * tilt). A 3D view (lib/star/style3d/engineView.ts) draws that. It never
 * simulates anything and never writes back.
 *
 * How a screen asks: wrap EnginePlay in `<EngineFrameContext.Provider>`.
 * No prop on CanvasMatch, so the real career match and every test screen
 * mount it exactly as before; without a provider nothing here runs.
 *
 * Pitch metres, the engine's own frame: x across (0..68, goal centre 34),
 * y out from the goal line (goal line at 0), z up.
 */
import { createContext, type ReactNode } from "react";
import type { Facing, ScenarioKind, Vec2, Viewport, SaveKind } from "./canvasEngine";
import type { Tilt } from "./cameraTilt";

/** What a man is doing with the ball right now (the engine's action log). */
export interface EngineFrameAct {
  kind: string;
  mode?: string;
  save?: string;
  /** performance.now() / 1000 when it happened. */
  start: number;
}

export interface EngineFrameFigure {
  /** Who: "you", "follower", "run0", "mate1", "def2", "chase0"… (stable within a chance). */
  sid: string;
  /** The real player he is (his squad id), when the match knows: his looks go with him from chance to chance and from screen to screen. */
  who?: string;
  x: number;
  y: number;
  shirt: string;
  shorts: string;
  team: "us" | "them";
  /** Your own swing, held for a moment after the strike. */
  kick: boolean;
  /** +1 right foot, −1 left. */
  kickFoot: number;
  /** Your strike is made but the picture still waits at the ball (matchFeel.ts): seconds until it really goes. Absent once it has gone. For a 3D view's swing; the match does not read it. */
  kickIn?: number;
  /** A team-mate with the ball at his feet, about to strike it: seconds until he does. For a 3D view. */
  strikesIn?: number;
  act?: EngineFrameAct;
  star?: boolean;
  label?: string;
  /** The photo the 2D picture puts on his head. */
  face?: string;
  /** A man you are taking on (takeOn.ts): what his body tells you, the side (+1 to a higher x), and how far into it (0..1). */
  tell?: { kind: "lean" | "dive" | "sit"; dir: 1 | -1; k: number };
  /** You, with your body between the ball and your man: the point you turn to (side on, away from him). */
  shields?: { x: number; y: number };
  /** Drawn by the 2D picture. False: a man the 3D view may add (you, in open play, where 2D draws the ball as you). */
  drawn: boolean;
  /**
   * You, after your goal, once the run to the corner is over (lib/star/celebration.ts):
   * the 3D clip of the move you equipped and how far into it (s). The 3D view
   * plays exactly this frame of it; the 2D already moves him along the grass.
   */
  celeb?: { clip: string; t: number; loop: boolean };
  /**
   * You, on a dribble run: the skill move your last flick showed (lib/star/skillMoves.ts), the side it went
   * (+1 to a higher x, -1 to a lower) and which flick of the run it was. The 3D view plays it once per `n`.
   * A man who goes in for the ball on that run: how he is sold (skillMoves.ts SOLD) and the side he goes; `free` once you
   * are past him, when the run has no more use for him and he can go where his own feet take him.
   * `feint`: a step-over and no more: the foot goes round the ball and he runs on (`dir` is still the way it opens).
   */
  skill?: { id: string; dir: 1 | -1; n: number; free?: boolean; feint?: boolean; /** A turn on a planted foot, not a trick: from the way he is running, whichever that is. */ turn?: boolean; /** Made from the way he is running, whichever that is. */ own?: boolean; /** How much slower than its clip (an own move); and it carries on from the one before it, whose first part is the same. */ slow?: number; join?: boolean; /** How fast a man you have beaten comes after you (m/s). */ chase?: number } | null;
}

/** The marks the 2D picture lays on the grass during a dribble run, for a 3D view to lay on its own. */
export interface EngineFrameRun {
  /** The line to reach, across the pitch at `y`, from x0 to x1. */
  line: { y: number; x0: number; x1: number };
  /** By each man's feet: the side he shows you (`tell` null), or the one he is about to go (0, just starting, to 1, now). */
  arrows: { x: number; y: number; dir: 1 | -1; tell: number | null }[];
  /** Under each team-mate you can pass to: the colour says how hard the ball is. */
  rings: { x: number; y: number; color: string }[];
  /** The run's own clock against real time (it slows while a man winds up). */
  rate: number;
  /** The line is not painted on the grass (the new dribble is about the man, not the line). */
  bare?: boolean;
  /** You are running with the ball in the chance itself (lib/star/carry.ts): a press on the ball aims and kicks, any other steers. */
  carry?: boolean;
  /** How far the picture has come in for the skill move that is on (lib/star/skillZoom.ts), 0..1. */
  zoom?: number;
  /** You have come out of it with the ball (nobody took it off you). */
  through?: boolean;
}

export interface EngineFrameKeeper {
  /** The real keeper he is (his squad id), when the match knows. */
  who?: string;
  x: number;
  y: number;
  /** Lean while patrolling (m, signed). */
  dive: number;
  /** 0..1 once a save is being played. */
  saveLunge: number;
  saveDir: number;
  saveKind: SaveKind | null;
  idleT: number;
  shirt: string;
  shorts: string;
  face?: string;
  act?: EngineFrameAct;
  /**
   * Drawn by the 2D picture. False: a chance with no goal in its 2D frame
   * (build-up, midfield pass) still has a keeper in his goal, and a 3D camera
   * that shows the goal draws him there (Harry, 9 Oct 2026: "no goalie in the
   * goal on some"). A 3D view never frames its camera on an undrawn keeper.
   */
  drawn?: boolean;
}

/** The engine's keeper, as much of him as a frame needs. */
export interface KeeperLike {
  x: number; y: number; dive: number; saveLunge: number; saveDir: number;
  saveKind: SaveKind | null; idleT: number; who?: { id?: string; face?: string } | null;
}

/**
 * The keeper's frame record. EVERY frame of every chance with a keeper gets
 * one (the scene can switch him off: technique training has none); `drawn`
 * says whether the 2D picture shows him. Pure, so tests/star/engineFrameKeeper.mts
 * can check it for every chance kind.
 */
export function keeperFrame(
  k: KeeperLike, kit: { shirt: string; trim: string }, face: string | undefined,
  act: EngineFrameAct | undefined, drawn: boolean,
): EngineFrameKeeper {
  return {
    ...(k.who?.id ? { who: k.who.id } : {}), x: k.x, y: k.y, dive: k.dive, saveLunge: k.saveLunge, saveDir: k.saveDir, saveKind: k.saveKind,
    idleT: k.idleT, shirt: kit.shirt, shorts: kit.trim, face: k.who?.face ?? face, act, drawn,
  };
}

/** Whether this frame carries the keeper at all: always, unless the scene has taken him off. */
export const frameHasKeeper = (sceneKeeper: boolean | undefined): boolean => sceneKeeper !== false;

export interface EngineFrameCamera {
  /** The pitch rectangle the canvas shows (before the tilt). */
  viewport: Viewport;
  facing: Facing;
  /** The tilt the finished canvas is tipped back by (lib/star/cameraTilt.ts), null when flat. */
  tilt: Tilt | null;
  /** The canvas box, CSS px. */
  W: number;
  H: number;
}

export interface EngineFrame {
  /** performance.now() / 1000. */
  t: number;
  phase: string;
  kind: ScenarioKind;
  cam: EngineFrameCamera;
  /** The ball as drawn (null: none on the pitch this frame). */
  ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number; live: boolean; inNet: boolean } | null;
  /**
   * The keeper has caught it and Leo's "Keeper catches and dives" is on: a 3D view
   * puts the ball between the keeper's hands instead of where the match left it
   * (the match parks a caught ball 0.55 m up at his spot, which read as a ball
   * frozen in the air while he dived elsewhere; Leo, 28 Oct 2026).
   */
  keeperHolds?: boolean;
  /** Where a ball in the air will first land (the 2D's cross on the grass). */
  landing: (Vec2 & { /** Known, never marked: your header or volley (RUL-3D-041, no circles there). */ quiet?: boolean }) | null;
  keeper: EngineFrameKeeper | null;
  figures: EngineFrameFigure[];
  /** The aim arrow (drag or run-up): from the ball to its tip, and the power 0..1. */
  aim: { from: Vec2; to: Vec2; power: number } | null;
  /** The ring under the man on the ball (new view): where it is. */
  ring: Vec2 | null;
  /**
   * Live chances (lib/star/liveChance.ts): the spot you aim from while the pass
   * is still rolling in (the ball as drawn is not there yet). A press there
   * grabs the aim, as a press on the ball does. Absent: the ball is the grab.
   */
  grabAt?: Vec2 | null;
  /** Whose goal it was while the result is up. */
  goalSide: "us" | "them" | null;
  /** The goal is part of this picture (a keeper may stand in it). */
  goalInView: boolean;
  /**
   * The captain's orders, while you are the captain, the ball is at your feet
   * and the chance takes orders (null otherwise). A 3D view draws them on its
   * pitch and lets a tap on one of `pickable` reach the 2D canvas at his feet.
   */
  orders?: EngineFrameOrders | null;
  /**
   * A penalty / direct free kick run-up in progress: seconds in, and how long this
   * taker's run-up takes (runupStyles.ts). The 3D times its run-up clip off it.
   */
  runup?: { t: number; runS: number } | null;
  /**
   * The Golden Run-up's trail (lib/star/goldenTrail.ts), while it shows:
   * glowing gold dots in pitch metres (`h` above the grass, `life` 0..1
   * brightness, `size` ~0.5..1.4). Absent / null for every other run-up.
   */
  goldTrail?: { x: number; y: number; h: number; life: number; size: number }[] | null;
  /**
   * A lead-in replaying (CanvasMatch's `leadIn`: test pages only, never in the
   * real game). `lock`: how fixed the 2D camera is on the chance's own frame
   * (0 following the passes .. 1 fixed; lib/star/leadIn.ts leadInCamera).
   * `ball`, `keeper`, `at` (figure sid → spot): where the chance has them, so a
   * 3D camera of its own (a tight angle's) fixes on the chance's camera at the
   * same moment. Absent when no lead-in is playing.
   */
  leadIn?: EngineFrameLeadIn | null;
  /** After your goal: the run to the corner and your celebration are on (lib/star/celebration.ts). The 3D camera follows you. */
  celebrating?: boolean;
  /** Seconds left of the celebration (only while `celebrating`). */
  celebLeft?: number;
  /** A dribble run is on (or has just ended): its marks on the grass. */
  run?: EngineFrameRun | null;
  /** A cross to you (a header or volley hit on the pitch), from just before it is struck (t < 0) until you hit it: its clock (it reaches `spot` at t = D), where it was struck, and where it is just before it gets to you. For a 3D camera; the match does not read it. */
  air?: { /** How this kind of ball is met (style3d/eyeView.ts). */ feel?: { side?: number; lean?: number; down?: number; jumpers?: number }; t: number; D: number; spot: Vec2; from: Vec2; late: Vec2 & { z: number }; /** How high it is when it reaches you (m), and the move the match has you make (lib/star/aerialMoves.ts; none until you go up for a header). */ z?: number; move?: string | null; /** Seen and hit from your own eyes (airControl.ts "eyes"). */ eyes?: boolean; /** The ball u seconds after it was struck. */ at?: (u: number) => Vec2 & { z: number } } | null;
  /** Whose ground it is and who has come: the stands wear these (a 3D view only; the match does not read it). */
  clubs?: { home: { shirt: string; trim: string }; away: { shirt: string; trim: string } };
}

export interface EngineFrameLeadIn {
  lock: number;
  ball: Vec2;
  keeper: Vec2 | null;
  at: Record<string, Vec2>;
  /** How far in it is (s), and the whole of it, for a camera that plans its move (lib/star/leadIn.ts leadTrack). Read only. */
  t: number;
  track: ReturnType<typeof import("./leadIn").leadTrack>;
  /** You run on with the ball when it reaches you (lib/star/carry.ts), instead of standing over it. */
  runs?: boolean;
}

export interface EngineFrameOrders {
  /** The team-mates a tap can pick (figure sids: "run0", "follower" …). */
  pickable: string[];
  /** Runs already given: from where he stands to where he was sent. */
  runs: { from: Vec2; to: Vec2 }[];
  /** The man it gets laid off to (where he stands), or null. */
  relay: Vec2 | null;
  /** The drag in the thumb right now (a run being given), or null. */
  drag: { from: Vec2; to: Vec2 } | null;
}

export interface EngineFrameObserver {
  /** Keep drawing the 2D canvas but make it invisible (it still takes every touch). */
  hide2D?: boolean;
  /** Called once with the pitch box and its canvas: put a picture in it. Return a clean-up. */
  attach?: (wrap: HTMLDivElement, canvas: HTMLCanvasElement) => void | (() => void);
  /** Called after every frame the 2D picture draws. Read only: never change what it hands you. */
  onFrame: (f: EngineFrame) => void;
  /** Called each frame the commentary is up and no pitch is drawn: a good moment for slow work (the 2D match loads its kick screen here). */
  onQuiet?: (clubs: EngineFrame["clubs"], /** The other side's men on the pitch (squad ids). */ them?: readonly string[]) => void;
  /**
   * Hold the match (the in-match Settings is open): no step, no draw, the
   * commentary waits. Lifting it carries on exactly where it stopped.
   */
  hold?: boolean;
  /** …but keep drawing the still picture while held (a drill behind its "How it works" card). */
  holdPaint?: boolean;
  /**
   * The screen's picture is still being built (the 3D view loading). A lead-in
   * (CanvasMatch's `leadIn`) waits on its first frame until it is ready, so
   * the moves before the chance are seen in the picture they were asked for.
   */
  warming?: boolean;
  /** Where a spot on the pitch (x, y, z up; metres) is on this screen's picture, in client px, when it draws its own (the 3D view). */
  project?: (x: number, y: number, z: number) => { x: number; y: number } | null;
  /** Small buttons the screen puts in the match's stats bar, by the speaker (the 3D/2D switch, the cog). */
  chrome?: ReactNode;
  /**
   * The kick screen ("where do you strike it") shows the 3D pitch behind the ball, seen from the ball
   * looking down your aim, instead of its sky and turf picture (the 3D match and its test pages). The match reads this only to make that screen see-through; nothing else changes.
   */
  strike3d?: boolean;
  /** After the strike, the ball's flight plays at this share of real speed (0..1; the 3D match and its test pages). The physics steps are the same; only the clock is slower. */
  flightRate?: number;
  /** Your goal is followed by the run to the corner and your celebration even in a single chance (the Mini Soccer Star test page). In the game it only runs in a full match with the celebrations setting on. */
  celebrate?: boolean;
  /** A very short freeze as the boot meets the ball (Mini Soccer Star test page). */
  hitStop?: boolean;
  /** While you choose where to hit the ball, the man closing you down keeps coming at this share of real speed (0..1; the Mini Soccer Star test page). In the game the match holds still on that screen. */
  pressSlow?: number;
}

export const EngineFrameContext = createContext<EngineFrameObserver | null>(null);
