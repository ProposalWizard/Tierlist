/**
 * lib/mb/art.ts — places built from sculpted pictures (28 Dec 2026).
 * Mikey: "you can tell so easily because everything is built using shapes … nothing looks very well designed."
 * Every piece here was modelled leaf by leaf and photographed in Blender (tools/mb/art), then saved as one small picture
 * in public/mb/art/<place>. The game only hangs them up, so they cost a phone almost nothing.
 */
import * as THREE from "three";
import { carved, soon } from "./sculpt";
import { C, SWAY, U, rnd } from "./clay";
import type { Level } from "./levels";
import type { Look } from "./view";

type Strip = { f: string; z: number; w: number; h: number; y: number; /** what carries on below it, and above it */ under?: string; over?: string; /** hung again the other way round, so its ends always meet */ flip?: boolean };
/** A room: a wall that fades into the dark above, what stands and hangs in front of it, and what is close by. */
function inside(dark: string, mid: string, near: string): Strip[] { return [{ f: "far", z: -40, w: 64, h: 32, y: -11, under: dark, over: dark }, { f: "mid", z: -26, w: 48, h: 26, y: -8.6, under: mid }, { f: "near", z: -14, w: 34, h: 12, y: -8, under: near }]; }
/** Under the sky: far shapes, a middle row and a near one, each as tall as it was painted. */
function outside(far: number, mid: number, a: string, b: string, c: string, near = 6.56): Strip[] { return [{ f: "far", z: -64, w: 94, h: far, y: -4.5, under: a }, { f: "mid", z: -40, w: 64, h: mid, y: -7.5, under: b }, { f: "near", z: -22, w: 42, h: near, y: -6.6, under: c }]; }
/** Blocks and jars are the same everywhere, so they are one set of pictures. */
const SAME = new Set(["crate", "block", "jar", "shelf", "cloud0", "cloud1", "cloud2"]);
/** Which places have pictures. A place that is not here is still drawn the old way. */
export const PLACES: Partial<Record<string, { back: Strip[]; plants: [string, number][]; clouds: number; /** the colour its clouds are */ tint?: string; /** how far what only decorates steps back into the shade, so what matters stands out: near strip and middle strip, then what grows on the ground */ shade?: [string, string, string] }>> = {
  /* The clean garden (29 Dec 2026): Mikey's own picture far off, then two rows of plain hills (tools/mb/art/clean.py, clean_plants.py). */
  plot: { clouds: 3, plants: [["sunflower", 2], ["toadstools", 2], ["daisies", 3], ["bush", 2]],
    back: [{ f: "far", z: -64, w: 94.5, h: 26.5, y: -7.5, flip: true, under: "#7fcf86" }, { f: "mid", z: -40, w: 64, h: 16, y: -9.5, under: "#4fbf6e" }, { f: "near", z: -22, w: 42, h: 6.56, y: -6.6, under: "#38ad52" }] },
  /* The rest of the eight worlds (29 Dec 2026), painted the same way: tools/mb/art/clean_worlds.py, clean_places.py, plants_worlds.py. */
  roots: { clouds: 0, plants: [["glowcaps", 3], ["goldcaps", 2], ["fern", 2.5], ["rocks", 1]], back: inside("#1f2f78", "#1f8a7c", "#156a68") },
  shed: { clouds: 0, plants: [["pots", 2], ["candles", 1.5], ["crop", 2.5], ["yarn", 2]], back: inside("#96482c", "#8a4426", "#8a4426") },
  hearth: { clouds: 0, plants: [["flowers", 3], ["crystal", 2], ["columns", 1], ["bush", 2]], back: outside(34, 24, "#a04c92", "#4a2f74", "#38245e", 13.5) },
  flue: { clouds: 0, plants: [["pinks", 3], ["blues", 3], ["columns", 1], ["rocks", 1.5]], back: inside("#2c1c78", "#33228a", "#2a1c7c") },
  sands: { clouds: 3, plants: [["palm", 3], ["hibiscus", 2.5], ["shells", 1.5], ["starfish", 1.5]], back: outside(28, 16, "#18a8d8", "#0f98cc", "#f0b85a") },
  reef: { clouds: 0, plants: [["coral", 3], ["tubes", 2], ["weed", 3], ["clam", 1.5]], back: inside("#1484cc", "#1a58a8", "#e8b868") },
  snow: { clouds: 3, plants: [["pine", 3], ["snowman", 1], ["holly", 2], ["snowdrops", 2]], back: outside(30, 16, "#a8d4f8", "#9ccef5", "#a4d2f6") },
  ice: { clouds: 0, plants: [["icicles", 3], ["violets", 2], ["frostcaps", 2.5], ["iceballs", 1.5]], back: inside("#2458ac", "#4aa8e4", "#5ab4e8") },
  fair: { clouds: 0, plants: [["balloons", 2], ["popcorn", 1.5], ["lamppost", 2], ["tulips", 3]], back: outside(34, 16, "#232a7c", "#1a2060", "#161c58") },
  tent: { clouds: 0, plants: [["drum", 2], ["juggle", 2], ["floss", 2], ["startop", 1.5]], back: inside("#5a1c84", "#5a1c84", "#8a2440") },
  brass: { clouds: 3, tint: "#fff0dc", plants: [["valve", 2], ["gauge", 1.5], ["cogs", 2.5], ["copperfern", 3]], back: outside(32, 18, "#a4583a", "#8a4632", "#6a3630") },
  pipes: { clouds: 0, plants: [["valve", 2], ["gauge", 2], ["kettle", 2], ["barrel", 2]], back: inside("#4a2638", "#4a2638", "#6a343c") },
  cake: { clouds: 3, tint: "#fff0f8", plants: [["lollipop", 3], ["cupcake", 2], ["cane", 2], ["gumdrops", 2.5]], back: outside(33, 16, "#ff9ac8", "#ffb0d4", "#ff82b8") },
  truffle: { clouds: 0, plants: [["macarons", 2], ["cherries", 2], ["wafer", 2], ["lollipop", 1.5]], back: inside("#4c2230", "#7a3c30", "#5e2c2a") },
  dragon: { clouds: 3, tint: "#c8688a", plants: [["emberflowers", 3], ["horns", 1.5], ["spikes", 2], ["torch", 1.5]], back: outside(34, 18, "#5c3068", "#34184c", "#2a1240") },
  keep: { clouds: 0, plants: [["knight", 1.5], ["urn", 2], ["candelabra", 2], ["torch", 2]], back: inside("#2c1c4c", "#2c1c4c", "#4c3270") },
};
/** The old places that wear a new one's pictures. */
export const SEEN_AS: Record<string, string> = { meadow: "plot", tree: "plot", pond: "plot", cave: "roots" };
const place = (theme: string) => PLACES[SEEN_AS[theme] ?? theme];
export const pictured = (theme: string) => !!place(theme);

/** Goes up when a picture is made again, so nobody keeps an old one. */ const MADE = 4;
const LAYERS = ["far", "mid", "near", "soil", "lawn", "side", "trim", "cap"], file = (theme: string, f: string) => `/mb/art/${SAME.has(f) ? "plot" : SEEN_AS[theme] ?? theme}/${f}.webp?v=${MADE}`;
/** The looks of each world, in order: outside, then the rooms under it. */
export const WORLD_LOOKS: string[][] = [["plot", "roots", "shed"], ["hearth", "flue"], ["sands", "reef"], ["snow", "ice"], ["fair", "tent"], ["brass", "pipes"], ["cake", "truffle"], ["dragon", "keep"]];
const stocked = new Set<string>(); let list: string[] = [], busy = false;
/** Brings in the pictures of the world you are in, and the one after it, quietly, one at a time, so walking into a place never waits for the line. */
export function stock(low: boolean, world = 0) {
  const c = typeof navigator === "undefined" ? undefined : (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection; if (typeof window === "undefined" || c?.saveData || /2g/.test(c?.effectiveType ?? "")) return;
  for (const t of [...(WORLD_LOOKS[world] ?? []), ...(WORLD_LOOKS[world + 1] ?? [])]) if (!stocked.has(t)) { stocked.add(t); list.push(...[...LAYERS.map((f, i) => (low && i < 3 ? `${f}-s` : f)), ...PLACES[t]!.plants.map((q) => q[0])].map((f) => file(t, f))); }
  if (busy || !list.length) return; busy = true; let first = true; const next = () => { if (first) { first = false; soon("foes"); soon("bosses"); for (const w of [world, world + 1]) if (w > 1 && w < 8) { soon(`gear${w + 1}`); soon(`ride${w + 1}`); } } if (waiting) return void setTimeout(next, 1500); const u = list.shift(); if (!u) { busy = false; return; } if (got.has(u)) return next(); fetch(u, { priority: "low" } as RequestInit).then((r) => r.blob()).catch(() => 0).then(() => setTimeout(next, 120)); }; setTimeout(next, 4000);
}

/* ── fetching ── the cover stays up until every picture a place needs is here (view.ts asks). */
const got = new Map<string, THREE.Texture>(); let waiting = 0, since = 0;
/** Can this browser unpack a picture away from the page? (Older Safaris say yes and then turn it upside down or do it on the page anyway.) */
const away = () => { if (typeof createImageBitmap !== "function") return false; const u = navigator.userAgent, s = /^((?!chrome|android|crios|fxios).)*safari/i.test(u) ? Number(/version\/(\d+)/i.exec(u)?.[1] ?? 0) : 99, i = Number(/ OS (\d+)_/.exec(u)?.[1] ?? 99), f = Number(/firefox\/(\d+)/i.exec(u)?.[1] ?? 99); return s >= 17 && i >= 17 && f >= 98; };
/** Fetches and unpacks a picture without the page standing still for it: a big one took a phone 50 to 200 ms, right as you walked in. */
async function hang(url: string, t: THREE.Texture) {
  if (away()) try { const b = await (await fetch(url)).blob(); t.image = await createImageBitmap(b, { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" }); t.flipY = false; t.needsUpdate = true; return; } catch { /* the plain way, then */ }
  const i = new Image(); i.src = url; await i.decode(); t.image = i; t.needsUpdate = true;
}
export function pic(theme: string, f: string, wrap = false) {
  const k = file(theme, f); let t = got.get(k);
  if (!t) { waiting++; since = performance.now(); const end = () => { waiting--; }; t = new THREE.Texture(); hang(k, t).then(end, end); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = f === "lawn" || f === "soil" ? 4 : 1; /* only what lies flat needs more */ if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; got.set(k, t); }
  return t;
}
/** All here, or not worth waiting for any longer. */
export const hung = () => (!waiting || performance.now() - since > 15000) && carved();

const flat = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ fog: false, ...o }), cut = { transparent: true, depthWrite: false } as const;
/** Flat pieces gathered into one mesh: four corners and which part of the picture goes on them. */
export class Sheet {
  p: number[] = []; u: number[] = []; c: number[] = [];
  quad(q: number[][], u: number[][], k: number[] | number = 1) { for (const i of [0, 1, 2, 0, 2, 3]) { this.p.push(q[i][0], q[i][1], q[i][2]); this.u.push(u[i][0], u[i][1]); const v = typeof k === "number" ? k : k[i]; this.c.push(v, v, v); } }
  hang(world: THREE.Group, o: THREE.MeshBasicMaterialParameters, order = 0) { if (!this.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3)); const m = new THREE.Mesh(g, flat({ vertexColors: true, ...o })); m.frustumCulled = false; m.renderOrder = order; world.add(m); return m; }
}

/** The turf that hangs over the front, the crumbling ends of the earth, and the lawn going back. */
export function dressGround(world: THREE.Group, theme: string, chains: [number, number][][], ends: { x: number; y: number; h: number; s: 1 | -1 }[], hidden: (x: number, y: number) => boolean, open: (x: number, y: number) => boolean, Z: number, dim: number) {
  const turf = new Sheet(), caps = new Sheet(), side = new Sheet(), lawn = new Sheet();
  for (const c of chains) {
    for (let i = 0; i < c.length - 1; i++) { const [a, ha] = c[i], [b, hb] = c[i + 1]; lawn.quad([[a, ha, Z], [b, hb, Z], [b, hb, -Z], [a, ha, -Z]], [[a / 8, 0], [b / 8, 0], [b / 8, 0.5], [a / 8, 0.5]], [1.12, 1.12, 0.8, 0.8]); if (hidden(a, Math.floor(ha))) continue; turf.quad([[a, ha - 1.25, Z + 0.05], [b, hb - 1.25, Z + 0.05], [b, hb + 0.55, Z + 0.05], [a, ha + 0.55, Z + 0.05]], [[a / 16, 0], [b / 16, 0], [b / 16, 1], [a / 16, 1]]); }
    const [x0, h0] = c[0], [x1, h1] = c[c.length - 1];
    if (open(x0 - 1, h0 - 1) && open(x0 - 1, h0) && !hidden(x0, h0)) caps.quad([[x0 - 0.75, h0 - 1.25, Z + 0.07], [x0 + 1.05, h0 - 1.25, Z + 0.07], [x0 + 1.05, h0 + 0.55, Z + 0.07], [x0 - 0.75, h0 + 0.55, Z + 0.07]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    if (open(x1, h1 - 1) && open(x1, h1) && !hidden(x1 - 1, h1)) caps.quad([[x1 - 1.05, h1 - 1.25, Z + 0.07], [x1 + 0.75, h1 - 1.25, Z + 0.07], [x1 + 0.75, h1 + 0.55, Z + 0.07], [x1 - 1.05, h1 + 0.55, Z + 0.07]], [[1, 0], [0, 0], [0, 1], [1, 1]]);
  }
  for (const e of ends) { const a = e.x - 0.5 * e.s, b = e.x + 0.5 * e.s, v = e.y / 4, w = (e.y + e.h) / 4, q = [[a, e.y, Z + 0.03], [b, e.y, Z + 0.03], [b, e.y + e.h, Z + 0.03], [a, e.y + e.h, Z + 0.03]]; side.quad(e.s > 0 ? q : [q[1], q[0], q[3], q[2]], e.s > 0 ? [[0, v], [1, v], [1, w], [0, w]] : [[1, v], [0, v], [0, w], [1, w]]); }
  const color = new THREE.Color(dim, dim, dim); lawn.hang(world, { map: pic(theme, "lawn", true), color, side: THREE.DoubleSide }); side.hang(world, { map: pic(theme, "side", true), color, ...cut, side: THREE.DoubleSide }, 1); turf.hang(world, { map: pic(theme, "trim", true), color, ...cut }, 2); caps.hang(world, { map: pic(theme, "cap"), color, ...cut, side: THREE.DoubleSide }, 3);
}

const GROWS = new Set(["sunflower", "daisies", "fern", "crop", "palm", "hibiscus", "weed", "coral", "snowdrops", "tulips", "balloons", "flowers", "emberflowers", "copperfern"]);
/** A cut-out that stands in the garden and moves with the wind, the music and whoever runs past. */
function standing(map: THREE.Texture, color: THREE.Color, sway: number) {
  const m = flat({ map, color, ...cut, side: THREE.DoubleSide, alphaTest: 0.02 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uSway: { value: sway } }); s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nuniform float uSway;\n${SWAY}`).replace("#include <project_vertex>", "vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0); vec4 wpS = modelMatrix * mvPosition; wpS.xyz += swayBy(wpS.xyz, max(0.0, position.y) * uSway); mvPosition = viewMatrix * wpS; gl_Position = projectionMatrix * mvPosition;"); }; m.customProgramCacheKey = () => "standing"; return m;
}
export function planted(world: THREE.Group, theme: string, at: { x: number; y: number; n: number; room: number }[], dim: number) {
  const P = place(theme)!, sum = P.plants.reduce((n, l) => n + l[1], 0), sets = new Map<string, THREE.Matrix4[]>(); let was = "";
  for (const s of at) { let f = "", tries = 0; do { let v = rnd(s.n * 1.31 + 5 + tries) * sum; f = P.plants.find((l) => (v -= l[1]) <= 0)?.[0] ?? P.plants[0][0]; } while (f === was && ++tries < 4); was = f; const k = Math.min(1, s.room / 3) * (1.05 + rnd(s.n * 3) * 0.35), l = sets.get(f) ?? []; sets.set(f, l); l.push(new THREE.Matrix4().compose(new THREE.Vector3(s.x, s.y - 0.02, -1.2), new THREE.Quaternion(), new THREE.Vector3(rnd(s.n * 7) > 0.5 && f !== "pot" && f !== "crop" ? k : -k, k, k))); }
  for (const [f, l] of Array.from(sets)) { const g = new THREE.PlaneGeometry(2.5, 2.5, 1, 6).translate(0, 1.13, 0), q = new THREE.InstancedMesh(g, standing(pic(theme, f), C(P.shade?.[2] ?? "#ffffff").multiplyScalar(dim), GROWS.has(f) ? 0.16 : 0), l.length); l.forEach((m, i) => q.setMatrixAt(i, m)); q.frustumCulled = false; q.renderOrder = -1; world.add(q); }
}
export function backdrop(world: THREE.Group, theme: string, lv: Level, low: boolean, dim: number) {
  const W = lv.w + 260, P = place(theme)!;
  P.back.forEach((c, i) => { const color = C((i && P.shade?.[2 - i]) || "#ffffff").multiplyScalar(dim), s = new Sheet(), a = -130, b = a + W; s.quad([[a, c.y, c.z], [b, c.y, c.z], [b, c.y + c.h, c.z], [a, c.y + c.h, c.z]], [[a / c.w, 0], [b / c.w, 0], [b / c.w, 1], [a / c.w, 1]]); const map = pic(theme, low ? `${c.f}-s` : c.f, true); map.wrapT = THREE.ClampToEdgeWrapping; if (c.flip) map.wrapS = THREE.MirroredRepeatWrapping; const solid = !i && !!c.over; /* a solid wall is painted last of the solid things: what the ground hides costs nothing */ s.hang(world, solid ? { map, color } : { map, color, ...cut }, solid ? 1 : -9 + i * 2); for (const [k, y] of [[c.under, c.y - 29.9], [c.over, c.y + c.h + 29.9]] as const) if (k) { const m = new THREE.Mesh(new THREE.PlaneGeometry(W, 60), flat({ color: C(k).multiply(color) })); m.position.set(a + W / 2, y, c.z - 0.1); m.renderOrder = 1; world.add(m); }
    // A tall room has more floors: the same wall again, coming out of the dark of the one below.
    if (solid) for (let y = c.y + c.h * 0.87; y < lv.h + 6; y += c.h * 0.87) { const g = new THREE.BufferGeometry(), q: number[] = [], u: number[] = [], k: number[] = [], sh = (a + y * 3.7) / c.w, row = (v0: number, v1: number, a0: number, a1: number) => { for (const [x, v, o] of [[a, v0, a0], [b, v0, a0], [b, v1, a1], [a, v0, a0], [b, v1, a1], [a, v1, a1]]) { q.push(x, y + v * c.h, c.z + 0.05); u.push((x - a) / c.w + sh, v); k.push(1, 1, 1, o); } }; row(0, 0.14, 0, 1); row(0.14, 1, 1, 1); g.setAttribute("position", new THREE.Float32BufferAttribute(q, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(k, 4)); const m = new THREE.Mesh(g, flat({ map, color, vertexColors: true, ...cut })); m.frustumCulled = false; m.renderOrder = -8; world.add(m); }
  });
}
export const cloudPics = (theme: string, dim: number) => Array.from({ length: place(theme)!.clouds }, (_, i) => flat({ map: pic(theme, `cloud${i}`), color: C(place(theme)!.tint ?? "#ffffff").multiplyScalar(dim), ...cut }));

/** A block with a carved face: the picture in front, the same wood on its top and sides. */
export function blockShape(depth: number) { const g = new THREE.BoxGeometry(1, 1, depth), u = g.attributes.uv as THREE.BufferAttribute, c = new Float32Array(u.count * 3), tone = [0.72, 0.72, 1.12, 0.5, 1, 1]; for (let i = 0; i < u.count; i++) { const f = Math.floor(i / 4); if (f < 4) { const a = u.getX(i), b = u.getY(i); if (f < 2) u.setXY(i, 0.02 + a * 0.06, b); else u.setXY(i, a, 0.93 + b * 0.05); } c.fill(tone[f], i * 3, i * 3 + 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; }
export const blockPaint = (theme: string, f: string) => flat({ map: pic(theme, f), vertexColors: true });
/** The pots: one picture, whose clay takes the colour of what is inside. */
export function jarPaint(theme: string) { const m = flat({ map: pic(theme, "jar"), ...cut, alphaTest: 0.02, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", "float hiJ = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), loJ = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); float clayJ = smoothstep(0.35, 0.62, (hiJ - loJ) / max(hiJ, 0.001));\n#ifdef USE_COLOR\n diffuseColor.rgb = mix(diffuseColor.rgb, vColor * hiJ * 1.12, clayJ);\n#endif\n#ifdef USE_INSTANCING_COLOR\n diffuseColor.rgb = mix(diffuseColor.rgb, vColor * hiJ * 1.12, clayJ);\n#endif"); }; m.customProgramCacheKey = () => "jar"; return m; }
export const jarShape = () => new THREE.PlaneGeometry(1.06, 1.06).translate(0, 0.51, 0.1);
/** The plank path: the picture in front, boards going back. */
export function shelves(world: THREE.Group, theme: string, l: { x: number; y: number; n: number }[], dim: number) {
  const f = new Sheet(), t = new Sheet(); for (const s of l) { f.quad([[s.x, s.y + 0.46, 0.98], [s.x + s.n, s.y + 0.46, 0.98], [s.x + s.n, s.y + 1.06, 0.98], [s.x, s.y + 1.06, 0.98]], [[0, 0], [s.n, 0], [s.n, 1], [0, 1]]); for (let i = 0; i < s.n * 4; i++) { const a = s.x + i / 4 + 0.008, b = a + 0.234, k = 0.96 + rnd(i * 3 + s.x) * 0.2; t.quad([[a, s.y + 0.99, 0.96], [b, s.y + 0.99, 0.96], [b, s.y + 0.99, -0.95], [a, s.y + 0.99, -0.95]], [[0.05, 0.8], [0.2, 0.8], [0.2, 0.9], [0.05, 0.9]], [k, k, k * 0.8, k * 0.8]); } }
  const color = new THREE.Color(dim, dim, dim), map = pic(theme, "shelf", true); const m = t.hang(world, { map, color, side: THREE.DoubleSide }); if (m) m.castShadow = true; f.hang(world, { map, color, ...cut }, 1);
}
/** How dark the day is: pictures carry their own light, so they are turned down by hand. */
export const dimmed = (lv: Level, L: Look) => (void L, lv.dark ? 0.3 : lv.storm ? 0.62 : 1);
