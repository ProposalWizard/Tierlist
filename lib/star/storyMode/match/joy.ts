/**
 * AFTER A GOAL, FACES (Harry's Rec, 25 Dec 2026): he wheels round and runs back at you, the goal and whoever is stood
 * behind it over his shoulder, and his team-mates arrive one after another. Picture only: the match plays its own
 * celebration underneath and ends when it ends (3 to 5 seconds); this says where the men are drawn while it does.
 * Everybody ends more than a metre from the next man, and faces the camera, so no body goes through another (RUL-3D-005).
 */
import type { EngineFrame, EngineFrameFigure } from "../../engineFrame";

const CX = 34;
const ease = (u: number) => { const k = Math.max(0, Math.min(1, u)); return k * k * (3 - 2 * k); };

/** When he has turned and run, and lets it out (s after it goes in). */
const RUN: [number, number] = [0.35, 1.5];
/** The men who come to him: where from and where to (metres from him; + y is away from the goal, towards you), when they get there, and what they do. */
const SPOTS: { from: [number, number]; to: [number, number]; at: number; clip: string; long: number }[] = [
  { from: [-7.5, -1.5], to: [-1.0, -0.75], at: 2.1, clip: "celebrate_jump", long: 1.7 },
  { from: [8, -0.5], to: [1.05, -0.6], at: 2.45, clip: "celebrate_pump", long: 2.2 },
  { from: [2.5, -9], to: [0.15, -1.75], at: 2.9, clip: "celebrate_jump", long: 1.7 },
  { from: [-9.5, -5], to: [-1.75, -1.85], at: 3.2, clip: "applause", long: 9 },
];

export interface JoyCam { w: number; pos: [number, number, number]; look: [number, number, number]; fov: number }
interface Joy { left0: number; from: { x: number; y: number }; to: { x: number; y: number }; side: number; u: number; mates: number }
let joy: Joy | null = null;

/** The picture's camera now (the 3D asks, with its own shape), or null: nobody is celebrating. */
export function joyCam(aspect: number): JoyCam | null {
  if (!joy) return null;
  const { u, to, from, side } = joy, k = ease((u - RUN[0]) / (RUN[1] - RUN[0]));
  const x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k, fov = aspect < 1 ? 42 : 34, half = Math.tan((fov * Math.PI) / 360) * aspect;
  // close on his face first; back a little as the others get there
  const near = Math.min(4.4, Math.max(3.4, 0.75 / half)), wide = joy.mates ? Math.min(6.2, Math.max(4.2, 1.55 / half)) : near;
  const d = near + (wide - near) * ease((u - 1.5) / 1.1);
  return { w: ease((u - 0.45) / 0.75), pos: [x - CX + side * 0.55, 1.42, y + d], look: [x - CX, 1.28, y], fov };
}

/** The men of this frame, celebrating. `names`: who else is on the pitch in his shirt, in the order they come. */
export function dressJoy(f: EngineFrame, figures: EngineFrameFigure[], names: string[]): EngineFrameFigure[] {
  if (!f.celebrating) { joy = null; return figures; }
  const you = figures.find((g) => g.sid === "you");
  if (!you) { joy = null; return figures; }
  const left = f.celebLeft ?? 0;
  if (!joy || left > joy.left0) {
    const side = you.x < CX ? -1 : 1;
    joy = { left0: left, from: { x: you.x, y: you.y }, to: { x: you.x + (CX - you.x) * 0.25, y: you.y + 4.2 }, side, u: 0, mates: Math.min(SPOTS.length, names.length) };
  }
  const u = (joy.u = joy.left0 - left), J = joy, k = ease((u - RUN[0]) / (RUN[1] - RUN[0]));
  const at = { x: J.from.x + (J.to.x - J.from.x) * k, y: J.from.y + (J.to.y - J.from.y) * k };
  const out: EngineFrameFigure[] = [], taken = new Set<string>();
  names.slice(0, SPOTS.length).forEach((sid, i) => {
    const s = SPOTS[i], was = figures.find((g) => g.sid === sid);
    // from where he is on the pitch, if that is not already on top of them; else from outside the picture
    const a = was && Math.hypot(was.x - J.to.x, was.y - J.to.y) > 3 ? { x: was.x, y: was.y } : { x: J.to.x + s.from[0], y: Math.max(1, J.to.y + s.from[1]) }, b = { x: J.to.x + s.to[0], y: J.to.y + s.to[1] };
    const q = ease((u - 0.3) / (s.at - 0.3));
    taken.add(sid);
    out.push({ ...(was ?? you), sid, x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q, kick: false, act: undefined, face: undefined, drawn: true, celeb: u >= s.at ? { clip: s.clip, t: (u - s.at) % s.long, loop: s.long > 5 } : undefined });
  });
  for (const g of figures) {
    if (g.sid === "you") { out.push({ ...g, x: at.x, y: at.y, celeb: u >= RUN[1] ? { clip: "celebrate_roar", t: u - RUN[1], loop: false } : undefined }); continue; }
    if (taken.has(g.sid)) continue;
    // nobody else stands between him and the camera, or where they are going to be: they walk off to the side
    const dx = g.x - J.to.x, inWay = Math.abs(dx) < 3.4 && g.y > J.to.y - 4 && g.y < J.to.y + 8;
    out.push(inWay ? { ...g, x: g.x + (Math.sign(dx || 1) * 3.6 - dx) * ease(u / 1.6) } : g);
  }
  return out;
}
export const noJoy = (): void => { joy = null; };
