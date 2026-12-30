/**
 * A MAN DRAWN PART SEE-THROUGH (from your own eyes, when he is right in front of them: eyeView.ts eyeFade).
 * Blended by one constant as he is drawn, so no shader is built again, no material is copied (men share some) and there is
 * nothing more to draw. He is drawn last, over the pitch and stands behind him.
 */
import type * as THREE from "three";

/** three's own numbers (CustomBlending; Zero, One, ConstantAlpha, OneMinusConstantAlpha), so that three itself is not loaded from here. */
const CUSTOM = 5, ZERO = 200, ONE = 201, C_ALPHA = 213, C_REST = 214;
const B = ["blending", "blendSrc", "blendDst", "blendSrcAlpha", "blendDstAlpha", "blendAlpha"] as const;
/** `k`: 1 solid … 0 not there. Call it each frame while he is faded, and once with 1 to put him back. */
export function fadeMan(root: THREE.Object3D, k: number): void {
  const was = root.userData.faded as number | undefined;
  if (k >= 0.995 && was === undefined) return;
  root.userData.faded = k >= 0.995 ? undefined : k;
  root.traverse((o) => {
    const m = o as THREE.Mesh & { userData: any }; // eslint-disable-line @typescript-eslint/no-explicit-any
    if (!m.isMesh) return;
    const h = m.userData.fade as { k: number; order: number; before: any; after: any; old: any[] | null } | undefined; // eslint-disable-line @typescript-eslint/no-explicit-any
    if (k >= 0.995) { if (h) { m.renderOrder = h.order; m.onBeforeRender = h.before; m.onAfterRender = h.after; delete m.userData.fade; } return; }
    if (h) { h.k = k; return; }
    const s = { k, order: m.renderOrder, before: m.onBeforeRender, after: m.onAfterRender, old: null as any[] | null }; // eslint-disable-line @typescript-eslint/no-explicit-any
    m.userData.fade = s; m.renderOrder = 900 + s.order;
    m.onBeforeRender = function (r, sc, c, g, mat: any, gr) { // eslint-disable-line @typescript-eslint/no-explicit-any
      s.before.call(m, r, sc, c, g, mat, gr);
      if (mat.transparent) return; // (already blended its own way: a shade, a hair edge)
      s.old = B.map((p) => mat[p]);
      mat.blending = CUSTOM; mat.blendSrc = C_ALPHA; mat.blendDst = C_REST;
      mat.blendSrcAlpha = ZERO; mat.blendDstAlpha = ONE; mat.blendAlpha = s.k; // (the picture's own alpha is left as it was)
    };
    m.onAfterRender = function (r, sc, c, g, mat: any, gr) { // eslint-disable-line @typescript-eslint/no-explicit-any
      if (s.old) { B.forEach((p, i) => { mat[p] = s.old![i]; }); s.old = null; }
      s.after.call(m, r, sc, c, g, mat, gr);
    };
  });
}
