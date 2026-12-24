/**
 * THE HAND-OVER: a live 3D talk turns into a cut scene with no cut to black (job I, 28 Nov 2026).
 *
 * Harry, 28 Nov 2026: "Cut scenes are still big. When you get to certain points, the 3D scenes can
 * transition into cut scenes." The live talk (job H: lib/star/life/talk3d.ts → TalkWorld3D.tsx) is
 * itself a script on this director, in the same sets, with the same casting. So the hand-over is
 * exact, not a guess:
 *
 *   talk script + the second it is at  ─ talkFrame() ─▶ where each person stands, which shot is up
 *   cut scene + that frame             ─ withHandover() ─▶ the cut scene, starting from that frame:
 *     · the same place and light (the talk's set and mood);
 *     · the same people: the cut scene's other person takes the talk person's id and role, so the
 *       casting (castAll: by role and id) dresses him the same; both start where they stood;
 *     · the same camera: the talk's own shot is the first shot (its push carried on from where it was),
 *       then the camera glides (a blend) into the cut scene's first shot while the people step from
 *       their talk spots to their marks;
 *     · no fade from black at the start (the screen cross-fades the two pictures, which are the same).
 *
 * A cut scene in ANOTHER place (the drive after a talk in the canteen) cannot glide: it opens with a
 * soft cross-fade instead (the screen does that; `seamless` says which).
 */
import type { CameraTrack, CastMember, CutsceneScript, Track, Vec3 } from "./types";
import { compileScript, rootAt, cameraAt } from "./timeline";

export interface TalkFrame {
  location: CutsceneScript["set"]["location"];
  mood: CutsceneScript["set"]["mood"];
  /** Everyone in the talk at that second: id, role, where, which way. */
  people: { id: string; role: CastMember["role"]; pos: Vec3; yaw: number }[];
  /** The shot on screen at that second, starting at 0 with how far it had run (`played`), so its move carries on. */
  camera: CameraTrack | null;
}

/** The talk at second `t`: who stands where, and the shot. */
export function talkFrame(talk: CutsceneScript, t: number): TalkFrame {
  const C = compileScript(talk);
  const cam = cameraAt(C, t);
  return {
    location: talk.set.location, mood: talk.set.mood,
    people: C.cast.map((m) => { const r = rootAt(C, m.id, t); return { id: m.id, role: m.role, pos: r.pos, yaw: r.yaw }; }),
    camera: cam ? { ...cam.cur, at: 0, cut: "cut", played: [t - cam.cur.at + (cam.cur.played?.[0] ?? 0), cam.cur.played?.[1] ?? cam.cur.dur] } : null,
  };
}

/** How long the glide from the talk's shot into the cut scene takes. */
export const HANDOVER_LEAD = 1.1;

const shiftTrack = (tr: Track, by: number): Track => ({ ...tr, at: tr.at + by });

/** Swap one actor id for another everywhere in a script (cast, tracks, targets). Mark names are left alone. */
function renameActor(s: CutsceneScript, from: string, to: string): CutsceneScript {
  if (from === to) return s;
  return JSON.parse(JSON.stringify(s).split(`"${from}"`).join(`"${to}"`));
}

/**
 * The cut scene, starting from the talk's frame. `otherId` is the cut scene's other person ("other" in
 * the story scenes); he becomes the talk's person. Returns the script and whether it glides (same place).
 */
export function withHandover(cut: CutsceneScript, from: TalkFrame, otherId = "other"): { script: CutsceneScript; seamless: boolean } {
  const talkOther = from.people.find((p) => p.id !== "you");
  let s = cut;
  if (talkOther && s.cast.some((m) => m.id === otherId)) {
    s = renameActor(s, otherId, talkOther.id);
    s = { ...s, cast: s.cast.map((m) => (m.id === talkOther.id ? { ...m, role: talkOther.role } : m)) };
  }
  const noFadeIn = (tr: Track) => !(tr.type === "transition" && tr.kind === "fade-in" && tr.at < 0.05);
  if (s.set.location !== from.location || !from.camera) {
    return { script: { ...s, tracks: s.tracks.filter(noFadeIn) }, seamless: false };
  }
  const L = HANDOVER_LEAD;
  const C = compileScript(s);
  // For someone who was in the talk, the scene's own walk-in is already done: he is there. Where the
  // scene settles him (the end of his first walk, if it starts in the first 1.5 s) is where he steps to;
  // his places and that walk are dropped.
  const settle = new Map<string, number>();
  for (const p of from.people) {
    const mv = s.tracks.filter((tr) => tr.type === "move" && tr.actor === p.id && tr.at < 1.5).sort((a, b) => a.at - b.at)[0] as { at: number; dur: number } | undefined;
    settle.set(p.id, mv ? mv.at + mv.dur : 0.45);
  }
  const dropped = (tr: Track) => {
    if (tr.type !== "place" && tr.type !== "move") return false;
    const ts = settle.get(tr.actor);
    return ts !== undefined && tr.at < ts - 0.01;
  };
  const tracks: Track[] = s.tracks.filter(noFadeIn).filter((tr) => !dropped(tr)).map((tr) => shiftTrack(tr, L));
  const lead: Track[] = [];
  const cast = s.cast.map((m) => {
    const p = from.people.find((x) => x.id === m.id);
    if (!p) return m;
    // he starts where he stood in the talk, and steps to where the cut scene wants him
    const want = rootAt(C, m.id, settle.get(m.id) ?? 0).pos;
    const d = Math.hypot(want[0] - p.pos[0], want[2] - p.pos[2]);
    if (d > 0.12) lead.push({ type: "move", actor: m.id, at: 0.05, dur: Math.max(0.6, Math.min(L - 0.1, d / 1.2)), path: [want], gait: "walk", ease: 0.4 });
    return { ...m, mark: p.pos, face: (p.yaw * 180) / Math.PI };
  });
  // the talk's shot first (its move carrying on), then the cut scene's first shot blends in
  const cams = tracks.filter((tr): tr is CameraTrack => tr.type === "camera").sort((a, b) => a.at - b.at);
  if (cams[0]) { cams[0].cut = "blend"; cams[0].blend = 0.9; }
  const talkCam: CameraTrack = { ...from.camera, at: 0, dur: L, name: "The talk" };
  return {
    script: {
      ...s, id: `${s.id}-handover`, duration: s.duration + L,
      set: { ...s.set, mood: from.mood },
      cast, tracks: [talkCam, ...lead, ...tracks],
      beats: (s.beats ?? []).map((b) => ({ ...b, at: b.at + L })),
    },
    seamless: true,
  };
}
