/**
 * GOAL CELEBRATIONS AS CUT SCENES (docs/celebrations/PLAN.md). Each one is a PERFORMANCE: every man's whole body
 * for the few seconds it lasts, made together in the corner's own metres (tools/celebrations3d/ writes the clip
 * file and the paths in <id>.json beside this file), and a script that hangs the camera, the faces, the hands,
 * the grass and the sounds on its beats. The same script plays in any ground, light and kit.
 */
import type { CastMember, CutsceneScript, MoodId, Track, Vec3 } from "../types";
import slide from "./long-slide.json";

export type CelebrationId = "long-slide";

/** Where it happens: the ground's size, the light, and whose fans are in this corner. */
export interface CelebrationGround { capacity?: number; mood?: MoodId; end?: "home" | "away"; away?: string; away2?: string; seed?: number }

interface Performance { id: string; dur: number; moments: Record<string, number>; men: Record<string, { at: number; clip: string; fps: number; p: number[][] }> }

const RAD = Math.PI / 180;

/** Everyone in a performance: who he is, where he starts, and his clip on his path. */
function play(P: Performance): { cast: CastMember[]; tracks: Track[] } {
  const cast: CastMember[] = [], tracks: Track[] = [];
  for (const [id, m] of Object.entries(P.men)) {
    cast.push({ id, role: id === "you" ? "you" : "teammate", mark: [m.p[0][0], 0, m.p[0][1]], face: m.p[0][2] });
    tracks.push({ type: "clip", at: m.at, actor: id, clip: m.clip, raw: true, blendIn: 0 });
    tracks.push({ type: "travel", at: m.at, actor: id, dur: P.dur - m.at, fps: m.fps, p: m.p });
  }
  return { cast, tracks };
}

export function celebrationScene(id: CelebrationId, g: CelebrationGround = {}): CutsceneScript {
  const P = slide as unknown as Performance;
  const { cast, tracks } = play(P);
  const { hit, stop } = P.moments;
  return {
    id: `celebration-${id}`, title: "The Long Slide", duration: P.dur, seed: g.seed ?? 5, cuts: "own", clipFiles: [`celeb-${id}`],
    set: { location: "corner", mood: g.mood ?? "floodlit-night", look: "real", options: { capacity: g.capacity ?? 42000, end: g.end ?? "home", away: g.away ?? "#1d4ed8", away2: g.away2 ?? "#ffffff", nearX: 1, nearZ: -4, keyX: 0.55, keyY: 0.75, keyZ: 0.45 } },
    cast,
    tracks: [
      ...tracks,
      { type: "face", at: 0, actor: "you", expression: "elated", dur: P.dur },
      { type: "hand", at: hit - 0.2, actor: "you", hand: "both", pose: "spread", dur: stop - hit + 0.3 },
      { type: "hand", at: stop + 0.15, actor: "you", hand: "both", pose: "fist", dur: P.dur - stop },
      { type: "camera", at: 0, dur: hit, cut: "cut", name: "At his back", shot: { preset: "full", subject: { actor: "you" }, rail: { with: { actor: "you", pos: true, look: true, lag: 0.1 }, keys: [{ t: 0, pos: [-3.4, 0.7, 1.2], look: [0.6, 1.05, -0.1], lens: 28 }, { t: hit, pos: [-3.0, 0.5, 1.5], look: [0.5, 0.75, -0.1], lens: 28 }] } } },
      { type: "camera", at: hit, dur: P.dur - hit, cut: "cut", name: "At the lens", shot: { preset: "full", subject: { actor: "you" }, rail: { with: { actor: "you", look: true, lag: 0.08 }, keys: [{ t: 0, pos: [1.0, 0.42, 4.7] as Vec3, look: [0, 0.62, 0], lens: 32 }, { t: stop - hit, pos: [1.0, 0.45, 4.7], look: [0, 0.72, 0], lens: 32 }, { t: P.dur - hit, pos: [0.4, 0.7, 5.6], look: [0, 0.8, 0], lens: 32 }] } } },
      { type: "fx", fx: "turf", at: hit, dur: stop - hit, around: { actor: "you", local: [0, 0, 0.2] }, width: 0.26 },
    ],
  };
}

void RAD;
