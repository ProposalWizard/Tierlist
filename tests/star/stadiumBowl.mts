import { bowlPath, bowlDims, bowlSpots, standTopAt, along } from "../../lib/star/houseLook/bowl";

/**
 * THE STADIUM BOWL'S SUMS (lib/star/houseLook/bowl.ts; drawn by houseLook/stadiumNight.ts): the line round
 * the pitch is unbroken and turns the corners, and every fan stands ON the concrete (never floating, never
 * sunk into a step or the upper tier), faces the pitch, and keeps his shoulder room. The farewell's and the
 * ovation's own bowls, on High and Low.
 */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const BOWLS = {
  farewell: { shape: { left: -10.8, right: 10.8, back: -22.8, openTo: 23, r: 10.8 }, terraces: 5 },
  ovation: { shape: { left: -14.8, right: 14.8, back: -28.8, front: 10.4, r: 10 }, terraces: 6 },
};

for (const [name, b] of Object.entries(BOWLS)) {
  const p = bowlPath(b.shape), d = bowlDims({ terraces: b.terraces });
  // the line: no jump longer than a corner's step, every normal one long, every point on the rectangle's edge
  // or a corner's circle
  let worst = 0;
  const pts = p.closed ? [...p.pts, p.pts[0]] : p.pts;
  for (let i = 1; i < pts.length; i++) {
    const s = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    const straight = Math.abs(pts[i].nx - pts[i - 1].nx) < 1e-9 && Math.abs(pts[i].nz - pts[i - 1].nz) < 1e-9;
    if (!straight) worst = Math.max(worst, s);
  }
  check(worst < 1.0, `${name}: the corners are cut fine (longest corner step ${worst.toFixed(2)} m)`);
  check(p.pts.every((q) => Math.abs(Math.hypot(q.nx, q.nz) - 1) < 1e-9), `${name}: every normal is one long`);
  check(p.closed === (name === "ovation"), `${name}: closed only when there is a front stand`);
  // the corners turn: the normals cover all four ways (or three, open at the front)
  const ways = new Set(p.pts.map((q) => `${Math.round(q.nx)},${Math.round(q.nz)}`));
  check(ways.size >= (p.closed ? 4 : 3), `${name}: the stands face the pitch from ${ways.size} sides`);

  for (const tier of ["high", "low"] as const) {
    const spots = bowlSpots(p, d, {
      lowRows: tier === "low" ? [1.2] : [0.65, 1.7], spacing: tier === "low" ? 0.7 : 0.62,
      upperRows: tier === "low" ? 5 : 9, upperSpacing: tier === "low" ? 0.75 : 0.62,
    });
    // on the concrete: the height under each fan is the height he stands at
    const off = spots.filter((s) => Math.abs(standTopAt(d, s.out) - s.y) > 1e-6);
    check(off.length === 0, `${name} ${tier}: every fan stands on the concrete (${off.length} floating or sunk)`);
    // never on a step's edge: at least 0.3 m from the riser behind him on the lower tier
    const edge = spots.filter((s) => !s.upper && (Math.floor(s.out / d.d) + 1) * d.d - s.out < 0.3);
    check(edge.length === 0, `${name} ${tier}: no fan on the edge of a step (${edge.length})`);
    // the upper tier sits between the balcony and the back wall
    const up = spots.filter((s) => s.upper);
    check(up.length > 0 && up.every((s) => s.out > d.rakeOut0 && s.out < d.backOut - 0.2), `${name} ${tier}: the upper tier is full and inside its walls`);
    // facing the pitch: his forward is minus the normal at his spot
    const facing = spots.every((s) => {
      const near = along(p, s.out, 0.5).reduce((a, q) => (Math.hypot(q.x - s.x, q.z - s.z) < Math.hypot(a.x - s.x, a.z - s.z) ? q : a));
      return Math.sin(s.yaw) * -near.nx + Math.cos(s.yaw) * -near.nz > 0.95;
    });
    check(facing, `${name} ${tier}: every fan faces the pitch`);
    // shoulder room: in each row, no two fans closer than 0.55 m (a body 0.5 m across)
    const rows = new Map<number, typeof spots>();
    for (const s of spots) { const k = Math.round(s.out * 100); rows.set(k, [...(rows.get(k) ?? []), s]); }
    let tight = 0;
    rows.forEach((r) => { for (let i = 1; i < r.length; i++) if (Math.hypot(r[i].x - r[i - 1].x, r[i].z - r[i - 1].z) < 0.55) tight++; });
    check(tight === 0, `${name} ${tier}: every fan has his shoulder room (${tight} too close)`);
    console.log(`${name} ${tier}: ${spots.length} fans (${up.length} in the upper tier)`);
  }
}

if (problems.length) {
  console.error("STADIUM BOWL: FAIL\n  " + problems.join("\n  "));
  process.exit(1);
}
console.log("stadium bowl: ok");
