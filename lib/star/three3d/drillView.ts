/**
 * THE DRILLS' CAMERA CHOICE — first person | over the shoulder | wide.
 *
 * Harry, 3 Dec 2026: "You want immersion across everything. The only thing that can probably change is
 * the angle of the camera. And even then, having some drills be fully first person, over the shoulder,
 * wider."
 *
 * One helper for every 3D drill:
 *   - a drill DECLARES which views it allows and which it opens on (`DrillViews`);
 *   - the small camera button (components/star/DrillViewButton.tsx) cycles them;
 *   - the choice is remembered per drill on the device;
 *   - `drillViewPose` turns the drill's OWN camera (its "over the shoulder" view, exactly as before)
 *     into the chosen view.
 *
 * The camera only moves. Nothing here changes a size, the ball, a kick or a rule (RUL-3D-006), and the
 * heading the stick and the swipe are read against stays the drill's own (so the controls are the same
 * in every view).
 *
 * Pure maths in three.js space (x across, y up, z along); no three.js import, so the tests run it.
 */

export type DrillView = "first" | "shoulder" | "wide";
export interface DrillViews { allowed: readonly DrillView[]; default: DrillView }

export const DRILL_VIEW_LABEL: Record<DrillView, string> = { first: "First person", shoulder: "Over the shoulder", wide: "Wide" };
export const DRILL_VIEW_SHORT: Record<DrillView, string> = { first: "1st", shoulder: "Shoulder", wide: "Wide" };
/** The order the button cycles in. */
export const DRILL_VIEW_ORDER: readonly DrillView[] = ["shoulder", "wide", "first"];

/** Every drill that says nothing: all three, opening over the shoulder (today's camera). */
export const ALL_DRILL_VIEWS: DrillViews = { allowed: DRILL_VIEW_ORDER, default: "shoulder" };

/** The next view the button gives (only the ones the drill allows; one view = no change). */
export function nextDrillView(now: DrillView, views: DrillViews): DrillView {
  const order = DRILL_VIEW_ORDER.filter((v) => views.allowed.includes(v));
  if (!order.length) return views.default;
  const i = order.indexOf(now);
  return order[(i + 1) % order.length];
}

/** A view the drill allows: the asked one, else its default. */
export const validDrillView = (v: unknown, views: DrillViews): DrillView =>
  typeof v === "string" && (views.allowed as readonly string[]).includes(v) ? (v as DrillView) : views.default;

const KEY = "kib-drill-view-v1";
/** The view this phone last chose for this drill (the drill's default until it chooses). */
export function loadDrillView(drillId: string, views: DrillViews): DrillView {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>;
    return validDrillView(all[drillId], views);
  } catch { return views.default; }
}
export function saveDrillView(drillId: string, v: DrillView): void {
  try {
    const all = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>;
    all[drillId] = v;
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* private mode: the choice lasts for this visit only */ }
}

export type V3 = [number, number, number];
export interface ViewPose { pos: V3; look: V3 }

/** Your eyes: this high (m; the men are 1.83 m, RUL-3D-006), this far in front of the middle of your head. */
export const EYE = { up: 1.66, ahead: 0.16 } as const;
/** Wide: this many times further back along the camera's own line, and this much higher (m), never lower than `minUp`. */
export const WIDE = { back: 1.9, up: 2.2, minUp: 4.2 } as const;
/** First person looks at least this far ahead (m), so a ball at your feet does not point the eyes straight down. */
export const FIRST_LOOK_MIN = 2.2;

/**
 * The chosen view from the drill's own camera.
 *  - shoulder: the drill's camera, untouched.
 *  - wide: the same line of sight from further back and higher (the same thing stays framed).
 *  - first: from your eyes, facing the drill camera's way, tilted to the height of what it frames (`eyeOn`: of this instead, e.g. the ball).
 * `you` is your feet; `heading` the way the drill's camera faces on the ground (radians, three.js x/z: atan2(dz, dx)).
 */
export function drillViewPose(view: DrillView, base: ViewPose, you: { x: number; z: number }, heading: number, eyeOn?: V3 | null): ViewPose {
  if (view === "shoulder") return base;
  if (view === "wide") {
    const dx = base.pos[0] - base.look[0], dy = base.pos[1] - base.look[1], dz = base.pos[2] - base.look[2];
    return {
      pos: [base.look[0] + dx * WIDE.back, Math.max(WIDE.minUp, base.look[1] + dy * WIDE.back + WIDE.up), base.look[2] + dz * WIDE.back],
      look: base.look,
    };
  }
  // your eyes, facing the way the drill's camera faces (so the stick and the swipe mean the same in every view),
  // tilted to the height of what the drill frames, at least FIRST_LOOK_MIN ahead
  const fx = Math.cos(heading), fz = Math.sin(heading);
  const pos: V3 = [you.x + fx * EYE.ahead, EYE.up, you.z + fz * EYE.ahead];
  const t = eyeOn ?? base.look;
  const along = (t[0] - pos[0]) * fx + (t[2] - pos[2]) * fz;
  const k = Math.max(FIRST_LOOK_MIN, along);
  return { pos, look: [pos[0] + fx * k, t[1], pos[2] + fz * k] };
}

/** Wide and first person want a different lens: degrees to add to the drill's own field of view. */
export const DRILL_VIEW_FOV: Record<DrillView, number> = { first: 8, shoulder: 0, wide: -4 };
