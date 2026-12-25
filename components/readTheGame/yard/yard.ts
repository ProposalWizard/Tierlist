/**
 * THE YARD: the 3D place where Read the Game's ball, trick and skill rounds happen.
 * A floodlit pitch, a street cage, a beach or a sports hall; a ball; our own footballers;
 * and the few marks a question needs. It draws what the rounds tell it and decides nothing.
 */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { asset } from "@/lib/gameAsset";
import type { Ground } from "@/lib/readTheGame/yard/ball";
import { partsOf, placeOf, type Paint, type Prop } from "@/lib/readTheGame/yard/props";
import type { V3 } from "@/lib/toss/vec";
import { beach, type Dress, hall, paint, street, words } from "./places";
import { type Body, type Kit, type Moves, Person, unpackBody } from "./person";

export type Place = "stadium" | "street" | "beach" | "hall";
export interface Cam { at: [number, number, number]; look: [number, number, number]; fov: number }
const LIME = 0xe6ff4d, GROUND: Record<Ground, number> = { grass: 0, wet: 1, concrete: 2, sand: 3, wood: 4, mud: 5, mat: 2 };
const PAINT: Record<Exclude<Paint, "net" | "crowd">, [number, number, number]> = { white: [0xeef2f6, 0.35, 0.1], steel: [0xaab4c0, 0.4, 0.7], lime: [0xc9e52a, 0.45, 0], blue: [0x1f56c8, 0.42, 0.05], red: [0xc9202c, 0.42, 0], black: [0x14171d, 0.6, 0.1], tyre: [0x15161a, 0.85, 0], glass: [0x121a26, 0.08, 0.6], wood: [0x9a6a3c, 0.7, 0], orange: [0xff6a1a, 0.4, 0.2], skip: [0xe2a416, 0.55, 0.25], brick: [0x8a4634, 0.9, 0], concrete: [0x9aa0a8, 0.9, 0], grey: [0x5c6672, 0.5, 0.5], lamp: [0xfff3cf, 0.3, 0] };

const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float ln(float d,float w){float a=max(fwidth(d),.001);return clamp((w-abs(d))/a+.5,0.,1.)*min(1.,2.4*w/a);}`;
const GROUND_FRAG = `
  vec2 g=vWorld.xz;float n1=ns(g*3.1),n2=ns(g*.6+7.),n3=ns(g*23.),px=length(fwidth(g)),fine=clamp(1.4-px*16.,0.,1.);vec3 c;float wetness=0.;
  if(uGround<.5||(uGround>.5&&uGround<1.5)||uGround>4.5){
    float s=smoothstep(-.02,.02,abs(fract(g.y/11.)-.5)-.25);float blade=ns(g*vec2(70.,34.))*fine;
    c=mix(vec3(.010,.066,.020),vec3(.020,.120,.030),s*.75+n1*.25);c*=.74+.34*n2+.30*(n3-.5)*fine+.62*(blade-.42)*fine;
    if(uGround>4.5){float m=smoothstep(.30,.62,ns(g*.9+3.)+.25*n1);c=mix(c,vec3(.085,.052,.030)*(.7+.6*n1),m);wetness=.35*m;}
    if(uGround>.5&&uGround<1.5)wetness=.55*smoothstep(.45,.75,ns(g*.8))+.18;
    if(uLines>.5){float L=0.,a=abs(g.x);L=max(L,ln(g.y,.06)*step(a,34.));L=max(L,ln(a-20.16,.06)*step(0.,g.y)*step(g.y,16.5));L=max(L,ln(g.y-16.5,.06)*step(a,20.2));L=max(L,ln(a-9.16,.06)*step(0.,g.y)*step(g.y,5.5));L=max(L,ln(g.y-5.5,.06)*step(a,9.2));L=max(L,ln(a-34.,.06)*step(0.,g.y));vec2 q=g-vec2(0.,11.);float r=length(q);L=max(L,ln(r-9.15,.06)*step(16.5,g.y));L=max(L,1.-smoothstep(.10,.13,r));L=max(L,ln(g.y-52.5,.06));c=mix(c,vec3(.72,.78,.76)*(.8+.3*n3),L*.9);}
  }else if(uGround<2.5){c=vec3(.115,.122,.135)*(.72+.35*n2+.35*(n3-.5)*fine+.2*n1);wetness=.42*smoothstep(.52,.70,ns(g*.42+2.));
    if(uLines>.5){float a=abs(g.x),L=ln(a-6.,.05)+ln(g.y-1.,.05)*step(a,6.)+ln(length(g-vec2(0.,1.))-3.2,.05)*step(1.,g.y);c=mix(c,vec3(.62,.72,.20),clamp(L,0.,1.)*(.55+.4*n1));}
  }else if(uGround<3.5){float rip=sin(g.y*7.+ns(g*1.3)*5.)*.5+.5;c=vec3(.56,.40,.235)*(.66+.22*n2+.14*rip*fine+.34*(n3-.5)*fine+.12*n1);}
  else{float bd=fract(g.x/.11),id=floor(g.x/.11);c=mix(vec3(.40,.215,.095),vec3(.52,.300,.140),h21(vec2(id,floor((g.y+h21(vec2(id,3.))*2.)/1.7))))*(.86+.2*ns(vec2(g.x*30.,g.y*2.)));c*=1.-.35*ln(bd-.0,.035)*fine;wetness=.4;
    if(uLines>.5){float a=abs(g.x),L=ln(a-4.,.05)+ln(length(g-vec2(0.,2.))-3.,.05);c=mix(c,vec3(.75,.8,.9),clamp(L,0.,1.)*.9);}}
  diffuseColor.rgb=c*mix(1.,.42,smoothstep(9.,46.,length(g-uPool)));gWet=wetness;`;

/** Black and white, so you can see it spin. */
function ballMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0 });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vB;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvB=normalize(position);"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vB;").replace("#include <map_fragment>", `vec3 s=abs(normalize(vB));float t=.8506508,v=.5257311;float mx=max(max(dot(s,vec3(0.,v,t)),dot(s,vec3(v,t,0.))),dot(s,vec3(t,0.,v)));float w=fwidth(mx)+.004;float dk=smoothstep(.938-w,.938+w,mx);diffuseColor.rgb=mix(vec3(.93),vec3(.022,.026,.038),dk);`); };
  return m;
}
const glowPic = () => { const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "#fff"); g.addColorStop(0.12, "#ffffffd0"); g.addColorStop(0.35, "#ffffff40"); g.addColorStop(1, "#ffffff00"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); };

export class Ball {
  readonly mesh: THREE.Mesh; private last = new THREE.Vector3(); private q = new THREE.Quaternion(); private ax = new THREE.Vector3();
  constructor(m: THREE.Material, g: THREE.BufferGeometry) { this.mesh = new THREE.Mesh(g, m); this.mesh.castShadow = true; }
  /** Moves it there; it turns by its own spin (radians a second) over dt. */
  to(p: V3, spin?: V3, dt = 0) { this.mesh.position.set(p.x, p.y, p.z); if (spin && dt) { this.ax.set(spin.x, spin.y, spin.z); const w = this.ax.length(); if (w > 0.01) this.mesh.quaternion.premultiply(this.q.setFromAxisAngle(this.ax.divideScalar(w), w * dt)); } else if (dt) { const d = this.ax.copy(this.mesh.position).sub(this.last), l = d.length(); if (l > 1e-4 && l < 1.5) { d.set(d.z, 0, -d.x); const a = d.length() / 0.11; if (a > 0) this.mesh.quaternion.premultiply(this.q.setFromAxisAngle(d.normalize(), a)); } } this.last.copy(this.mesh.position); }
  get p(): V3 { return this.mesh.position; }
}
/** A ribbon that always faces us: the path a ball took, or will take. */
export class Trail {
  readonly mesh: THREE.Mesh; private pts: THREE.Vector3[] = []; private pos: Float32Array; private al: Float32Array; private u: { c: { value: THREE.Color }; a: { value: number } }; private v = new THREE.Vector3(); private w = new THREE.Vector3(); private d = new THREE.Vector3();
  constructor(color: number, private wide = 0.05, private max = 260) {
    const g = new THREE.BufferGeometry(); this.pos = new Float32Array(max * 6); this.al = new Float32Array(max * 2); g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("al", new THREE.BufferAttribute(this.al, 1)); const I: number[] = []; for (let i = 0; i < max - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(I);
    this.u = { c: { value: new THREE.Color(color) }, a: { value: 1 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, vertexShader: "attribute float al;varying float a;void main(){a=al;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying float a;uniform vec3 c;uniform float a_;void main(){gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}".replace("uniform float a_;", "") })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  set(p: V3[], fade = true, alpha = 0.9) { const step = Math.max(1, Math.ceil(p.length / this.max)); this.pts = []; for (let i = 0; i < p.length; i += step) this.pts.push(new THREE.Vector3(p[i].x, p[i].y, p[i].z)); if (p.length) this.pts.push(new THREE.Vector3(p[p.length - 1].x, p[p.length - 1].y, p[p.length - 1].z)); if (this.pts.length > this.max) this.pts.length = this.max; const n = this.pts.length; for (let i = 0; i < this.max; i++) this.al[i * 2] = this.al[i * 2 + 1] = i < n ? alpha * (fade ? Math.pow((i + 1) / n, 1.4) : 1) : 0; this.mesh.geometry.getAttribute("al").needsUpdate = true; this.mesh.geometry.setDrawRange(0, Math.max(0, (n - 1) * 6)); }
  face(cam: THREE.PerspectiveCamera, tall: number) { const n = this.pts.length; if (n < 2) return; const k = Math.tan((cam.fov * Math.PI) / 360) * 2 / tall; for (let i = 0; i < n; i++) { const a = this.pts[Math.max(0, i - 1)], b = this.pts[Math.min(n - 1, i + 1)], p = this.pts[i]; this.d.copy(b).sub(a); this.v.copy(cam.position).sub(p); const w = Math.max(this.wide, this.v.length() * k * 1.7); this.w.copy(this.d).cross(this.v).normalize().multiplyScalar(w); this.pos.set([p.x + this.w.x, p.y + this.w.y, p.z + this.w.z, p.x - this.w.x, p.y - this.w.y, p.z - this.w.z], i * 6); } this.mesh.geometry.getAttribute("position").needsUpdate = true; }
}

let kit: Promise<{ body: Body; moves: Moves; stand: THREE.Texture; things: THREE.Object3D }> | null = null;
/** The 3D files, once per page. */
export function yardFiles() {
  return (kit ??= (async () => {
    const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder); const get = (p: string) => fetch(asset(p)).then((r) => { if (!r.ok) throw new Error(p); return r; });
    const [g, meta, bin, stand, things] = await Promise.all([loader.loadAsync(asset("/star/onebody/player.glb")), get("/read-the-game/moves.json").then((r) => r.json()), get("/read-the-game/moves.bin").then((r) => r.arrayBuffer()), new THREE.TextureLoader().loadAsync(asset("/read-the-game/img/stand.webp")), loader.loadAsync(asset("/read-the-game/things.glb"))]);
    const body: Body = { scene: g.scene, meta: (g.scene.userData.kit ? g.scene.userData : g.userData) as Body["meta"] }; unpackBody(body); const n = meta.frames * meta.bones.length * 4; stand.colorSpace = THREE.SRGBColorSpace; stand.wrapS = THREE.RepeatWrapping; stand.anisotropy = 4;
    return { body, moves: { ...meta, q: new Int16Array(bin, 0, n), h: new Float32Array(bin.slice(n * 2)) }, stand, things: things.scene };
  })().catch((e) => { kit = null; throw e; }));
}

export class Yard {
  readonly gl: THREE.WebGLRenderer; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(40, 1, 0.1, 260); readonly live = new THREE.Group(); private set = new THREE.Group();
  private w = 1; private h = 1; private files?: Awaited<ReturnType<typeof yardFiles>>; private groundU = { uGround: { value: 0 }, uLines: { value: 1 }, uPool: { value: new THREE.Vector2() } }; private ground!: THREE.Mesh; private key!: THREE.DirectionalLight; private glow = glowPic(); private placeNow = ""; private sky = new THREE.Group(); private ballM = ballMaterial(); private ballG = new THREE.SphereGeometry(0.11, 28, 20); private trails: Trail[] = []; private nets: THREE.LineSegments[] = []; ready: Promise<void>; time = 0; bulge: { x: number; y: number; t: number } | null = null; shake = 0;
  constructor(private el: HTMLCanvasElement) {
    const gl = (this.gl = new THREE.WebGLRenderer({ canvas: el, antialias: true, powerPreference: "high-performance" })); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.12; this.scene.background = new THREE.Color(0x070c18); this.scene.fog = new THREE.Fog(0x0a1120, 26, 95);
    this.light(); this.floor(); this.scene.add(this.set, this.live, this.sky); this.ready = yardFiles().then((f) => { this.files = f; }); this.resize();
  }
  stop() { this.clear(); this.gl.dispose(); }
  resize() { const r = this.el.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); if (r.width && (r.width !== this.w || r.height !== this.h || this.gl.getPixelRatio() !== d)) { this.w = r.width; this.h = r.height; this.gl.setPixelRatio(d); this.gl.setSize(r.width, r.height, false); this.look(this.now); } return { w: this.w, h: this.h }; }

  private light() {
    // four floodlights: one strong with a real shadow, the rest fill in; a small lit room gives the ball and the van something to shine back
    const k = (this.key = new THREE.DirectionalLight(0xf4f8ff, 3.1)); k.castShadow = true; k.shadow.mapSize.set(2048, 2048); k.shadow.bias = -0.0004; k.shadow.normalBias = 0.02; k.shadow.radius = 5; this.scene.add(k, k.target);
    const f = new THREE.DirectionalLight(0xcfe0ff, 0.95); f.position.set(-14, 16, -10); const g = new THREE.DirectionalLight(0xfff2dc, 0.7); g.position.set(16, 12, 14); this.scene.add(f, g, new THREE.HemisphereLight(0x9fb8e8, 0x18301c, 0.75));
    const room = new THREE.Scene(); room.background = new THREE.Color(0x0b1322); for (const [x, y, z] of [[-9, 9, -9], [9, 9, -9], [-9, 9, 9], [9, 9, 9]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 0.3), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 9.6, 10.5) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); } const fl = new THREE.Mesh(new THREE.CircleGeometry(30, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1b3320 })); fl.position.y = -2; room.add(fl);
    const p = new THREE.PMREMGenerator(this.gl); this.scene.environment = p.fromScene(room, 0.03).texture; this.scene.environmentIntensity = 0.55; p.dispose();
  }
  /** The shadow follows what matters. */
  private aim(x: number, z: number, r: number) { const k = this.key; k.position.set(x + 9, 19, z + 8); k.target.position.set(x, 0, z); const c = k.shadow.camera; if (c.right !== r) { c.left = c.bottom = -r; c.right = c.top = r; c.near = 2; c.far = 50; c.updateProjectionMatrix(); } }
  private floor() {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.93, metalness: 0 }); m.envMapIntensity = 0.5;
    m.onBeforeCompile = (s) => { Object.assign(s.uniforms, this.groundU); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWorld;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWorld=(modelMatrix*vec4(position,1.)).xyz;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWorld;uniform float uGround,uLines;uniform vec2 uPool;float gWet;${NOISE}`).replace("#include <map_fragment>", GROUND_FRAG).replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(roughness,.12,clamp(gWet,0.,1.));"); };
    this.ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240).rotateX(-Math.PI / 2), m); this.ground.receiveShadow = true; this.scene.add(this.ground);
  }
  private lampGlow(x: number, y: number, z: number, s: number, o = 1, c = 0xdfeaff) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: c, blending: THREE.AdditiveBlending, depthWrite: false, opacity: o, fog: false })); m.position.set(x, y, z); m.scale.setScalar(s); this.sky.add(m); return m; }
  private dress: Dress | null = null; private mates: Person[] = [];
  /** What is behind it all. */
  private backdrop(place: Place) {
    if (this.placeNow === place) return; this.placeNow = place; this.sky.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry && !(o as THREE.Sprite).isSprite) m.geometry.dispose(); const q = m.material as THREE.MeshBasicMaterial | undefined; if (q?.map && q.map !== this.glow && q.map !== this.files?.stand) q.map.dispose(); q?.dispose?.(); }); this.sky.clear(); this.dress = null; const kit = { sky: this.sky, noise: NOISE, glow: (x: number, y: number, z: number, s: number, o = 1, c = 0xdfeaff) => this.lampGlow(x, y, z, s, o, c) };
    const fog = this.scene.fog as THREE.Fog, basic = (o: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ fog: false, ...o });
    if (place === "stadium") {
      this.scene.background = new THREE.Color(0x060a14); fog.color.set(0x08101e); fog.near = 34; fog.far = 120;
      // the same stand as the real-match rounds, a little out of focus: behind the goal and down both sides
      const t = this.files!.stand, tier = (w: number, h: number, rep: number, v0: number, v1: number, dim: number) => { const g = new THREE.PlaneGeometry(w, h), uv = g.getAttribute("uv"); for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i) * rep, v0 + uv.getY(i) * (v1 - v0)); return new THREE.Mesh(g, basic({ map: t, color: new THREE.Color(dim, dim, dim * 1.08) })); };
      const side = (x: number, z: number, yaw: number, w: number) => { const g = new THREE.Group(), rep = w / 82, crowd = tier(w, 15, rep, 0.2, 1, 0.62), up = tier(w, 12, rep, 0.22, 1, 0.34), board = tier(w, 1.05, rep, 0.0, 0.072, 1.05), wall = new THREE.Mesh(new THREE.PlaneGeometry(w, 2), basic({ color: 0x0a1a38 })), lip = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.6), basic({ color: 0x0b1428 })); board.position.set(0, 0.52, 0); wall.position.set(0, 1.9, -2.2); crowd.position.set(0, 9.2, -8.4); crowd.rotation.x = -0.62; lip.position.set(0, 15.9, -13.6); up.position.set(0, 21.5, -18); up.rotation.x = -0.62; g.add(wall, crowd, lip, up, board); g.position.set(x, 0, z); g.rotation.y = yaw; this.sky.add(g); };
      side(0, -7.5, 0, 82); side(-40, 26, Math.PI / 2, 120); side(40, 26, -Math.PI / 2, 120); side(0, 78, Math.PI, 90);
      for (const [x, z] of [[-26, -24], [26, -24], [-52, 40], [52, 40]]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.4), basic({ color: new THREE.Color(2.2, 2.35, 2.6) })); s.position.set(x, 30, z); s.lookAt(0, 0, 14); this.sky.add(s); this.lampGlow(x * 0.985, 30, z + 0.6, 26, 0.75); }
    } else if (place === "street") {
      this.scene.background = new THREE.Color(0x080d1a); fog.color.set(0x0c1424); fog.near = 16; fog.far = 60;
      const u = { t: { value: 0 } }, m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: "varying vec2 q;varying vec3 w;void main(){q=uv;w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec2 q;varying vec3 w;${NOISE}
        void main(){vec2 p=vec2(q.x*96.,w.y);float b=floor(p.x/6.),top=7.+9.*h21(vec2(b,1.));vec3 sky=mix(vec3(.030,.045,.09),vec3(.010,.016,.036),clamp(w.y/22.,0.,1.));vec3 br=mix(vec3(.040,.026,.026),vec3(.030,.034,.048),h21(vec2(b,5.)))*(.85+.3*ns(p*vec2(3.,9.)));
        vec2 cell=vec2(mod(p.x,6.)/1.5,p.y/2.3),id=floor(cell)+b*17.,f=fract(cell);float win=step(.24,f.x)*step(f.x,.76)*step(.26,f.y)*step(f.y,.80),on=step(.62,h21(id));vec3 wc=mix(vec3(.030,.040,.060),mix(vec3(1.,.66,.30),vec3(.75,.85,1.),step(.8,h21(id+3.)))*(.35+.5*h21(id+9.)),on);br=mix(br,wc,win*step(1.8,p.y));
        vec3 c=mix(br,sky,smoothstep(top-.06,top,w.y));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` });
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 40, 48, 1, true), m); wall.position.y = 0; wall.position.z = 6; const W = wall.geometry.getAttribute("position"); for (let i = 0; i < W.count; i++) W.setY(i, W.getY(i) + 20); this.sky.add(wall);
      this.dress = street(kit);
    } else if (place === "beach") {
      this.scene.background = new THREE.Color(0x0b1430); fog.color.set(0x1c2546); fog.near = 24; fog.far = 110;
      const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: {}, vertexShader: "varying vec3 w;void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `varying vec3 w;${NOISE}
        void main(){vec3 d=normalize(w);float y=d.y;vec3 c=mix(vec3(.95,.36,.16),vec3(.30,.13,.28),smoothstep(0.,.13,y));c=mix(c,vec3(.022,.034,.105),smoothstep(.08,.42,y));c+=vec3(.9,.4,.15)*exp(-pow(length(vec2(atan(d.x,-d.z)-.35,y*1.6)),2.)*7.)*.7;c+=vec3(.8,.85,1.)*step(.9975,h21(floor(d.xz/max(.2,y+.4)*90.)))*smoothstep(.22,.5,y)*.7;
        if(y<0.004){float s=ns(vec2(d.x*30.,y*900.));c=mix(vec3(.05,.07,.16),vec3(.95,.45,.22),.25+.45*s*exp(-abs(atan(d.x,-d.z)-.35)*2.4));}
        gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` }); const s = new THREE.Mesh(new THREE.SphereGeometry(120, 40, 24), m); s.position.y = 1.4; this.sky.add(s);
      this.dress = beach(kit);
    } else {
      this.scene.background = new THREE.Color(0x0c1424); fog.color.set(0x111b2e); fog.near = 20; fog.far = 70;
      this.dress = hall(kit);
    }
  }
  /** Empties the yard and builds the next one. */
  begin(place: Place, ground: Ground, props: Prop[], cam: Cam, lines = true, focus: [number, number, number] = [0, 6, 14]) {
    this.clear(); this.backdrop(place); this.groundU.uGround.value = GROUND[ground]; this.groundU.uLines.value = lines ? 1 : 0; for (const p of props) this.build(p); this.look(cam); this.aim(focus[0], focus[1], focus[2]); this.groundU.uPool.value.set(focus[0], focus[1]); this.bulge = null; this.shake = 0;
    // somebody is always watching
    this.mates = (this.dress?.mates ?? []).map(([x, z, yaw], i) => this.man(i ? "lime" : "blue", 40 + i).place(x, z, yaw).pose("idle", i * 1.3));
  }
  clear() { for (const g of [this.set, this.live]) { g.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry && m.geometry !== this.ballG && !(o as THREE.SkinnedMesh).isSkinnedMesh) m.geometry.dispose(); if (m.material && m.material !== this.ballM && !(o as THREE.SkinnedMesh).isSkinnedMesh) (m.material as THREE.Material).dispose(); }); g.clear(); } this.mates = []; this.trails = []; this.nets = []; }
  /** The part of the screen between the strip and the buttons, in pixels from the top. The picture is centred in it; fov is how wide it sees across that part. */
  free: [number, number] = [0, 0]; private now: Cam = { at: [0, 2, 10], look: [0, 1, 0], fov: 40 };
  look(c: Cam) { this.now = c; const top = this.free[0], low = this.free[1] || this.h, size = Math.min(this.w, low - top), t = Math.tan((c.fov * Math.PI) / 360); this.cam.position.set(...c.at); this.cam.fov = (Math.atan((t * this.h) / size) * 360) / Math.PI; this.cam.aspect = this.w / this.h; this.cam.setViewOffset(this.w, this.h, 0, this.h / 2 - (top + low) / 2, this.w, this.h); this.cam.updateProjectionMatrix(); this.cam.lookAt(...c.look); this.cam.updateMatrixWorld(); }
  get camera() { return this.now; }
  /** A made thing (tools/read-the-game/things.py) with road dirt on it. */
  private thing(names: string[], tint?: [number, number, number]) {
    const g = new THREE.Group(); for (const o of this.files!.things.children) { if (!names.some((n) => n.replace(".", "") === o.name.replace(/_\d+$/, ""))) continue; const src = o as THREE.Mesh, kind = (src.material as THREE.Material).name, geo = src.geometry.clone(), c = geo.getAttribute("color_1"), a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) for (let k = 0; k < 3; k++) a[i * 3 + k] = c.getComponent(i, k) * 1.6 * (tint?.[k] ?? 1); geo.setAttribute("color", new THREE.BufferAttribute(a, 3)); geo.deleteAttribute("color_1");
      const m = kind === "glow" ? new THREE.MeshBasicMaterial({ color: new THREE.Color(2, 1.8, 1.4) }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: kind === "pane" ? 0.08 : kind === "paint" ? 0.34 : 0.55, metalness: kind === "pane" ? 0.6 : 0.05 }); if (kind !== "glow") m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWo;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvWo=(modelMatrix*vec4(position,1.)).xyz;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWo;${NOISE}`).replace("#include <color_fragment>", `#include <color_fragment>\nfloat q=vWo.x+vWo.z;float mud=smoothstep(.95,.15,vWo.y+.35*ns(vec2(q*3.,vWo.y*5.)));float run=smoothstep(.62,.9,ns(vec2(q*9.,vWo.y*.9)))*.4;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.062,.050)*(.7+.6*ns(vec2(q*22.,vWo.y*22.))),clamp(mud*.72+run*.35+.16*ns(vec2(q*2.,vWo.y*2.)),0.,.86));`); };
      const x = new THREE.Mesh(geo, m); x.position.copy(o.position); x.scale.copy(o.scale); x.quaternion.copy(o.quaternion); x.name = o.name; x.castShadow = x.receiveShadow = true; g.add(x); } return g;
  }
  private made(o: Prop): THREE.Group | null {
    if (o.kind === "bin") { const g = this.thing(["bin.body"], [[0.5, 0.75, 2.6], [1, 1, 1], [2.1, 0.6, 0.7]][this.set.children.length % 3] as [number, number, number]), lid = this.thing(["bin.lid"], [[0.5, 0.75, 2.6], [1, 1, 1], [2.1, 0.6, 0.7]][this.set.children.length % 3] as [number, number, number]); lid.position.set(0, 1.005, -0.31); lid.rotation.x = (-100 * Math.PI) / 180; g.add(lid); g.scale.set(1.08, 1.035, 1.03); return g; }
    if (o.kind === "skip") { const g = this.thing(["skip.body"]); g.scale.set(1.11, 1.02, 0.96); return g; }
    if (o.kind === "van") { const g = this.thing(["van.body", "van.trim", "van.glass", "van.lamp"]); for (const s of [1, -1]) { const d = this.thing(["van.door"]); d.position.set(-s * 0.93, 0, 2.45); if (s < 0) d.rotation.y = Math.PI; g.add(d); } const out = new THREE.Group(); g.rotation.y = -Math.PI / 2; out.add(g); const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.9), new THREE.MeshStandardMaterial({ map: paint(2.9, 0.9, 150, (x) => { x.fillStyle = "#1f56c8"; x.beginPath(); x.moveTo(0.1, 0.9); x.lineTo(0.42, 0.55); x.lineTo(2.9, 0.55); x.lineTo(2.9, 0.9); x.fill(); x.fillStyle = "#c9e52a"; x.fillRect(0.5, 0.47, 2.4, 0.06); words(x, "KNOWITBALL", 1.55, 0.25, 0.34, "#16264e", "#000", 0, 0); words(x, "BALLS DELIVERED", 1.7, 0.73, 0.18, "#fff", "#000", 0, 0); }), transparent: true, roughness: 0.4 })); sign.position.set(-0.85, 1.42, 0.972); out.add(sign); return out; }
    return null;
  }
  private build(o: Prop) {
    const f = placeOf(o), g = new THREE.Group(), m = f.m; g.matrixAutoUpdate = false; g.matrix.set(m[0], m[1], m[2], f.p.x, m[3], m[4], m[5], f.p.y, m[6], m[7], m[8], f.p.z, 0, 0, 0, 1); const ready = this.made(o); if (ready) { g.add(ready); this.set.add(g); return; } const mats = new Map<string, THREE.Material>(), mat = (p: Exclude<Paint, "net" | "crowd">) => { let x = mats.get(p); if (!x) { const [c, r, k] = PAINT[p]; x = p === "lamp" ? new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.2, 1.7) }) : p === "brick" ? brick() : new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: k, side: o.kind === "bucket" ? THREE.DoubleSide : THREE.FrontSide }); mats.set(p, x); } return x; };
    for (const p of partsOf(o)) { if (p.ghost || p.paint === "net" || p.paint === "crowd") continue; let geo: THREE.BufferGeometry, at = new THREE.Vector3(), q = new THREE.Quaternion(); const s = p.s;
      if (s.k === "box") { geo = p.round ? new RoundedBoxGeometry(s.h.x * 2, s.h.y * 2, s.h.z * 2, 4, p.round) : new THREE.BoxGeometry(s.h.x * 2, s.h.y * 2, s.h.z * 2); at.set(s.c.x, s.c.y, s.c.z); }
      else if (s.k === "rod") { const a = new THREE.Vector3(s.a.x, s.a.y, s.a.z), b = new THREE.Vector3(s.b.x, s.b.y, s.b.z), L = a.distanceTo(b), flat = p.paint === "tyre" && o.kind !== "tyre"; geo = flat ? new THREE.CylinderGeometry(s.r, s.r, L + 0.1, 24) : new THREE.CapsuleGeometry(s.r, L, 4, s.r > 0.04 ? 16 : 7); at = a.clone().add(b).multiplyScalar(0.5); q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); }
      else { const P: THREE.Vector2[] = []; for (let i = 0; i < s.pts.length; i += 2) P.push(new THREE.Vector2(Math.max(0.001, s.pts[i]), s.pts[i + 1])); geo = new THREE.LatheGeometry(P, 32); }
      const x = new THREE.Mesh(geo, mat(p.paint)); x.position.copy(at); x.quaternion.copy(q); x.castShadow = true; x.receiveShadow = true; g.add(x); }
    if (o.kind === "goal") g.add(this.net());
    this.set.add(g);
  }
  private net() {
    const X = 3.66, Y = 2.44, D = 2, S = 0.12, L: number[] = [], seg = (a: number[], b: number[], n: number) => { for (let i = 0; i < n; i++) { const p = [0, 1, 2].map((e) => a[e] + ((b[e] - a[e]) * i) / n), q = [0, 1, 2].map((e) => a[e] + ((b[e] - a[e]) * (i + 1)) / n); L.push(...p, ...q); } };
    for (let x = -X; x <= X + 0.01; x += S) { seg([x, 0, -D], [x, Y, -1.2], 10); seg([x, Y, -1.2], [x, Y, 0], 3); } for (let k = 0; k <= 20; k++) { const u = k / 20; seg([-X, Y * u, -D + 0.8 * u], [X, Y * u, -D + 0.8 * u], 24); for (const x of [-X, X]) seg([x, Y * u, -D + 0.8 * u], [x, Y * u, 0], 4); } for (let z = 0; z > -1.2; z -= S) seg([-X, Y, z], [X, Y, z], 12); for (const x of [-X, X]) for (let z = -S; z > -D; z -= S) seg([x, 0, z], [x, z > -1.2 ? Y : (Y * (D + z)) / 0.8, z], 5);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(L, 3)); g.userData.rest = Float32Array.from(L); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xe9f0fa, transparent: true, opacity: 0.42 })); l.frustumCulled = false; this.nets.push(l); return l;
  }
  // ── what a round puts in it ──
  man(k: Kit, seed = 0) { const p = new Person(this.files!.body, this.files!.moves, k, seed); this.live.add(p.root); return p; }
  ball() { const b = new Ball(this.ballM, this.ballG); this.live.add(b.mesh); return b; }
  trail(color = LIME, wide = 0.035) { const t = new Trail(color, wide); this.trails.push(t); this.live.add(t.mesh); return t; }
  /** A flat ring on the ground (or standing up, facing us). */
  ring(r: number, color = LIME, wide = 0.06, up = false) { const g = new THREE.RingGeometry(r - wide, r, 56); if (!up) g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); m.renderOrder = 4; this.live.add(m); return m; }
  disc(r: number, color = LIME, a = 0.9, up = false) { const g = new THREE.CircleGeometry(r, 40); if (!up) g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: a, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); m.renderOrder = 4; this.live.add(m); return m; }
  slab(w: number, h: number, color: number, a: number) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: a, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false })); m.renderOrder = 3; this.live.add(m); return m; }
  // ── the glass ──
  private v = new THREE.Vector3(); private ray = new THREE.Raycaster();
  /** World to screen, in pixels; far = how far away. */
  screen(p: V3): { x: number; y: number; far: number } { this.v.set(p.x, p.y, p.z).project(this.cam); return { x: ((this.v.x + 1) / 2) * this.w, y: ((1 - this.v.y) / 2) * this.h, far: this.v.z }; }
  /** Screen to a flat surface: the ground (y = at) or an upright plane (z = at). */
  hit(x: number, y: number, axis: "y" | "z" = "y", at = 0): V3 | null { this.ray.setFromCamera(new THREE.Vector2((x / this.w) * 2 - 1, 1 - (y / this.h) * 2), this.cam); const { origin: o, direction: d } = this.ray.ray, t = (at - o[axis]) / d[axis]; return t > 0 && t < 200 ? { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t } : null; }
  draw(dt: number) {
    this.time += dt; this.dress?.tick?.(this.time); this.mates.forEach((m, i) => m.pose("idle", (this.time + i * 1.3) % m.length("idle"))); if (this.bulge) { const b = this.bulge, k = Math.exp(-b.t * 2.6) * (0.75 + 0.25 * Math.cos(b.t * 14)); b.t += dt; for (const n of this.nets) { const g = n.geometry, r = g.userData.rest as Float32Array, a = g.getAttribute("position") as THREE.BufferAttribute; for (let i = 0; i < a.count; i++) { const x = r[i * 3], y = r[i * 3 + 1], z = r[i * 3 + 2], deep = Math.min(1, -z / 1.2), q = Math.exp(-((x - b.x) ** 2 + (y - b.y) ** 2) / 0.9) * deep; a.setXYZ(i, x, y, z - 0.42 * k * q); } a.needsUpdate = true; } if (b.t > 2.5) this.bulge = null; }
    for (const t of this.trails) t.face(this.cam, this.h); const s = this.shake; if (s > 0) { this.shake = Math.max(0, s - dt * 3); } this.gl.render(this.scene, this.cam);
  }
}
function brick() { const m = new THREE.MeshStandardMaterial({ roughness: 0.92 }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP=position;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vP;${NOISE}`).replace("#include <map_fragment>", `vec2 q=vec2(vP.x+vP.z,vP.y)*vec2(4.4,13.);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q);float mo=max(step(f.x,.05),step(f.y,.12));vec3 b=mix(vec3(.24,.075,.05),vec3(.36,.13,.085),h21(floor(q)));diffuseColor.rgb=mix(b,vec3(.30,.29,.28),mo)*(.8+.35*ns(q*3.));`); }; return m; }
