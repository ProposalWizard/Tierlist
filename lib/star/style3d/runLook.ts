/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * THE BALL AT YOUR FEET, FELT (Harry, 31 Dec 2026: dribbling should have "a slightly different look and feel"; RUL-3D-049).
 * Three small things while you run with it, all gone when you strike it or lose it: the corners of the picture a touch darker,
 * the crowd a touch quieter flat out, and a few blades of grass off your studs. No lines, no blur, nothing over the pitch.
 * One draw of 14 flecks while any are in the air, none otherwise; no flecks with reduced motion.
 */
const LOOK = {
  /** The corners: how dark on the run and flat out, and how long it takes to come and go (s). */
  edge: 0.1, edgeFast: 0.22, s: 0.25,
  /** The crowd: how quiet on the run and flat out (1 = as for a ball in the air). A low camera has more of it in the picture. */
  crowd: 0.12, crowdFast: 0.22,
  /** Pace (m/s) where flat out starts and is full. */
  from: 6.4, full: 8.2,
  flecks: 14, each: 3, turn: 6, strideM: 1.9, lifeS: 0.42,
};
export function runLook(T: any, root: any, box: HTMLElement, calm: boolean) {
  const edge = document.createElement("div");
  Object.assign(edge.style, { position: "absolute", inset: "0", pointerEvents: "none", opacity: "0", background: "radial-gradient(ellipse 78% 74% at 50% 56%, rgba(4,14,8,0) 62%, rgba(4,14,8,0.55) 88%, rgba(4,14,8,0.95) 100%)" });
  edge.setAttribute("data-run-edge", "");
  box.appendChild(edge);
  const geo = new T.PlaneGeometry(0.035, 0.11), mat = new T.MeshBasicMaterial({ color: "#5f9a3a", side: T.DoubleSide }), mesh = new T.InstancedMesh(geo, mat, LOOK.flecks);
  mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; root.add(mesh);
  const bits: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; r: number }[] = [], M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3();
  let dark = 0, shown = "", far = 0, was: { x: number; z: number } | null = null, turns = -1, side = 1;
  const kick = (x: number, z: number, vx: number, vz: number, n: number) => {
    for (let i = 0; i < n; i++) { if (bits.length >= LOOK.flecks) bits.shift(); bits.push({ x: x + (Math.random() - 0.5) * 0.16, y: 0.04, z: z + (Math.random() - 0.5) * 0.16, vx: -vx * 0.12 + (Math.random() - 0.5) * 1.3, vy: 1.3 + Math.random() * 1.2, vz: -vz * 0.12 + (Math.random() - 0.5) * 1.3, t: 0, r: Math.random() * 6 }); }
  };
  return {
    /** `you`: where you are drawn (world metres) while you have it, or null. Returns how quiet the crowd is asked to be. */
    frame(dt: number, you: { x: number; z: number; pace: number; turn: number } | null): number {
      const u = you ? Math.max(0, Math.min(1, (you.pace - LOOK.from) / (LOOK.full - LOOK.from))) : 0, to = you ? LOOK.edge + (LOOK.edgeFast - LOOK.edge) * u : 0;
      dark += (to - dark) * (1 - Math.exp((-dt * 3) / LOOK.s)); if (!you && dark < 0.004) dark = 0;
      const o = dark.toFixed(2); if (o !== shown) { shown = o; edge.style.opacity = o; }
      if (you && !calm) {
        if (was && dt > 0) {
          const x = you.x - was.x, z = you.z - was.z, d = Math.hypot(x, z);
          if (d < 0.6) { far += d; if (you.pace > 4.5 && far > LOOK.strideM) { far = 0; side = -side; kick(you.x - (z / (d || 1)) * 0.13 * side, you.z + (x / (d || 1)) * 0.13 * side, x / dt, z / dt, LOOK.each); } }
          if (turns >= 0 && you.turn !== turns) kick(you.x, you.z, x / dt, z / dt, LOOK.turn); // he plants his boot
        }
        was = { x: you.x, z: you.z }; turns = you.turn;
      } else { was = null; turns = -1; far = 0; }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > LOOK.lifeS) { bits.splice(i, 1); continue; } b.vy -= 9.8 * dt; b.x += b.vx * dt; b.z += b.vz * dt; b.y = Math.max(0.02, b.y + b.vy * dt); }
      mesh.visible = bits.length > 0; mesh.count = bits.length;
      if (bits.length) { bits.forEach((b, i) => { E.set(b.r + b.t * 9, b.r * 2, b.t * 7); const k = 1 - (b.t / LOOK.lifeS) ** 3; mesh.setMatrixAt(i, M.compose(P.set(b.x, b.y, b.z), Q.setFromEuler(E), S.set(k, k, k))); }); mesh.instanceMatrix.needsUpdate = true; }
      return you ? LOOK.crowd + (LOOK.crowdFast - LOOK.crowd) * u : 0;
    },
    dispose() { edge.remove(); mesh.removeFromParent(); geo.dispose(); mat.dispose(); mesh.dispose?.(); },
  };
}
