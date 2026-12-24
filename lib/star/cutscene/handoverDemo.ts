/**
 * HAND-OVER DEMOS (job I, 28 Nov 2026) — for the bench page and the stills only, never in a career.
 * A stand-in live talk laid out the way job H's talk3d.ts lays its talks out (you and him a metre
 * and a bit apart in the place, a medium-close on whoever talks: H's own numbers for the training
 * ground), and the same moment handed over to a story cut scene (handover.ts).
 *
 *   /star-3d-bench-dev/scene?scene=director&fixture=talk-watch&cam=old             the talk
 *   /star-3d-bench-dev/scene?scene=director&fixture=handover-watch-a&cam=old       "Lend him the money": the hand-over
 *   /star-3d-bench-dev/scene?scene=director&fixture=handover-watch-b&cam=old       "Tell the gaffer": the drive past
 *
 * (cam=old: the scripts' own shots; the film pass would re-open the talk on an establishing shot.)
 * When job H's talk3d lands, the real talk replaces `standInTalk` here; nothing else changes.
 */
import type { CutsceneScript, Track, Vec3 } from "./types";
import { storyScene } from "./storyScenes";
import { talkFrame, withHandover } from "./handover";

const HIM = "staff:kitman";
/** The second of the talk the choice is made at (he is talking). */
export const DEMO_AT = 6;

export function standInTalk(): CutsceneScript {
  const you: Vec3 = [0.5, 0, 1.5], him: Vec3 = [-0.75, 0, 2.3];
  const D = 20;
  const tracks: Track[] = [
    { type: "clip", actor: "you", at: 0, clip: "idle", loop: true },
    { type: "clip", actor: HIM, at: 0, clip: "talk", loop: true, blendIn: 0.3 },
    { type: "look", actor: "you", at: 0, dur: D, target: { actor: HIM, part: "eyes" }, amount: 0.95 },
    { type: "look", actor: HIM, at: 0, dur: D, target: { actor: "you", part: "eyes" }, amount: 0.95 },
    { type: "speak", actor: HIM, at: 0.4, dur: D - 1 },
    { type: "face", actor: HIM, at: 0, expression: "talking", amount: 0.6 },
    { type: "face", actor: "you", at: 0, expression: "focused", amount: 0.7 },
    { type: "camera", at: 0, dur: D, name: "Him", cut: "cut", shot: { preset: "medium-close", subject: { actor: HIM, part: "head" }, subject2: { actor: "you" }, move: "push", moveAmount: 0.1 } },
  ];
  return {
    id: "talk-standin", title: "A word (stand-in for the live 3D talk)", duration: D,
    set: { location: "training-ground", mood: "golden-hour" },
    cast: [{ id: "you", role: "you", mark: you, face: HIM }, { id: HIM, role: "physio", mark: him, face: "you" }],
    props: [], tracks, beats: [], seed: 7,
    source: { kind: "fixture", event: { kind: "mentor-advice", stakes: 0.4, emotion: "calm", intensity: 0.4 } },
  };
}

const handed = (id: string, ctx: Parameters<typeof storyScene>[1] = {}) => () => withHandover(storyScene(id, { otherRole: "physio", ...ctx }), talkFrame(standInTalk(), DEMO_AT)).script;

/** Story moments as the story player fills them (the story's own first quoted line, who the other person is). */
const moment = (id: string, ctx: Parameters<typeof storyScene>[1]) => () => storyScene(id, ctx);

export const HANDOVER_DEMOS: Record<string, () => CutsceneScript> = {
  "talk-watch": standInTalk,
  // The watch, the confession in the car park: "Lend him the money and get the watch back." / "Tell the gaffer."
  "handover-watch-a": handed("cs-hand-over", { where: "Thursday · the car park" }),
  "handover-watch-b": handed("cs-drive-past", { where: "Friday · the drive in" }),
  // five tagged story moments
  "moment-the-call-up": moment("cs-drive-call", { otherRole: "family", lines: [{ who: "Mum", text: "You're on the telly! The senior squad! Your nan's crying." }] }),
  "moment-hundred-balls-a": moment("cs-car-park", { otherRole: "mentor", where: "Drive over this week" }),
  "moment-hundred-balls-b": moment("cs-sofa-text", { otherRole: "mentor", lines: [{ who: "Letter from the kit man", text: "No hard feelings, I know how the last week goes." }] }),
  "moment-the-call-up-swap": moment("cs-kit-room", { otherRole: "rival" }),
  "moment-legends-boots": moment("cs-car-park", { otherRole: "mentor", where: "Saturday · the cage pitch, nine" }),
  // two standalone cut-scene beats (no talk: the scene is the beat)
  "standalone-hundred-balls": moment("cs-car-park", { otherRole: "mentor", where: "Half seven · the van" }),
  "standalone-the-last-number": moment("cs-tunnel", { where: "His first game · your old number" }),
};
