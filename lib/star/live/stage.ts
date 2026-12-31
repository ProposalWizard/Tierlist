/**
 * PRO CAREER: THE STAGE. Turns one written scene (story.ts) into a script for the
 * game's own cut-scene director (lib/star/cutscene, imported and never edited):
 * a place, you and whoever you're with, and a shot for every line. Each line gets
 * a long stretch of its own, so the picture keeps breathing for as long as you
 * take to read it. No three.js here.
 */
import { LOCATIONS } from "../cutscene/presets/locations";
import type { CameraTrack, CareerContext, CastMember, CutsceneScript, Expression, LocationId, MoodId, PropSpec, Role, Track, Vec3 } from "../cutscene/types";

export type Place = "park" | "rainpark" | "office" | "dressing" | "tunnel" | "home" | "press" | "pitch" | "night" | "canteen" | "pub" | "street" | "garden";
export type Face = Expression;
export interface Actor { id: string; role: Role; /** A woman: what she wears and how old she is. */ her?: { role: string; age: number } }
export interface Take { /** Who is speaking: you, the other one, or nobody. */ who: "you" | "them" | "none"; text: string; face?: Face; shot?: "wide" | "close" | "hero"; /** Who to look at, when it isn't the one speaking. */ on?: "you" | "them" }
export interface Stage { script: CutsceneScript; career: CareerContext; /** Seconds each line owns. */ each: number }

interface Set { at: LocationId; mood: MoodId; you: Vec3 | string; them: Vec3 | string; sit?: boolean; props?: PropSpec[]; wide: { pos: Vec3; look: Vec3; lens: number }; /** Your own clothes, not the kit. */ plain?: boolean }
const chairs = (a: string, b: string): PropSpec[] => [{ id: "chairY", kind: "chair", at: a, yaw: 180 }, { id: "chairB", kind: "chair", at: b, yaw: 0 }];
const SETS: Record<Place, Set> = {
  park: { at: "training-ground", mood: "golden-hour", you: [0.5, 0, 1.5], them: [-0.75, 0, 2.3], wide: { pos: [3.4, 1.9, 5.6], look: [-0.1, 0.9, 1.8], lens: 28 } },
  rainpark: { at: "training-ground", mood: "overcast", you: [0.5, 0, 1.5], them: [-0.75, 0, 2.3], wide: { pos: [3.4, 1.9, 5.6], look: [-0.1, 0.9, 1.8], lens: 28 } },
  office: { at: "office", mood: "golden-hour", you: "chair.you", them: "chair.boss", sit: true, props: chairs("chairpos.you", "chairpos.boss"), wide: { pos: [1.7, 1.55, 1.9], look: [-0.1, 0.95, -0.2], lens: 24 } },
  dressing: { at: "dressing-room", mood: "interior-warm", you: [-0.7, 0, 0.6], them: [0.55, 0, -0.2], wide: { pos: [1.7, 1.8, 2.7], look: [-0.2, 1.0, 0.1], lens: 24 } },
  tunnel: { at: "tunnel", mood: "floodlit-night", you: [-0.5, 0, 6.2], them: [0.45, 0, 7.0], wide: { pos: [0.7, 1.6, 10.6], look: [-0.05, 1.1, 6.6], lens: 28 } },
  home: { at: "lounge", mood: "interior-warm", you: "sofa.you", them: "sofa.other", sit: true, plain: true, wide: { pos: [1.5, 1.45, 1.5], look: [0, 0.8, -1.3], lens: 28 } },
  press: { at: "press-room", mood: "interior-cool", you: [-0.6, 0, 2.2], them: [0.6, 0, 2.0], wide: { pos: [2.3, 1.7, 4.6], look: [0, 1.0, 1.9], lens: 28 } },
  pitch: { at: "pitch", mood: "golden-hour", you: [-0.6, 0, 18.5], them: [0.6, 0, 19.3], wide: { pos: [3.6, 1.7, 23], look: [0, 1.1, 18.5], lens: 26 } },
  night: { at: "pitch", mood: "floodlit-night", you: [-0.6, 0, 18.5], them: [0.6, 0, 19.3], wide: { pos: [3.6, 1.7, 23], look: [0, 1.1, 18.5], lens: 26 } },
  canteen: { at: "canteen", mood: "interior-warm", you: "chair.you", them: "chair.other", sit: true, wide: { pos: [-0.9, 1.6, 1.6], look: [-2.6, 0.85, -1.0], lens: 28 } },
  pub: { at: "pub", mood: "interior-warm", you: "chair.you", them: "chair.other", sit: true, props: chairs("chairpos.you", "chairpos.other"), wide: { pos: [2.0, 1.6, 2.0], look: [-0.1, 0.9, 0], lens: 26 } },
  street: { at: "street", mood: "golden-hour", you: [-0.5, 0, 1.0], them: [0.6, 0, 0.3], wide: { pos: [3.2, 1.7, 4.6], look: [0, 1.1, 0.4], lens: 28 } },
  garden: { at: "garden", mood: "golden-hour", you: [-0.55, 0, 1.4], them: [0.6, 0, 0.6], wide: { pos: [2.8, 1.6, 4.6], look: [0, 1.0, 1], lens: 28 } },
};
export const EACH = 40;
/** Seconds of talking for a line: about as long as it takes to say. */
export const saying = (t: string) => Math.min(7, 0.7 + t.length * 0.052);

export interface Dress { name: string; shirt: string; trim: string; club: string; foe?: { shirt: string; trim: string; club: string }; skin: string; hair: string; boss: string }
export const dressed = (d: Dress): CareerContext => ({ player: { name: d.name || "You", surname: (d.name || "You").split(" ").slice(-1)[0], number: 9, skin: d.skin, hair: d.hair }, club: { name: d.club, shirt: d.shirt, trim: d.trim }, opponent: d.foe ? { name: d.foe.club, shirt: d.foe.shirt, trim: d.foe.trim } : undefined, manager: { name: d.boss }, home: true });

/** One scene, laid out. `phone`: you're on your own and they're on the other end of it. */
export function stageOf(o: { id: string; place: Place; them: Actor | null; phone?: boolean; takes: Take[]; dress: Dress; /** A tall screen: he stands above the panel, not beside it. */ tall?: boolean; /** Seconds a line owns, when it is not the usual. */ each?: number }): Stage {
  const s = SETS[o.place], alone = !o.them || !!o.phone, H = o.each ?? EACH, D = Math.max(1, o.takes.length) * H, T = o.them?.id ?? "", sit = !!s.sit, sofa = s.at === "lounge" || s.at === "canteen";
  const pt = (p: Vec3 | string): Vec3 | null => (typeof p === "string" ? LOCATIONS[s.at].marks[p]?.pos ?? null : p), a = pt(s.you), b = pt(s.them);
  const cast: CastMember[] = [{ id: "you", role: "you", mark: s.you, ...(s.plain ? { look: { outfit: "casual" } } : {}), ...(sit ? {} : { face: alone ? 20 : T }) } as CastMember];
  if (!alone && o.them) cast.push({ id: T, role: o.them.role, mark: s.them, ...(sit ? {} : { face: "you" }), ...(o.them.role === "rival" && !["tunnel", "night", "pitch", "rainpark"].includes(o.place) ? { look: { outfit: "casual" } } : {}), ...(o.them.her ? { look: { female: true, womanRole: o.them.her.role, age: o.them.her.age, personId: T } } : {}) } as CastMember);
  const props = [...(s.props ?? []).filter((p) => !alone || p.id !== "chairB"), ...(o.phone ? [{ id: "phone", kind: "phone" } as PropSpec] : [])], suit = o.them?.role === "manager" || o.them?.role === "agent" || o.them?.role === "chairman";
  const tracks: Track[] = [];
  if (o.phone) tracks.push({ type: "prop", prop: "phone", at: 0, action: "attach", actor: "you", hand: "R" });
  if (!alone) tracks.push({ type: "look", actor: "you", at: 0, dur: D, target: { actor: T, part: "eyes" }, amount: 0.9 }, { type: "look", actor: T, at: 0, dur: D, target: { actor: "you", part: "eyes" }, amount: 0.9 });
  // the talking shots: over one's shoulder at the other, always from the same side of the line between them
  const over = (from: Vec3, to: Vec3, near: boolean): CameraTrack["shot"] => {
    const dx = to[0] - from[0], dz = to[2] - from[2], L = Math.hypot(dx, dz) || 1, d = [dx / L, dz / L], r = [d[1], -d[0]], k = from === a || s.at === "office" ? 1 : -1; // the office: always from the window side, clear of the lamp
    // side by side on a sofa there is no shoulder to look over: from in front of them both
    if (sofa) return { preset: "medium-close", subject: { point: [to[0], 1.0, to[2]] }, fixed: { pos: [to[0] + (from[0] - to[0]) * 0.75, 1.22, to[2] + (near ? 1.25 : 1.6)], look: [to[0], 0.98, to[2]], lens: near ? 46 : 38 } };
    // seated: round the side of the chair, not over the back of it
    if (sit) return { preset: "medium-close", subject: { point: [to[0], 1.02, to[2]] }, fixed: { pos: [from[0] + d[0] * (near ? 0.42 : 0.2) + r[0] * (near ? 0.5 : 0.78) * k, 1.3, from[2] + d[1] * (near ? 0.42 : 0.2) + r[1] * (near ? 0.5 : 0.78) * k], look: [to[0], 0.97, to[2]], lens: near ? 31 : 30 }, move: "push", moveAmount: 0.06 };
    return near ? { preset: "medium-close", subject: { point: [to[0], 1.4, to[2]] }, fixed: { pos: [from[0] + d[0] * 0.12 + r[0] * 0.52 * k, 1.58, from[2] + d[1] * 0.12 + r[1] * 0.52 * k], look: [to[0], 1.36, to[2]], lens: 40 }, move: "push", moveAmount: 0.08 }
      : { preset: "ots", subject: { point: [to[0], 1.4, to[2]] }, fixed: { pos: [from[0] - d[0] * 0.95 + r[0] * 0.46 * k, 1.66, from[2] - d[1] * 0.95 + r[1] * 0.46 * k], look: [to[0], 1.2, to[2]], lens: 40 } };
  };
  const solo = (near: boolean): CameraTrack["shot"] => (a ? { preset: "medium", subject: { point: [a[0], 1.3 - (sit ? 0.36 : 0), a[2]] }, fixed: sit ? { pos: [a[0] + 0.55, 1.15, a[2] + (near ? 1.4 : 1.9)], look: [a[0], 0.92, a[2]], lens: 36 } : { pos: [a[0] + 0.8, 1.55, a[2] + (near ? 1.7 : 2.6)], look: [a[0], 1.3, a[2]], lens: 38 }, move: "push", moveAmount: 0.1 } : { preset: "medium", subject: { actor: "you" } });
  // the man himself, with room beside him (or under him) for the words
  const hero = (q: Vec3): CameraTrack["shot"] => ({ preset: "medium", subject: { point: [q[0], 1.2, q[2]] }, fixed: o.tall ? { pos: [q[0] + 0.7, 1.35, q[2] + 3.9], look: [q[0], 0.35, q[2]], lens: 34 } : { pos: [q[0] + 0.5, 1.4, q[2] + 3.1], look: [q[0] + 0.95, 1.12, q[2]], lens: 34 } });
  const idle = (t: boolean) => (sit ? "sit-listen" : t && suit ? "idle-boss" : "idle"), talk = (t: boolean) => (sit ? "sit-talk" : t && suit ? "talk-boss" : "talk"); let same = 0, was = "";
  o.takes.forEach((k, i) => {
    const at = i * H, long = saying(k.text), him = k.who === "them", me = k.who === "you"; same = k.who === was ? same + 1 : 0; was = k.who;
    for (const who of alone ? ["you"] : ["you", T]) {
      const mine = who === "you" ? me : him, t = who !== "you";
      if (mine) tracks.push({ type: "clip", actor: who, at, clip: talk(t), loop: true, dur: long, blendIn: 0.2, blendOut: 0.35 }, { type: "clip", actor: who, at: at + long, clip: idle(t), loop: true, blendIn: 0.35 }, { type: "speak", actor: who, at: at + 0.1, dur: Math.max(0.4, long - 0.4) });
      else tracks.push({ type: "clip", actor: who, at, clip: idle(t), loop: true, blendIn: 0 });
      tracks.push({ type: "face", actor: who, at, expression: mine ? k.face ?? "talking" : k.who === "none" ? k.face ?? "neutral" : who === "you" ? "focused" : "neutral", amount: 0.75 });
    }
    const see = k.on ?? k.who, wide = k.shot === "wide" || see === "none" || i === 0 && !k.shot && !k.on && !alone, near = k.shot === "close" || same % 2 === 1;
    tracks.push({ type: "camera", at, dur: H, name: `line ${i + 1}`, cut: "cut", shot: k.shot === "hero" && a ? hero(a) : wide ? { preset: "wide", subject: { point: s.wide.look }, fixed: s.wide, move: "dolly-in", moveAmount: 0.25 } : alone || !a || !b ? solo(near) : see === "you" ? over(b, a, near) : over(a, b, near) });
  });
  return { each: H, career: dressed(o.dress), script: { id: `pro-${o.id}`, title: o.id, duration: D, set: { location: s.at, mood: s.mood }, cast, props, tracks, beats: [], seed: 7, source: { kind: "fixture", event: { kind: "mentor-advice", stakes: 0.4, emotion: "calm", intensity: 0.4 } } } };
}
