/**
 * THE 2D PICTURE, WHEN NOBODY CAN SEE IT.
 *
 * With the 3D match up, the 2D canvas is still there (it takes every touch) but fully see-through,
 * and it was still being painted: grass, lines, goal, every man, every frame. The match only needs
 * what the painting WORKS OUT (where each man and the ball is drawn, handed to the 3D view), never
 * the paint. So while it is unseen, `render()` runs line for line as always and its paint goes here:
 * every stroke, fill and stamp does nothing.
 *
 * Still passed to the real context, because the answer is used or kept:
 *   - save / restore and the transforms (cached heads and bodies are made at the size they read back)
 *   - createPattern / create*Gradient (a helper may keep one for the next painted frame)
 *   - measureText, in the font that was set here
 */
const PASS = new Set([
  "save", "restore", "scale", "rotate", "translate", "transform", "setTransform", "resetTransform", "getTransform",
  "createPattern", "createLinearGradient", "createRadialGradient", "createConicGradient", "createImageData", "getImageData",
  "isPointInPath", "isPointInStroke", "getLineDash", "getContextAttributes", "isContextLost",
]);

const made = new WeakMap<CanvasRenderingContext2D, CanvasRenderingContext2D>();

export function unseenPaint(real: CanvasRenderingContext2D): CanvasRenderingContext2D {
  const had = made.get(real);
  if (had) return had;
  const out: Record<string, unknown> = { canvas: real.canvas };
  const nothing = () => {};
  for (const k in real) {
    const v = (real as unknown as Record<string, unknown>)[k];
    if (k === "canvas") continue;
    if (typeof v !== "function") out[k] = v; // a plain setting: read and written here, the real one is left alone
    else if (k === "measureText") {
      out[k] = (t: string) => {
        real.save();
        real.font = out.font as string;
        const m = real.measureText(t);
        real.restore();
        return m;
      };
    } else out[k] = PASS.has(k) ? (v as (...a: unknown[]) => unknown).bind(real) : nothing;
  }
  const blank = out as unknown as CanvasRenderingContext2D;
  made.set(real, blank);
  return blank;
}
