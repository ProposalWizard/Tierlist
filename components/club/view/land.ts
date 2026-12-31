/** The land: grass, paths, the shade buildings throw round their feet, the fence, and the town beyond it. */
import * as THREE from "three";
import { LAND, SQUARE, type ClubState } from "@/lib/club/view-api";
import type { ClubSet } from "./set";
import { landOf } from "./lands";
import { GLSL_HEAD, type Shared } from "./skin";

export const wx = (x: number) => (x - LAND / 2) * SQUARE;
/** how much ground the painted pictures cover, in units */
const COVER = 144, PX = 1024;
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
        float big = lay(q / 61., 0.).r / .4, mid = lay(q / 17. + .3, 10.).g / .4, n2 = lay(q / 9., 11.).r / .4;
        vec2 e = min(w - uOpen.xy, uOpen.zw - w); float inside = smoothstep(-.5, .35, min(e.x, e.y) + (mid - 1.) * .8);
        vec3 lw = lay(q / 5., 9.).rgb / .4, wd = lay(q / 4.4, 10.).rgb / .4;
        vec3 lawn = lw * mix(uLand[0], uLand[1], clamp((mid - .72) * 1.2 + (big - 1.) * 2., 0., 1.));
        vec3 wild = wd * mix(uLand[2], uLand[3], clamp((n2 - .8) * .9 + (mid - .8), 0., 1.));
        vec3 col = mix(wild, lawn, inside); gu = q / 5.; float l = mix(10., 9., step(.5, inside)); gk = 1.1; float rough = .95;
        if (uLand[4].y > 0.) { vec2 cell = floor(w * 1.9), f = fract(w * 1.9) - .5; float h = edgy(cell); if (h < uLand[4].y) { vec2 o = vec2(edgy(cell + 7.), edgy(cell + 19.)) - .5; col = mix(col, uLand[5] * (.7 + .6 * edgy(cell + 3.)), smoothstep(.17, .10, length(f - o * .6)) * .9); } }
        float ragged = (n2 - 1.) * .16;
        float dirt = smoothstep(.42, .62, mk.g + ragged); vec3 so = lay(q / 4., 11.).rgb / .4; col = mix(col, so * vec3(.34, .235, .13), dirt); if (dirt > .5) { l = 11.; gu = q / 4.; }
        float road = smoothstep(.47, .53, mk.r + ragged * .12); vec3 pv = lay(q / 3.4, 7.).rgb / .4; float kerb = smoothstep(.30, .36, mk.r) * (1. - smoothstep(.56, .62, mk.r));
        col = mix(col, pv * vec3(.50, .425, .315) * (.92 + .16 * (n2 - .5)), road); if (road > .5) { l = 7.; gu = q / 3.4; rough = .75; }
        col = mix(col, vec3(.60, .54, .43), kerb * .85); gk *= 1. - kerb * .8;
        float tar = smoothstep(.46, .54, mk.b); vec3 ta = lay(q / 7., 8.).rgb / .4; col = mix(col, ta * vec3(.115, .115, .125), tar); if (tar > .5) { l = 8.; gu = q / 7.; rough = .8; } float tk = smoothstep(.30, .36, mk.b) * (1. - smoothstep(.54, .6, mk.b)); col = mix(col, vec3(.42, .39, .34), tk * .9);
        float eg = uLand[4].x, past = max(uShore.x - w.x, uShore.y - w.y);
        if (eg > .5) {
          if (eg < 2.5) { // beach and sea, or quay and harbour
            float wob = eg < 1.5 ? (big - 1.) * 5. + (n2 - 1.) * .5 + sin(uTime * .7 + (w.x - w.y) * .12) * .25 : 0., sand = smoothstep(-1.5, 1., past + (mid - 1.) * 2.), wet = past - (eg < 1.5 ? 8. : 13.) + wob;
            vec3 so2 = eg < 1.5 ? lay(q / 6., 11.).rgb / .4 * .35 + .65 : lay(q / 4.6, 6.).rgb / .4; col = mix(col, so2 * (eg < 1.5 ? vec3(.78, .60, .34) : vec3(.36, .35, .33)), sand); if (sand > .5) { l = eg < 1.5 ? 11. : 6.; gu = q / 6.; gk = .5; } if (eg < 1.5) col *= mix(1., .72, smoothstep(-1.6, -.2, wet));
            if (wet > 0.) { float deep = smoothstep(0., 14., wet), rip = lay(q / 13. + vec2(uTime * .012, uTime * .007), 10.).g + lay(q / 8. - vec2(uTime * .01, -uTime * .013), 11.).g; col = mix(vec3(.10, .42, .42), vec3(.018, .15, .24), eg < 1.5 ? deep : .8) * (.55 + .56 * rip); if (eg < 1.5) col = mix(col, vec3(.92, .95, .93), smoothstep(.9, .3, wet) * .9 + smoothstep(.35, .0, abs(wet - 2.6 - sin(uTime * .5) * .6 - (mid - 1.))) * .55); else if (wet < .7) col = vec3(.62, .47, .08); l = 10.; gu = q / 9. + uTime * .012; gk = .55; rough = .22; }
          } else { float pave = smoothstep(-.4, .1, past - .5); vec3 pv2 = lay(q / 4., 7.).rgb / .4, tr = lay(q / 7., 8.).rgb / .4; float k = past - 11.5, st = step(abs(k), 2.9); col = mix(col, mix(pv2 * vec3(.40, .36, .31), tr * vec3(.115, .115, .125), st), pave); if (st > .5 && abs(k) < .12 && fract((w.x - w.y) / 4.) > .5) col = vec3(.7); if (pave > .5) { l = 7. + st; gu = st > .5 ? q / 7. : q / 4.; rough = .8; } }
        }
        if (uSnow > 0.) { float lie = smoothstep(.62, 1.15, n2 * .55 + mid * .5) * (1. - road * .75) * (1. - tar * .6); col = mix(col, vec3(.84, .87, .94), lie * .8); }
        if (uGrid > 0.) { vec2 g = abs(fract(w / 2.) - .5); col *= 1. + uGrid * inside * .22 * smoothstep(.47, .49, max(g.x, g.y)); }
        gb = texture(uBump, vec3(gu, l)); diffuseColor.rgb = col; float gRough = rough;`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRough;")
        .replace("#include <normal_fragment_maps>", "normal = bend(-vViewPosition, normal, gu, gb.xy * 2. - 1., gk);")
        .replace("#include <aomap_fragment>", "float sky = mix(1., sh.r, .72); reflectedLight.indirectDiffuse *= sky * mix(vec3(1.), vec3(1.1, .98, .86), 1. - sky); reflectedLight.indirectSpecular *= .25 * sky; reflectedLight.directDiffuse *= mix(1., smoothstep(.1, .8, sky), .3);");
    };
    m.customProgramCacheKey = () => "club-land";
    this.plane = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), m); this.plane.receiveShadow = true; this.group.add(this.plane);
  }
  grid(v: number) { this.u.uGrid.value = v; }
  /** Paint the paths and the shade again. */
  paint(s: ClubState, set: ClubSet, keyOf: (t: ClubState["things"][number]) => string | null, extra: { key: string; x: number; z: number; ry: number }[]) {
    const P = PX / COVER, at = (u: number) => (u / COVER + 0.5) * PX, m = this.mask.getContext("2d")!, d = this.shade.getContext("2d")!; const o = s.open;
    this.u.uOpen.value.set(wx(o.x0), wx(o.y0), wx(o.x1), wx(o.y1)); this.u.uShore.value.set(wx(o.x0) - 2, wx(o.y0) - 2); const sea = landOf(s).edge > 0, L0 = sea ? wx(o.x0) - 3 : -80, L1 = sea ? wx(o.y0) - 3 : -80;
    m.globalCompositeOperation = "source-over"; m.filter = "none"; m.fillStyle = "#000"; m.fillRect(0, 0, PX, PX); m.globalCompositeOperation = "lighter"; m.filter = "blur(2px)";
    const roads = s.things.filter((t) => t.kind === "road"), on = new Set(roads.map((t) => t.x + "," + t.y)); m.strokeStyle = "rgb(255,0,0)"; m.lineCap = "round"; m.lineJoin = "round"; m.lineWidth = 1.7 * P; m.beginPath();
    for (const t of roads) { const x = at(wx(t.x + 0.5)), y = at(wx(t.y + 0.5)); m.moveTo(x, y); m.lineTo(x + 0.01, y); if (on.has(t.x + 1 + "," + t.y)) { m.moveTo(x, y); m.lineTo(x + 2 * P, y); } if (on.has(t.x + "," + (t.y + 1))) { m.moveTo(x, y); m.lineTo(x, y + 2 * P); } } m.stroke();
    // from your gate to the town's road
    m.beginPath(); for (const t of roads) { const x = at(wx(t.x + 0.5)), y = at(wx(t.y + 0.5)); if (t.y === o.y1 - 1 && !on.has(t.x - 1 + "," + t.y)) { m.moveTo(x, y); m.lineTo(x, at(LAND + 8)); } if (t.x === o.x1 - 1 && !on.has(t.x + "," + (t.y - 1))) { m.moveTo(x, y); m.lineTo(at(LAND + 8), y); } } m.stroke();
    // the town's road along the two near sides, and the lane behind
    m.strokeStyle = "rgb(0,0,255)"; m.lineWidth = 6 * P; const E = LAND + 9; m.beginPath(); m.moveTo(at(L0), at(E)); m.lineTo(at(E), at(E)); m.lineTo(at(E), at(L1)); if (landOf(s).houses) { m.moveTo(at(-80), at(-E)); m.lineTo(at(80), at(-E)); m.moveTo(at(-E), at(-80)); m.lineTo(at(-E), at(80)); } m.stroke();
    m.filter = "blur(5px)"; const R = rng(5); m.fillStyle = "rgba(0,255,0,.5)";
    for (const t of s.things) { if (t.kind === "road" || t.kind === "wall") continue; const wild = ["tree", "bush", "rocks", "flag"].includes(t.kind); if (wild || (t.kind === "stadium" && t.level < 3)) continue; m.fillStyle = "rgba(0,255,0,.5)"; m.fillRect(at(wx(t.x)) - 1, at(wx(t.y)) - 1, t.w * 2 * P + 2, t.h * 2 * P + 2); }
    for (let i = 0; i < 26; i++) { m.fillStyle = `rgba(0,255,0,${0.3 + R() * 0.35})`; m.beginPath(); m.ellipse(at((R() - 0.5) * 120), at((R() - 0.5) * 120), (1 + R() * 3) * P, (1 + R() * 2) * P, R() * 3, 0, 7); m.fill(); }
    m.filter = "none"; m.globalCompositeOperation = "source-over"; this.maskT.needsUpdate = true;
    d.globalCompositeOperation = "source-over"; d.fillStyle = "#fff"; d.fillRect(0, 0, PX, PX); d.globalCompositeOperation = "multiply"; d.imageSmoothingQuality = "high";
    const stamp = (key: string, x: number, z: number, ry = 0) => { const a = set.models.get(key); if (!a) return; d.save(); d.translate(at(x), at(z)); d.rotate(-ry); d.drawImage(a.shade, -a.box[0] * P, -a.box[1] * P, a.box[0] * 2 * P, a.box[1] * 2 * P); d.restore(); };
    for (const t of s.things) { const k = keyOf(t); if (k) stamp(k, wx(t.x + t.w / 2), wx(t.y + t.h / 2)); } for (const e of extra) stamp(e.key, e.x, e.z, e.ry);
    this.shadeT.needsUpdate = true;
  }
  dispose() { this.plane.geometry.dispose(); (this.plane.material as THREE.Material).dispose(); this.maskT.dispose(); this.shadeT.dispose(); }
}
