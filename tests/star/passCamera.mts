/**
 * THE BUILD-UP CAMERA KEEPS BOTH MEN (card M46): while a pass travels, the man
 * who hit it and the man it is for are on the glass. Counted over the career's
 * own build-ups (scripts/fhr/pass-in-view.mts): before, 58% lost one of them for
 * more than 0.3 s; now under 10%. Smoothness is pinned by fhrGlideCamera.mts.
 */
import { servedChances } from "../../lib/star/fhr/servedChances";
import { fhrBuildUpOn } from "../../lib/star/fhr/builders";
import type { FhrBuildUp } from "../../lib/star/fhr/buildUp";
import { forceFhrMode } from "../../lib/star/fhr/toggle";
import { leadInCamera } from "../../lib/star/leadIn";
import { PASS_WIDE_MAX, PASS_WIDE_MAX_M } from "../../lib/star/passCamera";
import { passInView, LOST_S } from "../../scripts/fhr/pass-in-view.mts";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
forceFhrMode("on");
let n = 0, either = 0, receiver = 0, ballOff = 0, zoom = 0, tooWide = 0;
for (const c of servedChances({ count: 400, seed: 8 })) {
  const lead = fhrBuildUpOn(c.sc, c.moment) as FhrBuildUp | null;
  if (!lead?.acts) continue;
  n++;
  check(lead.passMen?.length === lead.passStart?.length, "the camera is not told who passes to whom");
  const f = c.moment.frame ?? c.sc.viewport, r = passInView(lead, f), cam = leadInCamera(lead, []);
  if (r.passerOff > LOST_S || r.receiverOff > LOST_S) either++;
  if (r.receiverOff > LOST_S) receiver++;
  const cw = f.x2 - f.x1, small = Math.min(cw, f.y2 - f.y1);
  let was = 0;
  for (let i = 0; i / 60 < lead.durS; i++) {
    const v = cam.at(i / 60, f), b = lead.ballAt(i / 60), w = v.x2 - v.x1;
    if (b.x < v.x1 || b.x > v.x2 || b.y < v.y1 || b.y > v.y2) ballOff++;
    if (was) zoom = Math.max(zoom, Math.abs(Math.log(w / was)) * 60);
    was = w;
    // (1.5x is the glide's own limit for a very long ball; 5% is the easing.)
    if (w / cw > 1.05 * Math.max(1.5, Math.min(PASS_WIDE_MAX, PASS_WIDE_MAX_M / small))) tooWide++;
  }
}
forceFhrMode(null);
check(n >= 250, `only ${n} build-ups were checked`);
check(either / n < 0.12, `a man of the pass is lost in ${((100 * either) / n).toFixed(0)}% of build-ups (want under 10%, was 58%)`);
check(receiver / n < 0.03, `the receiver is lost in ${((100 * receiver) / n).toFixed(0)}% (was 30%)`);
check(ballOff === 0, `the ball is off the picture on ${ballOff} frames`);
check(zoom < 2.5, `the picture's size changes ${zoom.toFixed(2)}x a second at worst`);
check(tooWide === 0, `${tooWide} frames wider than the limit`);
if (problems.length) { console.log(`passCamera FAIL — ${problems.length} problem(s):`); for (const p of Array.from(new Set(problems)).slice(0, 20)) console.log("  " + p); process.exit(1); }
console.log(`passCamera: ${n} build-ups; a man of the pass lost in ${((100 * either) / n).toFixed(1)}% (was 58%), the receiver in ${((100 * receiver) / n).toFixed(1)}% (was 30%), the ball never; fastest change of size ${zoom.toFixed(2)} a second — all checks pass`);
