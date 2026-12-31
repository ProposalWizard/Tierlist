/**
 * THE CHASE CAMERA (driving 1a, 30 Dec 2026). Harry's note on the last camera we made: "too zoomed in".
 *
 * Far enough back that your car is about a quarter to a third of an upright phone's width, high enough to see the
 * road past it. It looks into the corner you are turning into, turns no faster than `maxTurn` so it never whips
 * round, opens up a little with speed, and comes in close when a house or a tree is between it and the car.
 * Pure numbers (no three.js): tests/star/driveFeel.mts.
 */
export interface CamSolid { (x: number, z: number, r: number): boolean }

export interface CamView { fov: number; back: number; up: number; /** how far down it looks (radians) */ pitch: number; /** the most it may look to one side of the car */ lead: number }

export interface ChaseCam {
  yaw: number; rate: number;
  /** How far into the corner it is looking, eased. */
  lead: number;
  /** How far back it is now (a house behind you brings it in), and the speed share it is drawn at, eased. */
  back: number; k: number;
}

/** Where the camera wants to be for this screen shape and speed (0..1 of the top speed). `wide`: the third camera, higher and further. */
export function camView(aspect: number, k: number, wide = false, calm = false): CamView {
  // 0 = an upright phone, 1 = a phone on its side or a computer
  const w = Math.max(0, Math.min(1, (aspect - 0.6) / 1.0));
  const mix = (a: number, b: number) => a + (b - a) * w;
  const s = calm ? 0 : k;
  const v = { fov: mix(60, 48) + mix(11, 12) * s, back: mix(11.6, 9.4) - 0.4 * s, up: mix(4.8, 3.5), pitch: mix(0.245, 0.17), lead: mix(0.1, 0.2) };
  return wide ? { ...v, back: v.back * 1.55, up: v.up * 2, pitch: v.pitch + 0.16 } : v;
}

/** How wide the car is on the screen (0..1 of its width). */
export function carShare(view: CamView, aspect: number, carW: number, carL: number): number {
  const d = Math.hypot(view.back - carL / 2, view.up - 0.8);
  return carW / (2 * d * Math.tan((view.fov * Math.PI) / 360) * aspect);
}

export const CHASE = {
  /** How keenly it follows the way the car points (1/s), and the most it may turn (radians a second). */
  follow: 6.5, maxTurn: 1.7,
  /** It turns this far ahead of the car with the wheel right over (radians), so you see where you are going. */
  ahead: 0.24,
  /** Never nearer to the car's middle than this (m). */
  near: 3.4,
};

const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

export const startChase = (yaw: number, back = 11): ChaseCam => ({ yaw, rate: 0, lead: 0, back, k: 0 });

/**
 * One step. `car`: where it is, the way it points, the eased wheel (−1..1, + = left) and speed (0..1 of its top).
 * Returns the camera's place and the way it looks (yaw, and the view's pitch). `solid`: is there a house or tree here?
 */
export function stepChase(c: ChaseCam, car: { x: number; z: number; yaw: number; turn: number; k: number; v: number }, view: CamView, dt: number, solid?: CamSolid): { x: number; y: number; z: number; yaw: number; pitch: number } {
  const move = Math.min(1, Math.abs(car.v) / 6);
  const want = car.yaw + (car.v < -0.5 ? 0 : car.turn * CHASE.ahead * move);
  // follows like a weight on a soft spring, and never faster than maxTurn
  const r = Math.max(-CHASE.maxTurn, Math.min(CHASE.maxTurn, wrap(want - c.yaw) * CHASE.follow));
  c.rate += (r - c.rate) * Math.min(1, dt * 11);
  c.yaw = wrap(c.yaw + c.rate * dt);
  // looking further into the corner than the camera itself has turned, never so far that the car leaves the picture
  const gap = wrap(car.yaw - c.yaw);
  const lead = Math.max(-view.lead, Math.min(view.lead, gap * 0.5 + car.turn * view.lead * move));
  c.lead += (lead - c.lead) * Math.min(1, dt * 5);
  // a house or a tree in the way: come in to this side of it, at once; ease back out
  const dx = -Math.sin(c.yaw), dz = -Math.cos(c.yaw);
  let room = view.back;
  if (solid) for (let d = 2.6; d <= view.back + 0.01; d += 0.4) if (solid(car.x + dx * d, car.z + dz * d, 0.55)) { room = Math.max(CHASE.near, d - 0.5); break; }
  c.back = room < c.back ? c.back + (room - c.back) * Math.min(1, dt * 16) : c.back + (room - c.back) * Math.min(1, dt * 2.2);
  if (room < c.back - 0.4) c.back = room + 0.4;
  // closer in, it sits higher and looks further down, over the car's roof
  const inn = 1 - c.back / view.back;
  return { x: car.x + dx * c.back, y: view.up + inn * 1.2, z: car.z + dz * c.back, yaw: c.yaw + c.lead, pitch: view.pitch + inn * 0.3 };
}
