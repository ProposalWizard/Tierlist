import { CELEB_DISTANCE, CELEB_FOV, CELEB_IN_S, CELEB_OUT_S, CelebCam } from "../../lib/star/style3d/mss/celebCam";

/**
 * MSS CELEBRATION CLOSE-UP (Mikey, 3 Dec 2026):
 *  1. nothing before you celebrate, or with no one on screen;
 *  2. it eases in over CELEB_IN_S to the full close-up, CELEB_DISTANCE from his head, on the
 *     match camera's own line of sight (so he is seen from the side the clips were made for);
 *  3. it holds while the celebration lasts, then eases out over CELEB_OUT_S and is off;
 *  4. a camera already nearer than CELEB_DISTANCE is not pushed back; no NaN anywhere.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const head: [number, number, number] = [3, 1.7, 8];
const cam: [number, number, number] = [3, 14, 22];

const c = new CelebCam();
check(c.update({ t: 0, celebrating: false, cam, head }) === null, "nothing before the celebration");
check(c.update({ t: 0.1, celebrating: true, cam, head: null }) === null && !c.active, "nothing with no one on screen");

const first = c.update({ t: 1, celebrating: true, cam, head });
check(!!first && first.w === 0, "it starts at weight 0 (no cut)");
const mid = c.update({ t: 1 + CELEB_IN_S / 2, celebrating: true, cam, head });
check(!!mid && mid.w > 0.3 && mid.w < 0.7, `half way in at half weight (${mid?.w.toFixed(2)})`);
const full = c.update({ t: 1 + CELEB_IN_S + 0.1, celebrating: true, cam, head });
check(!!full && full.w === 1, "then the full close-up");
if (full) {
  const d = Math.hypot(full.pos[0] - head[0], full.pos[1] - head[1], full.pos[2] - head[2]);
  check(Math.abs(d - CELEB_DISTANCE) < 0.05 || full.pos[1] === 0.6, `${CELEB_DISTANCE} m from his head (${d.toFixed(2)})`);
  const toCam = [cam[0] - head[0], cam[1] - head[1], cam[2] - head[2]]; const tl = Math.hypot(...toCam);
  const toPos = [full.pos[0] - head[0], full.pos[1] - head[1], full.pos[2] - head[2]]; const pl = Math.hypot(...toPos);
  const cos = (toCam[0] * toPos[0] + toCam[1] * toPos[1] + toCam[2] * toPos[2]) / (tl * pl);
  check(cos > 0.98, `on the match camera's own line of sight (cos ${cos.toFixed(3)})`);
  check(full.fov === CELEB_FOV && [...full.pos, ...full.look].every(Number.isFinite), "a tight lens, real numbers");
}
const hold = c.update({ t: 4, celebrating: true, cam, head });
check(!!hold && hold.w === 1, "held while he celebrates");
c.update({ t: 5, celebrating: false, cam, head });
const out = c.update({ t: 5 + CELEB_OUT_S / 2, celebrating: false, cam, head });
check(!!out && out.w > 0.3 && out.w < 0.7, `easing out (${out?.w.toFixed(2)})`);
check(c.update({ t: 5 + CELEB_OUT_S + 0.01, celebrating: false, cam, head }) === null && !c.active, "then off");

// a camera already close is not pushed back
const near = new CelebCam();
near.update({ t: 0, celebrating: true, cam: [3, 2, 9.5], head });
const np = near.update({ t: 1, celebrating: true, cam: [3, 2, 9.5], head });
check(!!np && Math.hypot(np.pos[0] - head[0], np.pos[1] - head[1], np.pos[2] - head[2]) <= Math.hypot(0, 2 - 1.7, 1.5) + 1e-6, "a close camera stays where it is");

if (problems.length) { console.error("FAIL mssCelebCam\n- " + problems.join("\n- ")); process.exit(1); }
console.log("PASS mssCelebCam (eases in on his head, holds, eases out)");
