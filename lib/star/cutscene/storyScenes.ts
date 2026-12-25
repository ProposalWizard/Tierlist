/**
 * THE STORY CUT SCENES (job I, 28 Nov 2026): each library id (storySceneIds.ts) made into a script on
 * the one system: an event of its kind, filled in from the story moment (who the other person is, the
 * call or text's lines, the place and time), through `generateScript`. Same id + context + seed =
 * the same scene.
 *
 *   storyScene("cs-drive-call", { otherRole: "family", lines: [{ who: "Mum", text: "Are you coming Sunday?" }] })
 *
 * The 3D Scene Editor and the 3D Area list them (sceneList.ts); the bench page plays one with
 * ?scene=director&fixture=<id>.
 */
import type { ActorLook, CutsceneScript, Emotion, LocationId, Role, StoryEvent } from "./types";
import { generateScript } from "./generate";
import { STORY_SCENES_INFO, storySceneInfo } from "./storySceneIds";

export interface StorySceneCtx {
  /** Who the other person is (the people presets cast by role). */
  otherRole?: Role;
  /** The other person's own look flags (job U: a woman, life/women.ts herCast), so she is herself here too. */
  otherLook?: ActorLook;
  /** The call or the text (at most two lines are shown). */
  lines?: { who: string; text: string }[];
  /** A caption for the place and time. */
  where?: string;
  /** The set the story's own place is (a hand-over in the tunnel plays in the tunnel). */
  at?: LocationId;
  emotion?: Emotion;
  night?: boolean;
  seed?: number;
}

/** Each scene's feeling and stakes when the story gives none. */
const DEFAULTS: Record<string, { emotion: Emotion; stakes: number; lines?: { who: string; text: string }[]; where?: string }> = {
  "cs-drive-call": { emotion: "calm", stakes: 0.3, lines: [{ who: "On the phone", text: "Have you got a minute?" }, { who: "You", text: "I'm driving. Go on." }] },
  "cs-drive-past": { emotion: "sadness", stakes: 0.35 },
  "cs-car-park": { emotion: "calm", stakes: 0.25, where: "The training ground · 8:40" },
  "cs-dressing-room": { emotion: "tension", stakes: 0.35 },
  "cs-sofa-text": { emotion: "calm", stakes: 0.3, lines: [{ who: "Text", text: "You around tomorrow?" }] },
  "cs-canteen": { emotion: "calm", stakes: 0.25 },
  "cs-pub-corner": { emotion: "gratitude", stakes: 0.3 },
  "cs-tunnel": { emotion: "tension", stakes: 0.5 },
  "cs-physio-room": { emotion: "tension", stakes: 0.4 },
  "cs-doorstep": { emotion: "gratitude", stakes: 0.35 },
  "cs-kit-room": { emotion: "pride", stakes: 0.4 },
  "cs-bench": { emotion: "hunger", stakes: 0.45 },
  "cs-park-walk": { emotion: "calm", stakes: 0.3 },
  "cs-hand-over": { emotion: "gratitude", stakes: 0.5 },
  "cs-hand-over-medal": { emotion: "gratitude", stakes: 0.5 },
  "cs-hand-over-shirt": { emotion: "gratitude", stakes: 0.5 },
  "cs-hand-over-scarf": { emotion: "gratitude", stakes: 0.4 },
  "cs-handshake": { emotion: "gratitude", stakes: 0.4 },
  "cs-quiet-moment": { emotion: "sadness", stakes: 0.5 },
  "cs-anthem": { emotion: "pride", stakes: 0.9 },
  "cs-legend-handshake": { emotion: "inspired", stakes: 0.7 },
  "cs-number-retired": { emotion: "gratitude", stakes: 0.95 },
  "cs-testimonial-walkout": { emotion: "gratitude", stakes: 0.8 },
  "cs-guard-of-honour": { emotion: "pride", stakes: 0.9 },
  "cs-trophy-parade": { emotion: "joy", stakes: 1 },
  "cs-statue-unveiling": { emotion: "pride", stakes: 1 },
};

/** The event a story scene plays (for the generator and the music bed). */
export function storySceneEvent(id: string, ctx: StorySceneCtx = {}): StoryEvent {
  const info = storySceneInfo(id);
  if (!info) throw new Error(`no story cut scene "${id}"`);
  const d = DEFAULTS[id];
  const lines = id === "cs-drive-past" ? [] : ctx.lines?.length ? ctx.lines : d.lines;
  const h = info.handOver;
  const other = h?.otherRole ? { otherRole: h.otherRole } : { otherRole: ctx.otherRole, ...(ctx.otherLook ? { otherLook: ctx.otherLook } : {}) };
  return {
    ...(h && (ctx.at ?? h.at) ? { where: ctx.at ?? h.at } : {}),
    kind: info.kind, stakes: d.stakes, emotion: ctx.emotion ?? d.emotion, intensity: 0.6, night: ctx.night,
    // `record` tells the hand-over beat what changes hands ("shirt:you" = you give it)
    detail: { lines, where: ctx.where ?? d.where, ...other, ...(h ? { record: h.youGive ? `${h.item}:you` : h.item } : {}) },
  };
}

export function storyScene(id: string, ctx: StorySceneCtx = {}): CutsceneScript {
  const s = generateScript(storySceneEvent(id, ctx), ctx.seed ?? 1);
  const info = storySceneInfo(id)!;
  return { ...s, id: `story-${id}`, title: `${info.name} (story)` };
}

/** Every story scene as a no-argument maker (the bench page and the editor look scenes up by id). */
export const STORY_SCENES: Record<string, () => CutsceneScript> = Object.fromEntries(STORY_SCENES_INFO.map((s) => [s.id, () => storyScene(s.id)]));
