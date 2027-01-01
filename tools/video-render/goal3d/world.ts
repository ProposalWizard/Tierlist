// The ground: our own night bowl (three tiers, two blue bands, a glowing white roof), crowd, grass blades, goal and net. Metres; goal line z=0, pitch towards +z.
import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
export const rng = (s: number) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const A = 43, B = 62, R = 27, CZ = 52.5;                     // bowl: half width, half length, corner radius, centre
const ST = [2 * (B - R), 2 * (A - R)], ARC = (Math.PI / 2) * R, PER = 2 * (ST[0] + ST[1]) + 4 * ARC;
/** point on the bowl's front edge at distance s round it, pushed out d: [x, z, nx, nz] */
export function rim(s: number, d: number) {
  s = ((s % PER) + PER) % PER; let a = 0, x = A - R, z = -(B - R);
  for (let i = 0; i < 4; i++) { const L = ST[i % 2], nx = Math.cos(a), nz = Math.sin(a), tx = -nz, tz = nx;
    if (s < L) return [x + nx * (R + d) + tx * s, CZ + z + nz * (R + d) + tz * s, nx, nz]; s -= L; x += tx * L; z += tz * L;
    if (s < ARC) { const b = a + s / R; return [x + Math.cos(b) * (R + d), CZ + z + Math.sin(b) * (R + d), Math.cos(b), Math.sin(b)]; } s -= ARC; a += Math.PI / 2; }
  return [0, 0, 1, 0]; }
/** sweep a profile [[d,y],...] round the bowl; uv = (metres round, along the profile 0..1) */
function sweep(prof: number[][], n = 220) { const P: number[] = [], U: number[] = [], I: number[] = []; const m = prof.length;
  for (let i = 0; i <= n; i++) for (let j = 0; j < m; j++) { const s = (i / n) * PER, q = rim(Math.min(s, PER - 1e-3), prof[j][0]); P.push(q[0], prof[j][1], q[1]); U.push(s, j / (m - 1)); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; I.push(a, a + 1, a + m, a + 1, a + m + 1, a + m); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
export const LINES = /* glsl */ `
float seg(float v,float a,float w){return 1.-smoothstep(w,w+max(fwidth(v),.004),abs(v-a));}
float pitchLine(vec2 p){ float w=.06,l=0.; vec2 q=vec2(abs(p.x),p.y>52.5?105.-p.y:p.y); float inx=step(q.x,34.06),inz=step(-.06,q.y);
 l=max(l,seg(q.y,0.,w)*inx); l=max(l,seg(q.x,34.,w)*inz); l=max(l,seg(q.y,52.5,w)*inx);
 l=max(l,seg(q.y,16.5,w)*step(q.x,20.22)); l=max(l,seg(q.x,20.16,w)*step(q.y,16.5)*inz);
 l=max(l,seg(q.y,5.5,w)*step(q.x,9.22)); l=max(l,seg(q.x,9.16,w)*step(q.y,5.5)*inz);
 float r=length(q-vec2(0.,11.)); l=max(l,seg(r,9.15,w)*step(16.5,q.y)); l=max(l,1.-smoothstep(.11,.13,r));
 l=max(l,seg(length(p-vec2(0.,52.5)),9.15,w)); return l; }
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const CROWD_N = 40;
export function buildWorld(scene: T.Scene, brand: HTMLImageElement, tint: any = {}) {
  const U = { t: { value: 0 }, focus: { value: new T.Vector2(0, 25) } };
  scene.background = new T.Color(0x020612);
  // ground
  const gm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  gm.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vP;" + LINES).replace("#include <color_fragment>", `
 float d=length(vViewPosition),near=1.-smoothstep(9.,40.,d); vec2 st=vP; vec2 v=normalize(vP-cameraPosition.xz); vec2 a=vec2(dot(st,vec2(v.y,-v.x)),dot(st,v));
 float n=vn(a*vec2(95.,26.))*.55+vn(a*vec2(190.,60.)+7.)*.45, m=vn(vP*.9)*.6+vn(vP*3.1)*.4;
 vec3 c=mix(vec3(.015,.036,.0006),vec3(.060,.108,.0016),mix(.5,n,near)); c*=.82+.36*m; c*=mix(1.,.9+.2*step(.5,fract(vP.y/11.)),.55);
 c=mix(c,vec3(.72,.78,.70)*(.8+.2*n),pitchLine(vP)*.92); diffuseColor.rgb=c;`).replace("#include <lights_fragment_end>","#include <lights_fragment_end>\nreflectedLight.directSpecular*=.12;reflectedLight.indirectSpecular*=.0;"); };
  const ground = new T.Mesh(new T.PlaneGeometry(260, 300).rotateX(-Math.PI / 2), gm); ground.position.set(0, 0, CZ); ground.receiveShadow = true; scene.add(ground);
  // blades: a patch that follows the camera's focus, wrapped so no blade ever moves
  const SP = 15, NB = 190000, r0 = rng(5), bg = new T.InstancedBufferGeometry(), off = new Float32Array(NB * 4);
  bg.setAttribute("position", new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 0, 1, 0], 3)); bg.setAttribute("normal", new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  for (let i = 0; i < NB; i++) off.set([r0() * SP, r0() * SP, r0(), r0()], i * 4);
  bg.setAttribute("off", new T.InstancedBufferAttribute(off, 4)); bg.instanceCount = NB;
  const bm = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, side: T.DoubleSide });
  bm.onBeforeCompile = (s) => { s.uniforms.focus = U.focus; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 off;uniform vec2 focus;varying vec3 vB;varying vec2 vR;")
    .replace("#include <begin_vertex>", `vec2 c=focus+mod(off.xy-focus,${SP}.)-${(SP / 2).toFixed(2)}; float e=length(c-focus)/${(SP / 2).toFixed(2)}; float fall=1.-smoothstep(.55,1.,e); float h=(.020+.026*off.z)*fall;
 float dc=length(vec3(c.x,0.,c.y)-cameraPosition); vec2 v=normalize(c-cameraPosition.xz),sd=vec2(-v.y,v.x); float an=off.w*6.283;
 float w=max(.0016,dc*.00055)*step(.02,fall); vec3 transformed=vec3(c.x+sd.x*position.x*w+cos(an)*.014*position.y,position.y*h,c.y+sd.y*position.x*w+sin(an)*.014*position.y); vB=vec3(position.y,off.z,off.w); vR=c;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vB;varying vec2 vR;" + LINES).replace("#include <color_fragment>", `vec3 c=mix(vec3(.012,.036,.0008),mix(vec3(.066,.140,.002),vec3(.155,.235,.008),vB.y*vB.y),vB.x); c*=.82+.36*(vn(vR*.9)*.6+vn(vR*3.1)*.4); diffuseColor.rgb=mix(c,vec3(.72,.78,.70),pitchLine(vR)*.9);`).replace("#include <lights_fragment_end>","#include <lights_fragment_end>\nreflectedLight.directSpecular*=.12;reflectedLight.indirectSpecular*=.0;"); };
  const blades = new T.Mesh(bg, bm); blades.frustumCulled = false; blades.receiveShadow = true; scene.add(blades);
  // stands
  const conc = new T.MeshStandardMaterial({ color: 0x15171f, roughness: 1, side: T.DoubleSide }), band = new T.MeshStandardMaterial({ color: tint.band ?? 0x5a68b8, roughness: 0.9, emissive: tint.glow ?? 0x424e90, emissiveIntensity: 0.42, side: T.DoubleSide }), wall = new T.MeshStandardMaterial({ color: tint.wall ?? 0x121838, roughness: 0.9, side: T.DoubleSide });
  const tiers = [{ d: 0.6, y: 1.1, n: 34, dd: 0.573, dy: 0.294 }, { d: 18.4, y: 14.6, n: 7, dd: 0.57, dy: 0.3 }, { d: 20.6, y: 20.2, n: 26, dd: 0.585, dy: 0.41 }];
  for (const q of tiers) scene.add(new T.Mesh(sweep([[q.d - 0.4, q.y - 0.5], [q.d + q.n * q.dd, q.y + q.n * q.dy - 0.5]]), conc));
  scene.add(new T.Mesh(sweep([[0, 0], [0, 1.1]]), wall), new T.Mesh(sweep([[18, 11.6], [17.7, 14.1]]), band), new T.Mesh(sweep([[20.2, 16.9], [20, 19.7]]), band), new T.Mesh(sweep([[35.5, 29], [36, 40]]), conc));
  // roof: dark ribs and white lattice at the back, a glowing skin towards the pitch
  const rm = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 u;
 float ln(float v,float p,float w){float f=abs(fract(v/p+.5)-.5)*p,a=fwidth(v);return (1.-smoothstep(w,w+a*1.2,f))*min(1.,w*2./max(a,1e-4)+.25);}
 void main(){float k=u.y; float glow=smoothstep(.34,.80,k); float pool=.72+.28*pow(.5+.5*cos(u.x*6.283/7.),2.); vec3 c=mix(vec3(.012,.013,.016),vec3(.05,.055,.06),k)+vec3(.95,1.,1.08)*1.5*pow(glow,1.5)*pool;
 float l=max(ln(u.x+k*9.,7.,.05),ln(u.x-k*9.,7.,.05)*.6); l=max(l,ln(k*7.,1.,.008)); c=mix(c,mix(vec3(.30,.32,.34),vec3(1.25),glow),l*.75); c+=step(.985,k)*.9; gl_FragColor=vec4(c,1.);}` });
  const prof: number[][] = []; for (let i = 0; i <= 14; i++) { const k = i / 14; prof.push([36 - k * 33, 40 + 2.2 * Math.sin(k * Math.PI * 0.9) - k * 3.4]); } scene.add(new T.Mesh(sweep(prof), rm));
  // crowd: real little people, in chunks so only what the camera sees is drawn
  const head = new T.IcosahedronGeometry(0.125, 1).scale(0.85, 1.1, 0.95).translate(0, 0.86, 0), tor = new T.CylinderGeometry(0.16, 0.25, 0.62, 7, 1).scale(1, 1, 0.62).translate(0, 0.42, 0), sh = new T.SphereGeometry(0.2, 7, 4, 0, 6.3, 0, 1.6).scale(1.15, 0.5, 0.7).translate(0, 0.7, 0);
  const part = (g: T.BufferGeometry, v: number) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute("uv"); n.setAttribute("part", new T.Float32BufferAttribute(new Float32Array(n.attributes.position.count).fill(v), 1)); return n; };
  const pg = mergeGeometries([part(head, 1), part(tor, 0), part(sh, 0)])!;
  const cm = new T.MeshLambertMaterial({ color: 0xffffff });
  cm.onBeforeCompile = (s) => { s.uniforms.uT = U.t; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float part;attribute vec4 sk;uniform float uT;varying vec4 vS;varying float vPt;varying vec3 vO;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\nvS=sk;vPt=part;vO=position;transformed.y+=.035*max(0.,sin(uT*(3.+sk.w*3.)+sk.w*40.));transformed.x+=.03*sin(uT*1.3+sk.w*60.)*position.y;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vS;varying float vPt;varying vec3 vO;").replace("#include <color_fragment>", "#include <color_fragment>\nif(vPt>.5){ diffuseColor.rgb=vS.rgb; if(vO.y>.90||vO.z<-.03) diffuseColor.rgb=vS.rgb*.16*(.5+vS.w); }"); };
  const cols = [0x1d2436, 0x2a2d36, 0x15171c, 0x2c4aa0, 0x1f3a88, 0xa81f26, 0x7e1a20, 0xa9a9ab, 0xd8d6d0, 0x5c5f66, 0x3b4150, 0x4b3a30, 0x76624c, 0x2d5f8f, 0x8c1f4a], skins = [0xd9a282, 0xc98f6e, 0xe3b294, 0x8a5a3c, 0x5d3a26], r1 = rng(11), M = new T.Matrix4(), C = new T.Color();
  const bins: { m: T.Matrix4; c: T.Color; s: number[] }[][] = Array.from({ length: CROWD_N }, () => []);
  for (const q of tiers) for (let i = 0; i < q.n; i++) { const d = q.d + i * q.dd + 0.2, y = q.y + i * q.dy - 0.35; for (let s = 0; s < PER; s += 0.36 * (1 - 0.15 * (i / q.n))) { if (r1() < 0.035 || (s % 23) < 0.9) continue; const p = rim(s + r1() * 0.12, d + r1() * 0.1), sc = 0.8 + r1() * 0.14;
    M.makeRotationY(Math.atan2(-p[2], -p[3]) + (r1() - 0.5) * 0.9).scale(new T.Vector3(sc, sc * (0.92 + r1() * 0.25), sc)); M.setPosition(p[0], y, p[1]); C.set(cols[(r1() * cols.length) | 0]).lerp(new T.Color(0x565456), 0.56).multiplyScalar(0.6 + r1() * 0.55); const k = new T.Color(skins[(r1() * skins.length * 0.999) | 0]); k.multiplyScalar(0.62);bins[Math.min(CROWD_N - 1, ((s / PER) * CROWD_N) | 0)].push({ m: M.clone(), c: C.clone(), s: [k.r, k.g, k.b, r1()] }); } }
  for (const b of bins) { const g = pg.clone(), im = new T.InstancedMesh(g, cm, b.length), sk = new Float32Array(b.length * 4); b.forEach((x, i) => { im.setMatrixAt(i, x.m); im.setColorAt(i, x.c); sk.set(x.s, i * 4); }); g.setAttribute("sk", new T.InstancedBufferAttribute(sk, 4)); im.computeBoundingSphere(); scene.add(im); }
  // boards
  const bc = document.createElement("canvas"); bc.width = 2048; bc.height = 64; const x = bc.getContext("2d")!; x.fillStyle = tint.board ?? "#171a44"; x.fillRect(0, 0, 2048, 64);
  for (let i = 0; i < 4; i++) { const X = i * 512; const gr = x.createLinearGradient(X, 0, X + 300, 0); gr.addColorStop(0, tint.flash ?? "#7a22b8"); gr.addColorStop(1, (tint.flash ?? "#7a22b8") + "00"); x.fillStyle = gr; x.beginPath(); x.moveTo(X, 64); x.lineTo(X + 70, 0); x.lineTo(X + 300, 0); x.lineTo(X + 230, 64); x.fill(); x.drawImage(brand, X + 318, 14, (36 * brand.width) / brand.height, 36); }
  const bt = new T.CanvasTexture(bc); bt.colorSpace = T.SRGBColorSpace; bt.wrapS = T.RepeatWrapping; bt.anisotropy = 8; bt.generateMipmaps = true;
  const bgeo = sweep([[-2.2, 0], [-2.3, 0.95]], 260), uv = bgeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) / 30);
  scene.add(new T.Mesh(bgeo, new T.MeshBasicMaterial({ map: bt, side: T.DoubleSide, color: 0x9a9aa8 })));
  // goals
  const white = new T.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.35, emissive: 0x555555 }), hit = { p: { value: new T.Vector3(0, -9, 0) }, a: { value: 0 } };
  const tube = (a: number[], b: number[], r = 0.06) => { const A = new T.Vector3(...a), B2 = new T.Vector3(...b), m = new T.Mesh(new T.CylinderGeometry(r, r, A.distanceTo(B2), 14), white); m.position.copy(A).add(B2).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B2.sub(A).normalize()); m.castShadow = true; return m; };
  const nm = new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: { hp: hit.p, ha: hit.a }, vertexShader: `uniform vec3 hp;uniform float ha;varying vec2 u;varying float dz;void main(){u=uv;vec3 p=position;vec4 w=modelMatrix*vec4(p,1.);float k=exp(-pow(distance(w.xyz,hp)/.75,2.))*ha;w.xyz+=vec3(-.25,.05,-.6)*k;vec4 m=viewMatrix*w;dz=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec2 u;varying float dz;float l(float v){float f=abs(fract(v/.12)-.5)*.12,a=fwidth(v);return (1.-smoothstep(.0035,.0035+a,.06-f))*min(1.,.009/a+.12);}void main(){float k=max(l(u.x),l(u.y));gl_FragColor=vec4(vec3(.86,.9,.95),k*.85);}` });
  for (const e of [0, 1]) { const g = new T.Group(), w = 3.72, h = 2.5, d = 2.1; g.add(tube([-w, 0, 0], [-w, h, 0]), tube([w, 0, 0], [w, h, 0]), tube([-w - 0.06, h, 0], [w + 0.06, h, 0]), tube([-w, 0.03, -d], [w, 0.03, -d], 0.03), tube([-w, 0.03, 0], [-w, 0.03, -d], 0.03), tube([w, 0.03, 0], [w, 0.03, -d], 0.03));
    const pl = (W: number, H2: number, f: (m: T.BufferGeometry) => void) => { const q = new T.PlaneGeometry(W, H2, 48, 24), v = q.attributes.uv; for (let i = 0; i < v.count; i++) v.setXY(i, v.getX(i) * W, v.getY(i) * H2); f(q); const m = new T.Mesh(q, nm); m.frustumCulled = false; g.add(m); };
    pl(w * 2, h, (q) => q.translate(0, h / 2, -d)); pl(w * 2, d, (q) => q.rotateX(-Math.PI / 2).translate(0, h, -d / 2)); pl(d, h, (q) => q.rotateY(Math.PI / 2).translate(w, h / 2, -d / 2)); pl(d, h, (q) => q.rotateY(Math.PI / 2).translate(-w, h / 2, -d / 2));
    if (e) { g.rotation.y = Math.PI; g.position.z = 105; } scene.add(g); }
  return { U, hit };
}
