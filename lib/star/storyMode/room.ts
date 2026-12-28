/**
 * NOBODY RUNS THROUGH THE PICTURE. The lads who play on the Rec, and the dog, go round on loops of their own
 * (storySetsOut.ts). When the camera cuts, the loop of anybody who would cross between the lens and a face, brush the
 * lens, or run into somebody who stands and talks is put down further off. On a cut nobody sees that; while a shot is
 * up nothing is moved. Pure sums (tests/star/storyStage.mts).
 */
export type Flat = [number, number];
export interface Room {
  /** Where the lens stands and, when somebody is filmed, where he is. More than one when the camera walks. */
  lines: { eye: Flat; at?: Flat | null }[];
  /** Who stands or will stand about. */
  people: Flat[];
}
/** Metres kept free round the lens and round a person (the lads have simple bodies and no faces: never nearer than 9 m,
 *  and the lens may creep a little after the cut); half of the way between lens and face, at the lens and per metre further. */
const LENS = 9.6, BODY = 1.35, HALF = 0.75, WIDER = 0.26;

/** How many of these points are where nobody should run. */
export function inTheWay(points: Flat[], room: Room): number {
  let n = 0;
  for (const [x, z] of points) {
    let bad = room.people.some(([a, b]) => Math.hypot(x - a, z - b) < BODY);
    for (const l of room.lines) {
      if (bad) break;
      const dx = x - l.eye[0], dz = z - l.eye[1];
      if (Math.hypot(dx, dz) < LENS) { bad = true; break; }
      if (!l.at) continue;
      const ux = l.at[0] - l.eye[0], uz = l.at[1] - l.eye[1], D = Math.hypot(ux, uz) || 1, s = (dx * ux + dz * uz) / D;
      if (s > 0 && s < D + 0.9 && Math.abs(dx * uz - dz * ux) / D < HALF + WIDER * s) bad = true;
    }
    if (bad) n++;
  }
  return n;
}

/** How far to put this loop down from where it is drawn, so that nobody on it is in the way. `was`: where it is now, kept if it still will do. `field`: [x0, z0, x1, z1], where they may run. null: nowhere, leave him out. */
export function clearOf(points: Flat[], room: Room, field: [number, number, number, number], was: Flat | null = [0, 0]): Flat | null {
  const on = ([a, b]: Flat) => points.every(([x, z]) => (x + a >= field[0] && x + a <= field[2] && z + b >= field[1] && z + b <= field[3]) || (!a && !b));
  const free = (o: Flat) => on(o) && !inTheWay(points.map(([x, z]): Flat => [x + o[0], z + o[1]]), room);
  if (was && free(was)) return was;
  if (free([0, 0])) return [0, 0];
  for (let r = 1.5; r <= 34; r += 1.5) for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, o: Flat = [Math.cos(a) * r, Math.sin(a) * r]; if (free(o)) return o; }
  return null;
}
