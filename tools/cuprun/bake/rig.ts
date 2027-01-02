/** The picture room of Cup Run: one renderer, the site's own 3D people (lib/star/people3d), lit like a night match. */
import * as T from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SK from "three/examples/jsm/utils/SkeletonUtils.js";
import { withMeshopt } from "@/lib/star/three3d/meshopt";
import * as P3 from "@/lib/star/people3d";
import * as PR from "@/lib/star/people/presets";
import * as W from "@/lib/star/people/women";
import * as W3 from "@/lib/star/people/women3d";
import * as HAIR from "@/lib/star/style3d/toon/hair";
import { addToonFace } from "@/lib/star/style3d/toon/face";
import { applyToonFaceId } from "@/lib/star/style3d/toon/faceIdApply";
import { applyToonFaceShape } from "@/lib/star/style3d/toon/faceShapeApply";
import * as FIE from "@/lib/star/style3d/toon/faceId";
import { setToonRim } from "@/lib/star/style3d/toon/shader";
import { loadMocap, mergeClips } from "@/lib/star/three3d/footballAnims";
export { T, P3, PR, W, FIE, setToonRim };

export const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.toneMapping = T.ACESFilmicToneMapping; renderer.setClearColor(0, 0);
export const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.05, 60);
export const hemi = new T.HemisphereLight("#cfe0ff", "#3b3a52", 1.1), key = new T.DirectionalLight("#fff0d8", 2.6), side = new T.DirectionalLight("#8fb8ff", 1.2);
key.position.set(1.6, 3.2, 3); side.position.set(-3, 1.5, 1); scene.add(hemi, key, side);
let loader: GLTFLoader, anims: GLTF;
export async function ready() { loader = await withMeshopt(new GLTFLoader()); const a = await P3.loadPeople3d(loader, "anims", "new"); anims = mergeClips(a, await loadMocap(loader as never)); return anims.animations.map((c) => [c.name, +c.duration.toFixed(2)]); }
export interface Made { p: P3.Person3D; face: ReturnType<typeof addToonFace>; gone(): void }
const numTex = (n: number, c: string) => { const k = document.createElement("canvas"); k.width = k.height = 256; const g = k.getContext("2d")!; g.fillStyle = c; g.font = "bold 190px CrSlab, Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(String(n), 128, 138); const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; return t; };
/** A man from the presets; `over` changes what he wears. */
export async function man(preset: PR.PeoplePreset, id: string, o: { kit?: P3.PersonLook["kit"]; num?: number; suit?: P3.PersonLook["suit"]; hairMesh?: string | null; hair?: string; grey?: number; skin?: string; build?: string; head?: string; cut?: object } = {}): Promise<Made> {
  const L = PR.presetLook(preset, id, preset.roles?.[0] ?? "player", { exact: true } as never), head = (o.head ?? L.head) as typeof L.head, all = await P3.loadPeople3d(loader, "player", "new", [head]);
  const p = P3.makePerson3d(T, SK as never, all, anims, { outline: 0.005, toonHead: head, toonBody: (o.build ?? L.build) as typeof L.build, who: id });
  const dress: P3.PersonLook = { ...L.dress, ...(o.kit ? { kit: { ...o.kit, pattern: null }, suit: undefined } : {}), ...(o.suit ? { suit: o.suit, kit: undefined } : {}), ...(o.hair ? { hair: o.hair } : {}), ...(o.grey !== undefined ? { grey: o.grey } : {}), ...(o.skin ? { skin: o.skin } : {}), ...(o.cut ? { hairCut: { ...L.dress.hairCut, ...o.cut } } : {}), ...(o.num ? { number: numTex(o.num, o.kit?.trim ?? "#fff") } : {}) };
  P3.dressPerson3d(T, p, dress); if (head.startsWith("m")) applyToonFaceShape(T, p, L.face, L.faceK); else applyToonFaceId(T, p, L.faceId, { detail: 1 }); const face = addToonFace(T, p), mesh = o.hairMesh === undefined ? L.hairMesh : o.hairMesh, worn = mesh ? await HAIR.wearToonHair(T, loader, p, mesh as never, { outline: 0.004 }) : null;
  return { p, face, gone() { worn?.dispose(); scene.remove(p.root); } };
}
export async function woman(role: W.WomanRole, id: string, o: object = {}): Promise<Made> { const look = W.womanLookFor(id, role as never, o as never), m = await W3.makeWoman3d(T, SK as never, loader as never, anims, look, { outline: 0.005 }); return { p: m.person, face: m.face, gone() { m.dispose(); scene.remove(m.person.root); } }; }
export function ballMesh(r = 0.11) {
  const g = new T.SphereGeometry(r, 48, 32), m = new T.ShaderMaterial({ uniforms: { l: { value: new T.Vector3(0.45, 0.7, 0.6).normalize() }, rim: { value: new T.Color("#9fc4ff") } }, vertexShader: "varying vec3 o,n;void main(){o=normalize(position);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 o,n;uniform vec3 l,rim;void main(){const float p=1.618034;vec3 q=normalize(o);float a=-1.,b=-1.;vec3 v[6];v[0]=vec3(0,1,p);v[1]=vec3(0,1,-p);v[2]=vec3(1,p,0);v[3]=vec3(1,-p,0);v[4]=vec3(p,0,1);v[5]=vec3(-p,0,1);for(int i=0;i<6;i++){float d=abs(dot(q,normalize(v[i])));if(d>a){b=a;a=d;}else if(d>b)b=d;}float pent=smoothstep(.935,.941,a),seam=1.-smoothstep(.0,.012,abs(a-b));vec3 c=mix(vec3(.95,.94,.9),vec3(.09,.09,.12),max(pent,seam*.75*(1.-pent)));float d=dot(n,l);c*=mix(.34,1.08,smoothstep(-.15,.45,d));c+=rim*pow(1.-max(n.z,0.),3.)*.7;c+=vec3(1.)*pow(max(dot(reflect(-l,n),vec3(0,0,1)),0.),30.)*.35;gl_FragColor=vec4(pow(c,vec3(.95)),1.);}` }); return new T.Mesh(g, m);
}
export const bone = (m: Made, n: string) => { const v = new T.Vector3(); (m.p.bones as Record<string, T.Object3D | undefined>)[n]?.getWorldPosition(v); return v; };
export function size(w: number, h: number) { renderer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
export const shot = (q = 0.9) => { renderer.render(scene, cam); return renderer.domElement.toDataURL("image/webp", q); };
