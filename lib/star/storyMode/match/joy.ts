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
  { from: [2.5, -9], to: [0.62, -1.85], at: 2.9, clip: "celebrate_jump", long: 1.7 },
  { from: [-9.5, -5], to: [-1.75, -1.85], at: 3.2, clip: "applause", long: 9 },
];

export interface JoyCam { w: number; pos: [number, number, number]; look: [number, number, number]; fov: number }
interface Joy { left0: number; from: { x: number; y: number }; to: { x: number; y: number }; side: number; u: number; mates: number }
let joy: Joy | null = null;

/**
 * HE HEADS IT ON THE BAR ("sunday.pass"): the ball gets to him, and the story says what he did with it. One shot from
 * behind the goal: the bar across the top, him coming at it, the header, the bar, his face. The match has nothing to
 * show here (the pass was the kick), so the men and the ball are put where the line says they are.
 */
let bar: { t0: number; u: number; sid: string } | null = null;
const HEAD = { x: 33.5, y: 4.6, z: 1.95 }, HIT = 0.62, BAR = 0.98;
export function dressBar(f: EngineFrame, figures: EngineFrameFigure[]): Pick<EngineFrame, "figures" | "ball" | "keeper"> {
  if (!bar || f.t < bar.t0) {
    // the one it was played to
    const b = f.ball ?? { x: CX, y: 12 }, near = figures.filter((g) => g.team === "us" && g.sid !== "you").sort((p, q) => Math.hypot(p.x - b.x, p.y - b.y) - Math.hypot(q.x - b.x, q.y - b.y))[0];
    bar = { t0: f.t, u: 0, sid: near?.sid ?? "" };
  }
  const B = bar, u = (B.u = f.t - B.t0), us = figures.find((g) => g.sid === B.sid) ?? figures[0];
  const mix = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k));
  const him: EngineFrameFigure = { ...us, x: mix(34.4, HEAD.x, u / HIT), y: mix(8.2, HEAD.y + 0.35, u / HIT), kick: false, act: { kind: "pass", mode: "header", start: B.t0 + 0.12 } as EngineFrameFigure["act"], celeb: undefined, drawn: true };
  // over from the right, off his head, up on to the bar, and away behind him
  const a = Math.min(1, u / HIT), b = (u - HIT) / (BAR - HIT), c = u - BAR;
  const at = u < HIT ? { x: mix(41.5, HEAD.x, a), y: mix(9.5, HEAD.y, a), z: mix(2.6, HEAD.z, a) + 1.7 * Math.sin(Math.PI * a) * 0.5 }
    : u < BAR ? { x: mix(HEAD.x, 34.1, b), y: mix(HEAD.y, 0.12, b), z: mix(HEAD.z, 2.5, b) }
      : { x: 34.1 + c * 1.6, y: 0.12 + c * 7, z: Math.max(0.11, 2.55 + 5.2 * c - 4.9 * c * c) };
  // everybody else well back, where he left them
  const rest = figures.filter((g) => g.sid !== "you" && g.sid !== us.sid).map((g, i) => ({ ...g, x: 34 + (i % 2 ? 1 : -1) * (4.6 + i * 1.3), y: Math.max(8.5 + i * 2.2, g.y) }));
  return { figures: [him, ...rest], ball: f.ball && { ...f.ball, ...at }, keeper: f.keeper && { ...f.keeper, x: 36.3, y: 1.6 } };
}

/** The picture's camera now (the 3D asks, with its own shape), or null: nobody is celebrating. */
export function joyCam(aspect: number): JoyCam | null {
  if (bar) { const k = ease((bar.u - 1.1) / 0.7), tall = aspect < 1; return { w: 1, pos: [0.75 - 0.5 * k, 1.42 + 0.1 * k, -2.5 + 0.5 * k], look: [-0.15 - 0.3 * k, 1.95 - 0.25 * k, 3], fov: (tall ? 62 : 44) - 16 * k }; }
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
export const noJoy = (): void => { joy = null; bar = null; };
export const noBar = (): void => { bar = null; };
