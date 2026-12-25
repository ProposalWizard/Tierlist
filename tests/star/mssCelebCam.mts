import { CELEB_DISTANCE, CELEB_FOV, CELEB_IN_S, CELEB_OUT_S, CELEB_WAIT_S, CelebCam } from "../../lib/star/style3d/mss/celebCam";

/**
 * MSS CELEBRATION CLOSE-UP (Mikey, 3 Dec 2026):
 *  1. nothing before you celebrate, or with no one on screen;
 *  2. the ball in the net first (CELEB_WAIT_S), then it eases in over CELEB_IN_S to the full close-up, CELEB_DISTANCE from him along the ground, on the
 *     match camera's own side of him (so he is seen from the side the clips were made for), level;
 *  3. it holds while the celebration lasts, then eases out over CELEB_OUT_S and is off;
 *  4. no NaN anywhere.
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
const net = c.update({ t: 1 + CELEB_WAIT_S - 0.01, celebrating: true, cam, head });
check(!!net && net.w === 0, "the ball in the net is seen first");
const mid = c.update({ t: 1 + CELEB_WAIT_S + CELEB_IN_S / 2, celebrating: true, cam, head });
check(!!mid && mid.w > 0.3 && mid.w < 0.7, `half way in at half weight (${mid?.w.toFixed(2)})`);
const full = c.update({ t: 1 + CELEB_WAIT_S + CELEB_IN_S + 0.1, celebrating: true, cam, head });
check(!!full && full.w === 1, "then the full close-up");
if (full) {
  const dxz = Math.hypot(full.pos[0] - head[0], full.pos[2] - head[2]);
  check(Math.abs(dxz - CELEB_DISTANCE) < 0.05, `${CELEB_DISTANCE} m from him along the ground (${dxz.toFixed(2)})`);
  const az = (x: number, z: number) => Math.atan2(x, z);
  const dAz = Math.abs(az(full.pos[0] - head[0], full.pos[2] - head[2]) - az(cam[0] - head[0], cam[2] - head[2]));
  check(dAz < 0.01, `on the match camera's own side of him (azimuth off by ${dAz.toFixed(3)} rad)`);
  check(full.pos[1] > head[1] && full.pos[1] < head[1] + 0.5, "level, a little above his head: not looking down on it");
  check(full.fov === CELEB_FOV && [...full.pos, ...full.look].every(Number.isFinite), "a real lens, real numbers");
}
const hold = c.update({ t: 4, celebrating: true, cam, head });
check(!!hold && hold.w === 1, "held while he celebrates");
c.update({ t: 5, celebrating: false, cam, head });
const out = c.update({ t: 5 + CELEB_OUT_S / 2, celebrating: false, cam, head });
check(!!out && out.w > 0.3 && out.w < 0.7, `easing out (${out?.w.toFixed(2)})`);
check(c.update({ t: 5 + CELEB_OUT_S + 0.01, celebrating: false, cam, head }) === null && !c.active, "then off");

// the crowd cut: only near the end, only with the switch on
{
  const k = new CelebCam();
  k.update({ t: 0, celebrating: true, cam, head, left: 4, crowd: true });
  const early = k.update({ t: 1, celebrating: true, cam, head, left: 3, crowd: true });
  check(!!early && early.view === "closeup", "early in the celebration it is the close-up");
  const late = k.update({ t: 3.5, celebrating: true, cam, head, left: 0.8, crowd: true });
  check(!!late && late.view === "crowd" && late.pos[1] < 1.2 && late.look[1] > 3, "near the end it cuts to the crowd, low, looking up at the stand");
  const off = new CelebCam(); off.update({ t: 0, celebrating: true, cam, head, left: 0.5, crowd: false });
  const o2 = off.update({ t: 2, celebrating: true, cam, head, left: 0.5, crowd: false });
  check(!!o2 && o2.view === "closeup", "with the switch off it never cuts to the crowd");
}
if (problems.length) { console.error("FAIL mssCelebCam\n- " + problems.join("\n- ")); process.exit(1); }
console.log("PASS mssCelebCam (eases in on his head, holds, eases out)");
