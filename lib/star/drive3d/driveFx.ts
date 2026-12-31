/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * TYRE MARKS AND DUST (driving 1a, 30 Dec 2026). One draw for both, and none at all while there is nothing to show:
 * a small fixed store of flat pieces, the oldest reused. Marks lie on the road where the tail stepped out or you braked
 * hard, and fade; puffs come off the back wheels in a slide and off a kerb you knock. Made in code, nothing downloaded.
 */
const MARKS = 90, PUFFS = 22, MARK_S = 7;

export interface FxCar { x: number; z: number; yaw: number; v: number; slide: number; brake: number; bump: number; zip: number }

export function buildDriveFx(T: any, o: { track: number; rear: number }) {
  // the picture: left half plain (the marks, soft at its sides), right half a soft round puff
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 64;
  const x = cv.getContext("2d")!;
  { const l = x.createLinearGradient(2, 0, 62, 0); l.addColorStop(0, "rgba(255,255,255,0)"); l.addColorStop(0.25, "#fff"); l.addColorStop(0.75, "#fff"); l.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = l; x.fillRect(0, 0, 64, 64); }
  { const r = x.createRadialGradient(96, 32, 2, 96, 32, 30); r.addColorStop(0, "rgba(255,255,255,.9)"); r.addColorStop(0.5, "rgba(255,255,255,.4)"); r.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = r; x.fillRect(64, 0, 64, 64); }
  const N = MARKS + PUFFS;
  const pos = new Float32Array(N * 12), uv = new Float32Array(N * 8), col = new Float32Array(N * 16), idx: number[] = [];
  for (let i = 0; i < N; i++) {
    const puff = i >= MARKS, u0 = puff ? 0.5 : 0, o8 = i * 8;
    uv.set([u0, 0, u0 + 0.5, 0, u0 + 0.5, 1, u0, 1], o8);
    const a = i * 4; idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setAttribute("color", new T.BufferAttribute(col, 4)); g.setIndex(idx);
  const tex = new T.CanvasTexture(cv);
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial({ map: tex, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide }));
  mesh.name = "drive-fx"; mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false;

  const born = new Float32Array(N).fill(-99), life = new Float32Array(N), dark = new Float32Array(N);
  const P = Array.from({ length: PUFFS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vz: 0, r: 0.3 }));
  let t = 0, mi = 0, pi = 0, owed = 0;
  let prev: number[] | null = null; // the two back wheels' last spots (left x, z, right x, z)
  let seed = 5; const r01 = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const puff = (px: number, pz: number, vx: number, vz: number, k: number) => {
    const i = pi++ % PUFFS, q = P[i];
    q.x = px + (r01() - 0.5) * 0.3; q.y = 0.18; q.z = pz + (r01() - 0.5) * 0.3; q.vx = vx + (r01() - 0.5); q.vz = vz + (r01() - 0.5); q.r = 0.22 + 0.2 * k;
    born[MARKS + i] = t; life[MARKS + i] = 0.55 + 0.35 * r01(); dark[MARKS + i] = 0.16 + 0.3 * k;
  };
  return {
    mesh,
    /** One step of the game's clock. */
    step(c: FxCar, dt: number) {
      t += dt;
      const s = Math.sin(c.yaw), k = Math.cos(c.yaw), h = o.track / 2;
      const bx = c.x - s * o.rear, bz = c.z - k * o.rear;
      const now = [bx + k * h, bz - s * h, bx - k * h, bz + s * h];
      // how hard the back tyres are working
      const work = Math.max(c.slide, c.v > 5 ? Math.max(0, c.brake - 0.75) * 3 : 0, c.zip);
      if (work > 0.25 && prev) {
        if (Math.hypot(now[0] - prev[0], now[1] - prev[1]) > 0.35) {
          for (const w of [0, 2]) {
            const ax = prev[w], az = prev[w + 1], cx = now[w], cz = now[w + 1], L = Math.hypot(cx - ax, cz - az);
            if (L > 3) continue;
            const nx = ((cz - az) / L) * 0.12, nz = (-(cx - ax) / L) * 0.12, i = mi++ % MARKS, y = 0.072 + (i % 7) * 0.0015 /* (over every street's own tarmac: under it, half of each mark was hidden) */;
            pos.set([ax + nx, y, az + nz, ax - nx, y, az - nz, cx - nx, y, cz - nz, cx + nx, y, cz + nz], i * 12);
            born[i] = t; life[i] = MARK_S; dark[i] = Math.min(0.5, 0.2 + work * 0.35);
          }
          prev = now;
        }
        owed += dt * 26 * Math.min(1, work) * Math.min(1, Math.abs(c.v) / 8);
        while (owed > 1) { owed -= 1; const w = r01() < 0.5 ? 0 : 2; puff(now[w], now[w + 1], s * c.v * 0.12, k * c.v * 0.12, Math.min(1, work)); }
      } else { prev = now; owed = 0; }
      if (c.bump > 0.12) { const n = 2 + Math.round(c.bump * 6); for (let i = 0; i < n; i++) puff(c.x + s * 1.5 + k * (r01() - 0.5) * 1.8, c.z + k * 1.5 - s * (r01() - 0.5) * 1.8, (r01() - 0.5) * 2, (r01() - 0.5) * 2, c.bump); }
      for (const q of P) { q.x += q.vx * dt; q.z += q.vz * dt; q.y += 0.55 * dt; q.r += 1.1 * dt; }
    },
    /** Once a picture: colours and the puffs turned to face the camera. */
    draw(cam: { matrixWorld: { elements: ArrayLike<number> } }) {
      let any = false;
      const e = cam.matrixWorld.elements;
      for (let i = 0; i < N; i++) {
        const a = (t - born[i]) / (life[i] || 1), on = a >= 0 && a < 1, isPuff = i >= MARKS;
        const al = on ? dark[i] * (isPuff ? 1 - a : a < 0.5 ? 1 : 2 - 2 * a) : 0;
        if (al > 0) any = true;
        const c = isPuff ? 0.78 : 0.03;
        for (let j = 0; j < 4; j++) col.set([c, c, c * (isPuff ? 0.96 : 1), al], i * 16 + j * 4);
        if (isPuff) {
          const q = P[i - MARKS], r = al > 0 ? q.r : 0;
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], j) => pos.set([q.x + (e[0] * u + e[4] * v) * r, Math.max(0.03, q.y + (e[1] * u + e[5] * v) * r), q.z + (e[2] * u + e[6] * v) * r], i * 12 + j * 3));
        }
      }
      mesh.visible = any;
      if (any) { g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; }
    },
    dispose() { g.dispose(); tex.dispose(); mesh.material.dispose(); },
  };
}
