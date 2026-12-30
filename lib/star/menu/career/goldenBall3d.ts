/**
 * THE GOLDEN BALL HE LIFTS on the main menu: the one of the app icon and the opening (public/star/loading/intro-icon.webp;
 * the menu comes straight after it), made in code. A football in gold with its panels cut in, five leaves that hold it, a
 * thin waist to grip and a green marble foot. No light on it: a gold sphere's own picture (matcap), painted here.
 * Metres; the origin is the middle of the grip, standing on +y.
 */
import type * as THREE from "three";
type Three = typeof import("three");

/** The ball's radius and its middle over the grip; the foot's radius and its underside below the grip. */
export const GOLDEN = { ball: 0.088, up: 0.172, foot: 0.064, down: 0.082, waist: 0.021 } as const;

function shine(T: Three, stops: [number, string][], glint: string): THREE.Texture {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d")!, g = x.createLinearGradient(20, 0, 60, 128);
  for (const [at, col] of stops) g.addColorStop(at, col);
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const spot = (px: number, py: number, r: number, col: string) => { const s = x.createRadialGradient(px, py, 0, px, py, r); s.addColorStop(0, col); s.addColorStop(1, "rgba(255,240,190,0)"); x.fillStyle = s; x.fillRect(0, 0, 128, 128); };
  spot(84, 34, 26, glint); spot(40, 26, 34, "rgba(255,246,205,.5)"); spot(100, 104, 30, "rgba(255,190,90,.55)");
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

/** The middles of a football's twelve five-sided and twenty six-sided panels. */
function panels(T: Three): THREE.Vector4[] {
  const ico = new T.IcosahedronGeometry(1, 0), p = ico.getAttribute("position"), out: THREE.Vector4[] = [], v = new T.Vector3(), m = new T.Vector3();
  const add = (q: THREE.Vector3, w: number) => { if (!out.some((o) => Math.hypot(o.x - q.x, o.y - q.y, o.z - q.z) < 0.01)) out.push(new T.Vector4(q.x, q.y, q.z, w)); };
  for (let i = 0; i < p.count; i += 3) { m.set(0, 0, 0); for (let k = 0; k < 3; k++) { v.fromBufferAttribute(p, i + k).normalize(); add(v, 0); m.add(v); } add(m.normalize(), 1); }
  ico.dispose();
  return out;
}

export function goldenBall3d(T: Three): { group: THREE.Group; free(): void } {
  const group = new T.Group(), G = GOLDEN;
  const goldMap = shine(T, [[0, "#fff0b8"], [0.26, "#f5c243"], [0.52, "#c98412"], [0.74, "#6a3a05"], [0.88, "#8a4d08"], [1, "#e59a2c"]], "rgba(255,255,244,1)");
  const stoneMap = shine(T, [[0, "#3d6a55"], [0.3, "#16352a"], [0.7, "#081812"], [1, "#4a4a20"]], "rgba(225,245,230,.45)");
  const gold = new T.MeshMatcapMaterial({ matcap: goldMap, side: T.DoubleSide, toneMapped: false }), stone = new T.MeshMatcapMaterial({ matcap: stoneMap, toneMapped: false });
  const ballMat = new T.MeshMatcapMaterial({ matcap: goldMap, toneMapped: false }), faces = panels(T);
  ballMat.onBeforeCompile = (sh) => {
    sh.uniforms.uP = { value: faces };
    sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec3 vBall;\nvoid main() {\nvBall = normalize(position);");
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", "varying vec3 vBall; uniform vec4 uP[32];\nvoid main() {")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
  vec3 bq = normalize(vBall); float b1 = -2.0, b2 = -2.0; vec3 bf = bq;
  for (int i = 0; i < 32; i++) { float d = dot(bq, uP[i].xyz) - (uP[i].w > 0.5 ? 0.0 : 0.012); if (d > b1) { b2 = b1; b1 = d; bf = uP[i].xyz; } else if (d > b2) b2 = d; }
  float seam = 1.0 - smoothstep(0.004, 0.026, b1 - b2);
  normal = normalize(normal + normalize((viewMatrix * vec4(bq - bf, 0.0)).xyz + 1e-5) * seam * 0.75);`)
      .replace("#include <opaque_fragment>", "outgoingLight *= 1.0 - 0.6 * (1.0 - smoothstep(0.0, 0.012, b1 - b2));\n#include <opaque_fragment>");
  };
  const add = (g: THREE.BufferGeometry, m: THREE.Material, y = 0) => { const o = new T.Mesh(g, m); o.position.y = y; group.add(o); return o; };
  const ball = add(new T.SphereGeometry(G.ball, 40, 28), ballMat, G.up); ball.rotation.set(0.35, 0.4, 0.15);
  // the leaves: from the foot, in to the grip, out round the ball, turning as they go
  const path = (k: number) => new T.CatmullRomCurve3([[G.foot * 0.72, -G.down + 0.034], [G.waist * 1.1, -0.018], [G.waist, 0.03], [G.ball * 0.62, 0.088], [G.ball * 1.05, G.up - 0.022], [G.ball * 1.06, G.up + 0.038]].map(([r, y], i) => {
    const a = (k / 5) * Math.PI * 2 + i * 0.27; return new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r); }));
  const N = 26, wide = [0.021, 0.013, 0.011, 0.017, 0.016, 0.001];
  for (let k = 0; k < 5; k++) {
    const c = path(k), pos: number[] = [], idx: number[] = [], P = new T.Vector3(), D = new T.Vector3(), O = new T.Vector3(), S = new T.Vector3();
    for (let i = 0; i <= N; i++) {
      const t = i / N, f = t * 5, j = Math.min(4, Math.floor(f)), w = wide[j] + (wide[j + 1] - wide[j]) * (f - j);
      c.getPoint(t, P); c.getTangent(t, D); O.set(P.x, 0, P.z).normalize(); S.crossVectors(D, O).normalize(); O.crossVectors(S, D).normalize();
      for (const [s, o] of [[-1, 0], [0, 0.45], [1, 0], [0, -0.2]]) pos.push(P.x + S.x * s * w + O.x * o * w, P.y + S.y * s * w + O.y * o * w, P.z + S.z * s * w + O.z * o * w);
      if (i < N) for (let q = 0; q < 4; q++) { const a = i * 4 + q, b = i * 4 + ((q + 1) % 4); idx.push(a, a + 4, b, b, a + 4, b + 4); }
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, gold);
  }
  const turned = (pts: [number, number][]) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), 32);
  add(turned([[G.foot * 0.8, -G.down + 0.036], [G.waist * 1.05, -0.02], [G.waist * 0.75, 0.03], [G.waist * 1.5, 0.085], [0.001, 0.09]]), gold);
  add(turned([[G.foot * 0.8, -G.down + 0.031], [G.foot * 0.84, -G.down + 0.036], [G.foot * 0.8, -G.down + 0.041]]), gold);
  add(turned([[0.001, -G.down], [G.foot, -G.down], [G.foot, -G.down + 0.014], [G.foot * 0.9, -G.down + 0.02], [G.foot * 0.82, -G.down + 0.032], [0.001, -G.down + 0.034]]), stone);
  return { group, free: () => { group.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); for (const m of [gold, stone, ballMat]) m.dispose(); goldMap.dispose(); stoneMap.dispose(); } };
}
