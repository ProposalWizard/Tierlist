/**
 * THE LAMP POSTS, yours and the town's, in one draw (31 Dec 2026: "a lamp post stands between the camera and the car").
 * Only the ones near you are sent, and one that comes between the camera and you thins away and comes back.
 */
export interface LampAt { x: number; z: number; /** the way its arm points (toward the road) */ ax: number; az: number; /** its height against a plain one */ k?: number }

const FULL = 1.6, GONE = 0.8;
/** 0..1: how much of a post at (x, z) is there, with the camera at c and you at p (thinnest right on the line between). */
export function lampShown(x: number, z: number, cx: number, cz: number, px: number, pz: number): number {
  const dx = px - cx, dz = pz - cz, L = Math.hypot(dx, dz); if (L < 0.5) return 1;
  const ux = dx / L, uz = dz / L, t = (x - cx) * ux + (z - cz) * uz;
  if (t > L + 1.5) return 1; // past you: it hides nothing
  const s = Math.max(0, Math.min(L, t)), d = Math.hypot(x - cx - ux * s, z - cz - uz * s), q = Math.max(0, Math.min(1, (d - GONE) / (FULL - GONE)));
  return q * q * (3 - 2 * q);
}

export function buildLamps(T: any, merge: (gs: any[]) => any, at: LampAt[], far: number, mat: any): { mesh: any; draw: (camera: any, p: { x: number; z: number }) => void } {
  // the arm along +x
  const box = (w: number, h: number, d: number, x: number, y: number, c: string) => { const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, 0); g.deleteAttribute("uv"); const k = new T.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute("color", new T.BufferAttribute(a, 3)); return g; };
  const geo = merge([box(0.12, 5.25, 0.12, 0, 2.6, "#4a4f55"), box(0.95, 0.1, 0.1, 0.42, 5.15, "#4a4f55"), box(0.42, 0.09, 0.2, 0.75, 5.05, "#f3efd8")]);
  const mesh = new T.InstancedMesh(geo, mat, Math.max(1, Math.min(at.length, 40))); mesh.name = "lamps"; mesh.frustumCulled = false; mesh.count = 0;
  const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), P = new T.Vector3(), S = new T.Vector3(), F = new T.Vector3();
  const turn = at.map((l) => Math.atan2(-l.az, l.ax)), max = mesh.instanceMatrix.count;
  return {
    mesh,
    draw(camera, p) {
      camera.getWorldDirection(F); const cx = camera.position.x, cz = camera.position.z; let n = 0;
      for (let i = 0; i < at.length && n < max; i++) {
        const l = at[i], dx = l.x - cx, dz = l.z - cz; if (dx * dx + dz * dz > far * far || dx * F.x + dz * F.z < -2) continue;
        const k = lampShown(l.x, l.z, cx, cz, p.x, p.z); if (k < 0.02) continue;
        mesh.setMatrixAt(n++, m.compose(P.set(l.x, 0, l.z), q.setFromAxisAngle(up, turn[i]), S.set(k, l.k ?? 1, k)));
      }
      mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
