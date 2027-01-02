/** The next world's files are fetched quietly while you are still in the last levels of this one, so the way into it never has to wait for them. */
import type { SetId } from "../../lib/toss/types";
import { asset } from "./asset";
import { ART } from "./worlds";

const had = new Set<SetId>();
/** Ask for all of them, two at a time, and let the browser keep them. Nothing here can fail out loud: if one does not come, it is asked for again when it is needed (scene/files.ts). */
export function ahead(set: SetId | undefined) {
  const F = set && ART[set]?.files; if (!F || had.has(set) || typeof fetch === "undefined") return; had.add(set); const text = !!(globalThis as { __TOSS_TEXT?: unknown }).__TOSS_TEXT, dir = "/mind-the-window/";
  const all = [...[F.set, ...F.shapes].map((x) => dir + x + (text ? ".txt" : "")), ...[F.sheet, F.ground, F.pano, F.sky].flatMap((x) => (x ? [dir + x] : [])), ...Object.entries(F.pics).map(([n, f]) => `${dir}${f}/${n}.webp`)];
  const next = async (): Promise<void> => { const u = all.shift(); if (!u) return; try { const r = await fetch(asset(u)); await r.arrayBuffer(); } catch { had.delete(set); } return next(); }; void Promise.all([next(), next()]);
}
