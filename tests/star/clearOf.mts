/** M26: a marker is never drawn on top of you in a header or volley. Run: npx tsx tests/star/clearOf.mts */
import { AIR_ROOM_M, clearOf } from "../../lib/star/clearOf";

let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(`${ok ? "  ok " : "FAIL "} ${what}`); };
const you = { x: 34, y: 11 };
let near = 0, jump = 0;
for (let a = 0; a < 360; a += 7) {
  let last: { x: number; y: number } | null = null;
  for (let r = 3; r >= 0.05; r -= 0.05) {
    const p = clearOf(you, { x: you.x + Math.cos(a) * r, y: you.y + Math.sin(a) * r });
    if (Math.hypot(p.x - you.x, p.y - you.y) < AIR_ROOM_M - 1e-6) near++;
    if (last && Math.hypot(p.x - last.x, p.y - last.y) > 0.051) jump++;
    last = p;
  }
}
check(near === 0, "nobody inside the room, from any side");
check(jump === 0, "a man walking in slides to a stop at its edge, he never jumps");
const same = clearOf(you, you);
check(Math.hypot(same.x - you.x, same.y - you.y) >= AIR_ROOM_M - 1e-9, "even a man on the very same spot");
const far = { x: 40, y: 20 };
check(clearOf(you, far) === far, "everyone else stays where he is");
if (bad) process.exit(1);
console.log("PASS clear of you");
