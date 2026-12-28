/**
 * YOU FACE THE BALL AT A SET PIECE (RUL-3D-032; Harry, 28 Dec 2026: "facing wrong way on corner"). A corner from the LEFT flag,
 * a corner from the RIGHT flag, a free kick and a penalty: the first picture and one second later, for either foot, wherever
 * you aim and wherever the camera is behind the ball. Real chances (buildScenario), the match's own stance and turning.
 *
 * The limits:
 *   STANDING (waiting, aiming): chest within 60 degrees of the ball. This is the rule itself.
 *   WALKING to a new stance as you swing the aim: 75. His hips go the way he walks (the rule lets them), his chest is still
 *   coming round, and on film it was 62 for two pictures.
 * Mid-kick is not here: the swing turns his chest through the ball on purpose, and the kick clip has all of him.
 */
import { buildScenario } from "../../lib/star/canvasEngine";
import { mulberry32 } from "../../lib/star/season";
import { RUNUP_MOTION, standBackFor, type RunupId } from "../../lib/star/runupStyles";
import { facesNow, feelStep, newFeel, type Feel } from "../../lib/star/style3d/moveFeel";
import { clearStance, shotTarget, stanceFor } from "../../lib/star/style3d/setPiece3d";

const STANDING = 60, WALKING = 75, D = 1 / 48, CX = 34;
let bad = 0;
const ok = (c: boolean, m: string) => { console.log(`  ${c ? "✓" : "✗"} ${m}`); if (!c) bad++; };
const wrap = (d: number) => Math.atan2(Math.sin(d), Math.cos(d));
type P = { x: number; y: number };
const turn = (v: P, a: number): P => ({ x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) });

interface Seen { n: number; first: number; later: number; walk: number }
const seen: Record<string, Seen> = {};
const see = (name: string, kind: string, ball: P, foot: 1 | -1, camOff: number, aimOff: number, runup: RunupId | null) => {
  const s = (seen[name] ??= { n: 0, first: 0, later: 0, walk: 0 });
  const goal = shotTarget(kind, null, ball), L = Math.hypot(goal.x - ball.x, goal.y - ball.y), ahead = { x: (goal.x - ball.x) / L, y: (goal.y - ball.y) / L };
  const cam = turn({ x: -ahead.x, y: -ahead.y }, camOff);
  let side = 0;
  /** Where he stands for this aim: a run-up's length back for a free kick or a penalty, else the stance (setPiece3d.ts). */
  const spot = (aim: { from: P; to: P } | null): P => {
    if (runup) return standBackFor(runup, ball, { x: ball.x - ahead.x, y: ball.y - ahead.y });
    const st = clearStance(ball, stanceFor(kind, ball, shotTarget(kind, aim, ball), foot), cam, foot, side);
    side = st.side;
    return st;
  };
  let at = spot(null), aim: { from: P; to: P } | null = null, m: Feel = newFeel(), yaw = NaN;
  for (let i = 0; i <= 48 * 2; i++) {
    const t = i * D;
    // from a second in he drags an aim, swinging it out to `aimOff`
    if (t > 1) { const v = turn({ x: ahead.x * 8, y: ahead.y * 8 }, aimOff * Math.min(1, (t - 1) / 0.4)); aim = { from: ball, to: { x: ball.x + v.x, y: ball.y + v.y } }; }
    const to = spot(aim), go = { x: to.x - at.x, y: to.y - at.y }, far = Math.hypot(go.x, go.y), v = Math.min(2.2, far / D), k = far > 1e-6 ? v / far : 0;
    const vx = go.x * k, vy = go.y * k, runs = v > 0.5;
    at = { x: at.x + vx * D, y: at.y + vy * D };
    const want = facesNow({ you: true, x: at.x, y: at.y, vx, vy, runs, ball, aim, phase: "aim", goalX: CX, stance: true });
    if (want === null) { ok(false, `${name}: he knows which way to face`); return; }
    // (the first picture he is there already turned; after that he turns at engineView's turnTo rates)
    yaw = i ? yaw + wrap(want - yaw) * Math.min(1, D * (v > 0.7 ? 7 : 4)) : want;
    const look = Math.atan2(ball.x - at.x, ball.y - at.y);
    m = feelStep(m, vx, vy, yaw, look, 1, D);
    const off = (Math.abs(wrap(look - yaw - m.chest)) * 180) / Math.PI;
    if (i === 0) s.first = Math.max(s.first, off);
    else if (runs) s.walk = Math.max(s.walk, off);
    else s.later = Math.max(s.later, off);
  }
  s.n++;
};

for (const kind of ["corner", "free_kick", "penalty"] as const) for (let seed = 1; seed <= 24; seed++) {
  const b = buildScenario(kind, mulberry32(seed)).ball, ball = { x: b.x, y: b.y };
  const name = kind === "corner" ? (ball.x < CX ? "corner, LEFT flag" : "corner, RIGHT flag") : kind === "penalty" ? "penalty" : "free kick";
  for (const foot of [1, -1] as const) for (const cam of [-0.35, 0, 0.35]) for (const aim of [-0.5, 0, 0.5])
    for (const r of kind === "corner" ? [null] : (Object.keys(RUNUP_MOTION) as RunupId[])) see(name, kind, ball, foot, cam, aim, r);
}
console.log("\nChest to the ball, the worst of every take (degrees)");
for (const name of ["corner, LEFT flag", "corner, RIGHT flag", "free kick", "penalty"]) {
  const s = seen[name];
  ok(!!s && s.n > 0, `${name}: ${s?.n ?? 0} takes`);
  if (!s) continue;
  ok(s.first <= STANDING, `${name}: ${s.first.toFixed(0)} in the first picture (limit ${STANDING})`);
  ok(s.later <= STANDING, `${name}: ${s.later.toFixed(0)} standing, from then on (limit ${STANDING})`);
  ok(s.walk <= WALKING, `${name}: ${s.walk.toFixed(0)} walking to a new stance (limit ${WALKING})`);
}
console.log(bad ? `\n${bad} failed` : "\nall good");
process.exit(bad ? 1 : 0);
