/** An address as a picture for a phone's camera. Always dark on white, also when the hub is dark: some cameras can't read it the other way round. */
import qrcode from "qrcode-generator";
import { useMemo } from "react";
/** The white edge belongs to it: without 4 squares of white all round, a camera may not see where it starts. */
const EDGE = 4;
export function squares(text: string): { size: number; path: string } {
  const q = qrcode(0, "M"); q.addData(text); q.make(); const n = q.getModuleCount(); let path = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { if (!q.isDark(y, x)) continue; let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; path += `M${x + EDGE} ${y + EDGE}h${w}v1h-${w}z`; x += w; }
  return { size: n + 2 * EDGE, path };
}
export function Code({ text, label, className }: { text: string; label: string; className?: string }) {
  const { size, path } = useMemo(() => squares(text), [text]);
  return <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className={className} shapeRendering="crispEdges"><path fill="#fff" d={`M0 0h${size}v${size}H0z`} /><path fill="#111" d={path} /></svg>;
}
