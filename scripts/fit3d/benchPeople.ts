/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE ACCESSORY BENCH's people, poses and items (docs/plans/ACCESSORY_FIT.md). Shared by the check
 * (tests/star/accessoryFit.mts, Node, no pictures) and the contact sheets (scripts/fit3d/bench-sheet.mjs,
 * a browser), so both look at exactly the same thing.
 *
 *   BENCH_HEADS   every head the game ships for Style A people: the 12 men's head files and the 3 women's bodies
 *   BENCH_POSES   stand (the idle), stride (the jog, mid-stride), turned (head turned and tipped, wrist turned,
 *                 the phone hand up)
 *   BENCH_ITEMS   every attachable item: the kart helmet, the cap, the beanie, glasses, the watch, the headphones,
 *                 a phone in the hand. Each says how it goes on and what it must cover (for the poke-through count).
 *   BENCH_HAIR    the separate hair file some heads wear, so a covering item is checked against loose hair too.
 */
import type * as THREE from "three";
import { loadPeople3d, makePerson3d, dressPerson3d, poseClips, turnBoneInBody, type Person3D } from "../../lib/star/people3d";
import { TOON_ALL_HEADS, type ToonHead } from "../../lib/star/style3d/toon/bodies";
import { loadWoman3d, womanAnims } from "../../lib/star/people/women3d";
import type { OwnBody } from "../../lib/star/people/women3d";
import { kidHairFile, type KidHair } from "../../lib/star/people/kids";
import { accessoryLook } from "../../lib/star/wearables";
import { wearAccessories } from "../../lib/star/style3d/toon/accessories";
import { uncoverHead } from "../../lib/star/style3d/fit/cover";
import { addHelmet } from "../../lib/star/karting/driver3d";
import { addToonHair } from "../../lib/star/style3d/toon/hair";
import { toonHairFile, toonHairFits, type ToonHair } from "../../lib/star/style3d/toon/hairStyles";
import { WOMAN_HAIR_INFO, womanHairFile, type WomanHair } from "../../lib/star/people/women";

type Three = typeof THREE;

/** `woman`: a body with its own file (the women w1-w3, the kids k1-k2: people/women3d.ts OwnBody). */
export interface BenchHead { id: string; label: string; head?: ToonHead; woman?: OwnBody }
export const BENCH_HEADS: BenchHead[] = [
  ...TOON_ALL_HEADS.map((h) => ({ id: h, label: `${h} ${({ h1: "Curls", h2: "Quiff", h3: "Buzz & beard", h4: "Bun", h5: "Fringe", h6: "Crop & beard", m1: "Grey & stubble", m2: "Fade & beard", h7: "Broad jaw", h8: "Long face", h9: "Round face", m3: "Older, lined" } as Record<string, string>)[h] ?? ""}`, head: h })),
  ...(["w1", "w2", "w3", "k1", "k2"] as OwnBody[]).map((w) => ({ id: w, label: `${w} ${({ w1: "Woman", w2: "Woman, older", w3: "Girl", k1: "Boy", k2: "Teen lad" } as Record<string, string>)[w]}`, woman: w })),
];

/**
 * The separate hair file each bench head wears (v2: a covering item must hide or press it): long, tall and big
 * styles on purpose. The other men's hair is part of their body mesh.
 */
export const BENCH_HAIR: Record<string, ToonHair | WomanHair> = { h3: "manBun", h7: "afro", h8: "locsLong", h9: "highTop", m2: "mullet", m3: "slickBack", w1: "highPony", k1: "highTop", k2: "afro" };
/** Another hair for some heads, for one run: "w1:longLoose,w2:pixie" (BENCH_HAIR=… on the sheet, --hair=… on the test). */
export function setBenchHair(spec?: string | null) {
  for (const kv of (spec ?? "").split(",").filter(Boolean)) { const [h, hair] = kv.split(":"); if (h && hair) BENCH_HAIR[h] = hair as ToonHair | WomanHair; }
}

/** Put the bench head's hair file on (Node and the browser alike). */
export async function benchHair(T: Three, loader: any, p: Person3D, h: BenchHead) {
  const hair = BENCH_HAIR[h.id];
  if (!hair) return null;
  if (h.woman === "k1" || h.woman === "k2") return addToonHair(T, p, await loader.loadAsync(kidHairFile(hair as KidHair, h.woman)), hair as ToonHair, { outline: 0 });
  if (h.woman) return addToonHair(T, p, await loader.loadAsync(womanHairFile(hair as WomanHair, h.woman)), WOMAN_HAIR_INFO[hair as WomanHair].like, { outline: 0 });
  if (!h.head || !toonHairFits(h.head)) return null;
  return addToonHair(T, p, await loader.loadAsync(toonHairFile(hair as ToonHair, h.head)), hair as ToonHair, { outline: 0 });
}

/** One person per bench head, with the bench hair (no cloth: Node cannot build the cloth's pictures; the browser sheet adds it). */
export async function makeBenchPerson(T: Three, SK: any, loader: any, anims: any, h: BenchHead): Promise<Person3D> {
  let p: Person3D;
  if (h.woman) {
    const model = await loadWoman3d(loader, h.woman);
    p = makePerson3d(T, SK, model, womanAnims(anims, h.woman), { who: `bench-${h.id}`, toonHead: "h3", toonBody: "c1", suit: false, outline: 0 });
    p.root.children[0]?.scale.set(1, 1, 1);
  } else {
    const model = await loadPeople3d(loader, "player", "new", [h.head!], "new");
    p = makePerson3d(T, SK, model, anims, { who: `bench-${h.id}`, toonHead: h.head, toonBody: "c1", outline: 0 });
  }
  dressPerson3d(T, p, { skin: "#b07a52", hair: "#2a1d14", kit: { shirt: "#c8102e", trim: "#ffffff" } } as any);
  try { await benchHair(T, loader, p, h); } catch (e) { console.error(`[bench] hair on ${h.id}`, e); }
  return p;
}

export type BenchPose = "stand" | "stride" | "turned";
export const BENCH_POSES: BenchPose[] = ["stand", "stride", "turned"];
/** Pose a bench person (root at the origin, facing +z). */
export function poseBench(T: Three, p: Person3D, pose: BenchPose) {
  p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0);
  if (pose === "stride") {
    const d = p.actions.jog?.getClip().duration ?? 1;
    poseClips(p, [["jog", d * 0.3, 1]]);
  } else poseClips(p, [["idle", 0.5, 1]]);
  if (pose === "turned") {
    // the head turned 40° and tipped, the neck with it; the left wrist turned over; the right hand up by the face
    turnBoneInBody(T, p, "neck", [0, 1, 0], 15);
    turnBoneInBody(T, p, "Head", [0, 1, 0], 30);
    turnBoneInBody(T, p, "Head", [1, 0, 0], 14);
    turnBoneInBody(T, p, "Head", [0, 0, 1], -10);
    turnBoneInBody(T, p, "LeftForeArm", [1, 0, 0], -55);
    turnBoneInBody(T, p, "LeftHand", [0, 1, 0], 50);
    turnBoneInBody(T, p, "RightArm", [1, 0, 0], -50);
    turnBoneInBody(T, p, "RightForeArm", [1, 0, 0], -70);
  }
  p.root.updateMatrixWorld(true);
}

/** What an item must cover, for the poke-through count: a body point → where a ray to it starts (null: not covered). */
export type Cover = (T: Three, p: Person3D, at: THREE.Vector3, w: { head: number; arm: number }) => THREE.Vector3 | null;

export interface BenchItem {
  id: "helmet" | "cap" | "beanie" | "glasses" | "watch" | "headphones" | "chain" | "phone";
  label: string;
  /** Put it on (bind pose, before posing); returns its objects and how to take it off. `perPose`: put on after posing. */
  put(T: Three, p: Person3D): { objects: THREE.Object3D[]; remove(): void } | null;
  perPose?: boolean;
  /** The body points it must cover (poke-through), as rays from a centre. */
  cover?: (T: Three, p: Person3D) => Cover;
  /** Where the camera looks (the sheet): "head" | "wrist" | "hand" | "neck". */
  look: "head" | "wrist" | "hand" | "neck";
}

const look = (id: string, lv = 3) => accessoryLook(id, lv)!;
/** Take it off, and give back the hair a covering item pressed or hid. */
const takeOff = (p: Person3D, names: string[]) => () => { for (const o of [...(p.body.parent?.children ?? [])]) if (names.includes(o.name)) o.parent?.remove(o); uncoverHead(p); };
/** A crown item (cap, beanie): the head and hair above its brim must be inside it (rays from the head's middle, up and out). */
function crownItem(id: "cap" | "beanie", label: string, upDot: number): BenchItem {
  return {
    id, label, look: "head",
    put(T, p) { const r = wearAccessories(T, p, [look(id)]); return r ? { objects: [r.mesh], remove: takeOff(p, ["Accessories"]) } : null; },
    cover: (T, p) => {
      const c = headCentre(T, p);
      const up = new T.Vector3(0, 1, 0).applyQuaternion(p.bones.Head.getWorldQuaternion(new T.Quaternion()));
      return (_T, _p, at, w) => (w.head > 0 && at.clone().sub(c).normalize().dot(up) > upDot ? c : null);
    },
  };
}
/** The head's middle (the Head bone's position nudged up to the skull's middle). */
const headCentre = (T: Three, p: Person3D) => { const v = new T.Vector3(); p.bones.Head.getWorldPosition(v); const u = new T.Vector3(0, 1, 0).applyQuaternion(p.bones.Head.getWorldQuaternion(new T.Quaternion())); return v.addScaledVector(u, 0.06); };

/**
 * The phone in the hand. `legacy`: the old way (world3d/houseLife.ts hold() before this change: a box at a
 * guessed offset in the hand bone's frame). Otherwise the new way, through the game's own hand-props module.
 */
export function phoneItem(hold: ((T: Three, p: Person3D, what: "phone") => THREE.Object3D | null) | null): BenchItem {
  return {
    id: "phone", label: "Phone in the hand", look: "hand",
    put(T, p) {
      let o: THREE.Object3D | null;
      if (hold) o = hold(T, p, "phone");
      else {
        const hand = p.bones.RightHand;
        o = new T.Mesh(new T.BoxGeometry(0.075, 0.01, 0.15), new T.MeshStandardMaterial({ color: "#0d0f13", roughness: 0.25, metalness: 0.4 }));
        o.scale.setScalar(1 / p.unit);
        o.position.set(0, 0.07 / p.unit, 0.03 / p.unit);
        o.rotation.x = Math.PI / 2;
        hand.add(o);
      }
      if (!o) return null;
      return { objects: [o], remove: () => o!.parent?.remove(o!) };
    },
  };
}

export function benchItems(hold: Parameters<typeof phoneItem>[0]): BenchItem[] {
  return [
    {
      id: "helmet", label: "Kart helmet", look: "head",
      put(T, p) {
        const g: any = addHelmet(T, p, "#d62828", new Map());
        if (!g) return null;
        // (the old helmet was one group on his root; the fitted one is skinned meshes beside his body)
        return g.meshes ? { objects: g.meshes, remove: () => g.remove() } : { objects: [g], remove: () => g.parent?.remove(g) };
      },
      // every head point (skull, face, jaw, chin) must be inside the shell
      cover: (T, p) => { const c = headCentre(T, p); return (_T, _p, _at, w) => (w.head > 0 ? c : null); },
    },
    crownItem("cap", "Cap", 0.55),
    crownItem("beanie", "Beanie", 0.3),
    { id: "glasses", label: "Sunglasses", look: "head", put(T, p) { const r = wearAccessories(T, p, [look("shades")]); return r ? { objects: [r.mesh], remove: takeOff(p, ["Accessories"]) } : null; } },
    { id: "watch", label: "Watch", look: "wrist", put(T, p) { const r = wearAccessories(T, p, [look("gold")]); return r ? { objects: [r.mesh], remove: takeOff(p, ["Accessories"]) } : null; } },
    { id: "headphones", label: "Headphones", look: "neck", put(T, p) { const r = wearAccessories(T, p, [look("headphones")]); return r ? { objects: [r.mesh], remove: takeOff(p, ["Accessories"]) } : null; } },
    { id: "chain", label: "Chain", look: "neck", put(T, p) { const r = wearAccessories(T, p, [look("silver", 4)]); return r ? { objects: [r.mesh], remove: takeOff(p, ["Accessories"]) } : null; } },
    phoneItem(hold),
  ];
}
