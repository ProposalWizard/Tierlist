import { buildGrid, reachableToward, tapFloorPoint, walkToTap, type XZ } from "../../lib/star/tapWalk";
import { stickHeading, stickTarget, STICK_AHEAD } from "../../lib/star/world3d/stickWalk";
import { ALL_DRILL_VIEWS, EYE, FIRST_LOOK_MIN, WIDE, drillViewPose, nextDrillView, validDrillView, type DrillViews } from "../../lib/star/three3d/drillView";

/**
 * WALKING AND THE DRILL CAMERA (3 Dec 2026; Harry: "you can't even click to move anymore", "some drills fully
 * first person, over the shoulder, wider"). The pure parts: a tap always walks you somewhere (lib/star/tapWalk.ts
 * tapFloorPoint / reachableToward / walkToTap), the stick's way (lib/star/world3d/stickWalk.ts) and the three
 * camera views (lib/star/three3d/drillView.ts). The places themselves are checked in a browser by
 * scripts/star-sandbox/tap-to-move.mjs.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const near = (a: number, b: number, e = 1e-6) => Math.abs(a - b) < e;

// ── a tap always means "walk that way" ──
// down onto the floor: the point under the finger
const p1 = tapFloorPoint({ x: 0, y: 2, z: 0 }, { x: 0, y: -1, z: 1 }, [0, 0]);
check(!!p1 && near(p1[0], 0) && near(p1[1], 2), "a tap on the floor gives the floor point");
// the sky (ray going up): `blind` metres that way, never nothing
const p2 = tapFloorPoint({ x: 0, y: 2, z: 0 }, { x: 1, y: 0.5, z: 0 }, [0, 0], 40, 12);
check(!!p2 && near(p2[0], 12) && near(p2[1], 0), "a tap on the sky walks you 12 m that way");
// very far floor: pulled in to `far`
const p3 = tapFloorPoint({ x: 0, y: 2, z: 0 }, { x: 0, y: -0.01, z: 1 }, [0, 0], 40, 12);
check(!!p3 && near(Math.hypot(p3[0], p3[1]), 40, 1e-4), "a tap on far floor is pulled in to 40 m");
// straight up: nothing to walk to
check(tapFloorPoint({ x: 0, y: 2, z: 0 }, { x: 0, y: 1, z: 0 }, [0, 0]) === null, "straight up gives no point");

// a 20 x 20 m room; a solid block from x 4 to 10 (a building you cannot stand in)
const g = buildGrid(-10, 10, -10, 10, 0.3, (x, z) => Math.abs(x) < 9.6 && Math.abs(z) < 9.6 && !(x > 4));
const r = reachableToward(g, [0, 0], [8, 0]);
check(!!r && r[0] <= 4.05 && r[0] > 2.5 && near(r[1], 0), "a tap inside a building: the nearest floor on the way back to you");
check(reachableToward(g, [0, 0], [0.3, 0]) === null, "a tap at your feet: nowhere to go");
// walkToTap: the first try fails (the place says no), the second goes towards it
const tries: XZ[] = [];
const ok = walkToTap(() => g, [0, 0], [8, 0], (to) => { tries.push(to); return tries.length > 1; });
check(ok && tries.length === 2 && tries[1][0] <= 4.05, "walkToTap falls back to the nearest floor towards the tap");

// ── the stick: up = the camera's way, right = a quarter turn clockwise seen from above ──
const up = stickHeading(0, 1, 0, -1)!;
check(near(up[0], 0) && near(up[1], -1), "stick up walks the way the camera looks");
const right = stickHeading(1, 0, 0, -1)!;
check(near(right[0], 1) && near(right[1], 0), "stick right walks to the screen's right");
check(stickHeading(0, 0, 0, -1) === null, "a stick at rest gives no way");
const open = buildGrid(-10, 10, -10, 10, 0.3, (x, z) => Math.abs(x) < 9.6 && Math.abs(z) < 9.6);
const t1 = stickTarget(open, [0, 0], [0, -1]);
check(!!t1 && near(t1[1], -STICK_AHEAD), "open floor: the stick's point is a few steps ahead");
// against a wall on the north (z < -9.6), pushing up-and-right: it slides along the wall
const t2 = stickTarget(open, [0, -9.2], [Math.SQRT1_2, -Math.SQRT1_2]);
check(!!t2 && t2[0] > 0 && t2[1] >= -9.6, "into a wall at an angle: it slides along it");

// standing on a blocked spot (just out of the car): the stick still walks you out of it, onto free floor
const car = buildGrid(-10, 10, -10, 10, 0.3, (x, z) => Math.abs(x) < 9.6 && Math.abs(z) < 9.6 && !(Math.abs(x) < 1 && Math.abs(z) < 2));
const t3 = stickTarget(car, [0.8, 0], [1, 0]);
check(!!t3 && t3[0] > 1, "on a blocked spot: the stick walks you out");
check(stickTarget(car, [0.8, 0], [-1, 0]) !== null, "on a blocked spot facing the car: it still finds a way (along or through to the far side)");

// ── the drill camera ──
const base = { pos: [0, 3, 6] as [number, number, number], look: [0, 1, 0] as [number, number, number] };
check(drillViewPose("shoulder", base, { x: 0, z: 4 }, -Math.PI / 2) === base, "over the shoulder is the drill's own camera, untouched");
const wide = drillViewPose("wide", base, { x: 0, z: 4 }, -Math.PI / 2);
check(near(wide.pos[2], 6 * WIDE.back) && wide.pos[1] >= WIDE.minUp && wide.look === base.look, "wide: further back on the same line, higher, the same look point");
const first = drillViewPose("first", base, { x: 0, z: 4 }, -Math.PI / 2);
check(near(first.pos[1], EYE.up) && near(first.pos[2], 4 - EYE.ahead), "first person: at your eyes, just in front of your head");
check(first.look[2] <= first.pos[2] - FIRST_LOOK_MIN + 1e-9, "first person looks ahead, the camera's way");
// the button: only the views a drill allows, in order
const two: DrillViews = { allowed: ["shoulder", "wide"], default: "shoulder" };
check(nextDrillView("shoulder", two) === "wide" && nextDrillView("wide", two) === "shoulder", "two views: it flips between them");
check(nextDrillView("shoulder", ALL_DRILL_VIEWS) === "wide" && nextDrillView("wide", ALL_DRILL_VIEWS) === "first" && nextDrillView("first", ALL_DRILL_VIEWS) === "shoulder", "three views: shoulder, wide, first");
check(validDrillView("first", two) === "shoulder" && validDrillView("nonsense", ALL_DRILL_VIEWS) === "shoulder", "a view the drill does not allow falls back to its default");

if (problems.length) { console.error("walkAndView FAILED:\n  " + problems.join("\n  ")); process.exit(1); }
console.log("walkAndView: all passed");
