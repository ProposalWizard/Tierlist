/**
 * THE MINI-MAP WHEN YOU ARE OUT OF THE CAR (3 Dec 2026; ./footScene.ts, components/star/DriveMap.tsx).
 *
 * In the car the middle of the mini-map is the car arrow. On foot it is a walker, on the bike a bike. The
 * things you left behind are marked where they stand: your parked car, the bike, and a street moment ("!").
 * One beyond the rim sits on the rim, as the places do.
 */
import type { DrivePose } from "./scene";
import { drawPlaceIcon } from "./mapPaint";

type G = CanvasRenderingContext2D;

/** A little bike, side on: two wheels, the frame, the bars. Drawn in a 2 x 2 box round (0, 0). */
function bikeIcon(g: G, cx: number, cy: number, r: number, ink: string) {
  g.save(); g.translate(cx, cy); g.scale(r, r);
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 0.2; g.lineCap = "round"; g.lineJoin = "round";
  for (const x of [-0.52, 0.52]) { g.beginPath(); g.arc(x, 0.3, 0.36, 0, 6.3); g.stroke(); }
  g.beginPath(); g.moveTo(-0.52, 0.3); g.lineTo(-0.12, -0.34); g.lineTo(0.36, -0.34); g.lineTo(0.52, 0.3); g.moveTo(-0.12, -0.34); g.lineTo(0.05, 0.3); g.lineTo(-0.52, 0.3); g.moveTo(0.36, -0.34); g.lineTo(0.3, -0.62); g.lineTo(0.56, -0.62); g.moveTo(-0.24, -0.5); g.lineTo(0.02, -0.5); g.stroke();
  g.restore();
}

/** A walker: a head, a body, a stride. */
function walkerIcon(g: G, cx: number, cy: number, r: number, ink: string) {
  g.save(); g.translate(cx, cy); g.scale(r, r);
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 0.24; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.arc(0.04, -0.68, 0.2, 0, 6.3); g.fill();
  g.beginPath(); g.moveTo(0.02, -0.4); g.lineTo(-0.04, 0.12); g.lineTo(-0.36, 0.8); g.moveTo(-0.04, 0.12); g.lineTo(0.32, 0.44); g.lineTo(0.4, 0.82); g.moveTo(0.0, -0.3); g.lineTo(0.38, -0.02); g.moveTo(0.0, -0.3); g.lineTo(-0.36, -0.06); g.stroke();
  g.restore();
}

/** You, in the middle of the mini-map: the car arrow, a walker or a bike (white on a dark disc when out of the car). */
export function drawYou(g: G, mode: DrivePose["mode"], R: number) {
  if (!mode || mode === "car") {
    drawPlaceIcon(g, "car", R + 1, R + 2.2, 9.5, "rgba(0,0,0,.45)");
    drawPlaceIcon(g, "car", R, R, 10.5, "#0b0d12");
    drawPlaceIcon(g, "car", R, R + 0.3, 8, "#ffffff");
    return;
  }
  g.beginPath(); g.arc(R, R, 10.5, 0, Math.PI * 2); g.fillStyle = "#0b0d12"; g.fill(); g.lineWidth = 1.6; g.strokeStyle = "#fff"; g.stroke();
  // a notch at the top: the way you face is up
  g.beginPath(); g.moveTo(R, R - 15.5); g.lineTo(R + 4, R - 10); g.lineTo(R - 4, R - 10); g.closePath(); g.fillStyle = "#fff"; g.fill();
  if (mode === "foot") walkerIcon(g, R, R, 7.2, "#fff"); else bikeIcon(g, R, R, 7, "#fff");
}

/** The things you left behind and the moment waiting for you (`k`: pixels per metre; the way you face is up). */
export function drawFootMarks(g: G, p: DrivePose, R: number, k: number) {
  if (!p.marks?.length) return;
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  for (const m of p.marks) {
    const u = -(m.x - p.x) * k, v = -(m.z - p.z) * k;
    let X = u * c - v * s, Y = u * s + v * c;
    const d = Math.hypot(X, Y), lim = R - 12;
    if (d > lim) { X *= lim / d; Y *= lim / d; }
    if (d < 9 && m.k !== "moment") continue; // you are standing at it
    const x = R + X, y = R + Y;
    if (m.k === "moment") {
      g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fillStyle = "#facc15"; g.fill(); g.lineWidth = 1.8; g.strokeStyle = "#111827"; g.stroke();
      g.fillStyle = "#111827"; g.font = "900 12px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("!", x, y + 0.5);
    } else if (m.k === "goal") {
      g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.lineWidth = 2.4; g.strokeStyle = "#111827"; g.stroke(); g.lineWidth = 1.4; g.strokeStyle = "#fde047"; g.stroke();
    } else {
      g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fillStyle = m.k === "car" ? "#f8fafc" : "#7dd3fc"; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "#0b0d12"; g.stroke();
      if (m.k === "car") drawPlaceIcon(g, "car", x, y, 5.6, "#0b0d12"); else bikeIcon(g, x, y, 5.4, "#0b0d12");
    }
  }
}
