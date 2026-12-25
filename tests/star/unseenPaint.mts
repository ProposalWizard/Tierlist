/**
 * THE 2D PICTURE UNDER THE 3D MATCH (lib/star/unseenPaint.ts): worked out as always, never painted.
 *   npx tsx tests/star/unseenPaint.mts
 */
import assert from "node:assert";
import { unseenPaint } from "../../lib/star/unseenPaint";

const did: string[] = [];
let scale = 1, font = "10px a";
const stack: [number, string][] = [];
const real = {
  canvas: { width: 10, height: 10 }, fillStyle: "#000", globalAlpha: 1,
  get font() { return font; }, set font(v: string) { font = v; },
  save() { stack.push([scale, font]); }, restore() { [scale, font] = stack.pop()!; },
  scale(k: number) { scale *= k; }, getTransform() { return { a: scale, b: 0 }; },
  measureText(t: string) { return { width: t.length * parseFloat(font) }; },
  createLinearGradient() { return { real: true }; },
  fill() { did.push("fill"); }, stroke() { did.push("stroke"); }, drawImage() { did.push("drawImage"); }, clearRect() { did.push("clearRect"); }, fillText() { did.push("fillText"); },
};
const c = unseenPaint(real as unknown as CanvasRenderingContext2D);
assert.equal(unseenPaint(real as unknown as CanvasRenderingContext2D), c, "made once for a canvas, not every frame");
c.fillStyle = "#fff"; c.globalAlpha = 0.5;
c.fill(); c.stroke(); c.clearRect(0, 0, 1, 1); c.fillText("x", 0, 0); (c as any).drawImage();
assert.deepEqual(did, [], "nothing is painted");
assert.equal(real.fillStyle, "#000", "the real picture's settings are left alone");
c.save(); c.scale(3, 3);
assert.equal(c.getTransform().a, 3, "sizes still read back true (cached heads are made at them)");
c.restore();
assert.equal(c.getTransform().a, 1);
c.font = "20px a";
assert.equal(c.measureText("ab").width, 40, "words are measured in the font set here");
assert.equal(font, "10px a", "and the real font is put back");
assert.ok((c.createLinearGradient(0, 0, 1, 1) as unknown as { real?: boolean }).real, "a gradient a helper may keep is a real one");
console.log("unseenPaint: all good");
