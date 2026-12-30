/**
 * THE ONE BODY IN A MATCH (lib/star/style3d/matchBody.ts), on the real files: beside the man a career match drew before
 * it, he stands exactly as tall, and his glove, foot or head meets the ball at the very same spot, in every clip that
 * plays the ball. Run: npx tsx tests/star/matchBody.mts
 */
import * as THREE from "three";
import * as SK from "three/examples/jsm/utils/SkeletonUtils.js";
import { loadAll, nodeLoader, pose } from "../../scripts/walk3d/lib.mts";
import { loadPeople3d, makePerson3d, setToonBuild } from "../../lib/star/people3d";
import { addClips, clipInfo } from "../../lib/star/three3d/footballAnims";
import { HOME_MATCH_BUILD } from "../../lib/star/style3d/toon/shader";
import { REAL_MEN, realHeight, standTall, touchShift, type Touch } from "../../lib/star/style3d/matchBody";
import { TOON_BODIES, TOON_PLAYER_HEADS } from "../../lib/star/style3d/toon/bodies";
import { matchFaceId } from "../../lib/star/style3d/toon/matchFace";
import { playerLookFor } from "../../lib/star/playerLook";

const F = await loadAll(), v = new THREE.Vector3(), problems: string[] = [];
const make = async (head: string, build: string, old: boolean) => {
  const model = await loadPeople3d(nodeLoader as never, "player", "new", [head as never]);
  const p = makePerson3d(THREE, SK as never, model, F.anims, { toonHead: head, toonBody: build, outline: 0, toonLook: old ? HOME_MATCH_BUILD.look : undefined } as never);
  addClips(THREE, p, F.fb); setToonBuild(p, build as never);
  if (old) p.root.children[0].scale.multiply(new THREE.Vector3(...HOME_MATCH_BUILD.across));
  return { p, meshes: [p.body], parts: [], k: 1, head, build } as never as { p: typeof p };
};
const stand = (m: { p: Awaited<ReturnType<typeof make>>["p"] }) => {
  pose(m as never, "idle", 0.3); m.p.root.updateMatrixWorld(true); m.p.body.skeleton.update();
  let y = 0; for (let i = 0; i < m.p.body.geometry.attributes.position.count; i++) { m.p.body.getVertexPosition(i, v).applyMatrix4(m.p.body.matrixWorld); y = Math.max(y, v.y); }
  return y;
};
let worstTall = 0, worstTouch = 0, clips = 0;
for (const head of TOON_PLAYER_HEADS) for (const [n, build] of TOON_BODIES.entries()) {
  const a = await make(head, build, true), b = await make(head, build, false), id = `def${n}`;
  standTall(b.p, matchFaceId(id, playerLookFor({ id })));
  const d = Math.abs(stand(a) - stand(b)); worstTall = Math.max(worstTall, d);
  if (d > 0.004) problems.push(`${head} ${build} stands ${(d * 1000).toFixed(0)} mm taller or shorter than before`);
}
const a = await make("h1", "c1", true), b = await make("h1", "c1", false); standTall(b.p, null);
const at = (m: typeof a, names: string[]) => { m.p.root.updateMatrixWorld(true); const s = new THREE.Vector3(); for (const n of names) s.add(m.p.bones[n].getWorldPosition(v)); return s.divideScalar(names.length); };
const H = ["LeftHand", "RightHand"], R = ["RightFoot"];
for (const [clip, names, height] of [
  ...["dive_left", "dive_right", "dive_left_low", "dive_right_low", "dive_left_high", "dive_right_high", "high_claim", "catch_chest"].map((c) => [c, H, true] as const),
  ...["shot_r", "kick_r", "shot_low", "chip", "volley", "pass_inside", "pass_lofted", "first_touch", "sliding_tackle"].map((c) => [c, R, false] as const),
  ["kick_l", ["LeftFoot"], false] as const, ["header_stand", ["Head"], false] as const, ["header_diving", ["Head"], false] as const,
]) {
  const c = (clipInfo as unknown as (g: unknown, n: string) => { contact?: number } | undefined)(F.fb, clip)?.contact;
  if (c === undefined || !a.p.actions[clip]) { problems.push(`${clip}: no such clip`); continue; }
  pose(a as never, clip, c); pose(b as never, clip, c);
  const t: Touch = { w: 1, clip }, sh = touchShift(b.p, t, clip, 1 / 60, new THREE.Vector3()), was = at(a, names), is = at(b, names).add(sh);
  const d = height ? was.distanceTo(is) : Math.hypot(was.x - is.x, was.z - is.z); clips++; worstTouch = Math.max(worstTouch, d);
  if (d > (names[0] === "Head" ? 0.01 : 0.005)) problems.push(`${clip}: meets the ball ${(d * 1000).toFixed(0)} mm from where it was`);
}
// the match's own build at a real height (Harry, 28 Dec 2026): everything he meets the ball with is still where it was
{
  const m = await make("h1", "c1", true); realHeight(m.p, REAL_MEN);
  for (const [clip, names, height] of [["dive_left", H, true], ["dive_right_high", H, true], ["high_claim", H, true], ["header_stand", ["Head"], true], ["shot_r", R, false], ["kick_l", ["LeftFoot"], false], ["first_touch", R, false]] as [string, string[], boolean][]) {
    const c = (clipInfo as unknown as (g: unknown, n: string) => { contact?: number } | undefined)(F.fb, clip)?.contact;
    if (c === undefined) { problems.push(`${clip}: no such clip`); continue; }
    pose(a as never, clip, c); pose(m as never, clip, c);
    const sh = touchShift(m.p, { w: 1, clip }, clip, 1 / 60, new THREE.Vector3()), was = at(a, names), is = at(m, names).add(sh);
    const d = height ? was.distanceTo(is) : Math.hypot(was.x - is.x, was.z - is.z);
    if (d > 0.01) problems.push(`${clip} at a real height: meets the ball ${(d * 1000).toFixed(0)} mm from where it was`);
  }
}
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log(`matchBody: ${TOON_PLAYER_HEADS.length * 3} men stand as tall as before (worst ${(worstTall * 1000).toFixed(1)} mm), ${clips} clips meet the ball where they did (worst ${(worstTouch * 1000).toFixed(1)} mm)`);
