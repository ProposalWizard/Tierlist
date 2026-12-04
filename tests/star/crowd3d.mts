import { CROWD_BUDGET, castCrowd, variantKinds, nearSpots, atlasLayout, atlasBytes, cardAngles, angleIndex, type CrowdSpot } from "../../lib/star/crowd3d/cast";

/**
 * THE CROWD KIT'S SUMS (lib/star/crowd3d/cast.ts, docs/plans/CROWD.md) — the parts that need no graphics chip:
 * the same seed casts the same crowd, the looks share out as asked, the real people are the nearest spots,
 * every tier's baked picture fits in one 1024 square (High) or less, and a card shows the right side of a person
 * from every direction (front half, back half, the three angles round his back, every side).
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const deg = (d: number) => (d * Math.PI) / 180;

// ── the cast: the same seed, the same crowd; a different seed, a different one ──
{
  const a = castCrowd(7, 200, { mix: { women: 0.25, kids: 0.12 }, dress: "fan", variants: 6 });
  const b = castCrowd(7, 200, { mix: { women: 0.25, kids: 0.12 }, dress: "fan", variants: 6 });
  const c = castCrowd(8, 200, { mix: { women: 0.25, kids: 0.12 }, dress: "fan", variants: 6 });
  check(JSON.stringify(a) === JSON.stringify(b), "the same seed casts the same crowd");
  check(JSON.stringify(a) !== JSON.stringify(c), "another seed casts another crowd");
  const women = a.filter((m) => m.kind === "woman").length / a.length, kids = a.filter((m) => m.kind === "kid").length / a.length;
  check(Math.abs(women - 0.25) < 0.1 && Math.abs(kids - 0.12) < 0.08, `the mix is near what was asked (women ${women.toFixed(2)}, kids ${kids.toFixed(2)})`);
  check(a.every((m) => m.rate >= 0.85 && m.rate <= 1.15 && m.phase >= 0 && m.phase < 1), "phases 0..1, rates near 1 (nobody claps on the same beat)");
  const smart = castCrowd(7, 200, { mix: { women: 0.4, kids: 0.3 }, dress: "smart", variants: 6 });
  check(smart.every((m) => m.kind !== "kid"), "no kids in evening dress");
}

// ── the looks: shared out evenly (four looks at 25% women: one woman) ──
{
  const k = variantKinds(3, 0, 4, { women: 0.25, kids: 0 }, "fan");
  check(k.length === 4 && k.filter((x) => x === "woman").length === 1, `four looks at a quarter women: one woman (${k.join(",")})`);
}

// ── the real people: the nearest spots to the focus, skipped ones never ──
{
  const spots: CrowdSpot[] = Array.from({ length: 40 }, (_, i) => ({ x: i - 20, y: 0, z: 0, yaw: 0 }));
  const n = nearSpots(spots, [0, 0, 0], 5, (s) => s.x === 0);
  check(n.length === 5 && !n.includes(20), "five nearest, the skipped one left out");
  check(n.every((i) => Math.abs(spots[i].x) <= 3), `the nearest are the middle ones (${n.map((i) => spots[i].x).join(",")})`);
}

// ── the baked picture: every tier's cells fit, High in one 1024 square ──
{
  for (const tier of ["low", "medium", "high"] as const) {
    const B = CROWD_BUDGET[tier];
    const cells = B.variants * 3 * cardAngles("front").n;
    const L = atlasLayout(cells, B.cell);
    check(L.cols * L.rows >= cells, `${tier}: ${cells} cells fit (${L.cols} x ${L.rows})`);
    check(L.w <= 1024 && L.h <= 1024, `${tier}: one picture of at most 1024 a side (${L.w} x ${L.h})`);
    check((L.w & (L.w - 1)) === 0 && (L.h & (L.h - 1)) === 0, `${tier}: power-of-two sides`);
  }
  check(atlasBytes(1024, 1024) === Math.round(1024 * 1024 * 4 * 4 / 3), "a picture's memory: four bytes a pixel and its mip levels");
}

// ── the angles: the right side of a person from every direction ──
{
  const front = cardAngles("front"), back = cardAngles("back"), rear = cardAngles("rear"), full = cardAngles("full");
  // rel: the line to the camera against his facing (0 = the camera straight in front of him)
  check(angleIndex(0, front) === 2, "front: seen straight on, the middle cell");
  check(angleIndex(deg(90), front) === 4 && angleIndex(deg(-90), front) === 0, "front: side on, the end cells");
  check(angleIndex(deg(170), front) === 4, "front: from behind, held at the side cell (stands are never seen from behind)");
  check(angleIndex(deg(180), back) === 2 && angleIndex(deg(-180), back) === 2, "back: straight behind, the middle cell, either side of the seam");
  check(angleIndex(deg(-170), back) === 2 && angleIndex(deg(170), back) === 2, "back: just either side of straight behind, still the middle");
  check(angleIndex(deg(90), back) === 0 && angleIndex(deg(-90), back) === 4, "back: side on, the end cells");
  check(angleIndex(deg(180), rear) === 1 && angleIndex(deg(135), rear) === 0 && angleIndex(deg(-135), rear) === 2, "rear: three cells round his back");
  check(angleIndex(deg(0), full) === 4 && angleIndex(deg(180), full) === 0 && angleIndex(deg(-180), full) === 0, "full: front and back");
  check(angleIndex(deg(30), front, true) === 4 - angleIndex(deg(30), front), "a flipped card mirrors the angle");
}

if (problems.length) {
  console.error("FAIL");
  for (const p of problems) console.error("  ✗ " + p);
  process.exit(1);
}
console.log("PASS — the crowd kit: the same seed casts the same crowd in the mix asked (no kids in evening dress), looks shared out evenly, the real people the nearest spots, every tier's baked picture one 1024 square or less, and each card shows the right side of a person from every direction (front, back, rear, full; mirrored when flipped)");
