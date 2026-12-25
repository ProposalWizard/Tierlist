/**
 * A PERFORMANCE ON A REAL BODY (goal celebrations, Dec 2026).
 *
 * A performance is a clip of a man's WHOLE body over a few seconds in the scene's own metres (a sprint into a
 * knee slide), solved on the average of the six player heads (tools/celebrations3d/). The six bodies are the
 * same person to the eye, but their joints were fitted one by one: the knee sits up to 7 degrees off to one
 * side in the thigh, and the hips' joint up to 10 cm in front of or behind the legs. A clip that only turns
 * bones then puts a kneeling man 2 to 5 cm into the grass, or over it.
 *
 * So, once per man when the clip is added (no cost per frame): his thighs are turned so his KNEES go where the
 * performance put them, his shins keep the way they pointed, and his hips are placed by the middle of his two
 * hip joints, at his own legs' height. His size, skin and proportions are never touched (RUL-3D-006).
 */
import type * as THREE from "three";
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Person3D } from "../people3d";

type Three = typeof import("three");

/** A flat boot: the ankle joint over the grass (cm), the same on all six bodies to 4 mm (tools/celebrations3d/body.py SOLE). */
const SOLE_CM = 12.9;

/** Add a performance file's clips to this man (as people's clips are added), fitted to his own joints. */
export function addPerformance(T: Three, p: Person3D, g: GLTF): string[] {
  const at = (n: string) => g.scene.getObjectByName(n)?.position, own = (n: string) => p.rest.get(p.bones[n])?.[0];
  const V = (v?: { x: number; y: number; z: number }) => (v ? new T.Vector3(v.x, v.y, v.z) : null);
  const names: string[] = [];
  const S = ["Left", "Right"] as const;
  const file = S.map((s) => ({ hip: V(at(`${s}UpLeg`)), knee: V(at(`${s}Leg`)), ankle: V(at(`${s}Foot`)) }));
  const his = S.map((s) => ({ hip: V(own(`${s}UpLeg`)), knee: V(own(`${s}Leg`)), ankle: V(own(`${s}Foot`)) }));
  if ([...file, ...his].some((l) => !l.hip || !l.knee || !l.ankle)) return names;
  const mid = (l: typeof his) => l[0].hip!.clone().add(l[1].hip!).multiplyScalar(0.5), legs = (l: typeof his) => l.reduce((s, x) => s + x.knee!.length() + x.ankle!.length(), 0);
  const from = mid(file), to = mid(his), k = legs(his) / legs(file);
  const fix = S.map((_, i) => new T.Quaternion().setFromUnitVectors(his[i].knee!.clone().normalize(), file[i].knee!.clone().normalize()));
  const q = new T.Quaternion(), v = new T.Vector3();
  for (const clip of g.animations) {
    if (p.actions[clip.name]) { names.push(clip.name); continue; }
    const c = clip.clone();
    const track = (n: string) => c.tracks.find((t) => t.name === n);
    S.forEach((s, i) => {
      const th = track(`${s}UpLeg.quaternion`), sh = track(`${s}Leg.quaternion`), inv = fix[i].clone().invert();
      for (const [t, before] of [[th, false], [sh, true]] as const) {
        if (!t) continue;
        const a = t.values.slice();
        for (let j = 0; j < a.length; j += 4) { q.fromArray(a, j); if (before) q.premultiply(inv); else q.multiply(fix[i]); q.toArray(a, j); }
        t.values = a;
      }
    });
    const hp = track("Hips.position"), hr = track("Hips.quaternion");
    if (hp && hr) {
      const turn = new T.QuaternionLinearInterpolant(hr.times, hr.values, 4, new Float32Array(4)), a = hp.values.slice();
      for (let j = 0; j < hp.times.length; j++) {
        q.fromArray(turn.evaluate(hp.times[j]) as unknown as number[]).normalize();
        // the middle of the hip joints, where the performance has it; its height by his own legs
        v.copy(from).applyQuaternion(q).add(new T.Vector3().fromArray(a, j * 3));
        v.y = SOLE_CM + (v.y - SOLE_CM) * k;
        v.sub(to.clone().applyQuaternion(q)).toArray(a, j * 3);
      }
      hp.values = a;
    }
    const act = p.mixer.clipAction(c);
    act.play();
    act.setEffectiveWeight(0);
    p.actions[clip.name] = act;
    names.push(clip.name);
  }
  return names;
}
