/**
 * MSS HUD STORE (Mikey, 4 Dec 2026): what the 3D view tells the test page's
 * overlay (hint bubbles, pointing hand, the goal picture). Written by the 3D
 * view each frame ONLY while a Mini Soccer Star switch is on; read by
 * app/star-mss-dev. Kept free of three.js and React so tests can run it.
 */
import { useSyncExternalStore } from "react";

export interface MssHud {
  phase: string;
  kind: string;
  /** Aim power 0..1 while aiming, else 0. */
  power: number;
  /** A picture of the goal moment (a data URL), when one was taken. */
  goalPic: string | null;
}

const EMPTY: MssHud = { phase: "", kind: "", power: 0, goalPic: null };
let cur: MssHud = EMPTY;
const subs = new Set<() => void>();

export const mssHud = (): MssHud => cur;

/** Update the store; subscribers hear only when something changed. */
export function setMssHud(p: Partial<MssHud>): void {
  let changed = false;
  for (const k of Object.keys(p) as (keyof MssHud)[]) if (p[k] !== undefined && cur[k] !== p[k]) changed = true;
  if (!changed) return;
  cur = { ...cur, ...p };
  subs.forEach((f) => f());
}
export function resetMssHud(): void { cur = EMPTY; subs.forEach((f) => f()); }

const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useMssHud = (): MssHud => useSyncExternalStore(subscribe, mssHud, () => EMPTY);
