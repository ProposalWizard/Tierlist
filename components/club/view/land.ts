/** The land: grass, paths, the shade buildings throw round their feet, the fence, and the town beyond it. */
import * as THREE from "three";
import { LAND, SQUARE, type ClubState } from "@/lib/club/view-api";
import type { ClubSet } from "./set";
import { landOf } from "./lands";
import { GLSL_HEAD, type Shared } from "./skin";

export const wx = (x: number) => (x - LAND / 2) * SQUARE;
/** how much ground the painted pictures cover, in units */
const COVER = 200, PX = 1280;
/** Buildings stand a little inside their squares, so there is always air between two of them. */
export const sit = (kind: string) => (kind === "stadium" ? 0.95 : ["wall", "road", "tree", "bush"].includes(kind) ? 1 : 0.86);
export const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const canvas = () => { const c = document.createElement("canvas"); c.width = c.height = PX; return c; };

export class Land {
  readonly group = new THREE.Group();
  private mask = canvas(); private shade = canvas();
  private maskT = new THREE.CanvasTexture(this.mask); private shadeT = new THREE.CanvasTexture(this.shade);
  private u = { uMask: { value: this.maskT }, uShade: { value: this.shadeT }, uOpen: { value: new THREE.Vector4() }, uGrid: { value: 0 }, uShore: { value: new THREE.Vector2() } };
  readonly plane: THREE.Mesh;
  constructor(shared: Shared) {
    for (const t of [this.maskT, this.shadeT]) { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; }
    const m = new THREE.MeshStandardMaterial({ roughness: 0.95 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shared, this.u);
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${GLSL_HEAD}\nvarying vec3 vW; uniform sampler2D uMask, uShade; uniform vec4 uOpen; uniform float uGrid; uniform vec2 uShore; uniform vec3 uLand[6]; float edgy(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } vec4 gb; vec2 gu; float gk; vec3 sh;
        vec4 lay(vec2 p, float l){ return texture(uSkin, vec3(p, l)); }`)
        .replace("#include <map_fragment>", `
        vec2 w = vW.xz, q = w * vec2(1., -1.), c = w / ${COVER.toFixed(1)} + .5; float inC = step(max(abs(c.x - .5), abs(c.y - .5)), .499); vec3 mk = texture2D(uMask, c).rgb * inC; sh = mix(vec3(1.), texture2D(uShade, c).rgb, inC);
        vec2 e = min(w - uOpen.xy, uOpen.zw - w); float inE = min(e.x, e.y), inside = smoothstep(-.02, .02, inE + .9), px = fwidth(inE);
        // the bench: long boards, their joints, the odd knot
        float run = floor(w.y / 9.) ; vec2 bq = vec2(w.x + run * 23.7, w.y); float end = abs(fract(bq.x / 74.) - .5) * 74., gap = min(abs(fract(w.y / 9.) - .5) * 9., end); gap = 4.5 - abs(fract(w.y / 9.) * 9. - 4.5);
        vec3 wd = lay(vec2(bq.x / 26., w.y / 13. + run * .37), 2.).rgb / .4, fine = lay(vec2(bq.x / 9., w.y / 4.4 + run * .21), 2.).rgb / .4; float ed = edgy(vec2(run, floor(bq.x / 74. + .5)));
        vec3 bench = mix(uLand[2], uLand[3], ed) * wd * mix(vec3(1.), fine, .55) * mix(.28, 1., smoothstep(0., .26, gap));
        // the baize: mown in stripes with a brush, a stitched hem
        vec3 cl = lay(q / 3.1, 14.).rgb / .4; float mow = smoothstep(-.12, .12, sin((w.x + w.y) * 3.14159 / 6.)), nap = lay(q / 47., 6.).r / .4;
        vec3 baize = mix(uLand[0], uLand[1], mow) * mix(1., cl.g, .75) * mix(.86, 1.1, nap - .5);
        float hem = smoothstep(px, 0., abs(inE + .45) - .05) * step(.42, fract((e.x < e.y ? w.y : w.x) * .9)); baize = mix(baize, vec3(.85, .8, .62), hem * .85); baize *= mix(.7, 1., smoothstep(-.9, -.72, inE));
        vec3 col = mix(bench, baize, inside); gu = mix(vec2(bq.x / 26., w.y / 13. + run * .37), q / 3.1, step(.5, inside)); float l = mix(2., 14., step(.5, inside)); gk = mix(.5, .7, inside); float rough = mix(.5 + .3 * (1. - ed), .97, inside);
        col *= mix(1., .55, (1. - inside) * smoothstep(-1.9, -.9, inE)); // the mat lies on the bench
        // the paths are strips of masking tape
        float torn = (lay(q / 2.3, 11.).r / .4 - 1.) * .05, road = smoothstep(.47, .5, mk.r + torn); vec3 pv = lay(q / 2.2, 14.).rgb / .4; col = mix(col, col * .62, smoothstep(.2, .47, mk.r) * (1. - road)); col = mix(col, vec3(.70, .60, .40) * mix(vec3(1.), pv, .3) * (.94 + .1 * nap), road); if (road > .5) { gu = q / 2.2; rough = .8; gk = .3; }
        if (uGrid > 0.) { vec2 g = abs(fract(w / 2.) - .5); col = mix(col, vec3(.85, .9, .75), uGrid * inside * .16 * smoothstep(.465, .485, max(g.x, g.y))); }
        gb = texture(uBump, vec3(gu, l)); diffuseColor.rgb = col; float gRough = rough;`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRough;")
        .replace("#include <normal_fragment_maps>", "normal = bend(-vViewPosition, normal, gu, gb.xy * 2. - 1., gk);")
        .replace("#include <aomap_fragment>", "float sky = mix(1., sh.r, .72); reflectedLight.indirectDiffuse *= sky * mix(vec3(1.), vec3(1.1, .98, .86), 1. - sky); reflectedLight.indirectSpecular *= .25 * sky; reflectedLight.directDiffuse *= mix(1., smoothstep(.1, .8, sky), .3);");
    };
    m.customProgramCacheKey = () => "club-land";
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), m); this.plane.receiveShadow = true; this.group.add(this.plane);
  }
  /** Rolling out to a new edge, 0 to 1. */
  private from = new THREE.Vector4(); private to = new THREE.Vector4(); private roll = 1; private ask = false;
  grew() { this.ask = true; }
  step(dt: number) { if (this.roll >= 1) return; this.roll = Math.min(1, this.roll + dt / 0.8); const k = 1 - Math.pow(1 - this.roll, 3); this.u.uOpen.value.lerpVectors(this.from, this.to, k); }
  grid(v: number) { this.u.uGrid.value = v; }
  /** Paint the paths and the shade again. */
  paint(s: ClubState, set: ClubSet, keyOf: (t: ClubState["things"][number]) => string | null, extra: { key: string; x: number; z: number; ry: number }[]) {
    const P = PX / COVER, at = (u: number) => (u / COVER + 0.5) * PX, m = this.mask.getContext("2d")!, d = this.shade.getContext("2d")!; const o = s.open;
    this.to.set(wx(o.x0), wx(o.y0), wx(o.x1), wx(o.y1)); if (this.ask) { this.ask = false; this.from.copy(this.u.uOpen.value); this.roll = 0; } else { this.roll = 1; this.u.uOpen.value.copy(this.to); } this.u.uShore.value.set(wx(o.x0) - 2, wx(o.y0) - 2); const sea = landOf(s).edge > 0, L0 = sea ? wx(o.x0) - 3 : -80, L1 = sea ? wx(o.y0) - 3 : -80;
    m.globalCompositeOperation = "source-over"; m.filter = "none"; m.fillStyle = "#000"; m.fillRect(0, 0, PX, PX); m.globalCompositeOperation = "lighter"; m.filter = "blur(2px)";
    const roads = s.things.filter((t) => t.kind === "road"), on = new Set(roads.map((t) => t.x + "," + t.y)); m.strokeStyle = "rgb(255,0,0)"; m.lineCap = "round"; m.lineJoin = "round"; m.lineWidth = 1.7 * P; m.beginPath();
    for (const t of roads) { const x = at(wx(t.x + 0.5)), y = at(wx(t.y + 0.5)); m.moveTo(x, y); m.lineTo(x + 0.01, y); if (on.has(t.x + 1 + "," + t.y)) { m.moveTo(x, y); m.lineTo(x + 2 * P, y); } if (on.has(t.x + "," + (t.y + 1))) { m.moveTo(x, y); m.lineTo(x, y + 2 * P); } } m.stroke();
    // from your gate to the town's road
    m.beginPath(); for (const t of roads) { const x = at(wx(t.x + 0.5)), y = at(wx(t.y + 0.5)); if (t.y === o.y1 - 1 && !on.has(t.x - 1 + "," + t.y)) { m.moveTo(x, y); m.lineTo(x, at(LAND + 8)); } if (t.x === o.x1 - 1 && !on.has(t.x + "," + (t.y - 1))) { m.moveTo(x, y); m.lineTo(at(LAND + 8), y); } } m.stroke();
    // the town's road along the two near sides, and the lane behind
    m.strokeStyle = "rgb(0,0,255)"; m.lineWidth = 6 * P; const E = LAND + 9; m.beginPath(); m.moveTo(at(L0), at(E)); m.lineTo(at(E), at(E)); m.lineTo(at(E), at(L1)); if (landOf(s).houses) { m.moveTo(at(-80), at(-E)); m.lineTo(at(80), at(-E)); m.moveTo(at(-E), at(-80)); m.lineTo(at(-E), at(80)); } m.stroke();
    m.filter = "blur(5px)"; const R = rng(5); m.fillStyle = "rgba(0,255,0,.5)";
    for (const t of s.things) { if (t.kind === "road" || t.kind === "wall") continue; const wild = ["tree", "bush", "rocks", "flag"].includes(t.kind); if (wild || (t.kind === "stadium" && t.level < 3)) continue; m.fillStyle = "rgba(0,255,0,.5)"; m.fillRect(at(wx(t.x)) - 1, at(wx(t.y)) - 1, t.w * 2 * P + 2, t.h * 2 * P + 2); }
    for (let i = 0; i < 0; i++) { m.fillStyle = `rgba(0,255,0,${0.3 + R() * 0.35})`; m.beginPath(); m.ellipse(at((R() - 0.5) * 120), at((R() - 0.5) * 120), (1 + R() * 3) * P, (1 + R() * 2) * P, R() * 3, 0, 7); m.fill(); }
    m.filter = "none"; m.globalCompositeOperation = "source-over"; this.maskT.needsUpdate = true;
    d.globalCompositeOperation = "source-over"; d.fillStyle = "#fff"; d.fillRect(0, 0, PX, PX); d.globalCompositeOperation = "multiply"; d.imageSmoothingQuality = "high";
    const stamp = (key: string, x: number, z: number, ry = 0, k = 1) => { const a = set.models.get(key); if (!a) return; d.save(); d.translate(at(x), at(z)); d.rotate(-ry); d.scale(k, k); d.drawImage(a.shade, -a.box[0] * P, -a.box[1] * P, a.box[0] * 2 * P, a.box[1] * 2 * P); d.restore(); };
    for (const t of s.things) { const k = keyOf(t); if (k) stamp(k, wx(t.x + t.w / 2), wx(t.y + t.h / 2), 0, sit(t.kind)); } for (const e of extra) stamp(e.key, e.x, e.z, e.ry);
    this.shadeT.needsUpdate = true;
  }
  dispose() { this.plane.geometry.dispose(); (this.plane.material as THREE.Material).dispose(); this.maskT.dispose(); this.shadeT.dispose(); }
}
