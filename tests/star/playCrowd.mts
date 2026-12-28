import { CROWD_AT, CROWD_LIGHT, CROWD_SKINS, PLAY_CROWD, crowdPeople, crowdShapes, crowdSize, limbsFor, shirtOf } from "../../lib/star/style3d/real/playCrowd";

/**
 * The crowd behind the goal is people (25 Dec 2026: "rows of brown and pink bricks behind the goal, not people"):
 *  1. every place in the picture has one whole person, with a round head above his shoulders;
 *  2. there is a gap between neighbours' heads, and the rows are not in line;
 *  3. every skin tone is there, and hats, long hair, scarves;
 *  4. a few hold an arm or a scarf up, over their own head and inside their own row's reach;
 *  5. a white end does not outshine a red one, and a navy one can still be seen.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const P = PLAY_CROWD, A = CROWD_AT, people = crowdPeople(), size = crowdSize();

check(people.length === P.people * P.strips, `one person a place (${people.length})`);
check(JSON.stringify(people) === JSON.stringify(crowdPeople()), "the same people every time");
check(size.w <= 2048 && size.h <= 2048, `a picture any phone takes (${size.w} x ${size.h})`);
for (const p of people) {
  const where = `row ${p.strip}, place ${p.col}`, top = A.head + p.lift + 0.15;
  check(A.head + p.lift - A.headR > A.shoulder + p.lift * 0.6, `${where}: the head is above the shoulders`);
  check(top + 0.012 < P.stripH, `${where}: his whole head is inside his row (${top.toFixed(2)} m of ${P.stripH})`);
  check(p.wide > A.headR * 2 * 1.7, `${where}: shoulders wider than the head`);
  const next = people.find((q) => q.strip === p.strip && q.col === p.col + 1);
  if (next) check((next.col + next.at - p.col - p.at) * P.manW > A.headR * 2 + 0.12, `${where}: a gap before the next head`);
}
for (let s = 0; s < P.strips; s++) {
  const row = people.filter((p) => p.strip === s), lifts = row.map((p) => p.lift);
  check(Math.max(...lifts) - Math.min(...lifts) > 0.04, `row ${s}: not one height`);
}
CROWD_SKINS.forEach((c, i) => check(people.filter((p) => p.skin === i).length >= 8, `skin ${c} is there`));
for (const h of ["hair", "long", "bald", "hat"] as const) check(people.some((p) => p.head === h), `somebody with ${h}`);
const scarves = people.filter((p) => p.scarf).length / people.length;
check(scarves > 0.08 && scarves < 0.35, `a scarf here and there (${(100 * scarves).toFixed(0)}%)`);
check(crowdShapes().every((s) => s.k === "e" ? s.rx > 0 && s.ry > 0 : s.pts.length >= 6 && s.pts.every(Number.isFinite)), "every shape can be drawn");

let up = 0, n = 0;
for (const p of people) for (let i = 0; i < 100; i++) {
  n++;
  const bits = limbsFor(p, i / 100);
  if (!bits) continue;
  up++;
  const u0 = p.col / P.people, u1 = (p.col + 1) / P.people, v0 = p.strip / P.strips, v1 = (p.strip + 1) / P.strips;
  check(bits.every((b) => b.u0 >= u0 && b.u1 <= u1 && b.v0 >= v0 && b.v1 <= v1), `row ${p.strip}, place ${p.col}: an arm is the colour of his own shirt and hand`);
  check(Math.max(...bits.map((b) => b.y1)) > A.head + p.lift + A.headR, `row ${p.strip}, place ${p.col}: held up over his head`);
  check(bits.every((b) => Math.max(b.y0, b.y1) < 1.5 && Math.abs(b.x0) < 0.5 && Math.abs(b.x1) < 0.5), `row ${p.strip}, place ${p.col}: within his reach`);
}
check(up / n > 0.03 && up / n < 0.12, `a few hold something up (${(100 * up / n).toFixed(1)}%)`);

const luma = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
const lin = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((s) => s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)) as [number, number, number];
const white = shirtOf(lin("#ffffff")), red = shirtOf(lin("#d62828")), navy = shirtOf(lin("#132257")), black = shirtOf(lin("#111111"));
check(luma(white) < luma(lin("#ffffff")) * 0.6, `white is calmed (${luma(white).toFixed(2)})`);
check(luma(navy) > luma(lin("#132257")) * 1.5 && luma(black) > luma(lin("#111111")) * 1.5, "navy and black are lifted");
check(red[0] > 6 * red[1] && navy[2] > 2 * navy[0], "and each is still its own colour");
for (const [t, l] of Object.entries(CROWD_LIGHT)) check(l.gain.every((v) => v > 0 && v < 1) && l.toe > 0 && l.toe <= 1 && l.skin[0] > 0 && l.skin[0] <= 1 && l.skin[1] > 0 && l.skin[1] <= 1 && l.floor.every((v) => v >= 0 && v < 0.1), `${t}: sane light`);

if (problems.length) { console.error("FAIL playCrowd\n- " + Array.from(new Set(problems)).slice(0, 20).join("\n- ")); process.exit(1); }
console.log(`PASS playCrowd (${people.length} people, ${(100 * up / n).toFixed(1)}% with an arm or a scarf up)`);
