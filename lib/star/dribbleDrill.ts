import type { TakeOnReason } from "./takeOn";

/**
 * ONE DRIBBLE RUN AS A DRILL — the match's own top-down dribble, handed to a
 * feature (the trial's "Take him on", card G5).
 *
 * The run, the steering, the burst and the tackles are the match's
 * (CanvasMatch, firstPersonDribble.ts). A drill only names who you run at, and
 * is told how it ended instead of the match dealing the next chance.
 */
export interface DribbleDrill {
  /** The men, wave by wave: [1, 1, 1] is three men, one after another. */
  waveSizes: number[];
  seed: number;
  /** 0-100, how good they are. The match's own runs play 100. */
  oppStrength: number;
  /** Team-mates to pass to on the run. The match's own have some; a drill that is only about beating a man has 0. */
  mates: number;
  /** One man, the new dribble (takeOn.ts, RUL-3D-033): your dribbling and pace, how good he is, and why you take him on (absent: any). `waveSizes`, `oppStrength` and `mates` are not used then. /star-dribble-dev only. */
  takeOn?: { technique: number; pace: number; opp: number; reason?: TakeOnReason };
  /** The match goes on after a run (the chance it earned, a free kick, then the next run) instead of stopping there. */
  playsOn?: boolean;
  /** The run is over. The picture stays frozen where it ended. */
  onDone: (result: { cleared: boolean; beaten: number }) => void;
}
