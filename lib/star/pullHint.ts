/**
 * THE FIRST CHANCE'S ARROW (walkthrough card M2, Harry, Dec 2026): a dashed
 * yellow arrow from the ball, showing the pull that would shoot at the goal.
 * Drawing only; it never moves anything.
 */
export interface Pt { x: number; y: number }

/** Where the arrow runs, in canvas pixels: straight away from the goal, kept inside the picture and above the line of words. */
export function pullHintLine(ball: Pt, goal: Pt, w: number, h: number): { from: Pt; to: Pt } {
  let dx = ball.x - goal.x, dy = ball.y - goal.y;
  const n = Math.hypot(dx, dy) || 1;
  dx /= n; dy /= n;
  const at = (d: number) => ({ x: ball.x + dx * d, y: ball.y + dy * d });
  const end = at(h * 0.17), m = w * 0.08;
  return { from: at(h * 0.02), to: { x: Math.max(m, Math.min(w - m, end.x)), y: Math.max(m, Math.min(h * 0.87, end.y)) } };
}

export function drawPullHint(ctx: CanvasRenderingContext2D, ball: Pt, goal: Pt, w: number, h: number): void {
  const { from, to } = pullHintLine(ball, goal, w, h);
  const len = Math.hypot(to.x - from.x, to.y - from.y);
  if (len < h * 0.03) return;
  const ux = (to.x - from.x) / len, uy = (to.y - from.y) / len, head = h * 0.028;
  ctx.save();
  // The thumb's resting place at the end of the pull.
  ctx.beginPath(); ctx.arc(to.x, to.y, h * 0.022, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fill();
  ctx.lineWidth = Math.max(2, h * 0.003); ctx.strokeStyle = "#fff"; ctx.stroke();
  const tip = { x: to.x - ux * h * 0.024, y: to.y - uy * h * 0.024 }, neck = { x: tip.x - ux * head, y: tip.y - uy * head };
  for (const [col, extra] of [["rgba(5,8,15,0.75)", h * 0.005], ["#fde047", 0]] as const) {
    ctx.strokeStyle = ctx.fillStyle = col;
    ctx.lineWidth = Math.max(3, h * 0.0085) + extra;
    ctx.setLineDash([h * 0.016, h * 0.011]);
    ctx.beginPath(); ctx.moveTo(from.x, from.y); ctx.lineTo(neck.x, neck.y); ctx.stroke();
    ctx.setLineDash([]);
    if (extra) continue;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(neck.x - uy * head * 0.6, neck.y + ux * head * 0.6);
    ctx.lineTo(neck.x + uy * head * 0.6, neck.y - ux * head * 0.6);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
