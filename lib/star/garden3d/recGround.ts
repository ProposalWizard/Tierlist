/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE GARDEN "LIKE THE REC": ITS FLOOR (recLook.ts says why). One flat square, one draw: grass, mud, flagstones and
 * gravel told apart by one painted map (recPaint.ts groundMap), the grass creeping into the joints at a path's edge,
 * water lying in the low stones, rain rings on it, the shop's own front upside down in it as you walk, and lit
 * doorways and lamps that streak on the wet. The way the Rec's floor is made (cutscene/storyOutKit.ts groundMat),
 * with a fourth ground, stones that stand proud of their joints, and a mirror that knows where the shop is.
 */
import { cv, noiseCanvas, tex, type P3 } from "../cutscene/storyOutKit";
import type { RecLook } from "./recLook";
import type { Person3D } from "../people3d";
import { layers, thinSkin } from "./recThin";
import { FIELD } from "./levelLayout";
import { FLAG_METRES, flagTile, grassTile, gravelTile, groundMap, MAP_RECT, ZONE_RECT, zoneMap, mudTile, puddleSky, shopMirror, type Bytes } from "./recPaint";

/** The shop's front as the puddles see it: its middle, how far north it stands, half as wide as the picture, how high the picture goes. */
const MIRROR = { x: 0, z: -9, half: 7, high: 9.2 };

const HEAD = `
uniform sampler2D tA, tB, tC, tD, tM, tE, tN;
uniform vec4 uRect, uSc, uShop;
uniform vec3 uStone, uWarm;
uniform float uSoft, uDeep, uPool, uNight, uMow;
uniform float uT, uRain, uWet;
varying vec3 vGW;
float gKc = 0.0, gPud = 0.0, gHard = 0.0;
vec2 gBump = vec2(0.0);
uniform vec4 uLp[LAMP_N];
uniform vec3 uLc[LAMP_N];
vec2 gRings(vec2 p, float t) {
  vec2 s = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    vec2 q = p * (i == 0 ? 2.1 : 3.4) + float(i) * 7.3;
    vec2 c = floor(q), f = fract(q) - 0.5;
    vec2 h = fract(sin(vec2(dot(c, vec2(127.1, 311.7)), dot(c, vec2(269.5, 183.3)))) * 43758.5453);
    float ph = fract(t * (0.8 + h.x * 0.6) + h.y);
    vec2 d = f - (h - 0.5) * 0.4;
    float r = length(d) + 1e-4, e = r - ph * 0.34;
    s += d / r * sin(e * 60.0) * smoothstep(0.08, 0.0, abs(e)) * (1.0 - ph);
  }
  return s;
}
`;

const COLOUR = `
  {
    vec2 w = vGW.xz;
    vec4 mk = texture2D(tM, (w - uRect.xy) * uRect.zw);
    float fine = texture2D(tN, w * 0.61).r - 0.5, mid = texture2D(tN, w * 0.23 + 0.31).g - 0.5, big = texture2D(tN, w * 0.047 + 0.6).b - 0.5;
#ifdef REC_LOW
    vec3 ca = texture2D(tA, w * uSc.x).rgb, cb = texture2D(tB, w * uSc.y).rgb;
#else
    vec3 ca = mix(texture2D(tA, w * uSc.x).rgb, texture2D(tA, w.yx * uSc.x * 0.37 + 0.41).rgb, 0.42);
    vec3 cb = mix(texture2D(tB, w * uSc.y).rgb, texture2D(tB, w.yx * uSc.y * 0.31 + 0.17).rgb, 0.35);
#endif
    ca *= 1.0 + big * 0.5; ca = mix(ca, ca * vec3(1.2, 1.08, 0.72), smoothstep(0.06, 0.32, mid + big * 0.6) * 0.55);
    // the riding field is mown in stripes (uMow: where it starts, 0 none)
    if (uMow < 0.0) ca *= mix(1.0, 0.9 + 0.2 * smoothstep(-0.12, 0.12, sin(w.x * 1.257)), step(w.x, uMow) * 0.75);
    cb *= 1.0 + mid * 0.5;
    vec4 c4 = texture2D(tC, w * uSc.z);
    float h = c4.a;
    vec3 cc = c4.rgb * uStone * (1.0 + big * 0.3), cd = texture2D(tD, w * uSc.w).rgb * (1.0 + mid * 0.4);
    float kb = uSoft > 0.0 ? smoothstep(0.24, 0.74, mk.r + fine * 0.3 + mid * 0.3) : smoothstep(0.42, 0.6, mk.r + fine * 0.5 + mid * 0.75);
    float kd = smoothstep(0.42, 0.6, mk.a + mid * 0.5 + fine * 0.35);
    // at a path's edge the grass comes in along the joints first, and the proud stones go last
    float kc = smoothstep(0.42, 0.56, mk.b + (mid * 0.5 + fine * 0.3) * 0.7 + (h - 0.66) * 0.6 * (1.0 - smoothstep(0.55, 0.97, mk.b)));
    // the lawn is thin and muddy where it meets the stones
    vec3 g = mix(mix(ca, cb, max(kb, 0.55 * smoothstep(0.04, 0.4, mk.b + mid * 0.5) * (1.0 - kc))), cd, kd);
    g = mix(g, cc, kc); gKc = kc;
    float lvl = mk.g + mid * 0.34 + fine * 0.1 - kc * (max(h, 0.44) - 0.66) * 0.75;
    gPud = smoothstep(0.5, 0.57, lvl) * step(0.02, mk.g);
    float damp = smoothstep(0.2, 0.52, mk.g + mid * 0.4), stone = smoothstep(0.3, 0.66, h);
    gHard = max(kc * (0.12 + 0.88 * stone) * (0.62 + 0.9 * clamp(0.5 + mid * 1.6 + fine * 0.5, 0.0, 1.0)), max(kb * 0.42, kd * 0.3) * (1.0 - kc));
#ifndef REC_LOW
    vec2 e = vec2(0.011, 0.0);
    gBump = (vec2(h) - vec2(texture2D(tC, (w + e.xy) * uSc.z).a, texture2D(tC, (w + e.yx) * uSc.z).a)) * kc * (1.0 - gPud) * 1.5;
#endif
    g *= 1.0 - max(0.52 * damp, uWet * max(0.42 * kc, max(kb, kd) * 0.26));
    g *= 1.0 - 0.3 * smoothstep(0.36, 0.5, lvl) * step(0.02, mk.g) * (1.0 - gPud);
    g = mix(g, g * 0.34, gPud);
    diffuseColor.rgb *= g;
  }`;

const SHINE = `
  {
    outgoingLight += reflectedLight.directDiffuse * uWarm * gKc - reflectedLight.indirectDiffuse * uDeep * vec3(1.12, 1.0, 0.8); // shade is deep and a little blue
    // under a lantern the ground itself is lit: the grass stays green and the stone stays stone
    for (int i = 0; i < LAMP_N; i++) { vec2 lp = vGW.xz - uLp[i].xz; if (uLp[i].w < 0.1) outgoingLight += diffuseColor.rgb * mix(uLc[i], uLc[i].ggg, 0.45) * uPool * exp(-dot(lp, lp) / 2.4); }
    vec3 V = vGW - cameraPosition; float far = length(V); V /= far;
    float ct = clamp(-V.y, 0.0, 1.0);
    vec2 rp = uRain > 0.0 ? gRings(vGW.xz, uT) * uRain / (1.0 + far * 0.16) : vec2(0.0);
    // the wet shines hard at a low look and hardly at all straight down
    float fr = 0.07 + 0.93 * pow(1.0 - ct, 3.6), still = gPud;
    vec3 N = normalize(vec3(rp.x * 0.4 * still + gBump.x, 1.0, rp.y * 0.4 * still + gBump.y));
    vec3 R = reflect(V, N); R.y = abs(R.y);
    float hz = max(length(R.xz), 1e-3), el = R.y / hz;
    vec3 sky = texture2D(tE, vec2(atan(R.z, R.x) * 0.15915494 + 0.5, 0.504 + 0.494 * (el / (el + 0.6)))).rgb;
    // the shop's front, where the look off the water really meets it
    float s = (uShop.y - vGW.z) / min(R.z, -1e-3);
    vec2 q = vec2((vGW.x + R.x * s - uShop.x) / uShop.z * 0.5 + 0.5, R.y * s / uShop.w);
    vec4 shop = texture2D(tE, vec2(clamp(q.x, 0.002, 0.998), clamp(q.y, 0.004, 0.99) * 0.496));
    float hit = step(R.z, -1e-3) * step(0.0, s) * smoothstep(0.0, 0.01, q.x) * smoothstep(1.0, 0.99, q.x) * step(q.y, 0.99) * shop.a;
    // (greyer than it stands: red brick in a puddle read as a rust stain)
    sky = mix(sky, mix(vec3(dot(shop.rgb, vec3(0.2126, 0.7152, 0.0722))), shop.rgb, 0.6), hit * 0.6);
    float shine = max(still * (0.46 + 0.54 * fr), uWet * gHard * fr * 0.5);
    sky *= mix(1.0, 0.92, still) * (1.0 + clamp((rp.x + rp.y) * 0.8, -0.42, 0.6) * still);
    sky *= 1.0 - 0.3 * still * smoothstep(0.5, 0.95, dot(sky, vec3(0.3, 0.6, 0.1))); // a white cloud is a softer white in water
    outgoingLight = mix(outgoingLight, sky, clamp(shine, 0.0, 1.0));
    vec3 lamp = vec3(0.0);
    float grit = 0.66 + 0.68 * texture2D(tN, vGW.xz * 0.9).r;
    for (int i = 0; i < LAMP_N; i++) {
      vec3 L = uLp[i].xyz - vGW; float lh = max(length(L.xz), 1e-3);
      vec2 rd = R.xz / hz, ld = L.xz / lh;
      float ah = step(0.0, dot(rd, ld));
      float az = max(0.0, abs(rd.x * ld.y - rd.y * ld.x) - uLp[i].w / lh), ev = el - L.y / lh;
      float sa = mix(0.03, 0.012, still), se = mix(0.2, 0.06, still);
      if (i < 3) { sa = mix(sa, 0.075, uNight * still); se = mix(se, 0.55, uNight * still); } // at night the shop's light lies right down the water
      lamp += uLc[i] * (i < 3 ? 1.0 + 6.0 * uNight * still : 1.0) * ah * exp(-az * az / (sa * sa)) * exp(-ev * ev / (se * se));
    }
    outgoingLight += lamp * grit * max(still, uWet * gHard) * (0.2 + 0.8 * fr);
  }
  #include <opaque_fragment>`;

/** Where the look from the eye to his upside-down self goes through the ground: is there water there? (the same sum as COLOUR's) */
const MIRROR_FRAG = `
  {
    vec3 d = vMirror - cameraPosition; vec2 w = cameraPosition.xz + d.xz * (cameraPosition.y / max(cameraPosition.y - vMirror.y, 1e-3));
    vec4 mk = texture2D(rtM, (w - ruRect.xy) * ruRect.zw);
    float fine = texture2D(rtN, w * 0.61).r - 0.5, mid = texture2D(rtN, w * 0.23 + 0.31).g - 0.5, h = texture2D(rtC, w * ruSc.z).a;
    float kc = smoothstep(0.42, 0.56, mk.b + (mid * 0.5 + fine * 0.3) * 0.7 + (h - 0.66) * 0.6 * (1.0 - smoothstep(0.55, 0.97, mk.b)));
    float pud = smoothstep(0.5, 0.57, mk.g + mid * 0.34 + fine * 0.1 - kc * (max(h, 0.44) - 0.66) * 0.75) * step(0.02, mk.g);
    float ct = clamp(-normalize(d).y, 0.0, 1.0), fr = 0.07 + 0.93 * pow(1.0 - ct, 3.6);
    // still water holds him well; wet stone only a breath of him, gone by the knee
    vec3 nw = inverseTransformDirection(normal, viewMatrix); nw.y = -nw.y; float edge = smoothstep(0.04, 0.42, abs(dot(nw, normalize(d)))); // his outline melts into the water
    float k = edge * max(pud * (0.8 + 0.16 * fr), ruRn * kc * smoothstep(0.3, 0.66, h) * 0.22 * smoothstep(-0.7, 0.0, vMirror.y));
    if (k < 0.01) discard;
    outgoingLight = mix(diffuseColor.rgb, outgoingLight, 0.12); outgoingLight = mix(vec3(dot(outgoingLight, vec3(0.3, 0.6, 0.1))), outgoingLight, 0.8) * 0.4; if (k < 0.02) discard;
    // solid inside, his colour already half water: what is behind him never shows through him, whichever was drawn first
    float solid = pud * smoothstep(0.15, 0.6, edge); outgoingLight = mix(outgoingLight * (1.0 + 0.3 * solid), ruPool, solid * 0.05); diffuseColor.a = mix(k, 1.0, solid);
  }
  gl_FragColor = vec4(outgoingLight, diffuseColor.a);`;

export interface RecGround { mesh: any; update(t: number): void; /** Lamp i: where it is, half its width, its colour and strength. */ lamp(i: number, at: P3, half: number, color: string, k: number): void; /** Him, upside down in the water: his own body and clothes with their feet on his, seen only where water lies. */ mirror(you: Person3D, hoodie: boolean): any[]; dispose(): void }

export function recGround(T: any, L: RecLook, low: boolean, lamps: number, level = 1): RecGround {
  const own: any[] = [], pic = (c: HTMLCanvasElement, o: any = {}) => { const x = tex(T, c, { repeat: true, aniso: low ? 2 : 8, ...o }); own.push(x); return x; };
  const bytes = (b: Bytes, o: { srgb?: boolean; repeat?: boolean }) => {
    const x = new T.DataTexture(b.data, b.w, b.h, T.RGBAFormat); own.push(x);
    if (o.srgb) x.colorSpace = T.SRGBColorSpace;
    if (o.repeat) x.wrapS = x.wrapT = T.RepeatWrapping;
    x.magFilter = T.LinearFilter; x.minFilter = T.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = low ? 2 : 8; x.needsUpdate = true;
    return x;
  };
  // what the water holds: the sky all round in the top half of the picture, the shop's front in the bottom half
  const [mc, mg] = cv(512, 256); mg.drawImage(puddleSky(L), 0, 0); mg.drawImage(shopMirror(MIRROR.half, MIRROR.high), 0, 128, 512, 128);
  const u: Record<string, { value: any }> = {
    tA: { value: pic(grassTile(3, L.grass.base, { sat: L.grass.sat, light: L.grass.light })) }, tB: { value: pic(mudTile(9, L.mud)) },
    tC: { value: bytes(flagTile(low ? 512 : 1024), { srgb: true, repeat: true }) }, tD: { value: pic(gravelTile(low ? 256 : 512)) },
    tM: { value: bytes(groundMap(low ? 512 : 1024), {}) }, tE: { value: pic(mc, { mips: false, aniso: 1, repeat: false }) }, tN: { value: pic(noiseCanvas(), { srgb: false }) },
    uRect: { value: new T.Vector4(MAP_RECT[0], MAP_RECT[1], 1 / MAP_RECT[2], 1 / MAP_RECT[3]) }, uSc: { value: new T.Vector4(0.46, 0.34, 1 / FLAG_METRES, 0.7) },
    uShop: { value: new T.Vector4(MIRROR.x, MIRROR.z, MIRROR.half, MIRROR.high) },
    uStone: { value: new T.Vector3(...L.stone) }, uWarm: { value: new T.Vector3(...L.warm) }, uMow: { value: 0 }, uSoft: { value: 0 }, uDeep: { value: L.deep }, uNight: { value: L.time === "night" ? 1 : 0 }, uPool: { value: L.time === "night" ? 1.5 : 0.6 }, uT: { value: 0 }, uRain: { value: Math.min(1, L.rain * 2.6) }, uWet: { value: L.wet },
    uLp: { value: Array.from({ length: lamps }, () => new T.Vector4(0, 1, 0, 0.1)) }, uLc: { value: Array.from({ length: lamps }, () => new T.Vector3()) },
  };
  const make = (vals: typeof u) => {
    const m = new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.95, metalness: 0 });
    m.onBeforeCompile = (sh: any) => {
      Object.assign(sh.uniforms, vals);
      sh.vertexShader = `varying vec3 vGW;\n${sh.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vGW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = `#define LAMP_N ${lamps}\n${low ? "#define REC_LOW\n" : ""}${HEAD}\n${sh.fragmentShader}`.replace("#include <map_fragment>", COLOUR).replace("#include <opaque_fragment>", SHINE);
    };
    m.customProgramCacheKey = () => `garden-rec-ground-${lamps}-${low ? 1 : 0}`; own.push(m); return m;
  };
  /** Flat pieces [x0, x1, z0, z1] as one. */
  const flat = (rects: number[][]) => { const g = new T.BufferGeometry(), p: number[] = [], ix: number[] = []; rects.forEach(([a, b, c, d], i) => { p.push(a, 0, d, b, 0, d, b, 0, c, a, 0, c); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); }); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(p.map((_v, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); own.push(g); return g; };
  const Z = ZONE_RECT(level), zx1 = Z[0] + Z[2], zz1 = Z[1] + Z[3], W0 = level >= 3 ? -195 : -115;
  const mesh = new T.Mesh(flat(level < 2 ? [[-115, 115, -115, 115]] : [[W0, 115, -115, Z[1]], [W0, 115, zz1, 115], [W0, Z[0], Z[1], zz1], [zx1, 115, Z[1], zz1]]), make(u)); mesh.receiveShadow = true; mesh.name = "rec-ground";
  if (level >= 2) {
    // the new areas: a map of their own; its setts are the flagstones at under half the size, its fourth ground is sand
    const v = { ...u, tM: { value: bytes(zoneMap(level, level >= 3 ? (low ? 1024 : 2048) : low ? 512 : 1024), {}) }, uRect: { value: new T.Vector4(Z[0], Z[1], 1 / Z[2], 1 / Z[3]) }, uSc: { value: new T.Vector4(0.46, 0.34, 1 / 1.75, 0.5) }, tD: { value: pic(mudTile(21, level >= 4 ? "#d29a58" : "#a98a5e")) }, uMow: { value: level >= 3 ? FIELD[1] : 0 }, uSoft: { value: level >= 3 ? 1 : 0 } };
    const zone = new T.Mesh(flat([[Z[0], zx1, Z[1], zz1]]), make(v)); zone.receiveShadow = true; zone.name = "rec-ground-west"; mesh.add(zone);
  }
  return {
    mesh,
    update(t) { u.uT.value = t; },
    lamp(i, at, half, color, k) { u.uLp.value[i]?.set(at[0], at[1], at[2], half); const c = new T.Color(color); u.uLc.value[i]?.set(c.r * k, c.g * k, c.b * k); },
    mirror(you, hoodie) {
      const out: any[] = []; mesh.renderOrder = -5; you.root.updateMatrixWorld(true);
      const from: any[] = []; you.root.traverse((x: any) => { if (x.isSkinnedMesh && x.visible && x !== you.outline && x.name !== "ClothInk") from.push(x); });
      for (const x of from) {
        const was = x.material, mat = was.clone(), key = was.customProgramCacheKey?.() ?? ""; mat.defines = was.defines ? { ...was.defines } : undefined;
        // drawn straight after the ground and before everything that stands on it; never under anything, and nothing is hidden by it
        Object.assign(mat, { side: T.BackSide, depthTest: true, depthWrite: true, transparent: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor });
        mat.onBeforeCompile = (sh: any, r: any) => {
          was.onBeforeCompile.call(was, sh, r); sh.uniforms.ruRn = u.uRain; sh.uniforms.ruPool = { value: new T.Color(L.sky.pool ?? L.sky.low) }; for (const n of ["tM", "tN", "tC", "uRect", "uSc", "uT", "uRain", "uWet"]) sh.uniforms[`r${n}`] = u[n];
          sh.vertexShader = `varying vec3 vMirror;\nuniform float ruT, ruRain;\n${sh.vertexShader}`.replace("#include <project_vertex>", `#include <project_vertex>
  { vec4 rw = modelMatrix * vec4(transformed, 1.0); float up = rw.y; rw.y = -up;
    rw.x += (sin(up * 13.0 + ruT * 2.3) * 0.5 + sin(up * 29.0 - ruT * 3.7) * 0.3) * (0.006 + 0.022 * ruRain) * (0.4 + up);
    vMirror = rw.xyz; gl_Position = projectionMatrix * viewMatrix * rw;
    // its depth lies a few millimetres over the ground it is seen through, his nearer parts a hair nearer: so the front of him hides the back of him
    vec4 gp = projectionMatrix * viewMatrix * vec4(cameraPosition + (rw.xyz - cameraPosition) * (cameraPosition.y / max(cameraPosition.y + max(up, 0.0), 0.01)), 1.0);
    gl_Position.z = (gp.z / gp.w + 0.004 * (gl_Position.z / gl_Position.w - 1.0)) * gl_Position.w; }`);
          sh.fragmentShader = `varying vec3 vMirror;\nuniform sampler2D rtM, rtN, rtC;\nuniform vec4 ruRect, ruSc;\nuniform float ruRn;\nuniform vec3 ruPool;\n${sh.fragmentShader}`.replace("#include <opaque_fragment>", MIRROR_FRAG);
        };
        mat.customProgramCacheKey = () => `${key}-rec-mirror`;
        const q = layers(x.geometry, hoodie), m = new T.SkinnedMesh(thinSkin(T, x, 0.013, q?.keep, q?.hidden, 0.006, { hair: 0.014, chest: 0.006, hand: 0.012 }) ?? x.geometry, mat); m.name = "rec-mirror"; m.renderOrder = -4 + out.length * 0.1; m.frustumCulled = false; m.castShadow = m.receiveShadow = false;
        m.position.copy(x.position); m.quaternion.copy(x.quaternion); m.scale.copy(x.scale); x.parent.add(m); m.bind(x.skeleton, x.bindMatrix); out.push(m);
      }
      return out;
    },
    dispose() { for (const x of own) x.dispose(); },
  };
}
