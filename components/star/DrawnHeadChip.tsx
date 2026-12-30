"use client";
import { useEffect, useRef, useState } from "react";
import { drawFigureAt, FIGURE_HEIGHT_R } from "@/lib/star/figureRender";
import { DEFAULT_FACE_STYLE } from "@/lib/star/faceStyle";
import { DEFAULT_FAKE_FACE_STYLE } from "@/lib/star/fakeFaceStyle";
import { onRealLooks } from "@/lib/star/realLooks";

/**
 * A man's drawn head and shoulders, in his kit, for a round chip (the team
 * sheets). Photo faces are off (PHOTO_FACES, faceStyle.ts; Harry, 12 Oct
 * 2026), so the chip shows the same drawn head the match draws on him: his
 * own skin and hair from his id, no photo. Drawn once (no animation loop).
 */
export default function DrawnHeadChip({ id, shirt, shorts, trim, size, skin, fill = false }: {
  id: string; shirt: string; shorts: string; trim: string; size: number;
  /** His own skin (your player's skinTone); absent = the game's default. */
  skin?: string;
  /** Fill the box it sits in (`size` is then only how sharp it is drawn). */
  fill?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  // the real players' looks arrive once, a moment after the first head: drawn again then
  const [looks, setLooks] = useState(0);
  useEffect(() => onRealLooks(() => setLooks(1)), []);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const dpr = Math.min(3, typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1);
    c.width = Math.round(size * dpr);
    c.height = Math.round(size * dpr);
    const g = c.getContext("2d");
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, size, size);
    // Big enough that the head and the collar fill the chip; the crown just
    // under the top edge, the rest of him off the bottom.
    const r = size * 1.25;
    const crown = size * 0.1;
    const groundY = crown + r * FIGURE_HEIGHT_R;
    drawFigureAt(g, size / 2, groundY, r, { shirt, shorts, trim, id, skin }, DEFAULT_FACE_STYLE, DEFAULT_FAKE_FACE_STYLE, { shadowR: 0 });
  }, [id, shirt, shorts, trim, size, skin, looks]);
  return <canvas ref={ref} aria-hidden style={{ width: fill ? "100%" : size, height: fill ? "100%" : size, display: "block" }} />;
}
