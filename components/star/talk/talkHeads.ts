/**
 * WHERE THE HEADS ARE ON THE SCREEN (Harry, 25 Dec 2026: "a speech bubble by the speaker's head"): each head of a 3D
 * scene, put through its camera, in CSS px from the picture's top left. The talk screen asks every frame.
 */
import type { Vec3 } from "@/lib/star/cutscene/types";
import type { HeadOnStage } from "./talkText";

/** What a 3D scene must tell: its camera at the last drawn frame, and where a head is. */
export interface HeadSource {
  cameraPose(): { pos: Vec3; look: Vec3; fov: number };
  partAt(id: string, part: "head" | "crown" | "eyes"): Vec3 | null;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: Vec3): Vec3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** A world point on a picture `w` x `h`: its place in px and px per metre there; null behind the camera. */
export function project(cam: { pos: Vec3; look: Vec3; fov: number }, w: number, h: number, p: Vec3): { x: number; y: number; k: number; z: number } | null {
  const f = norm(sub(cam.look, cam.pos)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), d = sub(p, cam.pos), z = dot(d, f);
  if (z < 0.12) return null;
  const k = h / 2 / Math.tan((cam.fov * Math.PI) / 360) / z;
  return { x: w / 2 + dot(d, r) * k, y: h / 2 - dot(d, u) * k, k, z };
}

/** A head on our people, measured on the picture (25 Dec 2026): the neck's top joint is level with the eyes, the chin
 *  is 10 cm under it and the hair ends 26 cm over it. So: its middle, metres over the joint, and its radius. */
export const HEAD_MID = 0.075, HEAD_R = 0.18, CHIN = 0.1;

const plus = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

/** Where a head really is: its middle, its eyes, its chin, and which way the face points. Null: nobody by that name. */
export function headAt(s: Pick<HeadSource, "partAt">, id: string): { mid: Vec3; eyes: Vec3; chin: Vec3; top: Vec3; face: Vec3 } | null {
  const e = s.partAt(id, "eyes"), h = s.partAt(id, "head"), top = s.partAt(id, "crown");
  if (!e || !h || !top) return null;
  const joint: Vec3 = [h[0], h[1] - 0.1, h[2]];
  const up = norm(sub(top, joint)), to = sub(e, joint);
  const face = norm(plus(to, up, -dot(to, up)));
  return { mid: plus(plus(joint, up, HEAD_MID), face, 0.02), eyes: plus(plus(joint, up, 0.02), face, 0.09), chin: plus(plus(joint, up, -CHIN), face, 0.08), top, face };
}

export interface HeadSeen { id: string; x: number; y: number; r: number; z: number; /** 1: his face looks at us, 0: side on, −1: the back of his head. */ face: number }

/** One head: its middle and radius on the picture. */
export function headOnScreen(s: HeadSource, w: number, h: number, id: string): HeadSeen | null {
  const a = headAt(s, id);
  if (!a) return null;
  const cam = s.cameraPose(), p = project(cam, w, h, a.mid);
  if (!p) return null;
  const c = norm(sub(cam.pos, a.mid));
  return { id, x: p.x, y: p.y, r: HEAD_R * p.k, z: p.z, face: dot(a.face, c) };
}

/** Everybody's head on the picture (the checker reads it too). */
export const headsSeen = (s: HeadSource, el: HTMLElement, ids: string[]): HeadSeen[] =>
  ids.map((id) => headOnScreen(s, el.clientWidth, el.clientHeight, id)).filter((x): x is HeadSeen => !!x);

/** For TalkStage.headOf: this person's head, and every other face in shot (the words keep off those too; the back of
 *  a head is not a face). */
export function headsOnScreen(s: HeadSource, el: HTMLElement, cast: () => string[]): (who: string) => HeadOnStage | null {
  return (who) => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return null;
    const me = headOnScreen(s, w, h, who);
    if (!me) return null;
    const others = headsSeen(s, el, cast().filter((id) => id !== who)).filter((x) => x.face > -0.15 && x.x > -x.r && x.x < w + x.r && x.y > -x.r && x.y < h + x.r);
    return { x: me.x, y: me.y, r: me.r, others };
  };
}
