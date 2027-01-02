/** The computer thinks here, beside the picture, so the screen never waits for him. Asked with the moves so far; answers with one move. */
import { newGame, play, type Side } from "./rules";
import { RIVALS, choose, history } from "./ladder";
import { Thinker } from "./think";

export interface Ask { id: number; first: Side; deal: number; moves: number[]; rival: number; ms: number }
export interface Answer { id: number; m: number; took: number }
let T: Thinker | null = null, last = -1;
export function answer(q: Ask): Answer { const t0 = Date.now(); T ??= new Thinker(); if (last !== q.rival || q.moves.length < 3) T.forget(); last = q.rival; const g = newGame(q.first, q.deal); for (const m of q.moves) play(g, m); const past = history(T, newGame(q.first, q.deal), q.moves); return { id: q.id, m: choose(T, g, RIVALS[q.rival], past, Math.random, q.ms), took: Date.now() - t0 }; }
if (typeof document === "undefined" && typeof postMessage === "function") addEventListener("message", (e: MessageEvent<Ask>) => postMessage(answer(e.data)));
