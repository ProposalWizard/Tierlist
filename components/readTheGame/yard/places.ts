/**
 * WHERE IT HAPPENS, away from the stadium: a back street, a sports hall, a beach at dusk.
 * Everything is painted or built here, so none of it is a download. Behind z = -7 only:
 * the space in front belongs to the round.
 */
import * as THREE from "three";

type Ctx = CanvasRenderingContext2D;
export interface Dress { /** what moves */ tick?: (t: number) => void; /** where two mates stand and watch: x, z, which way they face */ mates: [number, number, number][] }
interface Kit { sky: THREE.Group; glow: (x: number, y: number, z: number, s: number, o?: number, c?: number) => THREE.Sprite; noise: string }

export const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const paint = (w: number, h: number, k: number, draw: (x: Ctx) => void) => { const c = document.createElement("canvas"); c.width = w * k; c.height = h * k; const x = c.getContext("2d")!; x.scale(k, k); draw(x); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const flat = (map: THREE.Texture, w: number, h: number) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, fog: false }));
const box = (g: THREE.Group, w: number, h: number, d: number, x: number, y: number, z: number, color: number, rough = 0.8, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: rough })); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
const rod = (g: THREE.Group, r: number, a: [number, number, number], b: [number, number, number], color: number) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), 10), new THREE.MeshStandardMaterial({ color, roughness: 0.6 })); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); m.castShadow = true; g.add(m); return m; };
/** Light thrown on a wall. */
const pool = (x: Ctx, cx: number, cy: number, r: number, c: string, a: number) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.5, `rgba(${c},${a * 0.32})`); g.addColorStop(1, `rgba(${c},0)`); x.globalCompositeOperation = "color-dodge"; x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.globalCompositeOperation = "source-over"; };
const dark = (x: Ctx, w: number, h: number, from: number, a: number) => { const g = x.createLinearGradient(0, from, 0, h); g.addColorStop(0, "rgba(4,6,12,0)"); g.addColorStop(1, `rgba(4,6,12,${a})`); x.fillStyle = g; x.fillRect(0, from, w, h - from); };
const speck = (x: Ctx, w: number, h: number, n: number, r: () => number, a: number) => { for (let i = 0; i < n; i++) { x.fillStyle = r() < 0.5 ? `rgba(0,0,0,${a * r()})` : `rgba(255,255,255,${a * 0.6 * r()})`; const s = 0.03 + 0.12 * r() * r(); x.fillRect(r() * w, r() * h, s, s); } };
export const words = (x: Ctx, t: string, cx: number, cy: number, size: number, fill: string, line: string, lw: number, lean = -0.05) => { x.save(); x.translate(cx, cy); x.rotate(lean); x.transform(1, 0, -0.18, 1, 0, 0); x.scale(size / 40, size / 40); x.font = `900 40px UsArchivo, "Arial Black", sans-serif`; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; if (lw) { x.strokeStyle = line; x.lineWidth = (lw * 40) / size; x.strokeText(t, 0, 0); } x.fillStyle = fill; x.fillText(t, 0, 0); x.restore(); };

export function street({ sky, glow }: Kit): Dress {
  const W = 34, H = 7.4, r = seeded(91), t = paint(W, H, 56, (x) => {
    // brick by brick
    x.fillStyle = "#46403d"; x.fillRect(0, 0, W, H); const bw = 0.235, bh = 0.078; for (let j = 0; j * bh < H; j++) for (let i = -1; i * bw < W; i++) { const v = r(), burnt = v > 0.9; x.fillStyle = burnt ? `rgb(${52 + v * 20},${30},${28})` : `rgb(${98 + 44 * r()},${42 + 18 * r()},${32 + 12 * r()})`; x.fillRect(i * bw + (j % 2) * bw * 0.5, j * bh, bw - 0.018, bh - 0.016); }
    speck(x, W, H, 1500, r, 0.16);
    // tall workshop windows, some with somebody still in
    for (const [wx, on] of [[1.4, 1], [4.6, 0], [22.6, 1], [25.8, 1], [29.4, 0]] as const) { const y = 0.9, w = 2.2, h = 2.5; x.fillStyle = "#2a2422"; x.fillRect(wx - 0.12, y - 0.12, w + 0.24, h + 0.3); const g = x.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, on ? "#ffd58a" : "#1b2740"); g.addColorStop(1, on ? "#d98a35" : "#0d1524"); x.fillStyle = g; x.fillRect(wx, y, w, h); if (on) { x.fillStyle = "rgba(60,26,8,.55)"; x.fillRect(wx + 0.3 + r(), y + 1.5, 0.5, 1); x.fillRect(wx + 1.3, y + 1.8, 0.7, 0.7); } x.strokeStyle = "#1d1f25"; x.lineWidth = 0.055; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(wx + (w * i) / 4, y); x.lineTo(wx + (w * i) / 4, y + h); x.stroke(); } for (let j = 0; j <= 4; j++) { x.beginPath(); x.moveTo(wx, y + (h * j) / 4); x.lineTo(wx + w, y + (h * j) / 4); x.stroke(); } x.fillStyle = "#7f7a74"; x.fillRect(wx - 0.2, y + h + 0.06, w + 0.4, 0.13); }
    // two roller doors
    for (const [dx, c] of [[4.2, [38, 66, 92]], [27.4, [92, 58, 34]]] as const) { x.fillStyle = "#1a1c22"; x.fillRect(dx - 0.12, H - 3.1, 3.44, 3.1); for (let i = 0; i < 28; i++) { const u = i % 2 ? 1 : 0.8; x.fillStyle = `rgb(${c[0] * u},${c[1] * u},${c[2] * u})`; x.fillRect(dx, H - 3 + i * 0.105, 3.2, 0.1); } }
    // the painted wall
    x.save(); x.beginPath(); x.rect(8.3, 1.15, 13.6, H - 1.15); x.clip(); x.fillStyle = "rgba(16,40,96,.88)"; x.fillRect(8.3, 1.15, 13.6, H); x.fillStyle = "rgba(29,84,200,.9)"; x.beginPath(); x.moveTo(8, H); x.lineTo(13, 1); x.lineTo(16.4, 1); x.lineTo(11.6, H); x.fill(); x.fillStyle = "rgba(201,229,42,.9)"; x.beginPath(); x.moveTo(12, H); x.lineTo(16.8, 1); x.lineTo(17.5, 1); x.lineTo(12.7, H); x.fill(); x.restore();
    words(x, "KNOW", 14.8, 3.05, 2.3, "#e9f0f6", "#0a1226", 0.5); words(x, "IT BALL", 15.4, 5.05, 2, "#dff24a", "#0a1226", 0.5); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? "rgba(223,242,74,.8)" : "rgba(233,240,246,.8)"; x.fillRect(11.2 + i * 0.93, 5.9, 0.04, 0.2 + 0.7 * r()); } words(x, "10", 5.75, H - 1.55, 1.4, "rgba(223,242,74,.85)", "#0b1326", 0.16, -0.12); words(x, "NO BALL GAMES", 29, H - 1.7, 0.3, "#e8e2d8", "#000", 0, 0);
    // the bricks still show through the paint
    x.globalAlpha = 0.2; x.fillStyle = "#050a18"; for (let j = 0; j * bh < H; j++) x.fillRect(8.3, j * bh, 13.6, 0.014); x.globalAlpha = 1;
    for (const px of [7.7, 22.2]) { x.fillStyle = "#23262d"; x.fillRect(px, 0, 0.14, H); x.fillStyle = "#4a4f59"; x.fillRect(px + 0.02, 0, 0.03, H); }
    x.fillStyle = "rgba(3,6,14,.42)"; x.fillRect(0, 0, W, H); dark(x, W, H, H - 1.6, 0.7); for (const cx of [8, 17, 26]) pool(x, cx, 1.6, 6.2, "255,206,140", 0.62);
  }), wall = flat(t, W, H); wall.position.set(0, H / 2, -9.8); sky.add(wall); box(sky, W + 0.4, 0.22, 0.5, 0, H + 0.1, -9.9, 0x4e4a47);
  for (const x of [-9, 0, 9]) { rod(sky, 0.035, [x, 5.9, -9.75], [x, 6.05, -9.2], 0x20242c); box(sky, 0.42, 0.14, 0.3, x, 6, -9.15, 0x2b303a); glow(x, 5.86, -9.1, 3.6, 0.75, 0xffd9a0); glow(x, 5.86, -9.1, 0.8, 1, 0xfff4dd); }
  // the cage
  const L: number[] = [], C = 3.4; for (let x = -13; x < 13; x += 0.3) for (const s of [1, -1]) L.push(x, 0, -8.6, x + (s * C) / 2, C, -8.6); const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(L, 3)); sky.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x7b8798, transparent: true, opacity: 0.2 }))); for (let x = -12; x <= 12; x += 4) rod(sky, 0.045, [x, 0, -8.6], [x, C, -8.6], 0x2f3a4b); for (const y of [0.08, C]) rod(sky, 0.04, [-14, y, -8.6], [14, y, -8.6], 0x2f3a4b);
  // a wall to sit on, a stack of old tyres
  for (const x of [-6.2, 5.8]) { box(sky, 2.6, 0.46, 0.5, x, 0.23, -7.7, 0x8b8f96, 0.95); box(sky, 2.7, 0.07, 0.58, x, 0.49, -7.7, 0xa6aab0, 0.9); } const ty = new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.9 }); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.11, 10, 26), ty); m.rotation.x = Math.PI / 2; m.position.set(3.4 + 0.04 * i, 0.11 + i * 0.2, -7.8); m.castShadow = true; sky.add(m); }
  return { mates: [[-4.3, -7.6, 0.35], [-3.5, -7.8, 0.1]] };
}

export function hall({ sky, glow }: Kit): Dress {
  const W = 34, H = 8.6, r = seeded(17), led = "#ffb02e", t = paint(W, H, 52, (x) => {
    // painted blocks
    x.fillStyle = "#c9d3de"; x.fillRect(0, 0, W, H); for (let j = 0; j * 0.22 < H; j++) for (let i = -1; i * 0.44 < W; i++) { const v = 196 + 16 * r(); x.fillStyle = `rgb(${v},${v + 7},${v + 15})`; x.fillRect(i * 0.44 + (j % 2) * 0.22, j * 0.22, 0.43, 0.21); }
    x.fillStyle = "#1f4fae"; x.fillRect(0, H - 2.9, W, 2.9); for (let j = 0; j * 0.22 < 2.9; j++) { x.fillStyle = "rgba(6,18,52,.32)"; x.fillRect(0, H - 2.9 + j * 0.22, W, 0.014); for (let i = 0; i * 0.44 < W; i++) x.fillRect(i * 0.44 + (j % 2) * 0.22, H - 2.9 + j * 0.22, 0.014, 0.22); } x.fillStyle = "#d9ee48"; x.fillRect(0, H - 3.05, W, 0.17);
    // high windows, the last of the evening in them
    for (let i = 0; i < 6; i++) { const wx = 1.2 + i * 5.5, g = x.createLinearGradient(0, 0.5, 0, 2.2); g.addColorStop(0, "#1c2f5e"); g.addColorStop(1, "#e58d5a"); x.fillStyle = "#46505e"; x.fillRect(wx - 0.09, 0.42, 4.38, 1.86); x.fillStyle = g; x.fillRect(wx, 0.5, 4.2, 1.7); x.fillStyle = "#46505e"; for (let k = 1; k < 4; k++) x.fillRect(wx + k * 1.05 - 0.03, 0.5, 0.06, 1.7); }
    // banners, the clock and the score
    for (const [bx, c, w, i] of [[4.9, "#c9202c", "HOME", 0], [27.3, "#e9eef4", "AWAY", 1]] as const) { x.fillStyle = "rgba(0,0,0,.2)"; x.fillRect(bx + 0.06, 2.66, 1.8, 2.3); x.fillStyle = c; x.fillRect(bx, 2.6, 1.8, 2.3); x.fillStyle = "rgba(0,0,0,.12)"; x.fillRect(bx + 0.9, 2.6, 0.9, 2.3); words(x, w, bx + 0.9, 3.75, 0.42, i ? "#1f4fae" : "#fff", "#000", 0, 0); }
    x.fillStyle = "#0b0f18"; x.fillRect(14.6, 2.55, 4.8, 1.75); x.strokeStyle = "#39445a"; x.lineWidth = 0.08; x.strokeRect(14.6, 2.55, 4.8, 1.75); words(x, "KNOWITBALL", 17, 2.86, 0.34, "#eaf1f8", "#000", 0, 0); words(x, "3", 15.55, 3.6, 0.95, led, "#000", 0, 0); words(x, "2", 18.45, 3.6, 0.95, led, "#000", 0, 0); words(x, "88:14", 17, 3.62, 0.55, "#ff5040", "#000", 0, 0);
    x.save(); x.globalAlpha = 0.2; words(x, "READ THE GAME", 17, H - 1.5, 1.5, "#fff", "#000", 0, 0); x.restore();
    speck(x, W, H, 700, r, 0.1); for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(10,16,30,${0.1 + 0.12 * r()})`; x.lineWidth = 0.03; const a = r() * W, b = H - 0.3 - 1.4 * r(); x.beginPath(); x.moveTo(a, b); x.lineTo(a + 0.5 * r(), b + 0.12 * r()); x.stroke(); }
    x.fillStyle = "rgba(6,12,28,.5)"; x.fillRect(0, 0, W, H); dark(x, W, H, H - 1.1, 0.5); for (let i = 0; i < 5; i++) pool(x, 3 + i * 7, 2.4, 5, "225,236,255", 0.36);
  }), wall = flat(t, W, H); wall.position.set(0, H / 2, -8.4); sky.add(wall); box(sky, W, 0.16, 0.06, 0, 0.08, -8.35, 0x0e1626);
  for (let x = -15; x <= 15; x += 6) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 2.1, 2.3), fog: false })); m.position.set(x, 8.75, -7.4); sky.add(m); glow(x, 8.7, -7.2, 7, 0.32); }
  // wall bars, benches with a bag, crash mats
  for (const x0 of [-9.6, 7.2]) { for (const x of [0, 1.2, 2.4]) box(sky, 0.07, 3, 0.12, x0 + x, 1.65, -8.2, 0x8a5b2c, 0.5); for (let i = 0; i < 13; i++) rod(sky, 0.022, [x0, 0.35 + i * 0.22, -8.12], [x0 + 2.4, 0.35 + i * 0.22, -8.12], 0xb88348); }
  for (const x of [-4.4, 4.3]) { box(sky, 2.9, 0.06, 0.34, x, 0.44, -7.6, 0xb27a3e, 0.45); for (const e of [-1.2, 1.2]) box(sky, 0.07, 0.42, 0.3, x + e, 0.21, -7.6, 0x2b3547); } box(sky, 0.6, 0.3, 0.28, 4.9, 0.62, -7.6, 0xc9e52a, 0.7); [0x1f56c8, 0xc9202c, 0x1f56c8].forEach((c, i) => box(sky, 2, 0.2, 1, 1.2 + 0.05 * i, 0.1 + i * 0.2, -7.7, c, 0.6, 0.02 * i));
  return { mates: [[-3.1, -7.1, 0.25], [-2.3, -7.3, 0.05]] };
}

export function beach({ sky, glow, noise }: Kit): Dress {
  const u = { t: { value: 0 } }, sea = new THREE.Mesh(new THREE.PlaneGeometry(240, 100).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}", fragmentShader: `uniform float t;varying vec3 w;${noise}
    void main(){float d=-w.z-10.5+.9*ns(vec2(w.x*.5,t*.35))+.8*sin(t*.55);float far=clamp(d/55.,0.,1.),k=1.+far*7.;
    float a=ns(vec2(w.x*.9/k,w.z*3.4/k+t*.9)),b=ns(vec2(w.x*2.1/k-t*.3,w.z*7./k+t*1.4));vec3 c=mix(vec3(.030,.085,.125),vec3(.055,.060,.130),far);
    float sun=exp(-abs(w.x-(-w.z)*.36)/(3.+d*.35));c+=vec3(1.,.46,.20)*(sun*.75+.12)*smoothstep(.50,.86,a*.6+b*.5);c=mix(c,vec3(.62,.32,.27),far*far*.7);
    float edge=smoothstep(.0,.25,d)*(1.-smoothstep(.25,1.1,d)),roll=smoothstep(.72,.95,sin(d*1.5-t*.8+ns(vec2(w.x*.35,2.))*3.))*(1.-smoothstep(2.,14.,d));c=mix(c,vec3(.86,.72,.68),clamp((edge+roll*.6)*(.45+.8*b),0.,1.));
    gl_FragColor=vec4(c,smoothstep(-.1,.18,d));\n#include <colorspace_fragment>\n}` })); sea.position.set(0, 0.02, -58); sky.add(sea);
  // palms
  const trunk = new THREE.MeshStandardMaterial({ color: 0x5a4130, roughness: 0.95 }), leaf = new THREE.MeshStandardMaterial({ color: 0x2f5a2c, roughness: 0.75, side: THREE.DoubleSide }), palms: THREE.Group[] = [];
  for (const [x, z, h, lean] of [[-5.6, -8, 5, 1.1], [-7.4, -9, 6.1, -0.5], [6.6, -8.6, 5.6, -1.2]]) { const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, -0.1, z), new THREE.Vector3(x + lean * 0.15, h * 0.55, z), new THREE.Vector3(x + lean, h, z)), g = new THREE.TubeGeometry(curve, 30, 0.13, 8), P = g.getAttribute("position"); for (let i = 0; i < P.count; i++) { const y = P.getY(i), c = curve.getPoint(Math.min(1, Math.max(0, y / h))), s = 1.25 - 0.65 * (y / h) + 0.12 * (Math.floor(y * 6) % 2); P.setX(i, c.x + (P.getX(i) - c.x) * s); P.setZ(i, c.z + (P.getZ(i) - c.z) * s); } g.computeVertexNormals(); const m = new THREE.Mesh(g, trunk); m.castShadow = true; sky.add(m);
    const top = new THREE.Group(); top.position.set(x + lean, h, z); for (let i = 0; i < 11; i++) { const len = 1.9 + (i % 3) * 0.35, G = new THREE.PlaneGeometry(1, len, 2, 10), q = G.getAttribute("position"), up = 0.5 + 0.5 * ((i * 7) % 5) / 4; for (let k = 0; k < q.count; k++) { const v = q.getY(k) / len + 0.5, side = q.getX(k) * 2, w = 0.34 * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)) * (k % 6 < 3 ? 1 : 0.72); q.setXYZ(k, side * w, up * v * 0.9 - v * v * 1.75 - Math.abs(side) * 0.12, v * len); } G.computeVertexNormals(); const f = new THREE.Mesh(G, leaf); f.rotation.y = (i / 11) * Math.PI * 2; f.castShadow = true; top.add(f); } sky.add(top); palms.push(top); }
  // the bar on the sand
  const straw = new THREE.MeshStandardMaterial({ color: 0xa9824a, roughness: 1 }), roof = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.25, 4, 1).rotateY(Math.PI / 4), straw); roof.scale.z = 0.7; roof.position.set(2.9, 3.25, -8.6); roof.castShadow = true; sky.add(roof); const sign = flat(paint(2.8, 0.42, 120, (x) => { x.fillStyle = "#173a8c"; x.fillRect(0, 0, 2.8, 0.42); words(x, "KNOWITBALL", 1.4, 0.22, 0.3, "#dff24a", "#000", 0, 0); }), 2.8, 0.42); sign.position.set(2.9, 2.52, -7.25); sky.add(sign);
  const shelf = flat(paint(2.9, 1.3, 90, (x) => { x.fillStyle = "#3a2010"; x.fillRect(0, 0, 2.9, 1.3); pool(x, 1.45, 0.2, 1.6, "255,190,90", 0.9); const r = seeded(5); for (const y of [0.55, 1.12]) { x.fillStyle = "#1d0f07"; x.fillRect(0, y, 2.9, 0.05); for (let i = 0; i < 17; i++) { x.fillStyle = ["#2f8f5b", "#e9c14a", "#c2452e", "#7fc0d8", "#d9ddd0"][Math.floor(r() * 5)]; const h = 0.2 + 0.13 * r(); x.fillRect(0.12 + i * 0.16, y - h, 0.08, h); x.fillRect(0.145 + i * 0.16, y - h - 0.07, 0.03, 0.08); } } }), 2.9, 1.3); shelf.position.set(2.9, 1.65, -9.05); sky.add(shelf);
  box(sky, 3, 1, 0.5, 2.9, 0.5, -7.7, 0x7c5230, 0.85); box(sky, 3.2, 0.07, 0.66, 2.9, 1.03, -7.7, 0xb07c48, 0.5); for (const x of [1.45, 4.35]) for (const z of [-7.55, -9.1]) rod(sky, 0.055, [x, 0, z], [x, 2.75, z], 0x6a472a); for (let i = 1; i < 7; i++) box(sky, 0.03, 0.96, 0.02, 1.4 + i * 0.43, 0.5, -7.44, 0x4d3019);
  for (const x of [1.9, 2.9, 3.9]) { glow(x, 2.2, -7.5, 1.5, 0.8, 0xffb75e); glow(x, 2.2, -7.5, 0.35, 1, 0xfff0d0); }
  // lamps on a string, from the palm to the bar and off to the side
  const lamps = (a: number[], b: number[], n: number, sag: number) => { for (let i = 0; i <= n; i++) { const k = i / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k); glow(x, y, a[2] + (b[2] - a[2]) * k, 0.75, 0.75, 0xffc26a); glow(x, y, a[2] + (b[2] - a[2]) * k, 0.18, 1, 0xfff2d6); } }; lamps([-4.6, 4.6, -7.8], [1.5, 2.95, -7.6], 11, 0.5); lamps([4.3, 2.95, -7.6], [10, 4.2, -7.6], 9, 0.4);
  // a parasol and somewhere to lie down
  rod(sky, 0.03, [-2.9, 0, -8.4], [-2.7, 2.3, -8.4], 0xe8e2d6); const cv = new THREE.Mesh(new THREE.ConeGeometry(1.25, 0.5, 8, 1, true), new THREE.MeshStandardMaterial({ map: paint(8, 1, 32, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? "#f2efe6" : "#d2372f"; x.fillRect(i, 0, 1, 1); } }), roughness: 0.8, side: THREE.DoubleSide })); cv.position.set(-2.68, 2.25, -8.4); cv.rotation.z = -0.08; cv.castShadow = true; sky.add(cv); box(sky, 0.6, 0.05, 1.5, -3.5, 0.3, -8, 0xe9e4d8, 0.8, 0.2); for (const [x, z] of [[-3.65, -7.4], [-3.15, -7.5], [-3.85, -8.5], [-3.35, -8.6]]) rod(sky, 0.025, [x, 0, z], [x, 0.3, z], 0xcfc8b8); const back = box(sky, 0.6, 0.05, 0.8, -3.63, 0.56, -8.95, 0xe9e4d8, 0.8, 0.2); back.rotation.x = 0.75;
  return { mates: [[1.2, -6.9, -0.2], [4.9, -7, -0.5]], tick: (t) => { u.t.value = t; palms.forEach((p, i) => { p.rotation.z = 0.03 * Math.sin(t * 0.9 + i * 2); p.rotation.y = 0.04 * Math.sin(t * 0.6 + i); }); } };
}
