/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE CROWD KIT (Dec 2026; docs/plans/CROWD.md). Harry: "the real people in crowd would be good I just don't know
 * how intense it would be lag wise". One kit for every crowd in the game: the farewell's guard of honour and the
 * standing ovation (fans in the stands, in their club's colours), the Ballon d'Or night (an audience on tiered
 * seats), the season awards night (guests sat at the round tables) and the karting (people at the fence).
 *
 * A scene gives the kit its spots (where people stand or sit, which way they face, their colour group) and the
 * camera's usual place. The kit then makes:
 *   - Tier A, the nearest spots: REAL people (lib/star/people via ./people.ts), each playing a crowd clip (clap,
 *     cheer, wave, sit, stand) from his own moment. CROWD_BUDGET (./cast.ts) caps them per quality tier. Their
 *     mixers run every frame near the camera and every 2nd or 3rd frame further off or on a slower tier (the
 *     world kit's rule, lib/star/world3d/budget.ts); off-screen people are not drawn (three3d/cullPeople.ts).
 *   - Tier B, every spot behind: cards cut from pictures of the same people, baked once at load (./cards.ts).
 *     ONE draw for all of them, two triangles each; they clap and bob by frame swaps on the chip.
 *   - Chairs for the seated spots (one instanced mesh, one draw), under the seated clip's own seat height.
 * Every look is invented (a seeded id into the people presets); nobody real, no brands.
 *
 * Off with ?crowd=0 (./switch.ts): a scene builds its old crowd, for a before still.
 */
import type * as THREE from "three";
import type { Quality3d } from "../three3d/quality";
import { TOON_PLAYER_HEADS, TOON_SUIT_HEADS, type ToonHead } from "../style3d/toon/bodies";
import { farBodies } from "../world3d/farBodies";
import { thinReady } from "../three3d/thinBody";
import { withMeshopt } from "../three3d/meshopt";
import { cullSkinned, cullWhole } from "../three3d/cullPeople";
import { guardRand } from "../guardOfHonour";
import { CROWD_BUDGET, castCrowd, erupt, nearSpots, variantKinds, type CrowdDress, type CrowdGroup, type CrowdMix, type CrowdMood, type CrowdPose, type CrowdSpot, type CrowdKind, type CardSide } from "./cast";
import { loadCrowdAnims, loadCrowdMen, makeCrowdPerson, clipFor, raiseArms, type CrowdLookIn, type CrowdPerson } from "./people";
import { bakeCards, makeCards, CARD_FRAMES, type CardBake, type Cards } from "./cards";

type Three = typeof import("three");

export type { CrowdSpot, CrowdGroup, CrowdMood, CrowdPose, CrowdDress, CrowdMix, CardSide } from "./cast";
export { crowdKitOn } from "./switch";

export interface CrowdOptions {
  seed: number;
  tier: Quality3d;
  spots: readonly CrowdSpot[];
  /** Colour groups (a spot's `group` indexes these). Fans wear the group's shirt; smart dress ignores them. */
  groups: readonly CrowdGroup[];
  dress: CrowdDress;
  mix?: CrowdMix;
  /** Where the camera mostly is: the spots nearest it are real people. */
  focus: readonly [number, number, number];
  /** Or the spots to make real, best first (a scene that knows its shots: the guests the lens sees closest). */
  pick?: readonly number[];
  /** Real people (default: the tier's budget). */
  near?: number;
  /** Baked looks in all (default: the tier's budget), shared out over the groups by how many spots each has. */
  variants?: number;
  /** Which side of the crowd the camera sees (the card angles baked): "front" (stands, the default), "back"
   *  (an audience seen from behind) or "full". */
  side?: CardSide;
  /** Cards nearer the lens than this (m) are not drawn (a blurry giant); 0: always drawn. */
  nearCut?: number;
  /** A card cell's width in pixels (default: the tier's budget). A crowd the camera comes close to takes a
   *  bigger cell and fewer angles or looks, so the picture stays the same size. */
  cell?: number;
  /** Men's heads beyond the scene's own (default: the tier's budget); each is one more picture on the chip. */
  newHeads?: number;
  /** The scene's brightness on the cards (1 = the bake's studio light), and a colour over it. */
  light?: number;
  tint?: string;
  /** Chairs under the seated spots (a back on each: a theatre or a dining chair). */
  chairs?: { colour: string; back: number } | null;
  /** A spot that must never be a real person (a card is fine there). */
  skipNear?: (s: CrowdSpot, i: number) => boolean;
  mood?: CrowdMood;
  /** Real people cast shadows (High only, and only when the scene has a shadow pass). */
  castShadow?: boolean;
  /** The men's heads the scene already loads (the crowd wears these, plus CROWD_BUDGET.newHeads more). */
  heads?: readonly ToonHead[];
  /** Far stands: the real people are men only, without a separate hair piece (one draw each; a woman is three:
   *  body, clothes, hair). The cards still show women and kids. */
  nearMenOnly?: boolean;
  /** Fans in plain club tops, some with a scarf (people.ts CrowdLookIn.plain): a stand the camera comes close to. */
  plainTops?: boolean;
  /** The far real people's coarse body keeps a proper head (farBodies headCells): a stand the camera looks at
   *  from 6 to 15 m. About 1,000 triangles more a man. */
  faces?: boolean;
  /** The moments (s, on update's clock) this crowd erupts: everyone leaps for a couple of seconds, most with both
   *  arms up (cast.ts erupt). Two more pictures per look. */
  beats?: readonly number[];
}

export interface CrowdStats {
  spots: number; near: number; cards: number; looks: number; chairs: number; heads: number;
  atlas: { w: number; h: number; MB: number } | null; bakeMs: number;
}

export interface Crowd {
  root: THREE.Group;
  setMood(m: CrowdMood): void;
  /** Each drawn frame: dt (s), the scene's clock (s), the camera. */
  update(dt: number, t: number, camera: THREE.Camera): void;
  /** Hide the real people near a point (r m round x, z); the rest shown. */
  hideNear(x: number, z: number, r: number): void;
  /** Leave these spots (indices into the spots given) out of the picture: real person, card and chair (a guest
   *  by the lens, or between the lens and the winner); every other spot shown. */
  hide(which: ReadonlySet<number>): void;
  /** The real people (their roots), for a scene's own checks. */
  people(): THREE.Object3D[];
  stats(): CrowdStats;
  dispose(): void;
}

/** Every picture a mesh's material holds (its own slots and its shader's uniforms). */
function texturesOf(m: any, into: Set<any>) {
  const ms = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
  for (const mt of ms) {
    for (const k of Object.keys(mt)) if (mt[k]?.isTexture) into.add(mt[k]);
    const u = mt.uniforms ?? mt.userData?.uniforms;
    if (u) for (const v of Object.values(u) as any[]) if (v?.value?.isTexture) into.add(v.value);
  }
}

interface Near { cp: CrowdPerson; spot: CrowdSpot; i: number; cur: THREE.AnimationAction | null; prev: THREE.AnimationAction | null; fade: number; acc: number; every: number; slot: number; pick: number; rate: number; arms: number }

/** Build a crowd into `scene` (added under one group). Async: the people's files load once. */
export async function buildCrowd(T: Three, renderer: THREE.WebGLRenderer, o: CrowdOptions): Promise<Crowd> {
  const t0 = performance.now();
  const B = CROWD_BUDGET[o.tier];
  const mix0 = o.mix ?? (o.dress === "fan" ? { women: 0.25, kids: 0.12 } : { women: 0.4, kids: 0 });
  const mix = { women: B.women.length ? mix0.women : 0, kids: B.kids.length ? mix0.kids : 0 };
  // the men's heads: the scene's own first, then up to newHeads more (each new head file is a picture on the chip)
  const prefer = o.dress === "smart" ? Array.from(new Set([...TOON_SUIT_HEADS, ...TOON_PLAYER_HEADS])) : [...TOON_PLAYER_HEADS];
  const own = (o.heads ?? []).filter((h) => prefer.includes(h));
  const heads = [...own, ...prefer.filter((h) => !own.includes(h)).slice(0, (o.newHeads ?? B.newHeads) + (own.length ? 0 : 1))];
  const groups = o.dress === "smart" || !o.groups.length ? [null] : o.groups;
  const V = Math.max(groups.length, o.variants ?? B.variants);
  // each group's share of the looks, by its spots (at least 1)
  const counts = groups.map((_, g) => o.spots.filter((s) => (groups.length === 1 ? true : (s.group ?? 0) === g)).length);
  const total = Math.max(1, counts.reduce((a, b) => a + b, 0));
  const share = counts.map((c) => Math.max(1, Math.round((V * c) / total)));
  const poses = new Set<CrowdPose>(o.spots.map((s) => s.pose ?? "stand"));
  const members = castCrowd(o.seed, o.spots.length, { mix, dress: o.dress, variants: Math.max(...share) });
  const nearIdx = o.pick ? o.pick.filter((i) => !o.skipNear?.(o.spots[i], i)).slice(0, Math.max(0, o.near ?? B.near)) : nearSpots(o.spots, o.focus, o.near ?? B.near, o.skipNear);
  const nearSet = new Set(nearIdx);

  const [{ GLTFLoader }, SKm] = await Promise.all([import("three/examples/jsm/loaders/GLTFLoader.js"), import("three/examples/jsm/utils/SkeletonUtils.js") as Promise<any>]);
  const SK = SKm.default ?? SKm;
  const loader = await withMeshopt(new GLTFLoader());
  const groupOf = (s: CrowdSpot) => (groups.length === 1 ? 0 : Math.min(groups.length - 1, s.group ?? 0));
  const lookIn = (id: string, kind: CrowdKind, g: number): CrowdLookIn => ({ id, kind, dress: o.dress, group: groups[g], heads, women: B.women, plain: o.plainTops });
  // the looks to photograph: per group, its share of men, women and kids
  const variantIns: CrowdLookIn[][] = groups.map((_, g) => variantKinds(o.seed, g, share[g], mix, o.dress).map((k, v) => ({ ...lookIn(`crowd-${o.seed}-g${g}v${v}`, k, g), rear: o.side === "rear" })));
  const nearIns = nearIdx.map((i) => ({ ...lookIn(members[i].id, o.nearMenOnly ? "man" : members[i].kind, groupOf(o.spots[i])), noHair: !!o.nearMenOnly }));
  const [anims, men] = await Promise.all([loadCrowdAnims(T, loader), loadCrowdMen(loader, [...variantIns.flat(), ...nearIns])]);

  const root = new T.Group();
  root.name = "Crowd";
  const bakeOnly = new Set<any>();

  // ── Tier B: photograph the looks, then one card per far spot ──
  let bake: CardBake | null = null;
  let cards: Cards | null = null;
  const farIdx = o.spots.map((_, i) => i).filter((i) => !nearSet.has(i));
  const posesFar = new Set<CrowdPose>(farIdx.map((i) => o.spots[i].pose ?? "stand"));
  const needSeat = poses.has("sit") && !!o.chairs;
  if (farIdx.length || needSeat) {
    const bakePoses = (farIdx.length ? Array.from(posesFar) : ["sit"]) as CrowdPose[];
    const built: Record<string, CrowdPerson[]> = {};
    const looks: Partial<Record<CrowdPose, { p: any }[]>> = {};
    for (const pose of bakePoses) {
      looks[pose] = [];
      for (const ins of variantIns) {
        for (const li of ins) {
          const cp = await makeCrowdPerson(T, SK, loader, men, anims, li);
          (built[pose] ??= []).push(cp);
          looks[pose]!.push({ p: cp.p });
        }
      }
    }
    bake = bakeCards(T, renderer, looks, { cell: o.cell ?? B.cell, side: o.side ?? "front", up: !!o.beats?.length });
    for (const list of Object.values(built)) for (const cp of list) { if (cp.kind !== "man") cp.p.root.traverse((m: any) => texturesOf(m, bakeOnly)); cp.dispose(); }
    if (farIdx.length) {
      const off: number[] = []; let acc = 0; for (const s of share) { off.push(acc); acc += s; }
      const farSpots = farIdx.map((i) => o.spots[i]);
      const farMembers = farIdx.map((i) => members[i]);
      cards = makeCards(T, bake, farSpots, farMembers, {
        light: o.light, tint: o.tint, nearCut: o.nearCut,
        cellOf: (k) => {
          const s = farSpots[k], g = groupOf(s), list = bake!.base[s.pose ?? "stand"].length ? bake!.base[s.pose ?? "stand"] : bake!.base[s.pose === "sit" ? "stand" : "sit"];
          return list[(off[g] + (farMembers[k].variant % share[g])) % list.length];
        },
      });
      root.add(cards.mesh);
    }
  }

  // ── Chairs under every seated spot ──
  let chairs: THREE.InstancedMesh | null = null;
  let chairM: THREE.Matrix4[] = [];
  const seatIdx = o.spots.map((_, i) => i).filter((i) => (o.spots[i].pose ?? "stand") === "sit");
  const seatSpots = seatIdx.map((i) => o.spots[i]);
  if (o.chairs && seatSpots.length) {
    const seatY = bake?.seat?.y ?? 0.46, seatZ = bake?.seat?.z ?? -0.05;
    const parts: THREE.BufferGeometry[] = [];
    const box = (w: number, h: number, d: number, x: number, y: number, z: number) => { const b = new T.BoxGeometry(w, h, d); b.translate(x, y, z); parts.push(b.toNonIndexed()); };
    box(0.48, 0.06, 0.46, 0, seatY - 0.03, seatZ);
    if (o.chairs.back > 0) box(0.48, o.chairs.back, 0.06, 0, seatY + o.chairs.back / 2, seatZ - 0.24);
    // the legs: two side panels (fewer triangles than four legs, the same look from the seats behind)
    for (const sx of [-0.22, 0.22]) box(0.04, seatY - 0.06, 0.4, sx, (seatY - 0.06) / 2, seatZ);
    const { mergeGeometries } = await import("three/examples/jsm/utils/BufferGeometryUtils.js");
    const geo = mergeGeometries(parts)!;
    parts.forEach((p) => p.dispose());
    chairs = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: o.chairs.colour, roughness: 0.8 }), seatSpots.length);
    const m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1);
    seatSpots.forEach((s, k) => { q.setFromAxisAngle(up, s.yaw); m4.compose(new T.Vector3(s.x, s.y, s.z), q, one); chairs!.setMatrixAt(k, m4); });
    chairs.instanceMatrix.needsUpdate = true;
    chairs.computeBoundingSphere();
    chairs.name = "CrowdChairs";
    chairM = seatSpots.map((s) => { q.setFromAxisAngle(up, s.yaw); return new T.Matrix4().compose(new T.Vector3(s.x, s.y, s.z), q, one); });
    root.add(chairs);
  }

  // ── Tier A: the real people ──
  const near: Near[] = [];
  let mood: CrowdMood = o.mood ?? "clap";
  for (let k = 0; k < nearIdx.length; k++) {
    const i = nearIdx[k], s = o.spots[i], m = members[i];
    const cp = await makeCrowdPerson(T, SK, loader, men, anims, nearIns[k]);
    cp.p.root.position.set(s.x, s.y, s.z);
    cp.p.root.rotation.y = s.yaw;
    if (o.castShadow) cp.p.root.traverse((x: any) => { if (x.isSkinnedMesh) x.castShadow = true; });
    root.add(cp.p.root);
    for (const a of Object.values(cp.p.actions)) a.setEffectiveWeight(0);
    // near the camera: every frame; further back, every 2nd; on Low every 2nd and 3rd (world3d/budget.ts)
    const every = o.tier === "low" ? (k < 4 ? 2 : 3) : o.tier === "medium" ? (k < 6 ? 1 : 2) : (k < 12 ? 1 : 2);
    near.push({ cp, spot: s, i, cur: null, prev: null, fade: 1, acc: 0, every, slot: k % 3, pick: guardRand(o.seed, i, 908), rate: m.rate, arms: 0 });
  }
  const play = (n: Near, instant: boolean) => {
    const name = clipFor(n.spot.pose ?? "stand", mood, n.pick);
    const a = n.cp.p.actions[name] ?? n.cp.p.actions.idle ?? null;
    if (!a || a === n.cur) return;
    a.enabled = true; a.play();
    if (instant || !n.cur) { a.time = members[n.i].phase * a.getClip().duration; n.prev?.setEffectiveWeight(0); n.cur?.setEffectiveWeight(0); n.cur = a; n.prev = null; n.fade = 1; a.setEffectiveWeight(1); }
    else { n.prev?.setEffectiveWeight(0); n.prev = n.cur; n.cur = a; a.time = members[n.i].phase * a.getClip().duration; n.fade = 0; }
  };
  for (const n of near) { play(n, true); n.cp.p.mixer.update(0); n.cp.after(0); }
  cullSkinned(T, root);
  // fans the camera comes close to: in the picture as long as any of them is, not only their feet
  if (o.faces) for (const n of near) cullWhole(T, n.cp.p.root);
  // the women's and kids' body pictures only the bake used: off the chip (three uploads them again if a later
  // scene draws them); the men's are the scene's own players' too and stay
  {
    const kept = new Set<any>();
    for (const n of near) n.cp.p.root.traverse((m: any) => texturesOf(m, kept));
    bakeOnly.forEach((t) => { if (!kept.has(t)) t.dispose(); });
  }
  // far real people draw their coarse triangles (the world kit's farBodies); the range is put back after each
  // draw, since the scene's own people can share a body's geometry with a crowd man
  const fullOf = new Map<any, number>();
  for (const n of near) n.cp.p.root.traverse((m: any) => { if (m.isMesh && m.geometry?.attributes?.position) { const g = m.geometry; fullOf.set(m, Number.isFinite(g.drawRange.count) ? g.drawRange.count : g.index ? g.index.count : g.attributes.position.count); } });
  await thinReady;
  const coarse = farBodies(T, near.map((n) => ({ root: n.cp.p.root, where: () => [n.spot.x, n.spot.z] as [number, number] })), { far: B.coarseM, fit: B.fit });
  fullOf.forEach((full, m) => {
    const back = () => m.geometry.setDrawRange(0, full);
    const pa = m.onAfterRender, ps = m.onAfterShadow;
    m.onAfterRender = function (...a: any[]) { back(); return pa?.apply(this, a); };
    m.onAfterShadow = function (...a: any[]) { back(); return ps?.apply(this, a); };
  });
  cards?.setMood(mood);

  let frame = 0;
  const hidden = new Set<number>();
  const stats: CrowdStats = {
    spots: o.spots.length, near: near.length, cards: cards?.count ?? 0, looks: share.reduce((a, b) => a + b, 0) * (bake ? Object.values(bake.base).filter((b) => b.length).length : 0),
    chairs: chairs?.count ?? 0, heads: heads.length, atlas: bake ? { w: bake.w, h: bake.h, MB: +(bake.bytes / 1048576).toFixed(1) } : null, bakeMs: Math.round(performance.now() - t0),
  };
  const crowd: Crowd = {
    root,
    setMood(m) {
      if (m === mood) return;
      mood = m;
      for (const n of near) play(n, false);
      cards?.setMood(m);
    },
    update(dt, t, camera) {
      frame++;
      coarse.update(camera.position);
      cards?.tick(t);
      const beats = o.beats?.filter((b) => t > b - 1 && t < b + 3).slice(0, 3) ?? [];
      if (o.beats) cards?.setBeats(beats);
      for (const n of near) {
        let reach = 0;
        if (o.beats) {
          const e = erupt(beats, t, n.pick);
          n.cp.p.root.position.y = n.spot.y + e.lift * 0.24;
          n.arms = Math.max(0, Math.min(1, n.arms + (e.up ? dt / 0.16 : -dt / 0.4)));
          reach = 0.25 + 0.75 * Math.min(1, e.lift * 1.6);
        }
        n.acc += dt;
        if ((frame + n.slot) % n.every !== 0 || !n.cp.p.root.visible) continue;
        const step = n.acc * n.rate; n.acc = 0;
        if (n.fade < 1 && n.cur) {
          n.fade = Math.min(1, n.fade + step / 0.45);
          n.cur.setEffectiveWeight(n.fade);
          n.prev?.setEffectiveWeight(1 - n.fade);
          if (n.fade >= 1) { n.prev?.setEffectiveWeight(0); n.prev = null; }
        }
        n.cp.p.mixer.update(step);
        if (n.arms > 0) raiseArms(T, n.cp.p, reach, n.arms * n.arms * (3 - 2 * n.arms));
        n.cp.after(step);
      }
    },
    hideNear(x, z, r) {
      hidden.clear();
      for (const n of near) { const on = Math.hypot(n.spot.x - x, n.spot.z - z) > r; n.cp.p.root.visible = on; if (!on) hidden.add(n.i); }
    },
    hide(which) {
      // the same set as last time: nothing to do (scenes call this every frame)
      if (which.size === hidden.size && Array.from(which).every((i) => hidden.has(i))) return;
      hidden.clear();
      which.forEach((i) => hidden.add(i));
      for (const n of near) n.cp.p.root.visible = !which.has(n.i);
      if (cards) {
        const far = new Set<number>();
        farIdx.forEach((si, k) => { if (which.has(si)) far.add(k); });
        cards.setHidden(far);
      }
      if (chairs) {
        const zero = new T.Matrix4().makeScale(0, 0, 0);
        seatIdx.forEach((si, k) => chairs!.setMatrixAt(k, which.has(si) ? zero : chairM[k]));
        chairs.instanceMatrix.needsUpdate = true;
      }
    },
    people: () => near.map((n) => n.cp.p.root),
    stats: () => stats,
    dispose() {
      for (const n of near) { n.cp.p.mixer.stopAllAction(); n.cp.dispose(); }
      cards?.dispose();
      bake?.dispose();
      if (chairs) { chairs.geometry.dispose(); (chairs.material as THREE.Material).dispose(); }
      root.removeFromParent();
    },
  };
  if (typeof window !== "undefined") (window as any).__crowd3d = crowd;
  void CARD_FRAMES;
  return crowd;
}
