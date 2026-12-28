/**
 * A PARKED CAR, the same one everywhere: the drive, the garage (home3d/roomBuild.ts) and the garden's bays
 * (garden3d/scene.ts) stand your cars through here, so the car you bought or won looks the same wherever you see it
 * (25 Dec 2026: the garden still parked the first, simpler models while the house had the shop's own).
 *
 * The model comes in glossy paint with clean edges, at its real length, its nose along +x and its wheels on the
 * ground; the caller turns and places the group. The files and lengths: home3d/outfits.ts carsOnDrive.
 */
import { carPaintOf, repaint } from "./repaint";

/**
 * Glossy car paint (Harry, 9 Oct 2026: the cars read as crumpled chrome). The
 * generated models come fully metallic, so every dent in their low-poly body
 * mirrors the room like foil. Paint is mostly a coloured base under a clear
 * coat: little metal, a smooth-ish surface, its own colour kept.
 */
export const CAR_PAINT = { metalness: 0.18, roughness: 0.3, envMapIntensity: 0.9 };
/** `envTex`: what it mirrors (null: whatever the scene mirrors). */
export function carPaint(m: any, envTex: any): any {
  const p = m.clone();
  p.metalness = Math.min(p.metalness ?? 0, CAR_PAINT.metalness);
  p.roughness = Math.max(CAR_PAINT.roughness, Math.min(p.roughness ?? 1, 0.45));
  if (p.metalnessMap) p.metalnessMap = null;
  if (p.roughnessMap) p.roughnessMap = null;
  p.envMap = envTex ?? null;
  p.envMapIntensity = CAR_PAINT.envMapIntensity;
  return p;
}

/** Make a model `len` metres long, its long side along x (or z), centred, standing on the ground. */
export function fitLenWith(THREE: any) {
  return (root: any, len: number, alongZ: boolean) => {
    root.updateMatrixWorld(true);
    let b = new THREE.Box3().setFromObject(root);
    const sz = b.getSize(new THREE.Vector3());
    if (sz.z > sz.x) root.rotation.y = Math.PI / 2; // long side along x first
    root.updateMatrixWorld(true);
    b = new THREE.Box3().setFromObject(root);
    root.scale.multiplyScalar(len / Math.max(b.max.x - b.min.x, 1e-3));
    if (alongZ) root.rotation.y += Math.PI / 2;
    root.updateMatrixWorld(true);
    b = new THREE.Box3().setFromObject(root);
    const c = b.getCenter(new THREE.Vector3());
    root.position.x -= c.x; root.position.z -= c.z; root.position.y -= b.min.y;
  };
}

/** One car, ready to place (a group: nose along +x). `scene`: its loaded model (copied, never changed). */
export function parkedCar(THREE: any, scene: any, car: { id: string; length: number; /** a car you won, in its own colour */ paint?: string }, o: {
  envTex?: any; /** three's toCreasedNormals: smooth shading with hard edges only at real creases */ creased?: (g: any, angle: number) => any;
} = {}): any {
  const holder = new THREE.Group();
  const root = scene.clone(true);
  root.traverse((m: any) => {
    if (!m.isMesh) return;
    m.castShadow = true; m.receiveShadow = true;
    if (m.material) m.material = carPaint(m.material, o.envTex);
    // (the generated meshes' own normals read dented)
    if (o.creased && !m.isSkinnedMesh && m.geometry?.attributes?.position) m.geometry = o.creased(m.geometry, 0.75);
  });
  const from = car.paint ? carPaintOf(car.id) : null;
  if (from) repaint(THREE, root, from, car.paint!);
  fitLenWith(THREE)(root, car.length, false);
  holder.add(root);
  return holder;
}
