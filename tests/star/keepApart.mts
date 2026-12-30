/** NO MAN STANDS IN ANOTHER on your dribble run (lib/star/style3d/keepApart.ts, RUL-3D-005). */
import { APART, chasePace, stepAside, type Stands } from "../../lib/star/style3d/keepApart";

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.error("  ✗ " + m); } else console.log("  ✓ " + m); };
const DT = 1 / 60, S = 1, dist = (a: Stands, b: Stands) => Math.hypot(a.x - b.x, a.y - b.y);

{
  // four beaten men after you, all from one spot, and you stop
  const you: Stands = { x: 0, y: 0, size: S, holds: true, you: true };
  const men: Stands[] = [0, 1, 2, 3].map((i) => ({ x: 0.1 * i, y: 6, size: S, holds: false }));
  let vy = 6, worst = 9, step = 0;
  for (let t = 0; t < 4; t += DT) {
    vy *= t > 1.5 ? Math.exp(-3 * DT) : 1; you.y -= vy * DT;
    const go = stepAside([you, ...men], DT);
    men.forEach((m, i) => {
      const dx = you.x - m.x, dy = you.y - m.y, d = Math.hypot(dx, dy), v = chasePace(d, (0 * dx - vy * dy) / d, 7), was = { x: m.x, y: m.y };
      m.x += (dx / d) * v * DT + go[i + 1].x; m.y += (dy / d) * v * DT + go[i + 1].y;
      step = Math.max(step, Math.hypot(m.x - was.x, m.y - was.y) / DT);
    });
    if (t > 0.6) { for (let i = 0; i < 4; i++) { worst = Math.min(worst, dist(you, men[i])); for (let j = 0; j < i; j++) worst = Math.min(worst, dist(men[i], men[j])); } }
  }
  ok(worst > 0.6, `four men after you: never nearer than ${worst.toFixed(2)} m, middle to middle`);
  ok(step < 10, `nobody is thrown aside (fastest ${step.toFixed(1)} m/s)`);
  ok(men.every((m) => dist(m, you) < 3.5), "and they still come after you");
}
{
  const a: Stands = { x: 1, y: 1, size: S, holds: true }, b: Stands = { x: 1.2, y: 1, size: S, holds: true };
  ok(stepAside([a, b], DT).every((o) => o.x === 0 && o.y === 0), "a tackle is never pulled apart");
  const c: Stands = { x: 3, y: 1, size: S, holds: false };
  ok(stepAside([a, c], DT)[1].x === 0, "a man with room stays where he is");
  const [p, q] = stepAside([{ ...c }, { ...c }], DT);
  ok(p.x < 0 && q.x > 0 && Math.abs(p.x) <= APART.max * DT + 1e-9, "two on the very same spot part");
}
if (fails) { console.error(`\n${fails} failed`); process.exit(1); }
console.log("\nall good");
