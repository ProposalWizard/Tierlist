/** What the men are made of: boxwood for yours, blood-red rosewood for his, gold leaf on both. Every man has two small pictures baked from his carving:
 *  a = (light that reaches him, grain of the wood, how dark he is stained), b = (slope across, slope up, worn edges). tools/footballchess/men.py makes them. */
import * as THREE from "three";
export interface Skin { a: THREE.Texture; b: THREE.Texture }
interface Tree { /** darkest stain to bare wood */ c: [string, string, string, string]; gold: string }
export const TREES: [Tree, Tree] = [{ c: ["#3a2115", "#6d4427", "#cb985a", "#fbefd2"], gold: "#f2b53c" }, { c: ["#16070a", "#45090f", "#960e16", "#efa584"], gold: "#ffc95a" }];
/** the soft dark round a foot standing on stone */
export function footprint(): THREE.DataTexture {
  const n = 64, d = new Uint8Array(n * n * 4).fill(255); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2), a = r < 0.5 ? 1 : Math.max(0, 1 - (r - 0.5) / 0.5) ** 2.4; d[(y * n + x) * 4 + 3] = Math.round(a * 255); }
  const t = new THREE.DataTexture(d, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
/** one stuff for one man; `leaf` = the gold parts */
export function woodOf(side: 0 | 1, skin: Skin, leaf: boolean): THREE.MeshStandardMaterial {
  const t = TREES[side], m = new THREE.MeshStandardMaterial({ color: "#ffffff", map: skin.a, normalMap: skin.b, roughness: leaf ? 0.34 : 0.42, metalness: leaf ? 0.62 : 0, envMapIntensity: leaf ? 1.5 : 0.9 });
  const u = { uC: { value: t.c.map((c) => new THREE.Color(c)) }, uGold: { value: new THREE.Color(t.gold) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uC[4]; uniform vec3 uGold; float bLit, bEdge;")
      .replace("#include <map_fragment>", `vec3 wa = texture2D(map, vMapUv).rgb; bLit = smoothstep(.0, .92, wa.r); bEdge = smoothstep(.50, .66, texture2D(normalMap, vMapUv).b); float stain = clamp(wa.b * (.80 + .24 * wa.g) * mix(.90, 1., bLit), 0., 1.);
        vec3 wood = stain < .36 ? mix(uC[0], uC[1], stain / .36) : stain < .68 ? mix(uC[1], uC[2], (stain - .36) / .32) : mix(uC[2], uC[3], (stain - .68) / .32);
        wood = mix(wood, uC[3] * .9 + .05, bEdge * .34); diffuseColor.rgb = ${leaf ? "uGold * (.82 + .3 * wa.g)" : "wood"}; diffuseColor.rgb *= mix(${leaf ? "vec3(.42, .26, .14)" : "vec3(.30, .20, .17)"}, vec3(1.04), bLit);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness + (1. - bLit) * .32 - bEdge * .12;")
      .replace("#include <normal_fragment_maps>", THREE.ShaderChunk.normal_fragment_maps.replace("mapN.xy *= normalScale;", "mapN.xy *= normalScale; mapN.z = sqrt(max(.04, 1. - dot(mapN.xy, mapN.xy)));"))
      .replace("#include <aomap_fragment>", "reflectedLight.indirectDiffuse *= .25 + .85 * bLit; reflectedLight.indirectSpecular *= bLit;");
  };
  m.customProgramCacheKey = () => `wood${side}${leaf ? 1 : 0}`; return m;
}
