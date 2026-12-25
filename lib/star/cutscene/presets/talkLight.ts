/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE LIGHT OF A CONVERSATION (Harry, 25 Dec 2026, on the match: "instantly, why are the players so BRIGHT"; and on
 * the first talks: walls gone orange, faces flat, with no light side and dark side). The director uses it when it is
 * asked for `light: "soft"`: the career talks and the story mode. Cut scenes keep their own.
 *
 * What a film crew does, in this order:
 *  1. The room is lit by its own mood, but near white: warm stays warm, orange goes.
 *  2. One big soft key on whoever the shot is about: high, and to one side of his nose, on the far side of him from the
 *     camera (or the window's side, when that is plainly where the light comes from). It wraps round him, so his near
 *     cheek, the side of his nose and his jaw fall into shade by degrees. It is a sky light pointed sideways: no hard
 *     step on a face, no shadow to work out, and cheaper than a lamp. It is set against the room's own light, so the
 *     lit cheek is always the same number of times brighter than the other one.
 *  3. The hard lights (sun, lamps) are turned down: on a face they draw patches.
 *  4. A light meter on the faces sets how bright the picture is, so a man is as light in the tunnel as in the pub.
 *  5. A soft edge light from behind on the shade side, so a dark jacket stands off a dark wall.
 *  6. No glow round white cloth, no hard paint bands, and an ink line darker than the cloth it is drawn on.
 */
import type { StyleDef } from "../../style3d/styles";
import type { MoodId, Vec3 } from "../types";
import { setToonRim, TOON_RIM_OFF } from "../../style3d/toon/shader";
import { lightSkin } from "./talkSkin";

type RGB = [number, number, number];

/** Every number of it (the stage sheets try others: scripts/talk/sheet.mjs --vary). */
export const TALK_LIGHT = {
  /** How far each light's colour is pulled to white (0 as the mood is written, 1 white). */
  white: { sun: 0.5, sky: 0.55, ground: 0.35, lamps: 0.5, tint: 0.75 },
  /** What is left of the sun and the lamps. */
  direct: 0.6,
  /** Light on the lit cheek once the picture is set to it … */
  face: 2.7,
  /** … less at night and on a stage, more in the rain (the place is as light in a talk as in its own wide view: RUL-3D-014). */
  dim: { "rain-day": 1.14, "floodlit-night": 0.85, "rain-night": 0.8, spotlight: 0.85 } as Partial<Record<MoodId, number>>,
  /** The most the picture may be turned down or up to get there. */
  gain: [0.35, 1.6],
  exposure: 1.3,
  /** The key: the lit cheek is this many times brighter than the other one, degrees round from his nose, degrees up. */
  key: { ratio: 1.3, turn: 52, up: 40, color: "#fffaf0" },
  /** Both of you in the picture: from the camera's side, softer. */
  both: { ratio: 1.2, turn: 42, up: 34 },
  /** How much of a hard light's shade the skin is spared (0.35 = none of it ever shows, whatever side it is on). */
  lift: 0.12,
  /** Behind them: it starts this far past the one the shot is on (m), is full this much further, how dark, how soft
   *  (share of the picture's height): close shot, both of you. */
  behind: { from: 0.35, over: 1.5, dim: [0.6, 0.8], soft: [0.006, 0.0025] },
  rim: { on: 0.6, color: "#e6eeff" },
  post: { edge: 0.5, edgeColor: "#120b07", outline: "#1d120c", posterMix: 0.08, bloom: 0.1, bloomThresh: 1.35, sat: 1.03, contrast: 0.95, lift: 0.022, vignette: 0.16, grain: 0.03, steps: 12 },
};

const lin = (h: string): RGB => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4)) as RGB; };
const hex = (c: RGB): string => `#${c.map((x) => Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0")).join("")}`;
/** A light's colour nearer white, as bright as it was at its brightest. */
export function whiter(h: string, k: number): string {
  const c = lin(h), top = Math.max(...c, 1e-4);
  return hex(c.map((x) => (x / top) * (1 - k) + k).map((x) => x * Math.min(1, top + (1 - top) * k)) as RGB);
}
/** How much of a hard light a face takes, `d` = cos of the angle to it: the people's own two soft bands (TOON_SOFT). */
const band = (d: number) => { const x = Math.min(1, Math.max(0, (Math.max(0, d) + TALK_LIGHT.lift - 0.1) / 0.22)); return 0.41 + 0.57 * x * x * (3 - 2 * x); };
/** What of a sky light a person shows (toon/shader.ts cools it a little). */
const SKY = 0.92;
/** What the picture pass reads (style3d/post.ts): one place is drawn at a time, set anew every frame. */
const BEHIND = { from: 0, to: 0, dim: 1, soft: 0, own: null as [number, number] | null };
const luma = (c: { r: number; g: number; b: number }) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
const RAD = Math.PI / 180;

/** One person the shot shows: where his head is and the way he faces (radians, 0 = +z). */
export interface LitFace { id: string; at: Vec3; yaw: number }

export class TalkLight {
  /** Put it in the scene. */
  readonly key: any;
  private skies: any[] = []; private hard: any[] = [];
  /** What each hard light was set to by us, so it is turned down once, and again when somebody sets it anew. */
  private readonly set = new Map<any, number>();
  private readonly n: any; private readonly v: any; private readonly w: any; private readonly a: any; private readonly c: any;

  constructor(private readonly T: any, private readonly mood: MoodId) {
    this.key = new T.HemisphereLight("#ffffff", "#000000", 0);
    this.n = new T.Vector3(); this.v = new T.Vector3(); this.w = new T.Vector3(); this.a = new T.Vector3(); this.c = new T.Color();
  }

  /** The style, lit for a talk. */
  static look(d: StyleDef): StyleDef {
    const W = TALK_LIGHT.white, P = TALK_LIGHT.post;
    d.sun = { ...d.sun, color: whiter(d.sun.color, W.sun) };
    d.hemi = { ...d.hemi, sky: whiter(d.hemi.sky, W.sky), ground: whiter(d.hemi.ground, W.ground) };
    BEHIND.own = d.post.talk?.dim ?? null;
    d.toonSteps = P.steps; d.outlineColor = P.outline;
    d.post = {
      ...d.post, tint: d.post.tint.map((x) => x + (1 - x) * W.tint) as RGB, lift: [P.lift, P.lift, P.lift], exposure: TALK_LIGHT.exposure,
      edge: d.post.edge ? P.edge : 0, edgeColor: P.edgeColor, posterMix: d.post.posterMix ? P.posterMix : 0, bloom: P.bloom, bloomThresh: P.bloomThresh,
      sat: d.post.talk?.sat ?? P.sat, contrast: d.post.talk?.contrast ?? P.contrast, vignette: P.vignette, grain: P.grain, behind: BEHIND,
    };
    return d;
  }
  static setLamps(l: { intensity: number; color: string }) { return { ...l, color: whiter(l.color, TALK_LIGHT.white.lamps) }; }

  /** The people may show their shade side. */
  people(persons: any[]) {
    this.persons = persons;
    for (const p of persons) { const s = p?.u?.uShade?.value; if (s) s.y = TALK_LIGHT.lift; }
    lightSkin(this.T, persons, [0.4, 0.5, 0.8], 1);
  }
  private persons: any[] = [];
  private side = { key: "", near: 1 };
  /** The place is built: these are the lights the meter reads. */
  bind(scene: any) {
    this.skies = []; this.hard = []; this.set.clear();
    scene.traverse((o: any) => { if (!o.isLight || o === this.key) return; (o.isHemisphereLight || o.isAmbientLight ? this.skies : this.hard).push(o); });
  }

  /** The room's own light on a face there, in the direction it looks. */
  meter(f: LitFace, sun: boolean): number {
    const { n, v, w, a } = this;
    n.set(Math.sin(f.yaw), 0.12, Math.cos(f.yaw)).normalize();
    let e = 0;
    for (const l of this.skies) {
      if (!l.intensity || !l.visible) continue;
      this.c.copy(l.color); if (l.isHemisphereLight) this.c.copy(l.groundColor).lerp(l.color, n.y * 0.5 + 0.5);
      e += luma(this.c) * l.intensity * SKY;
    }
    for (const l of this.hard) {
      if (!l.intensity || !l.visible) continue;
      l.getWorldPosition(v);
      let k = l.intensity;
      if (l.isDirectionalLight) { if (l.castShadow && !sun) continue; l.target.getWorldPosition(w); v.sub(w).normalize(); }
      else {
        w.copy(v); v.set(w.x - f.at[0], w.y - f.at[1], w.z - f.at[2]);
        const far = v.length(); v.normalize();
        k *= (l.decay ? 1 / Math.max(far ** l.decay, 0.01) : 1) * (l.distance ? Math.max(0, 1 - (far / l.distance) ** 4) ** 2 : 1);
        if (l.isSpotLight) { const cos = -l.target.getWorldPosition(a).sub(w).normalize().dot(v), edge = Math.cos(l.angle), full = Math.cos(l.angle * (1 - l.penumbra)); k *= Math.min(1, Math.max(0, (cos - edge) / Math.max(1e-4, full - edge))); }
      }
      e += luma(l.color) * k * band(n.dot(v));
    }
    return e;
  }

  /**
   * Light this frame. `faces`: everybody in the talk; `on`: whose shot it is (null: both of you). Returns what to
   * multiply the picture's brightness with.
   */
  frame(o: { faces: LitFace[]; on: string | null; camera: Vec3; sunDir: Vec3; sunlit: (f: LitFace) => boolean }): number {
    const L = TALK_LIGHT, all = o.faces;
    for (const l of this.hard) if (this.set.get(l) !== l.intensity) { l.intensity *= L.direct; this.set.set(l, l.intensity); }
    if (!all.length) { this.key.intensity = 0; BEHIND.to = 0; return 1; }
    const room = Math.max(0.05, all.reduce((s, f) => s + this.meter(f, o.sunlit(f)), 0) / all.length);
    const me = all.find((f) => f.id === o.on);
    const off = (f: LitFace) => Math.hypot(f.at[0] - o.camera[0], f.at[1] - o.camera[1], f.at[2] - o.camera[2]), B = L.behind, one = me ? 0 : 1;
    BEHIND.from = (me ? off(me) : Math.max(...all.map(off))) + B.from; BEHIND.to = BEHIND.from + B.over; BEHIND.dim = (BEHIND.own ?? B.dim)[one]; BEHIND.soft = B.soft[one];
    const mid = all.reduce((s, f) => [s[0] + f.at[0] / all.length, s[1] + f.at[1] / all.length, s[2] + f.at[2] / all.length] as Vec3, [0, 0, 0] as Vec3);
    const at = me?.at ?? mid, toCam = Math.atan2(o.camera[0] - at[0], o.camera[2] - at[2]);
    const sunSide = (yaw: number) => Math.sin(Math.atan2(o.sunDir[0], o.sunDir[2]) - yaw);
    const how = me ? L.key : L.both;
    let from: number;
    if (me) {
      // round his nose, on the far side of it from the camera: the cheek we see most of is the dark one, and his face has
      // a shape. Which side that is changes only when he has plainly turned (a light must not jump on a turn of the head).
      const off = Math.sin(toCam - me.yaw), key = `${me.id}`;
      if (this.side.key !== key || Math.abs(off) > 0.16) this.side = { key, near: Math.sign(off) || 1 };
      from = me.yaw - this.side.near * how.turn * RAD;
    } else from = toCam + (Math.sign(sunSide(toCam)) || 1) * how.turn * RAD;
    const up = how.up * RAD;
    this.key.position.set(Math.sin(from) * Math.cos(up), Math.sin(up), Math.cos(from) * Math.cos(up));
    this.key.color.set(L.key.color);
    lightSkin(this.T, this.persons, this.key.position.toArray(), me ? 1 : 0.8);
    // the lit cheek faces it; the other one is turned 50 degrees the far side of his nose
    const lit = 0.97, dark = 0.5 + 0.5 * Math.cos((how.turn + 50) * RAD) * Math.cos(up);
    const k = ((how.ratio - 1) * room) / Math.max(0.05, lit - how.ratio * dark);
    this.key.intensity = k / SKY;
    const gain = Math.min(L.gain[1], Math.max(L.gain[0], (L.face * (L.dim[this.mood] ?? 1)) / (room + k * lit)));
    // the edge light: from behind him, on the side the key leaves in shade, as the camera sees it
    const right = Math.sin(from - toCam) > 0 ? 1 : -1;   // the key is on the right of the picture
    setToonRim(this.T, { color: L.rim.color, strength: L.rim.on / Math.max(0.3, gain), from: [-right * 0.75, 0.45, -1] });
    return gain;
  }

  dispose() { BEHIND.to = 0; setToonRim(this.T, TOON_RIM_OFF); this.key.dispose?.(); }
}
