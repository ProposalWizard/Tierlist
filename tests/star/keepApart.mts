/** NO MAN STANDS IN ANOTHER on your dribble run (lib/star/style3d/keepApart.ts, RUL-3D-005). */
import { APART, both, clearLens, DODGE, dropOff, easeOff, roomFor, seenFrom, stepAside, type Stands } from "../../lib/star/style3d/keepApart";

let fails = 0;
const ok = (c: boolean, m: string) => { if (!c) { fails++; console.error("  ✗ " + m); } else console.log("  ✓ " + m); };
const DT = 1 / 60, S = 1, dist = (a: Stands, b: Stands) => Math.hypot(a.x - b.x, a.y - b.y);

{
  // four men beaten one after another, from one spot right in front of you, the lens 7 m behind you; you run on and then stop
  const you: Stands = { x: 0, y: 0, size: S, holds: true, you: true };
  const men: Stands[] = [0, 1, 2, 3].map((i) => ({ x: 0.1 * i - 0.15, y: 0.6, size: S, holds: false })), n = [0, 0], side = men.map((m) => (m.x < 0 ? 1 : -1) as 1 | -1), nth = side.map((d) => n[d > 0 ? 1 : 0]++);
  let vy = 6, worst = 9, step = 0, inWay = 0, frames = 0, at1 = 9;
  for (let t = 0; t < 4; t += DT) {
    vy *= t > 1.5 ? Math.exp(-3 * DT) : 1; you.y -= vy * DT;
    const lens = { x: you.x, y: you.y + 7 }, go = stepAside([you, ...men], DT);
    men.forEach((m, i) => {
      const d = dropOff(lens, you, m, side[i], nth[i], vy), c = clearLens(lens, you, m, side[i], DT), was = { x: m.x, y: m.y };
      const o = both(go[i + 1], c, DT);
      m.x += d.x * DT + o.x; m.y += d.y * DT + o.y;
      step = Math.max(step, Math.hypot(m.x - was.x, m.y - was.y) / DT);
    });
    if (Math.abs(t - 1) < DT / 2) at1 = Math.min(...men.map((m) => seenFrom(lens, you, m).behind));
    if (t > 0.6) {
      frames++; if (men.some((m) => { const s = seenFrom(lens, you, m); return s.behind > 0 && s.behind < 7 && Math.abs(s.out) < 0.9; })) inWay++;
      for (let i = 0; i < 4; i++) { worst = Math.min(worst, dist(you, men[i])); for (let j = 0; j < i; j++) worst = Math.min(worst, dist(men[i], men[j])); }
    }
  }
  ok(at1 >= 3, `a second after, the nearest beaten man is ${at1.toFixed(1)} m behind you`);
  ok(inWay === 0, `nobody between the lens and you (${inWay} of ${frames} pictures)`);
  ok(worst > 0.6, `never nearer to you or each other than ${worst.toFixed(2)} m`);
  ok(step < 8, `nobody is thrown aside (fastest ${step.toFixed(1)} m/s)`);
}
{
  const a: Stands = { x: 1, y: 1, size: S, holds: true }, b: Stands = { x: 1.2, y: 1, size: S, holds: true };
  ok(stepAside([a, b], DT).every((o) => o.x === 0 && o.y === 0), "a tackle is never pulled apart");
  const c: Stands = { x: 3, y: 1, size: S, holds: false };
  ok(stepAside([a, c], DT)[1].x === 0, "a man with room stays where he is");
  const [p, q] = stepAside([{ ...c }, { ...c }], DT);
  ok(p.x < 0 && q.x > 0 && Math.abs(p.x) <= APART.max * DT + 1e-9, "two on the very same spot part");
}
{
  // you run past a man, onto a man, and turn round one who stands there: he is never drawn moving faster than a step, and never touches you
  let fast = 0, near = 9;
  for (const [x0, vx, vy] of [[0.9, 0, -6], [-0.7, 0.4, -7], [1.05, 0, -3], [0.2, 1.5, -5]] as const) {
    const him = { x: 0, y: 0 }, you = { x: x0, y: 4 }; let off = { x: 0, y: 0 };
    for (let t = 0; t < 1.6; t += DT) {
      you.x += vx * DT; you.y += vy * DT; const x = you.x - him.x, y = you.y - him.y, d = Math.hypot(x, y); if (d < 1.05) { you.x = him.x + (x / d) * 1.05; you.y = him.y + (y / d) * 1.05; } // (the match keeps this much)
      const o = easeOff(off, roomFor(him.x - you.x, him.y - you.y, -vx, -vy, off), DT); fast = Math.max(fast, Math.hypot(o.x - off.x, o.y - off.y) / DT); off = o;
      near = Math.min(near, Math.hypot(him.x + off.x - you.x, him.y + off.y - you.y));
    }
  }
  ok(fast <= DODGE.max + 1e-6, `he steps aside no faster than ${fast.toFixed(1)} m/s`); ok(near > 1.1, `never nearer to you than ${near.toFixed(2)} m, middle to middle`);
}
if (fails) { console.error(`\n${fails} failed`); process.exit(1); }
console.log("\nall good");
