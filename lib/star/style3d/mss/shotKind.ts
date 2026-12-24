/**
 * What kind of shot was it? (MSS goal word, Mikey, 3 Dec 2026.)
 *
 * Read from the ball's own recent path only (EngineFrame.ball): it never asks
 * the engine for more and never writes back. Pure, so a test can run it.
 * Pitch metres: x across, y out from the goal line, z up.
 */
export interface PathPoint { x: number; y: number; z: number; t: number }

export type ShotWord = "Curve Goal!" | "Screamer!" | "Lob!" | "Tap-in!" | "GOAL!" | "Header!" | "Volley!" | "Unbelievable!" | "Ruthless!" | "Clinical!" | "Perfect!";

const PRAISE: ShotWord[] = ["Unbelievable!", "Ruthless!", "Clinical!", "Perfect!"];

/** Biggest sideways bend (m) of the path away from the straight line start→end. */
export function bendOf(path: PathPoint[]): number {
  if (path.length < 3) return 0;
  const a = path[0], b = path[path.length - 1];
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  if (len < 1) return 0;
  let worst = 0;
  for (const p of path) {
    const d = Math.abs((p.x - a.x) * dy - (p.y - a.y) * dx) / len;
    if (d > worst) worst = d;
  }
  return worst;
}

/** The word for a goal, from the ball's path in the last second or so before it. */
export function shotWord(path: PathPoint[], kind?: string): ShotWord {
  if (kind === "header") return "Header!";
  if (kind === "volley") return "Volley!";
  if (path.length < 2) return "GOAL!";
  const first = path[0], last = path[path.length - 1];
  const dist = Math.hypot(last.x - first.x, last.y - first.y);
  const apex = path.reduce((m, p) => Math.max(m, p.z), 0);
  if (bendOf(path) >= 1.0 && dist >= 6) return "Curve Goal!";
  if (apex >= 2.6 && last.z < 2.4 && dist >= 4) return "Lob!";
  if (first.y >= 18) return "Screamer!";
  if (first.y <= 5) return "Tap-in!";
  // an ordinary goal gets a word of praise, the same one for the same shot (from where it was struck)
  return PRAISE[Math.abs(Math.round(first.x * 7 + first.y * 13)) % PRAISE.length];
}
