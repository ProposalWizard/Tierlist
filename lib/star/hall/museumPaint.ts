/** The two still pictures the live museum paints once for itself (museum3d.ts): a soft shadow, and a name in gold. */

/** The soft dark under his boots. */
export function blob(): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, r = g.createRadialGradient(64, 64, 4, 64, 64, 62);
  r.addColorStop(0, "rgba(0,0,0,.82)"); r.addColorStop(0.5, "rgba(0,0,0,.42)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return c;
}
/** His name in gold on the front of the case. */
export function plate(name: string, under: string, family: string): HTMLCanvasElement {
  const W = 1000, H = 200, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, font = `${family ? `${family}, ` : ""}Impact, sans-serif`, up = name.toUpperCase();
  g.textAlign = "center"; g.font = `118px ${font}`; const k = Math.min(1, (W * 0.94) / g.measureText(up).width); g.font = `${118 * k}px ${font}`;
  const gold = g.createLinearGradient(0, 20, 0, 130); gold.addColorStop(0, "#fff3c4"); gold.addColorStop(0.45, "#ffcf55"); gold.addColorStop(1, "#b9770f"); g.fillStyle = gold; g.fillText(up, W / 2, 122);
  g.font = "800 36px system-ui, sans-serif"; g.fillStyle = "#f3dfb4"; const k2 = Math.min(1, (W * 0.94) / g.measureText(under).width); g.font = `800 ${36 * k2}px system-ui, sans-serif`; g.fillText(under, W / 2, 174); return c;
}
