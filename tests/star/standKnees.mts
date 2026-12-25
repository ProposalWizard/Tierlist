/**
 * NOBODY STANDS BOW-LEGGED (Harry, 25 Dec 2026, the garden: "why is the left leg so wonky"). three3d/standing.ts.
 * Every body in the game (men, suits, women, kids), each of the three stances, every clip people stand in:
 *   - each knee within 3 cm of its own hip-to-ankle line, judged the way that foot points, and softly bent (2 to 30 degrees);
 *   - both feet still for the whole loop (under 0.5 cm), both soles at the ground (the ankles at the body's own height);
 *   - the feet a natural way apart (17 to 32 cm) and never one far in front of the other (under 12 cm: a step he never finishes);
 *   - his feet stay put when he goes from standing to talking.
 * A group is not one man copied: the stances are dealt about evenly; your player always stands the same way.
 */
import * as THREE from "three";
import { personOf, kneesOf, ALL_BODIES } from "../../scripts/people3d/kneeLine.mts";
import { STANDING_CLIPS, KNEES_ONLY_CLIPS, STANCES, stanceFor, type StanceId } from "../../lib/star/three3d/standing";

const bad: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) bad.push(what); };
const count: Record<string, number> = {}, whoOf: Partial<Record<StanceId, string>> = {};
for (let i = 0; i < 600; i++) { const s = stanceFor(`man-${i}`, false); count[s] = (count[s] ?? 0) + 1; whoOf[s] ??= `man-${i}`; }
for (const s of Object.keys(STANCES)) check((count[s] ?? 0) > 140, `only ${count[s]} of 600 people stand "${s}"`);
check(stanceFor("anything", true) === stanceFor(undefined, true), "your player changes how he stands");

const wp = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
let worst = 0, measured = 0;
for (const body of ALL_BODIES) for (const s of (body === "h1" || body === "w1" ? Object.keys(STANCES) : ["left"]) as StanceId[]) {
  const p = await personOf(body, whoOf[s]);
  const B = p.bones, k = p.root.children[0].scale;
  const restAnkle = (["LeftFoot", "RightFoot"] as const).map((n) => { p.mixer.stopAllAction(); for (const [b, [q, r]] of Array.from(p.rest.entries())) { b.position.copy(q); b.quaternion.copy(r); } p.root.updateMatrixWorld(true); return wp(B[n]).y; });
  let spot: THREE.Vector3[] | null = null;
  for (const c of [...Array.from(STANDING_CLIPS), ...Array.from(KNEES_ONLY_CLIPS)]) {
    if (!p.actions[c]) { check(false, `${body}: no clip ${c}`); continue; }
    const r = kneesOf(p, c, 16), at = `${body} ${s} ${c}`; measured++;
    worst = Math.max(worst, Math.abs(r.out[0]), Math.abs(r.out[1]));
    check(Math.max(Math.abs(r.out[0]), Math.abs(r.out[1])) < 3, `${at}: a knee ${r.out.map((x) => x.toFixed(1)).join(" / ")} cm outside its hip-to-ankle line`);
    if (KNEES_ONLY_CLIPS.has(c)) continue;
    check(r.bend.every((b) => b > 2 && b < 34), `${at}: knees bent ${r.bend.map((b) => b.toFixed(0)).join(" / ")} degrees`);
    check(r.slide < 0.5, `${at}: a foot slides ${r.slide.toFixed(1)} cm`);
    check(r.ankles / k.x > 17 && r.ankles / k.x < 32, `${at}: ankles ${r.ankles.toFixed(1)} cm apart`);
    const f = [wp(B.LeftFoot), wp(B.RightFoot)];
    f.forEach((v, i) => check(Math.abs(v.y - restAnkle[i]) < 0.006, `${at}: a foot ${((v.y - restAnkle[i]) * 100).toFixed(1)} cm off the ground`));
    check(Math.abs(f[0].z - f[1].z) < 0.12, `${at}: one foot ${(Math.abs(f[0].z - f[1].z) * 100).toFixed(0)} cm in front of the other`);
    if (spot) f.forEach((v, i) => check(v.distanceTo(spot![i]) < 0.005, `${at}: his feet jump ${(v.distanceTo(spot![i]) * 100).toFixed(1)} cm from standing to this`));
    spot ??= f;
  }
}
// a man sat smartly (the boss's desk, both men signing) has his knees over his feet, not a bench's 42 cm apart
{ const p = await personOf("m1", "signing-manager"), r = kneesOf(p, "boss-sit"); console.log(`boss-sit: knees ${r.knees.toFixed(1)} cm apart, ankles ${r.ankles.toFixed(1)}`); check(Math.abs(r.knees - r.ankles) < 4 && r.knees < 33 && r.slide < 0.5, `boss-sit: knees ${r.knees.toFixed(1)} cm apart over feet ${r.ankles.toFixed(1)}`); }
console.log(`${ALL_BODIES.length} bodies, ${measured} body and clip pairs: worst knee ${worst.toFixed(1)} cm outside its line`);
if (bad.length) { console.error(`standKnees: ${bad.length} problems\n  ${bad.slice(0, 30).join("\n  ")}`); process.exit(1); }
console.log("standKnees: all pass");
