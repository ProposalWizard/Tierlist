/**
 * INSIDE OUT: finds solid pieces built the wrong way round (you see the inside of every lock of hair, so it looks shredded).
 *   node scripts/lookcheck/insideout.mjs <outDir> people [words…]
 * A closed piece whose volume comes out negative is inside out. Pictures: <file>-0.png as it is, <file>-1.png turned the right way.
 * Found 30 Dec 2026: the locs, curls and swept-back hair of toon-p12, p14 and p15. Changes no file.
 */
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const root = path.resolve(import.meta.dirname, "../.."), { chromium } = createRequire(root + "/")("playwright");
const [out, ...words] = process.argv.slice(2); if (!out) throw new Error("where to?");
fs.mkdirSync(out, { recursive: true });
const people = words[0] === "people"; if (people) words.shift(); // "people": the bodies and heads instead of the things
const NOT = people ? /anims|human3d|ovation|greetings/ : /anims|people3d|kids3d|women|onebody|human3d|ovation|character/;
const files = fs.readdirSync(root + "/public/star", { recursive: true }).map((f) => `public/star/${f}`.replaceAll("\\", "/")).filter((f) => f.endsWith(".glb") && !f.endsWith(".ktx2.glb") && !NOT.test(f) && (!people || /people3d|kids3d|women|character/.test(f)) && (!words.length || words.some((w) => f.includes(w)))).sort();
const TYPE = { ".js": "text/javascript", ".mjs": "text/javascript", ".html": "text/html", ".wasm": "application/wasm" };
const page0 = `<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><body style="margin:0"><script type="module">
import * as T from "three"; import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js"; import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js"; import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
const S = 420, r = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); r.setSize(S * 4, S * 2); document.body.append(r.domElement); r.autoClear = false;
const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); L.setDRACOLoader(new DRACOLoader().setDecoderPath("/node_modules/three/examples/jsm/libs/draco/gltf/"));
const inside = (m) => new T.ShaderMaterial({ side: T.DoubleSide, transparent: false, uniforms: { two: { value: m.side === T.DoubleSide || m.transparent ? 1 : 0 } }, vertexShader: "#include <common>\\n#include <skinning_pars_vertex>\\nvoid main(){\\n#include <skinbase_vertex>\\n#include <begin_vertex>\\n#include <skinning_vertex>\\n#include <project_vertex>\\n}", fragmentShader: "uniform float two; void main(){ gl_FragColor = (gl_FrontFacing || two > .5) ? vec4(.3,.3,.3,1.) : vec4(1.,0.,0.,1.); }" });
let list = [];
window.load = async (url) => { const g = await L.loadAsync(url); g.scene.updateMatrixWorld(true); let top = g.scene; while (top.children.length === 1 && !top.isMesh) top = top.children[0];
  const kids = top.children.filter((c) => { let n = 0; c.traverse((o) => { n += o.isMesh ? 1 : 0; }); return n; });
  // a box of separate things (furniture, props) is judged one by one; a car's wheels are not
  const split = /furniture|props|kit|pack|set\\b/.test(url) && kids.length > 3; list = split ? kids.map((o) => [o.name || "?", o]) : [["", g.scene]];
  window.scene = new T.Scene(); scene.add(g.scene, new T.HemisphereLight(0xffffff, 0x8899aa, 2.4)); const d = new T.DirectionalLight(0xffffff, 2); d.position.set(3, 6, 5); scene.add(d); return list.map((l) => l[0]); };
window.draw = (i) => { const o = list[i][1]; const keep = new Set(); o.traverse((x) => keep.add(x)); for (let p = o.parent; p; p = p.parent) keep.add(p);
  const meshes = []; scene.traverse((x) => { if (x.isMesh) { x.visible = keep.has(x); if (x.visible) meshes.push(x); } });
  const box = new T.Box3(); let tris = 0; for (const m of meshes) { box.expandByObject(m, true); tris += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; }
  const c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3()), R = s.length() / 2, cam = new T.PerspectiveCamera(24, 1, R / 50, R * 30);
  r.setClearColor(0xff00ff); r.setScissorTest(false); r.clear(); r.setScissorTest(true); const mats = meshes.map((m) => m.material);
  for (const pass of [0, 1]) { if (pass) meshes.forEach((m) => { m.material = Array.isArray(m.material) ? m.material.map(inside) : inside(m.material); });
    [0, 45, 90, 180].forEach((a, k) => { const t = (a * Math.PI) / 180, D = R * 5; cam.position.set(c.x + Math.sin(t) * D, c.y + D * 0.22, c.z + Math.cos(t) * D); cam.lookAt(c); r.setViewport(k * S, pass ? 0 : S, S, S); r.setScissor(k * S, pass ? 0 : S, S, S); r.render(scene, cam); }); }
  meshes.forEach((m, k) => { m.material = mats[k]; }); return { tris: Math.round(tris), size: [s.x, s.y, s.z].map((v) => +v.toFixed(3)) }; };
window.turn = (fix) => { let bad = 0, all = 0; scene.traverse((m) => { if (!m.isMesh) return; const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, I = g.index; if (!I) return;
 const key = new Map(), id = new Int32Array(P.count), up = []; const f = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
 for (let v = 0; v < P.count; v++) { const k = [P.getX(v), P.getY(v), P.getZ(v)].map((x) => x.toFixed(5)).join(); if (!key.has(k)) { key.set(k, up.length); up.push(up.length); } id[v] = key.get(k); }
 for (let t = 0; t < I.count; t += 3) { const a = f(id[I.getX(t)]); up[f(id[I.getX(t + 1)])] = a; up[f(id[I.getX(t + 2)])] = a; }
 const vol = new Map(), n = new Map(), mid = new Map(), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
 for (let v = 0; v < P.count; v++) { const r0 = f(id[v]); const c = mid.get(r0) ?? [0, 0, 0, 0]; c[0] += P.getX(v); c[1] += P.getY(v); c[2] += P.getZ(v); c[3]++; mid.set(r0, c); }
 for (let t = 0; t < I.count; t += 3) { const r0 = f(id[I.getX(t)]), c = mid.get(r0), o = new T.Vector3(c[0] / c[3], c[1] / c[3], c[2] / c[3]); A.fromBufferAttribute(P, I.getX(t)).sub(o); B.fromBufferAttribute(P, I.getX(t + 1)).sub(o); C.fromBufferAttribute(P, I.getX(t + 2)).sub(o); vol.set(r0, (vol.get(r0) ?? 0) + A.dot(B.cross(C))); n.set(r0, (n.get(r0) ?? 0) + 1); }
 for (let t = 0; t < I.count; t += 3) { const r0 = f(id[I.getX(t)]); all++; if (vol.get(r0) < 0 && n.get(r0) >= 12) { bad++; if (fix) { const b = I.getX(t + 1); I.setX(t + 1, I.getX(t + 2)); I.setX(t + 2, b); } } }
 if (fix) { I.needsUpdate = true; const done = new Set(); for (let v = 0; v < P.count; v++) { const r0 = f(id[v]); if (vol.get(r0) < 0 && n.get(r0) >= 12 && N && !done.has(v)) N.setXYZ(v, -N.getX(v), -N.getY(v), -N.getZ(v)); } if (N) N.needsUpdate = true; } }); return [bad, all]; };
window.head = () => { let h; scene.traverse((o) => { if (/^Head$|head$/i.test(o.name) && !h) h = o; }); const c = new T.Vector3(); h.getWorldPosition(c); let top = new T.Box3().setFromObject(scene, true).max.y; const s = (top - c.y); c.y += s * .45; const cam = new T.PerspectiveCamera(24, 1, s / 10, s * 100); r.setScissorTest(false); r.setClearColor(0xff00ff); r.clear(); r.setScissorTest(true); [0, 45, 90, 180].forEach((a, k) => { const t = a * Math.PI / 180, D = s * 4.4; cam.position.set(c.x + Math.sin(t) * D, c.y + D * .12, c.z + Math.cos(t) * D); cam.lookAt(c); r.setViewport(k * S, S, S, S); r.setScissor(k * S, S, S, S); r.render(scene, cam); }); };
window.ok = 1;</script>`;
const srv = http.createServer((q, a) => { const u = decodeURIComponent(q.url.split("?")[0]); if (u === "/") { a.setHeader("content-type", "text/html"); return a.end(page0); } const f = path.join(root, u); if (!f.startsWith(root) || !fs.existsSync(f)) { a.statusCode = 404; return a.end(); } a.setHeader("content-type", TYPE[path.extname(f)] ?? "application/octet-stream"); fs.createReadStream(f).pipe(a); }).listen(0);
await new Promise((ok) => srv.once("listening", ok));
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage({ viewport: { width: 1680, height: 840 } }); p.on("pageerror", (e) => console.log("page:", e.message.slice(0, 200)));
await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction("window.ok"); const done = [];
for (const f of files.filter((f) => !/hair-/.test(f))) { try { await p.evaluate((u) => load(u), "/" + f); const [bad, all] = await p.evaluate(() => turn(false)); if (bad / all > 0.01) { console.log(f.split("/").pop(), bad, "of", all, "backwards"); const id = f.split("/").pop().replace(".glb", ""); for (const k of [0, 1]) { if (k) await p.evaluate(() => turn(true)); await p.evaluate(() => head()); await p.locator("canvas").screenshot({ path: `${out}/${id}-${k}.png`, clip: undefined }); } } } catch (e) { console.log(f, e.message.slice(0, 120)); } }
fs.writeFileSync(out + "/list.json", JSON.stringify(done)); console.log(done.length, "things from", files.length, "files"); await b.close(); srv.close();
