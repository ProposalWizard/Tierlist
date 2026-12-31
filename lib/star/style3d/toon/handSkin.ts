/**
 * ONE SKIN ON BOTH HANDS (31 Dec 2026: the Bun had a brown hand on a fair arm). The hands were put on every body later
 * (one clean hand for all), and each hand reads a single spot of the head's picture for its skin. On these three heads the
 * right hand's spot landed on the edge of the hair or the shirt: half its colour. It reads the left hand's spot instead.
 * (Read on all 24 heads, 31 Dec: only these three were off; the two before-and-after spots are in the picture, not the mesh.)
 */
import type * as THREE from "three";
export const RIGHT_HAND_AS_LEFT: ReadonlySet<string> = new Set(["h4", "h5", "h19"]);

export function sameSkinHands(model: { scene: THREE.Object3D }, head: string): void {
  const ud = model.scene.userData as { handSkin?: boolean }; if (ud.handSkin || !RIGHT_HAND_AS_LEFT.has(head)) return; ud.handSkin = true;
  const body = model.scene.getObjectByName("Body") as THREE.SkinnedMesh | undefined; if (!body?.geometry) return;
  const g = body.geometry, uv = g.getAttribute("uv"), SI = g.getAttribute("skinIndex"), SW = g.getAttribute("skinWeight"); if (!uv || !SI || !SW) return;
  const spot = (side: string) => {
    const by = new Map<string, number[]>();
    for (let i = 0; i < uv.count; i++) { let b = 0; for (let q = 1; q < 4; q++) if (SW.getComponent(i, q) > SW.getComponent(i, b)) b = q; if (!body.skeleton.bones[SI.getComponent(i, b)]?.name.startsWith(`${side}Hand`)) continue; const k = `${uv.getX(i).toFixed(4)},${uv.getY(i).toFixed(4)}`; const l = by.get(k); if (l) l.push(i); else by.set(k, [i]); }
    return Array.from(by.values()).sort((a, b) => b.length - a.length)[0] ?? [];
  };
  const L = spot("Left"), R = spot("Right"); if (!L.length) return;
  const u = uv.getX(L[0]), v = uv.getY(L[0]); for (const i of R) uv.setXY(i, u, v);
  uv.needsUpdate = true;
}
