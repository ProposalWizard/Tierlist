/**
 * GOAL CELEBRATIONS AS CUT SCENES (docs/celebrations/PLAN.md). Each one is a PERFORMANCE: every man's whole body
 * for the few seconds it lasts, made together in the corner's own metres (tools/celebrations3d/ writes the clip
 * file and the paths in <id>.json beside this file), and a script that hangs the camera, the faces, the hands,
 * the grass and the sounds on its beats. The same script plays in any ground, light and kit.
 */
import type { CameraRail, CastMember, CutsceneScript, Expression, HandPose, MoodId, Track } from "../types";
import slide from "./long-slide.json";

export type CelebrationId = "long-slide";

/** Where it happens: the ground's size, the light, and whose fans are in this corner. */
export interface CelebrationGround { capacity?: number; mood?: MoodId; end?: "home" | "away"; away?: string; away2?: string; seed?: number }

interface Performance { id: string; dur: number; moments: Record<string, number>; men: Record<string, { at: number; clip: string; fps: number; p: number[][] }> }

/** Everyone in a performance: who he is, where he starts, and his clip on his path. */
function play(P: Performance): { cast: CastMember[]; tracks: Track[] } {
  const cast: CastMember[] = [], tracks: Track[] = [];
  let far = 0;
  for (const [id, m] of Object.entries(P.men)) {
    // a man who comes in later waits far up the pitch, out of every shot
    cast.push({ id, role: id === "you" ? "you" : "teammate", mark: m.at > 0 ? [-30 - 2 * far++, 0, 80] : [m.p[0][0], 0, m.p[0][1]], face: m.p[0][2] });
    tracks.push({ type: "clip", at: m.at, actor: id, clip: m.clip, raw: true, blendIn: 0 });
    tracks.push({ type: "travel", at: m.at, actor: id, dur: P.dur - m.at, fps: m.fps, p: m.p });
  }
  return { cast, tracks };
}

/** His face through the scene: [[from second, expression], …], each until the next. */
const faces = (actor: string, end: number, list: [number, Expression, number?][]): Track[] =>
  list.map(([at, expression, amount], i) => ({ type: "face", at, actor, expression, dur: (list[i + 1]?.[0] ?? end) - at + 0.12, blendIn: 0.12, ...(amount ? { amount } : {}) }));
/** A hand's shapes through the scene, the same way. */
const hands = (actor: string, hand: "L" | "R" | "both", end: number, list: [number, HandPose][]): Track[] =>
  list.map(([at, pose], i) => ({ type: "hand", at, actor, hand, pose, dur: (list[i + 1]?.[0] ?? end) - at + 0.1, blendIn: 0.14 }));
/** One operator, from `at` to `to`. */
const shot = (name: string, at: number, to: number, rail: CameraRail): Track =>
  ({ type: "camera", at, dur: to - at, cut: "cut", name, shot: { preset: "full", subject: { actor: "you" }, rail } });

type Beats = { title: string; key: [number, number, number]; near: [number, number]; tracks: (P: Performance) => Track[] };

const SCENES: Record<CelebrationId, { data: Performance; beats: Beats }> = {
  "long-slide": {
    data: slide as unknown as Performance,
    beats: {
      title: "The Long Slide", key: [0.55, 0.75, 0.45], near: [1, -4],
      tracks: ({ dur, moments: m }) => [
        // the run: a man with a camera on his heels, sinking as he drops; the cut comes with the knees
        shot("On his heels", 0, m.hit, {
          with: { actor: "you", pos: true, look: true, lag: 0.16 },
          keys: [
            { t: 0, pos: [-3.3, 0.95, 1.6], look: [0.7, 1.28, -0.25], lens: 40 },
            { t: m.off, pos: [-2.95, 0.62, 1.65], look: [0.6, 1.2, -0.2], lens: 41 },
            { t: m.hit, pos: [-2.75, 0.46, 1.65], look: [0.5, 0.86, -0.15], lens: 41 },
          ],
        }),
        // the slide: from the grass by the flag, long lens, opening as he comes at it; then up and round with the others
        shot("From the grass by the flag", m.hit, dur, {
          with: { actor: "you", look: true, lag: 0.1 },
          keys: [
            { t: 0, pos: [0.95, 0.34, 4.55], look: [0, 0.98, 0], lens: 104 },
            { t: 0.85, pos: [0.92, 0.34, 4.5], look: [0, 1.06, 0], lens: 74 },
            { t: m.stop - m.hit, pos: [0.85, 0.36, 4.42], look: [0, 1.1, 0], lens: 57 },
            { t: m.hit1 - m.hit, pos: [0.72, 0.42, 4.36], look: [0, 1.12, 0], lens: 54 },
            { t: m.land2 - m.hit, pos: [0.62, 0.52, 4.6], look: [-0.1, 1.16, 0.02], lens: 49 },
            { t: dur - m.hit, pos: [0.3, 0.66, 4.7], look: [-0.15, 1.18, 0.02], lens: 49 },
          ],
          kicks: [[0.02, 0.012], [m.stop1 - m.hit, 0.006]],
        }),
        ...faces("you", dur, [[0, "elated"], [m.off - 0.1, "determined"], [m.hit + 0.12, "elated"], [m.hit + 0.75, "eyes-closed", 0.8], [m.stop - 0.35, "elated"], [m.stop + 0.38, "shout"], [m.stop1 - 0.2, "grin"], [m.cheer - 0.12, "shout"], [m.cheer + 0.28, "elated"], [m.cheer + 0.36, "shout"], [m.cheer + 0.72, "elated"], [m.cheer + 0.8, "shout"]]),
        ...hands("you", "L", dur, [[0, "relax"], [m.off - 0.5, "spread"], [m.stop + 0.2, "fist"]]),
        ...hands("you", "R", dur, [[0, "relax"], [m.off - 0.5, "spread"], [m.stop + 0.2, "fist"], [m.stop1 - 0.3, "open"], [m.stop1 + 0.1, "flat"]]),
        ...faces("mate1", dur, [[0, "elated"], [m.stop1, "shout"], [m.stop1 + 0.4, "elated"], [m.cheer - 0.1, "shout"]]),
        ...hands("mate1", "L", dur, [[0, "open"], [m.stop1 - 0.2, "flat"]]),
        ...hands("mate1", "R", dur, [[0, "relax"], [m.hit1 - 0.8, "fist"]]),
        ...faces("mate2", dur, [[0, "elated"], [m.land2, "shout"], [m.land2 + 0.35, "grin"], [m.cheer - 0.1, "shout"]]),
        ...hands("mate2", "R", dur, [[0, "relax"], [m.land2 - 0.35, "open"], [m.land2, "grip"]]),
        ...hands("mate2", "L", dur, [[0, "relax"], [m.land2 - 0.6, "fist"]]),
        ...faces("mate3", dur, [[0, "elated"], [4.4, "shout"]]),
        ...hands("mate3", "both", dur, [[0, "relax"], [4.3, "spread"]]),
        { type: "fx", fx: "turf", at: m.hit, dur: m.stop - m.hit, around: { actor: "you", local: [0, 0, 0.2] }, width: 0.26 },
        { type: "fx", fx: "turf", at: m.hit1, dur: m.stop1 - m.hit1, around: { actor: "mate1", local: [0, 0, 0.2] }, width: 0.26, amount: 0.6 },
      ],
    },
  },
};

export const CELEBRATIONS = (Object.keys(SCENES) as CelebrationId[]).map((id) => ({ id, title: SCENES[id].beats.title, dur: SCENES[id].data.dur }));

export function celebrationScene(id: CelebrationId, g: CelebrationGround = {}): CutsceneScript {
  const { data: P, beats } = SCENES[id];
  const { cast, tracks } = play(P);
  return {
    id: `celebration-${id}`, title: beats.title, duration: P.dur, seed: g.seed ?? 5, cuts: "own", clipFiles: [`celeb-${id}`],
    set: {
      location: "corner", mood: g.mood ?? "floodlit-night", look: "real",
      options: { capacity: g.capacity ?? 42000, end: g.end ?? "home", away: g.away ?? "#1d4ed8", away2: g.away2 ?? "#ffffff", nearX: beats.near[0], nearZ: beats.near[1], keyX: beats.key[0], keyY: beats.key[1], keyZ: beats.key[2] },
    },
    cast,
    tracks: [...tracks, ...beats.tracks(P)],
  };
}
