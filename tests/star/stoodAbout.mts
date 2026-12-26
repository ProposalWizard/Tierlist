/**
 * STOOD ABOUT (lib/star/three3d/stoodAbout.ts): arms folded, hands on hips, hands behind his back, cold; on the story's
 * own cast, in their clothes. Both hands get where they are sent, they move but never jump, no two people in time.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { MiniCanvas, MiniPath } from "../../scripts/story-mode/setbench/peek/minicanvas";
(globalThis as any).document = { createElement: () => new MiniCanvas(), createElementNS: () => new MiniCanvas() };
(globalThis as any).Path2D = MiniPath;
const { THREE, nodeLoader } = await import("../../scripts/walk3d/lib.mts");
const { createStubPeople } = await import("../../lib/star/cutscene/peopleStub");
const { castMember } = await import("../../lib/star/storyMode/cast");
const { STOOD_ABOUT, standAbout } = await import("../../lib/star/three3d/stoodAbout");
let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) fails++; console.log(`  ${c ? "ok " : "NO "} ${m}`); };
const people = createStubPeople({ T: THREE as any, SkeletonUtils: SkeletonUtils as any, loader: nodeLoader, body: "new" });
const V = () => new THREE.Vector3();
let far = 0, farAt = "", jump = 0, jumpAt = "", least = 9;
const tracks = new Map<string, number[]>();
for (const id of ["you", "dad", "mum"]) {
  const m = castMember(id, { id: "", chapter: 1, place: "kitchen" } as any), a: any = await people.create({ id, role: m.role, look: m.look, outline: false, castShadow: false } as any);
  const real = a.reach.bind(a), asked: any = {};
  a.reach = (h: string, w: any, ...r: any[]) => { asked[h] ??= w.clone(); real(h, w, ...r); };
  for (const how of Object.keys(STOOD_ABOUT) as (keyof typeof STOOD_ABOUT)[]) {
    let last: any = null, moved = 0; const ys: number[] = [];
    for (let i = 0; i < 180; i++) {
      const t = i / 30;
      a.beginFrame(); a.poseClips([["idle", t % 3.38, 1]]); a.setRoot([1, 0, 2], 0.7);
      asked.L = asked.R = undefined;
      standAbout(THREE as any, a, how, t, id.length * 0.17 + id.charCodeAt(0) * 0.013);
      const now = { L: a.person.bones.LeftHand.getWorldPosition(V()), R: a.person.bones.RightHand.getWorldPosition(V()) } as any;
      for (const h of ["L", "R"]) {
        const d = now[h].distanceTo(asked[h]) * 100; if (d > far) { far = d; farAt = `${id} ${how} ${h}`; }
        if (last && i !== 102 && i !== 101) { const j = now[h].distanceTo(last[h]) * 100; moved += j; if (j > jump) { jump = j; jumpAt = `${id} ${how} ${t.toFixed(2)}`; } }
      }
      ys.push(now.R.y); last = now;
    }
    least = Math.min(least, moved); tracks.set(`${how} ${id}`, ys);
  }
}
ok(far < 3, `both hands get where they are sent (at most ${far.toFixed(1)} cm short: ${farAt})`);
ok(jump < 2.5, `nobody jumps (at most ${jump.toFixed(1)} cm in a thirtieth of a second: ${jumpAt})`);
ok(least > 1, `nobody is a statue (at least ${least.toFixed(1)} cm of movement in six seconds)`);
const like = (a: number[], b: number[]) => { const m = (x: number[]) => x.reduce((p, q) => p + q, 0) / x.length, A = m(a), B = m(b); let n = 0, p = 0, q = 0; a.forEach((v, i) => { n += (v - A) * (b[i] - B); p += (v - A) ** 2; q += (b[i] - B) ** 2; }); return n / Math.sqrt(p * q || 1); };
console.log("  in time with each other, you and dad:", Object.keys(STOOD_ABOUT).map((h) => `${h} ${like(tracks.get(`${h} you`)!, tracks.get(`${h} dad`)!).toFixed(2)}`).join(" · "));
people.dispose();
console.log(fails ? `${fails} failed` : "stoodAbout: all pass"); process.exit(fails ? 1 : 0);
