/**
 * OPENING A 3D PICTURE, GENTLY (Harry, 30 Dec 2026, card E8: "there has to be a fix on our side"). A browser can refuse
 * a 3D picture for a wish it cannot grant (smooth edges, the strong graphics chip) or because too many are open. Asked
 * once and refused, a place used to show its flat version. Now it asks up to three times:
 *   1. exactly as the place wants it;
 *   2. after the spare ones are given back (the Home player kept for a quick return, the picture makers), without
 *      smooth edges and with no wish for a strong chip;
 *   3. the same on the weak chip.
 * Nothing changes where the first ask works. No three.js in this file; the place hands its own in.
 */
import type * as THREE from "three";

type Three = typeof import("three");
type Wish = THREE.WebGLRendererParameters;

/** Things that hold a 3D picture nobody is looking at. Each gives it back and says whether it had one. */
const spares = new Set<() => boolean>();
export function spareContext(giveBack: () => boolean): () => void {
  spares.add(giveBack);
  return () => { spares.delete(giveBack); };
}
/** Give every spare one back. True: at least one was. */
export function freeSpareContexts(): boolean {
  let any = false;
  spares.forEach((f) => { try { any = f() || any; } catch { /* the next */ } });
  return any;
}

/** The three asks for one wish. */
export function gentleWishes(want: Wish): Wish[] {
  return [want, { ...want, antialias: false, powerPreference: "default", failIfMajorPerformanceCaveat: false }, { ...want, antialias: false, powerPreference: "low-power", stencil: false, failIfMajorPerformanceCaveat: false }];
}

/** `new WebGLRenderer(want)`, asked gently. Throws the first refusal when all three are refused. */
export function gentleRenderer(T: Pick<Three, "WebGLRenderer">, want: Wish): THREE.WebGLRenderer {
  let first: unknown = null;
  const asks = gentleWishes(want);
  for (let i = 0; i < asks.length; i++) {
    try {
      const r = new T.WebGLRenderer(asks[i]);
      if (!r.getContext?.()?.isContextLost?.()) return r;
      r.dispose?.();
      first ??= new Error("the 3D picture was taken away as it opened");
    } catch (e) { first ??= e; }
    if (i === 0) freeSpareContexts();
  }
  throw first;
}

/** The same for a place that opens the canvas itself. Null: refused every time. */
export function gentleContext(canvas: HTMLCanvasElement, want: WebGLContextAttributes): WebGL2RenderingContext | null {
  const asks = gentleWishes(want as Wish) as WebGLContextAttributes[];
  for (let i = 0; i < asks.length; i++) {
    const gl = canvas.getContext("webgl2", asks[i]) as WebGL2RenderingContext | null;
    if (gl) return gl.isContextLost() ? null : gl; // (a canvas keeps its first one: a lost one cannot be asked again)
    if (i === 0) freeSpareContexts();
  }
  return null;
}
