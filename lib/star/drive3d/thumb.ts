/**
 * ONE THUMB (driving 1a, 30 Dec 2026). Hold anywhere = go. Slide left or right = steer. Pull down = brake, then reverse.
 *
 * The ring under the thumb follows it: slide past the edge and the ring comes along, so changing your mind is
 * instant (no long way back to the middle). Small shakes do nothing, and a sideways slide that drifts down (every
 * thumb moves in an arc) never counts as the brake. Pure numbers, in CSS pixels: tests/star/driveFeel.mts.
 */
export interface Thumb { x0: number; y0: number; x: number; y: number; /** braking now (it takes a little more to start than to keep on) */ brake?: boolean }

export const THUMB = {
  /** Full lock at this many pixels; nothing inside `dead`. */
  full: 50, dead: 6,
  /** Pull down this far to brake; the ring follows past `down`. */
  brakeAt: 30, down: 62,
  /** >1 = gentle near the middle, all there at the end. */
  curve: 1.35,
};

/** The thumb moved to (x, y): the new state (the ring dragged along when it is past the edge). */
export function moveThumb(t: Thumb, x: number, y: number): Thumb {
  let { x0, y0 } = t;
  if (x - x0 > THUMB.full) x0 = x - THUMB.full; else if (x0 - x > THUMB.full) x0 = x + THUMB.full;
  if (y - y0 > THUMB.down) y0 = y - THUMB.down; else if (y < y0) y0 = y;
  const dy = y - y0, dx = Math.abs(x - x0);
  const brake = t.brake ? dy > THUMB.brakeAt * 0.6 : dy > THUMB.brakeAt && dy > dx * 0.8;
  return { x0, y0, x, y, brake };
}

/** The pedals and the wheel for this thumb (freeCar.ts FreeInput: left = +1). */
export function thumbInput(t: Thumb): { go: number; turn: number } {
  const dx = t.x - t.x0, dy = t.y - t.y0;
  const k = Math.max(0, Math.min(1, (Math.abs(dx) - THUMB.dead) / (THUMB.full - THUMB.dead)));
  return { go: t.brake ? -Math.min(1, 0.45 + (dy - THUMB.brakeAt * 0.6) / 50) : 1, turn: -Math.sign(dx) * Math.pow(k, THUMB.curve) };
}
