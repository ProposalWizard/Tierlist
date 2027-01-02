/** The footballers on the grass: the site's own 3D men (lib/star/people3d), one for each shirt number, always the same man as on his card. */
import * as T from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SK from "three/examples/jsm/utils/SkeletonUtils.js";
import { withMeshopt } from "@/lib/star/three3d/meshopt";
import { dressPerson3d, loadPeople3d, makePerson3d, poseClips, setHipsXZ, type Person3D } from "@/lib/star/people3d";
import { loadMocap, mergeClips } from "@/lib/star/three3d/footballAnims";
import { setToonRim } from "@/lib/star/style3d/toon/shader";
import { asset } from "@/lib/gameAsset";
import { shirtNumber } from "./tex";
type Head = "h1" | "h3" | "h7";
export interface Look { head: Head; skin: string; hair: string; cut?: { scalp?: number; beard?: number; stubble?: number; pattern?: number } }
/** As on the cards, with the three heads the pitch keeps. */
export const ELEVEN: Record<number, Look> = {
  1: { head: "h1", skin: "#f0c6a2", hair: "#17120f" }, 2: { head: "h3", skin: "#6e4327", hair: "#120d0b", cut: { beard: 1 } }, 3: { head: "h3", skin: "#eebd96", hair: "#a84a22" }, 4: { head: "h7", skin: "#e0a878", hair: "#2a1a10" }, 5: { head: "h7", skin: "#6a3f26", hair: "#120d0b", cut: { scalp: 1 } }, 6: { head: "h1", skin: "#f0c6a2", hair: "#d5a048" },
  7: { head: "h3", skin: "#7a4a2c", hair: "#120d0b" }, 8: { head: "h3", skin: "#8a5836", hair: "#120d0b" }, 9: { head: "h1", skin: "#b87a4c", hair: "#16100d" }, 10: { head: "h1", skin: "#eab98f", hair: "#1a130f" }, 11: { head: "h3", skin: "#9a6238", hair: "#120d0b", cut: { beard: 1, pattern: 2 } },
};
const HEADS: Head[] = ["h1", "h3", "h7"];
export interface Kit { shirt: string; trim: string; shorts?: string; socks?: string }
/** A run is a loop; everything else plays once and holds. */
const LOOPS = new Set(["idle", "jog", "run", "sprint", "dribble_run", "ready_shuffle", "applause", "walk"]);
export class Man {
  at = new T.Vector3(); to = new T.Vector3(); yaw = 0; face = 0; speed = 0; private a = "idle"; private ta = 0; private b = ""; private tb = 0; private w = 1; rate = 1; private len: Record<string, number> = {}; busy = false; shown = true; num = 0;
  constructor(readonly p: Person3D, readonly head: Head) { for (const [k, v] of Object.entries(p.actions)) this.len[k] = v.getClip().duration; }
  has(c: string) { return c in this.len; }
  clip(c: string, from = 0, rate = 1) { if (!this.has(c)) return; this.b = this.a; this.tb = this.ta; this.a = c; this.ta = from; this.w = 0; this.rate = rate; }
  /** Plays one movement through, then goes back to running or standing. */
  once(c: string, from = 0, rate = 1) { this.busy = true; this.clip(c, from, rate); }
  free() { this.busy = false; }
  put(x: number, z: number, yaw = this.yaw) { this.at.set(x, 0, z); this.to.copy(this.at); this.yaw = this.face = yaw; }
  step(dt: number) {
    const dx = this.to.x - this.at.x, dz = this.to.z - this.at.z, d = Math.hypot(dx, dz), v = Math.min(this.speed, d / Math.max(dt, 1e-4)); if (d > 0.001) { this.at.x += (dx / d) * v * dt; this.at.z += (dz / d) * v * dt; }
    if (!this.busy) { const moving = d > 0.06 && v > 0.3, want = !moving ? "idle" : v > 6 ? "sprint" : v > 3 ? "run" : "jog"; if (moving) this.face = Math.atan2(dx, dz); if (this.a !== want) this.clip(want, want === "idle" ? this.ta : (this.ta * 1.7) % 1, 1); if (moving) this.rate = Math.max(0.7, Math.min(1.7, v / (want === "sprint" ? 7 : want === "run" ? 4.6 : 3))); }
    let q = this.face - this.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); this.yaw += q * Math.min(1, dt * 12);
    this.ta += dt * this.rate; const L = this.len[this.a] || 1; if (LOOPS.has(this.a)) this.ta %= L; else if (this.ta >= L - 0.02) { this.ta = L - 0.02; if (this.busy && !this.hold) this.busy = false; } this.w = Math.min(1, this.w + dt * 7);
    poseClips(this.p, this.w < 1 && this.b ? [[this.b, this.tb, 1 - this.w], [this.a, this.ta, this.w]] : [[this.a, this.ta, 1]]); if (!this.roam) setHipsXZ(this.p, 0, 0);
    this.p.root.position.set(this.at.x, this.at.y, this.at.z); this.p.root.rotation.y = this.yaw; this.p.root.scale.setScalar(this.tall); this.p.root.visible = this.shown; this.p.root.updateMatrixWorld(true);
  }
  hold = false; roam = false; dressed = ""; /** how big he is */ tall = 1; /** what he keeps doing after a win */ cheer = "";
}
export class Squad {
  private all!: GLTF; private anims!: GLTF; private nums = new Map<string, T.Texture>();
  async load() {
    const loader = (await withMeshopt(new GLTFLoader())) as GLTFLoader, real = { loadAsync: (u: string) => loader.loadAsync(u.startsWith("/") ? asset(u) : u), setMeshoptDecoder: (d: never) => loader.setMeshoptDecoder(d), parseAsync: (d: ArrayBuffer, p: string) => loader.parseAsync(d, p) };
    const [a, m, all] = await Promise.all([loadPeople3d(real, "anims", "new"), loadMocap(real as never), loadPeople3d(real, "player", "new", HEADS as never)]); this.anims = mergeClips(a, m); this.all = all; setToonRim(T, { color: "#bcd8ff", strength: 1.3, from: [-0.55, 0.6, -1] });
  }
  make(head: Head): Man { const p = makePerson3d(T, SK as never, this.all, this.anims, { outline: 0.012, toonHead: head as never, toonBody: "c1", who: `cup-${head}` }); return new Man(p, head); }
  dress(m: Man, look: Look, kit: Kit, num: number) { const key = `${num}${kit.trim}`; let t = this.nums.get(key); if (!t) this.nums.set(key, (t = shirtNumber(num, kit.trim))); m.num = num; dressPerson3d(T, m.p, { skin: look.skin, hair: look.hair, hairCut: look.cut, kit: { ...kit, pattern: null }, number: t, accessories: [{ slot: "boots", color: num % 3 === 0 ? "#ff3d4f" : num % 3 === 1 ? "#f4f8ff" : "#37e0c0" }] }); }
}
