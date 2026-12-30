/**
 * WHO PASSED IT, WHO IS IT FOR? (card M46) Plays the career's own build-ups
 * (builders.ts fhrBuildUpOn, over the chances the real match serves) through
 * the match's lead-in camera at 60 fps and counts, while each pass travels,
 * how long the man who hit it and the man it is for are off the glass (the
 * 20° tilt's cropped corners included; side-on chances are flat).
 *
 *   npx tsx scripts/fhr/pass-in-view.mts [N=600] [--seed=3]
 */
import { servedChances } from "../../lib/star/fhr/servedChances";
import { fhrBuildUpOn } from "../../lib/star/fhr/builders";
import type { FhrBuildUp } from "../../lib/star/fhr/buildUp";
import { leadInCamera } from "../../lib/star/leadIn";
import { forceFhrMode } from "../../lib/star/fhr/toggle";
import { tiltFor, visibleOnScreen, cameraTilt } from "../../lib/star/cameraTilt";
import type { Vec2, Viewport } from "../../lib/star/canvasEngine";
import { cameraStats } from "./glide-measure.mts";

/** Off the glass this long (s) while a pass travels, and the build-up counts as losing him. */
export const LOST_S = 0.3;

export interface InView { passes: number; passerOff: number; receiverOff: number; widest: number; kind: string; style: string }

/** One build-up: the longest total time either man is off the glass during one pass. */
export function passInView(lead: FhrBuildUp, chance: Viewport, kind = ""): InView {
  const cam = leadInCamera(lead, []);
  const turned = chance.x2 - chance.x1 > chance.y2 - chance.y1;
  const hw = turned ? (chance.x2 - chance.x1) / (chance.y2 - chance.y1) : (chance.y2 - chance.y1) / (chance.x2 - chance.x1);
  const t = turned ? null : tiltFor(cameraTilt(), 1, hw);
  const on = (v: Viewport, p: Vec2) => {
    const fx = (p.x - v.x1) / (v.x2 - v.x1), fy = (p.y - v.y1) / (v.y2 - v.y1);
    return turned ? fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1 : visibleOnScreen(t, fx, fy);
  };
  const out: InView = { passes: 0, passerOff: 0, receiverOff: 0, widest: 1, kind, style: lead.style ?? "" };
  lead.acts.forEach((a, k) => {
    if (a.type !== "pass") return;
    const from = lead.actOwners[k], to = lead.actOwners[k + 1] ?? "you";
    out.passes++;
    let po = 0, ro = 0;
    for (let i = Math.ceil(a.t0 * 60); i / 60 < Math.min(a.t1, lead.durS); i++) {
      const v = cam.at(i / 60, chance), p = lead.posAt(from, i / 60), r = lead.posAt(to, i / 60);
      out.widest = Math.max(out.widest, (v.x2 - v.x1) / (chance.x2 - chance.x1));
      if (p && !on(v, p)) po += 1 / 60;
      if (r && !on(v, r)) ro += 1 / 60;
    }
    out.passerOff = Math.max(out.passerOff, po); out.receiverOff = Math.max(out.receiverOff, ro);
  });
  return out;
}

function main() {
  const args = process.argv.slice(2);
  const n = Number(args.find((a) => /^\d+$/.test(a)) ?? 600), seed = Number(args.find((a) => a.startsWith("--seed="))?.slice(7) ?? 3);
  forceFhrMode("on");
  const rows: InView[] = []; let jerk = 0, acc = 0, stops = 0, rev = 0, off = 0;
  for (const c of servedChances({ count: n, seed })) {
    const lead = fhrBuildUpOn(c.sc, c.moment) as FhrBuildUp | null;
    if (!lead?.acts) continue;
    const f = c.moment.frame ?? c.sc.viewport;
    rows.push(passInView(lead, f, c.sc.kind));
    const s = cameraStats(lead, c.sc, f);
    jerk = Math.max(jerk, s.maxJerk); acc = Math.max(acc, s.maxAcc); stops += s.stops; rev += s.reversals; off += s.ballOff;
  }
  forceFhrMode(null);
  const pc = (rs: InView[], f: (r: InView) => boolean) => `${((100 * rs.filter(f).length) / Math.max(1, rs.length)).toFixed(0)}%`.padStart(5);
  const line = (name: string, rs: InView[]) => rs.length && console.log(
    `${name.padEnd(14)} n ${String(rs.length).padStart(4)} · either man lost ${pc(rs, (r) => r.passerOff > LOST_S || r.receiverOff > LOST_S)} · passer ${pc(rs, (r) => r.passerOff > LOST_S)} · receiver ${pc(rs, (r) => r.receiverOff > LOST_S)} · widest: over 1.02x ${pc(rs, (r) => r.widest > 1.02)}, over 1.25x ${pc(rs, (r) => r.widest > 1.25)}, most ${Math.max(...rs.map((r) => r.widest)).toFixed(2)}x`);
  line("ALL", rows);
  for (const s of Array.from(new Set(rows.map((r) => r.style)))) line(s, rows.filter((r) => r.style === s));
  for (const s of Array.from(new Set(rows.map((r) => r.kind)))) line(s, rows.filter((r) => r.kind === s));
  const m = rows.length || 1;
  console.log(`camera: worst jerk ${jerk.toFixed(1)} px/s a frame, worst acceleration ${acc.toFixed(0)} px/s², ${(stops / m).toFixed(2)} stops and ${(rev / m).toFixed(2)} turns back a build-up, ball off ${((100 * off) / m).toFixed(2)}%`);
}
if (process.argv[1]?.includes("pass-in-view")) main();
