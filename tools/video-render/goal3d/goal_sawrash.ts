// "This is what Rashford saw": his goal v Sunderland, 30 Dec 2026, through his eyes (saw.ts). People, ball and movement are goal_rashford2.ts unchanged; times are saw_time.py's.
import { ACTORS as A, GOAL as G, ballAt } from "./goal_rashford2"; import S from "./saw_rashford.json"; export type { Actor } from "./goal_rashford2";
export { ballAt }; export const GOAL: any = { ...G, real: 1e9, saw: S }, DUR = S.dur, CUTS = [0], CAMS = [[[0, 0, 2, 30, 0, 1, 0, 50], [99, 0, 2, 30, 0, 1, 0, 50]]], CAPS: any[] = [], world = (t: number) => t;
export const ACTORS: any[] = A.map((a: any) => ({ ...a, cut: undefined, path: a.path.filter((q: number[]) => q[0] < 50), segs: a.segs.filter((q: any) => q.t < 50) }));
// 10.27–10.9: the angle from behind hides his legs behind each other, and slowed down he seems to glide. Recorded sprint strides carry him there; his own movement takes over for the strike
{ const h = ACTORS.find((a) => a.id === "ras"); h.caps = h.caps.map((c: any) => { const k = Math.max(0, Math.ceil((10.88 - c.t0) / c.dt)); return { ...c, t0: c.t0 + k * c.dt, j: c.j.slice(k), hips: c.hips.slice(k), in: 0.14 }; }); }
