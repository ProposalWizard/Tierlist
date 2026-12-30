/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE GARDEN "LIKE THE REC" (Harry, 25 Dec 2026: the depth of the Rec's picture, in our places; RUL-3D-012). Level 1's
 * garden, the same place with the same doors, gates and bench, in the weather of its month: old flagstones, puddles
 * that hold the shop's lit front, a shed, washing, somebody on the bench, and a town behind the fence going off into
 * the haze. This IS level 1's garden, in the career and on the test page (the look before it went on 25 Dec 2026, no
 * switch). Levels 2 to 5 have it too, with a place of their own to the west (./recPlaces.ts). scene.ts calls it at the few places marked `rec`; the light, the haze and the finishing pass
 * stay scene.ts's own, with the numbers of recLook.ts.
 */
import { brickTile, footballer, Glows, Greens, Limbs, litBank, Loop, mongrel, paintMat, rainField, skyDome, slateTile, tex } from "../cutscene/storyOutKit";
import { Bag, Decals, mixHex } from "../cutscene/storyOutKit";
import type { Quality3d } from "../three3d/quality";
import type { BushAt, TreeAt } from "./plantZones";
import { foldCloth } from "./recCloth";
import { joinPlain } from "./recJoin";
import { dropInside, thinShadow } from "./recThin";
export { thinReady } from "./recThin"; // (scene.ts waits for it: the lighter men are made while the garden is built)
import { LANTERNS5, PLACE_START, placeSolids, recPlace, type Place } from "./recPlaces";
import { clearedRects, inRect } from "./levelLayout";
import { recGround, type RecGround } from "./recGround";
import { recLook, type RecLook, type RecTime, type RecWeather } from "./recLook";
import { hillsPicture, PUDDLES, YARD_PUDDLES, trackPuddles, cell, growPicture, townPicture } from "./recPaint";
import { recCarry, recPeople, type RecPeople, type RecPeopleKit } from "./recPeople";
import { footballGeo, HOLD, recThings, SOLIDS } from "./recThings";
import { LIT, PaintBag, recTown } from "./recTown";

type CasualWorn = Extract<import("../home3d/outfits").Worn, { kind: "casual" }>;
export interface RecGarden {
  look: RecLook;
  /** The numbers scene.ts puts on its own sky, light and haze. */
  sky: { top: string; mid: string; low: string; fog: string; sun: string; sunI: number; hemi: [string, string, number]; exp: number; dir: [number, number, number]; env: number; hill: string };
  /** What he has on: the wardrobe's plain grey hoodie is the colour of the path, so here it comes in the club's colour. */
  wear(w: CasualWorn): CasualWorn;
  /** What the back fence is painted. */
  fence: string; post: string;
  /** How lit the shop's windows, the lanterns and the flat over the shop are, in daylight. */
  glow: { shop: number; lamp: number; up: number };
  group: any;
  trees(from: TreeAt[]): TreeAt[]; bushes(from: BushAt[]): BushAt[];
  /** The trees move in the wind: patches the garden's own leaf material. */
  sway(mat: any): void;
  /** Take out the old sky, hills, lawn and paths; put in this one's. `keep`: what stays of what is there already. */
  ground(scene: any, keep: (o: any) => boolean): void;
  build(scene: any, people: Omit<RecPeopleKit, "kit"> | null): void;
  /** A finished group of still things: its plain painted pieces become one draw (./recJoin.ts). */
  join(group: any): void;
  /** The team-mates on the bench: fewer triangles while you are not next to them. */
  mates(roots: { root: any }[]): void;
  solids: typeof SOLIDS;
  /** The same out in the level's own place. */
  westSolids: [number, number, number, number][];
  /** Where you stand when you come out from Home (absent: the gate). */
  start?: { x: number; z: number; yaw: number };
  update(t: number, dt: number, seen: (x: number, y: number, z: number, r: number) => boolean): void;
  dispose(): void;
}

/** Where the trees are: x, z, height, shape. */
const TREES: [number, number, number, TreeAt["shape"]][] = [[-25.2, -22.4, 5.4, "round"], [8.8, -22.4, 5.0, "round"], [18.6, -22.8, 5.8, "wide"], [-8.4, -21.2, 3.4, "round"],
  [-23.6, -14.4, 5.4, "round"], [-22.6, -1.6, 4.8, "round"], [-24.8, 10.8, 5.8, "wide"], [-23.2, 18.8, 5.0, "round"], [23.4, -11.8, 5.4, "round"], [22.6, 17.4, 5.2, "round"], [28.6, 21.8, 5.0, "tall"], [-9.8, 23.8, 5.4, "round"], [8.6, 24.4, 5.2, "round"], [15.8, 22.6, 4.8, "tall"],
  [16.8, -15.8, 4.0, "round"], [17, -2, 3.6, "wide"], [-17.2, -5.5, 3.7, "round"], [17.2, -9.5, 3.7, "round"], [-3.6, 16.2, 2.7, "tall"], [3.6, 16.2, 2.7, "tall"]];

/** Where a shoe is on his clothes at rest: its middle, and its ankle. */
function footAt(g: any): [number, number] {
  const R = g.attributes.aRest, G = g.attributes.aGarment; if (!R || !G) return [0.1, 0]; let x0 = 9, x1 = 0, z0 = 9, z1 = -9;
  for (let i = 0; i < R.count; i++) if (Math.round(G.getX(i)) === 2) { const x = Math.abs(R.getX(i)), z = R.getZ(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  return x1 > 0 ? [(x0 + x1) / 2, z1 - 0.155] : [0.1, 0];
}

/** A clear night over the houses: stars of every size, thick in one part of the sky and hardly any in another, and a moon
 *  behind thin cloud. The kit's own stars sit on an even grid; here they are off (recLook.ts), and these are used. */
function nightSky(m: any) {
  m.fragmentShader = m.fragmentShader.replace("// the ceiling:", `{
    vec2 q = d.xz / (h + 0.4) * 34.0, i = floor(q), r = fract(sin(vec2(dot(i, vec2(127.1, 311.7)), dot(i, vec2(269.5, 183.3)))) * 43758.5453), f = fract(q) - 0.5 - (r - 0.5) * 0.7;
    float n = fract(sin(dot(i, vec2(419.2, 371.9))) * 24634.6345), thick = texture2D(tC, d.xz * 0.35 + 0.2).r, big = fract(n * 91.7);
    c += mix(vec3(1.0, 0.86, 0.7), vec3(0.75, 0.86, 1.0), r.x) * step(0.995 - 0.05 * smoothstep(0.42, 0.72, thick), n) * (0.18 + 0.95 * big * big * big) * smoothstep(0.05 + 0.06 * big, 0.0, length(f)) * smoothstep(0.1, 0.32, h);
    float mo = acos(clamp(dot(d, normalize(vec3(-0.115, 0.215, -0.97))), -1.0, 1.0));
    c += vec3(0.5, 0.56, 0.72) * (0.5 * exp(-mo * 26.0) + 0.16 * exp(-mo * 6.0));
    vec2 mp = d.xy * 40.0; c = mix(c, vec3(1.0, 0.95, 0.82) * (0.8 + 0.3 * texture2D(tC, mp * 0.09).r), smoothstep(0.0172, 0.0158, mo));
  }
  // the ceiling:`);
}

export function makeRec(T: any, o: { month: number; weather?: RecWeather; time?: RecTime; /** The garden's level: 2 to 5 have a place of their own out west (./recPlaces.ts). */ level?: number; tier: Quality3d; kit: { shirt: string; trim: string }; number: number }): RecGarden {
  const level = o.level ?? 1, L = recLook(o.month, o.weather, o.time, level), low = o.tier === "low", own: any[] = [], group = new T.Group(); group.name = "rec";
  const lit = litBank(); lit.value[LIT.window] = L.lit.window; lit.value[LIT.shed] = L.lit.shed; lit.value[LIT.red] = 1.2; lit.value[LIT.balloon] = L.balloon; lit.value[LIT.bulb] = 1.1;
  // the kit makes its materials through a style; the garden's is the plain one
  const kit: any = { lit, mat: (color: string, k: any = {}) => { const m = new T.MeshStandardMaterial({ color, roughness: k.rough ?? 0.85, metalness: k.metal ?? 0 }); for (const n of ["map", "side", "transparent", "opacity", "alphaTest", "emissive", "emissiveIntensity"]) if (k[n] !== undefined) { if (n === "emissive") m.emissive.set(k[n]); else m[n] = k[n]; } own.push(m); return m; } };
  const wind = { value: 0 };
  const water = [...PUDDLES, ...(level > 1 ? YARD_PUDDLES : []), ...trackPuddles(level)]; let yard: any = null, eye: any = null, hoodie = false, place: Place | null = null, wmarks: Decals | null = null, far: any[] = [], ground: RecGround | null = null, mirror: any[] = [], sky: any = null, rain: any = null, glows: Glows | null = null, marks: Decals | null = null, people: RecPeople | null = null, dog: Limbs | null = null, lads: Limbs | null = null, carry: (() => void) | null = null, inHand: any = null, you: any = null; const shade: [number, number, number][] = [];
  const loop = new Loop([[-3.5, 6.5], [-3.3, 9.2], [-4.4, 12.9], [-3.1, 14.6], [-1.75, 12.2], [-1.6, 9.0], [-1.9, 6.4]]); let gone = 1.5, trot = 1;
  // three lads on the training pitch, never far from each other
  const kick = [new Loop([[-15.6, -12.4], [-12.8, -11.6], [-11.2, -13.6], [-13.6, -15.2]]), new Loop([[-13.8, -14.8], [-15.9, -13.8], [-15.2, -16.2], [-12.2, -16.4]]), new Loop([[-10.4, -12.2], [-9.2, -14.4], [-11.4, -16.0], [-12.6, -13.0]])];

  /** The lanterns and the fountain are pale violet models, which cloud light turns lilac: here they are iron and wet
   *  stone. And the shop's window lights are turned down: under cloud they came out as plain white. */
  const stone = (scene: any) => scene.traverse((x: any) => {
    if (!x.isMesh || Array.isArray(x.material) || !x.material?.color) return; const hex = x.material.color.getHexString();
    if (hex === "5aa8d6") { x.material.color.set(L.weather === "sun" ? "#4f9ac0" : "#5d8290"); x.material.emissiveIntensity = 0; return; } // the fountain's water
    if (hex === "d9d2c4" && x.parent === scene) { x.material.color.set("#b5a98f"); return; }
    if (x.material.emissive?.getHexString() === "ffcf8a" && hex === "f3e4c8") { const m = x.material.clone(); m.color.set("#c9a878"); m.emissiveIntensity = 0.1 + 0.2 * L.lit.window; own.push(m); x.material = m; return; }
    const lamp = x.isInstancedMesh && x.count === 6, bowl = !x.isInstancedMesh && x.parent && Math.abs(x.parent.position.x) < 0.01 && Math.abs(x.parent.position.z + 2.2) < 0.01 && x.parent !== scene;
    if (bowl && x.material.map) { const m = x.material.clone(); m.map = null; m.color.set("#a89a80"); m.roughness = 0.75; own.push(m); x.material = m; }
    else if (lamp && x.material.map?.image) { const m = x.material.clone(); m.map = unviolet(x.material.map, [52, 62, 57]); m.roughness = 0.5; own.push(m, m.map); x.material = m; }
    else if (bowl && x.material.name === "Water") x.visible = false; // (the garden's own water lies on it)
  });
  /** A model's colour picture with its violets and blues turned into one plain colour, light and dark kept. */
  const unviolet = (map: any, to: number[]) => {
    const im = map.image, c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; g.imageSmoothingEnabled = false; g.drawImage(im, 0, 0, 128, 128);
    const d = g.getImageData(0, 0, 128, 128), q = d.data; for (let i = 0; i < q.length; i += 4) if (q[i + 2] > q[i] * 1.04 && q[i + 2] >= q[i + 1]) { const k = 0.7 + 0.45 * ((q[i] + q[i + 1] + q[i + 2]) / 660); for (let j = 0; j < 3; j++) q[i + j] = Math.min(255, to[j] * k); }
    g.putImageData(d, 0, 0); const t = map.clone(); t.image = c; t.source = new T.Source(c); t.needsUpdate = true; return t;
  };
  return {
    wear: (w) => (hoodie = w.set.id === "hoodie") === false ? w : { ...w, set: { ...w.set, colours: (k: any) => ({ ...w.set.colours(k), main: mixHex(o.kit.shirt, "#2a2028", 0.52), trousers: "#27324c" }) } },
    look: L, group, solids: SOLIDS, westSolids: placeSolids(level), start: PLACE_START[level], fence: "#94744e", post: "#6b5238",
    glow: { shop: 0.06 + 0.66 * L.lit.window, lamp: 0.15 + 1.4 * L.lit.lamp, up: 0.62 * L.lit.window },
    sky: { top: L.sky.top, mid: L.sky.mid, low: L.sky.low, fog: L.fog.color, sun: L.sun.color, sunI: L.sun.intensity, hemi: L.hemi, exp: L.exposure, dir: L.sun.dir, env: L.env, hill: L.sky.low },

    trees(from) {
      if (!L.trees) return []; // winter: bare ones, the Rec's own (build, below)
      // a ring of forty-six became a dozen and a half with gaps: you see the houses between them
      const size = (k: number) => from[k % from.length], t = L.trees;
      const out: TreeAt[] = TREES.filter((q) => (level < 2 || !clearedRects(level).some((c) => inRect(q[0], q[1], c))) && !(L.weather === "sun" && q[0] === 3.6)).map( // (in the sun that one put the whole front of the path in the shade)
        ([x, z, s, shape], i) => { const k = from.find((q) => q.shape === shape) ?? size(i); shade.push([x, z, s * 0.34]); return { x, z, s, ry: i * 1.7, h: k.h, w: k.w, shape, seed: 301 + i * 31, tint: t[i % t.length] }; });
      // from level 2 the trees round the new areas, half of them: you see the country between
      if (level > 1) from.filter((q) => q.x < -20.5).filter((q, i) => i % 2 === 0 && !(level === 3 && q.z < -20 && q.x < -56 && q.x > -92) && !(level === 4 && q.z < -20 && q.x < -48 && q.x > -90) && !(level === 5 && q.z < -20 && q.x > -62)).forEach((q, i) => { shade.push([q.x, q.z, q.s * 0.34]); out.push({ ...q, tint: t[i % t.length] }); });
      return out;
    },
    bushes(from) { return from.filter((b, i) => i % 3 !== 1 && !(b.x > 12 && Math.abs(b.z - 6.6) < 1.5)).map((b, i) => { shade.push([b.x, b.z, b.s * 1.5]); return { ...b, tint: L.shrubs[i % L.shrubs.length] }; }); },
    sway(mat) {
      const was = mat.onBeforeCompile, key = mat.customProgramCacheKey?.() ?? "";
      mat.onBeforeCompile = (sh: any, r: any) => {
        was?.call(mat, sh, r); sh.uniforms.uWind = wind;
        sh.vertexShader = `uniform float uWind;\n${sh.vertexShader}`.replace("#include <begin_vertex>", `#include <begin_vertex>
  { float k = smoothstep(1.2, 9.0, transformed.y), a = uWind * 1.15 + transformed.x * 0.21 + transformed.z * 0.17;
    transformed.xz += vec2(0.15, 0.09) * (sin(a) + 0.45 * sin(a * 2.3 + 1.1)) * k + vec2(0.022, -0.018) * sin(uWind * 5.1 + transformed.x * 6.3 + transformed.y * 5.7) * k; }`);
      };
      mat.customProgramCacheKey = () => `${key}-rec-sway`; mat.needsUpdate = true;
    },

    ground(scene, keep) {
      for (const c of [...scene.children]) if (!c.isLight && c.type !== "Object3D" && !keep(c)) scene.remove(c);
      sky = skyDome(T, { top: L.sky.top, mid: L.sky.mid, low: L.sky.low, dark: L.sky.dark, light: L.sky.light, cover: L.sky.cover, solid: L.sky.solid, drift: L.sky.drift, sun: L.sun.dir, glow: L.sky.glow, glowK: L.sky.glowK, stars: L.sky.stars, town: L.sky.town, townK: L.sky.townK }); sky.mesh.geometry.scale(0.5, 0.5, 0.5); if (L.time === "night" && L.weather === "sun") nightSky(sky.mesh.material); group.add(sky.mesh); // (this camera sees 160 m, the kit's sky stands at 232)
      ground = recGround(T, L, low, low ? 3 : 7, level);
      const W = L.lit.window; ground.lamp(0, [0, 1.3, -9], 1.0, "#ffd9a4", 0.45 * W); ground.lamp(1, [-3.6, 1.6, -8.9], 1.7, "#ffcf94", 0.22 * W); ground.lamp(2, [3.6, 1.6, -8.9], 1.7, "#ffcf94", 0.22 * W);
      if (!low && level >= 5) LANTERNS5.slice(0, 4).forEach(([x, z], i) => ground!.lamp(3 + i, [x, 0.4, z], 0.07, "#ff7a1c", 3.4 * L.lit.lamp)); // (the lanterns along the way to the balloon)
      else if (!low && L.lit.lamp) [[-1.65, 6], [1.65, 6], [-1.65, 13], [1.65, 13]].forEach(([x, z], i) => ground!.lamp(3 + i, [x, 1.83, z], 0.07, "#ffd08a", 0.55 * L.lit.lamp));
      group.add(ground.mesh); scene.add(group);
    },

    build(_scene, kitP) {
      const town = { brick: new Bag(T), slate: new Bag(T), paint: new PaintBag(T) }, things = { paint: new PaintBag(T), soft: new PaintBag(T), green: new Bag(T), marks: new Decals(T) };
      recTown(town, L, level); HOLD.color = o.kit.shirt; recThings(things, L, o.kit, low); marks = things.marks;
      things.paint.panel(2.4, 2.8, 0, 1.4, -9.93, "#ffffff", { cell: cell("shopIn"), lit: LIT.window }); // the shop, through its open doors
      for (const [s, c] of [[-1, "lit1"], [1, "lit0"]] as const) things.paint.panel(1.4, 1.6, s * 3.3, 5.15, -8.935, "#ffffff", { cell: cell(c), lit: LIT.window }); // and the flat over it, somebody at the window
      const west = level > 1 ? { yard: new PaintBag(T), hills: new PaintBag(T), land: new Bag(T), paint: new PaintBag(T), soft: new PaintBag(T), green: new Bag(T), marks: new Decals(T), town } : null;
      if (west) place = recPlace(T, kit, level, L, o.kit, low, west);
      const atlas = tex(T, townPicture({ ...o.kit, number: o.number }), { aniso: low ? 2 : 6 }), grown = tex(T, growPicture(L.rich), { aniso: low ? 1 : 4 }), bricks = tex(T, brickTile(), { repeat: true, aniso: low ? 2 : 6 }), slates = tex(T, slateTile(), { repeat: true, aniso: low ? 2 : 6 }); own.push(atlas, grown, bricks, slates);
      if (kitP) people = recPeople(T, { ...kitP, kit: o.kit, low, level, rain: L.rain > 0 }, things.paint);
      const put = (m: any) => { own.push(m.geometry); group.add(m); return m; };
      const paint = paintMat(kit, lit, { map: atlas, side: T.DoubleSide });
      put(town.brick.mesh(paintMat(kit, lit, { map: bricks }), { cast: false, name: "rec-brick" })); put(town.slate.mesh(paintMat(kit, lit, { map: slates, side: T.DoubleSide }), { cast: false, name: "rec-slate" })); put(town.paint.mesh(paint, { cast: false, name: "rec-town" }));
      far = group.children.filter((m: any) => m.name === "rec-brick" || m.name === "rec-slate" || (level > 1 && m.name === "rec-town"));
      put(things.paint.mesh(paint, { cast: L.shadow > 0.7 && !low, name: "rec-things" }));
      const move = { key: "rec-wash", head: "uniform float uWind;", body: "  { float k = clamp(1.97 - transformed.y, 0.0, 1.0) * (transformed.z < 8.0 ? 1.0 : 0.1), a = uWind * 1.9 + transformed.x * 1.3; transformed.z += k * (0.16 * sin(a) + 0.07 * sin(a * 2.7 + transformed.y * 3.0) + 0.05); transformed.x += k * 0.05 * sin(a * 1.4 + 2.0); }", uniforms: { uWind: wind } };
      put(things.soft.mesh(paintMat(kit, lit, { map: atlas, side: T.DoubleSide, transparent: true, alphaTest: 0.2, card: true, move }), { cast: false, name: "rec-soft", order: 1 }));
      const grass = { key: "rec-grass", head: "uniform float uWind;", body: "  { float k = clamp(transformed.y, 0.0, 1.4), a = uWind * 2.1 + transformed.x * 1.7 + transformed.z * 1.1; transformed.xz += vec2(0.1, 0.06) * k * (sin(a) + 0.5 * sin(a * 2.6 + 1.0)); }", uniforms: { uWind: wind } };
      const green = put(things.green.mesh(paintMat(kit, lit, { map: grown, side: T.DoubleSide, alphaTest: 0.36, card: true, move: grass }), { cast: false, name: "rec-green" }));
      // the light falls on what grows from above, whichever way a card faces: none of it goes black
      if (low) { const x = green.geometry.index, a: number[] = []; for (let i = 0; i < x.count; i += 6) if ((i / 6) % 2 === 0) for (let j = i; j < i + 6; j++) a.push(x.getX(j)); green.geometry.setIndex(a); } // Low: every other card
      const N = green.geometry.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0);
      if (west) {
        if (!west.paint.empty) put(west.paint.mesh(paint, { cast: L.shadow > 0.7 && !low, name: "west-things" })); yard = put(west.yard.mesh(paint, { cast: L.shadow > 0.7 && !low, name: "west-yard" })); if (!west.hills.empty) put(west.hills.mesh(paint, { cast: false, name: "west-hills" })); const land = tex(T, hillsPicture(L, low), { repeat: true, aniso: low ? 1 : 4 }); own.push(land); put(west.land.mesh(paintMat(kit, lit, { map: land, side: T.DoubleSide, alphaTest: 0.4, card: true }), { cast: false, name: "west-land" })); if (!west.soft.empty) put(west.soft.mesh(paintMat(kit, lit, { map: atlas, side: T.DoubleSide, alphaTest: 0.42, card: true, move: { key: "rec-flags", head: "uniform float uWind;", body: "  { float a = uWind * 4.0 + transformed.x * 1.9 + transformed.z * 1.3; transformed.z += 0.05 * sin(a); transformed.x += 0.04 * sin(a * 1.4); }", uniforms: { uWind: wind } } }), { cast: false, name: "west-soft" }));
        const g = put(west.green.mesh(green.material, { cast: false, name: "west-green" })), n = g.geometry.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
        group.add(west.marks.mesh()); wmarks = west.marks; for (const m of place!.movers) group.add(m);
      }
      for (const [x, z, s] of shade) marks.floor("blob", x, z, s, s, "#10130d", 0.5, 0, 0.012); // where each tree and bush meets the grass
      group.add(marks.mesh());
      if (!L.trees) { const bare = new Greens(T, kit, 0.04); TREES.forEach(([x, z, h], i) => bare.tree(x, z, h * 1.15, i * 1.7, "#ffffff", i % 2 ? "A" : "B")); for (const m of bare.meshes(lit, { cast: false })) group.add(m); own.push(bare); }
      if (L.rain) { rain = rainField(T, low, { k: L.rain, wind: L.wind, color: "#e4ecec" }); group.add(rain.group);
      rain.group.traverse((x: any) => { const n = x.geometry?.index?.count ?? 0; if (!low && n === 9000) x.geometry.setDrawRange(0, 1800); if (low && n === 3000) x.geometry.setDrawRange(0, 1200); }); } // 300 drops, not 1,500 (Low 200): a shower
      if (L.lit.lamp) { glows = new Glows(T, 12); for (const [x, z] of [[-1.65, 6], [1.65, 6], [-1.65, 13], [1.65, 13], [-1.65, -7.2], [1.65, -7.2]]) glows.add([x, 1.83, z], 0.62, "#ffc878", 0.3 * L.lit.lamp); glows.add([0, 1.7, -8.6], 3.2, "#ffc98a", 0.16 * L.lit.lamp); glows.flush(); group.add(glows.mesh); }
      for (const p of people?.roots ?? []) group.add(p);
      if (kitP?.you) { you = kitP.you; eye = kitP.eye; const held = new PaintBag(T).add(footballGeo(T, 18, 12), "#ffffff", { rot: [0.5, 0.8, 0.3] }, { cell: true }).mesh(paint, { cast: !low, name: "rec-held" }); own.push(held.geometry); carry = recCarry(T, kitP.you, held); inHand = held; carry(); if (!low && ground) { mirror = ground.mirror(you, hoodie); } }
      dog = new Limbs(T, kit, mongrel(T), 1, ["#6b4a2c"], { lean: 0, bob: 0.03 }); group.add(dog.mesh);
      if (!low) { lads = new Limbs(T, kit, footballer(T), 3, [o.kit.shirt, "#e6e2d6", "#3c5a7a"], { lean: 0.09 }); group.add(lads.mesh); }
      stone(_scene);
      // the people's clothes take the light in three steps so close together that one colour read as flat: in here the shade side is a real shade
      const steps = new T.DataTexture(new Uint8Array([72, 158, 250]), 3, 1, T.RedFormat); steps.minFilter = steps.magFilter = T.LinearFilter; steps.needsUpdate = true; own.push(steps);
      for (const p of [...(people?.roots ?? []), ...(you ? [you.root] : [])]) p.traverse((x: any) => { if (x.name === "Cloth" && x.material?.gradientMap) x.material.gradientMap = steps; });
      if (you) you.root.traverse((x: any) => { if (x.name === "Cloth" && x.material?.gradientMap) { const m = foldCloth(T, x.material, footAt(x.geometry), o.kit.shirt); own.push(m, m.gradientMap); x.material = m; if (hoodie) x.geometry = dropInside(T, x.geometry) ?? x.geometry; } if (x.isSkinnedMesh && x.castShadow && x.visible) thinShadow(T, x, 0.004); }); // (he is the biggest thing on the screen: all of him, always)
    },

    mates(list) { for (const m of list) people?.lighten(m.root, false); },
    join(g) { own.push(...joinPlain(T, g)); },

    update(t, dt, seen) {
      carry?.(); wind.value = t; place?.update(t, dt, seen, you ? you.root.position : null);
      if (level > 1) { const on = seen(5, 4, -40, 26) || seen(45, 4, -5, 26) || seen(0, 4, 38, 22) || seen(-14, 4, -30, 9); for (const m of far) m.visible = on; if (yard) yard.visible = seen(-31, 2, -4, 9); } // (looking out west, the town behind you is not drawn)
      if (mirror.length && you && eye) {
        // his reflection lies on the ground from his feet towards the camera: with no puddle there it is not drawn at all
        const f = you.root.matrixWorld.elements, e = eye.position, dx = e.x - f[12], dz = e.z - f[14], l = Math.hypot(dx, dz) || 1;
        const on = water.some((p) => { const k = Math.max(0, Math.min(Math.min(l, 4), ((p.x - f[12]) * dx + (p.z - f[14]) * dz) / l)); return Math.hypot((f[12] + (dx / l) * k - p.x) / (p.rx + 0.25), (f[14] + (dz / l) * k - p.z) / (p.rz + 0.25)) < 1; });
        for (const m of mirror) m.visible = on;
      }
      ground?.update(t); sky?.update(t); rain?.update(t); people?.update(t, dt, seen);
      if (dog) { const busy = Math.sin(t * 0.31) + 0.6 * Math.sin(t * 0.83 + 2) > -0.35; trot += ((busy ? 1 : 0) - trot) * Math.min(1, dt * 2.5); gone += dt * 1.5 * trot; const p = loop.at(gone); if ((dog.mesh.visible = seen(p.x, 0.4, p.z, 0.9))) dog.set(0, { x: p.x, z: p.z, yaw: p.yaw, gone, go: trot, head: 0.25 + (1 - trot) * 0.55 }, 0.8, 1); }
      if (lads && (lads.mesh.visible = seen(-12.8, 1, -14, 4))) for (let i = 0; i < 3; i++) { const p = kick[i].at(t * (1.5 + i * 0.18) + i * 3.1), busy = 0.55 + 0.45 * Math.sin(t * (0.5 + i * 0.13) + i * 2); lads.set(i, { x: p.x, z: p.z, yaw: p.yaw, gone: t * (1.5 + i * 0.18) + i * 3.1, go: 0.45 + busy * 0.4 }, 1.75, 1); }
    },
    dispose() { place?.dispose(); wmarks?.dispose(); for (const m of mirror) { m.removeFromParent(); m.material.dispose(); } inHand?.removeFromParent(); lads?.dispose(); ground?.dispose(); sky?.dispose?.(); rain?.dispose?.(); glows?.dispose(); marks?.dispose(); dog?.dispose(); for (const x of own) x.dispose?.(); group.removeFromParent(); },
  };
}
