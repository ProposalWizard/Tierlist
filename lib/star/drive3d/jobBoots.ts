/**
 * YOUR BOOTS, in the boots mission (./job.ts): a real pair (the house's own model, already in the game), standing on your
 * garden wall with a small arrow over them, then in your hand, then on the roof of your car, where you put them down.
 * One draw for the pair, about 1,200 triangles.
 */
import { withMeshopt } from "../three3d/meshopt";
import { thinReady, thinTriangles } from "../three3d/thinBody";

/** A little over life size (0.3 m), so they read from behind the car. */
const LONG = 0.4;
export type BootsAt = "home" | "with-you" | "gone";
export interface JobBoots { at: BootsAt; set: (s: BootsAt) => void; frame: (dt: number, now: { hand: any | null; yaw: number }) => void; spot: () => { x: number; z: number }; dispose: () => void }

export async function makeJobBoots(T: any, o: { loader: any; /** how far its shape may move when thinned, m */ thin?: number; merge: (gs: any[]) => any; scene: any; car: any; /** the roof: its height and where along the car */ roof: { y: number; z: number }; wall: { x: number; y: number; z: number; h: number }; stand: { x: number; z: number }; aniso: number }): Promise<JobBoots> {
  await withMeshopt(o.loader); await thinReady;
  const g: any = await o.loader.loadAsync("/star/home3d/boot-speed-lod.glb");
  let src: any = null; g.scene.updateMatrixWorld(true); g.scene.traverse((m: any) => { if (m.isMesh && !src) src = m; });
  const read = (n: string, k: number) => { const a = src.geometry.getAttribute(n), f = new Float32Array(a.count * k); for (let i = 0; i < a.count; i++) for (let j = 0; j < k; j++) f[i * k + j] = a.getComponent(i, j); return new T.BufferAttribute(f, k); };
  const geo = new T.BufferGeometry(); geo.setAttribute("position", read("position", 3)); geo.setAttribute("normal", read("normal", 3)); geo.setAttribute("uv", read("uv", 2)); geo.setIndex(Array.from(src.geometry.index.array as ArrayLike<number>)); geo.applyMatrix4(src.matrixWorld);
  geo.computeBoundingBox(); { const b = geo.boundingBox, k = LONG / (b.max.z - b.min.z); geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); geo.scale(k, k, k); }
  const thin = thinTriangles(geo, { off: o.thin ?? 0.008, edges: true }); if (thin) geo.setIndex(thin);
  // the other foot is the same boot in a mirror (its triangles turned over with it)
  const other = geo.clone(); other.scale(-1, 1, 1); { const ix = other.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
  geo.rotateY(0.1); geo.translate(0.1, 0, 0); other.rotateY(-0.22); other.translate(-0.1, 0, 0.03);
  const mat = new T.MeshStandardMaterial({ map: src.material.map, roughness: 0.6, metalness: 0 }), pair = new T.Mesh(o.merge([geo, other]), mat); pair.name = "job-boots";
  const arrow = new T.Mesh(new T.ConeGeometry(0.11, 0.2, 4), new T.MeshBasicMaterial({ color: "#facc15" })); arrow.rotation.x = Math.PI; arrow.name = "job-arrow";
  o.scene.add(pair, arrow);
  let t = 0; const V = new T.Vector3();
  const put = (to: any) => { if (pair.parent !== to) { to.add(pair); pair.rotation.set(0, 0, 0); } };
  const B: JobBoots = {
    at: "home",
    set(s) { B.at = s; pair.visible = s !== "gone"; arrow.visible = s === "home"; if (s !== "gone") B.frame(0, { hand: null, yaw: 0 }); },
    frame(dt, now) {
      t += dt;
      if (B.at === "home") { put(o.scene); pair.position.set(o.wall.x, o.wall.y, o.wall.z); pair.rotation.set(0, o.wall.h - Math.PI / 2, 0); }
      else if (B.at === "with-you") {
        if (now.hand) { put(o.scene); now.hand.getWorldPosition(V); pair.position.set(V.x, V.y - 0.2, V.z); pair.rotation.set(0.5, now.yaw, 0); }
        else { put(o.car); pair.position.set(0, o.roof.y, o.roof.z); pair.rotation.set(0, Math.PI, 0); }
      }
      if (arrow.visible) arrow.position.set(pair.position.x, pair.position.y + 0.75 + Math.sin(t * 4) * 0.06, pair.position.z);
    },
    spot: () => o.stand,
    dispose() { pair.removeFromParent(); arrow.removeFromParent(); pair.geometry.dispose(); mat.dispose(); arrow.geometry.dispose(); arrow.material.dispose(); },
  };
  B.set("home"); return B;
}
