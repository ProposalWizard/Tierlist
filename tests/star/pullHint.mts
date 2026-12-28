import { pullHintLine } from "../../lib/star/pullHint";
/** The first chance's arrow (M2): away from the goal, inside the picture, above the words. */
let bad = 0;
const W = 366, H = 700, goal = { x: 183, y: 40 };
for (let x = 10; x <= 356; x += 15) for (let y = 150; y <= 560; y += 15) {
  const { from, to } = pullHintLine({ x, y }, goal, W, H);
  if (to.x < W * 0.08 - 1e-6 || to.x > W * 0.92 + 1e-6 || to.y > H * 0.87 + 1e-6 || to.y <= from.y || Math.hypot(to.x - x, to.y - y) < H * 0.05) { bad++; console.error("FAIL", x, y, to); }
}
if (bad) process.exit(1);
console.log("PASS pull hint");
