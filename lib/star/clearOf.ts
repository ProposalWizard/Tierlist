/**
 * NOBODY STANDS ON YOU IN A HEADER OR VOLLEY (M26, 29 Dec 2026). You are drawn
 * off your own spot, where your head or boot meets the ball, and the man
 * marking you was drawn on the same grass. Where he is DRAWN is moved to the
 * edge of the room you take; the match's own positions are not touched.
 */
type Vec2 = { x: number; y: number };

/** Room round you (m): two bodies, and a leg out. */
export const AIR_ROOM_M = 1.3;

/** `man`, moved straight out from `you` when he is inside the room. */
export function clearOf(you: Vec2, man: Vec2, room = AIR_ROOM_M): Vec2 {
  const dx = man.x - you.x, dy = man.y - you.y, d = Math.hypot(dx, dy);
  if (d >= room) return man;
  if (d < 0.01) return { x: you.x + room, y: you.y };
  return { x: you.x + (dx / d) * room, y: you.y + (dy / d) * room };
}
