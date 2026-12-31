/** What every toy can do. The simulation only ever talks to toys through this. */
import type { Collider, Frame } from "./shapes";
import type { Ball, Sim } from "./sim";
import type { Ev } from "./types";
import type { V3 } from "./vec";

/** The hole you aim at: its middle, how big (a radius), which way it faces. A square one also says its half sides and which way the first runs. */
export interface Mouth { p: V3; r: number; n: V3; box?: [number, number]; u?: V3 }

/** A floor that slopes gently to one place (`q` = how far off it the ball is, along x and z): the ball rolls there by itself and stops. */
export function slopes(b: Ball, v: V3, qx: number, qz: number, dt: number) {
  const pull = (q: number, u: number) => { const a = -9 * q - 5 * u; return Math.max(-5, Math.min(5, a)) * dt; }; b.v.x += pull(qx, b.v.x - v.x); b.v.z += pull(qz, b.v.z - v.z);
}
export abstract class ToyBody {
  parts: Collider[] = [];
  /** True for things that only move by themselves and never touch the ball. */
  asleep = false;
  /** Does it move by itself? (then the moment of the kick matters) */
  clock = false;
  /** Its floor slopes to one place (see `slopes`): a ball that lands on it rolls there. */
  sags = false;
  /** What a ball can sit on and ride. */
  deck: Frame | null = null;
  constructor(readonly id: string, readonly kind: string) {}
  /** Move on by dt. Runs while you aim, too: the clock starts at every retry. */
  step(_dt: number, _s: Sim): void {}
  /** False if being hit is enough (a lamp): the ball is free to fly on. */
  keeps = true;
  /** Forces that are not a bounce (cloth, a trampoline). */
  ball?(dt: number, s: Sim): void;
  /** Did the ball just pass through or by? */
  cross?(from: V3, to: V3, s: Sim): void;
  /** Something happened (to anyone): how one thing sets off the next. */
  hear?(e: Ev, s: Sim): void;
  partOf?(part: string, ball: V3): string;
  /** The way in, if this can be a target: its middle, how wide it is, and which way it faces. */
  mouth(): Mouth | null { return null; }
  /** In, but still on its way down inside: it has not stopped yet, however slow it is. */
  loose?(b: Ball): boolean;
  /** Is the ball in and staying in? */
  holds(_b: Ball): boolean { return false; }
}
