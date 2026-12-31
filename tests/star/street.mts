// Your street (lib/star/drive3d/street.ts): real sizes against a 1.8 m man, no two fronts alike side by side, nothing
// standing in the road or in a doorway's way, and light enough for a phone.
import assert from "node:assert/strict";
import * as THREE from "three";
import { buildRoute, offsetAt, ROAD_HALF } from "../../lib/star/drive3d/route";
import { buildStreet, CAR_AT, frontAt, HALF_DEEP, HOUSE_OFF, STREET_SIZES, type Lot } from "../../lib/star/drive3d/street";

const MAN = 1.8;
assert.ok(STREET_SIZES.brick[0] < MAN / 7 && STREET_SIZES.brick[1] < MAN / 20, "bricks at their real size");
assert.ok(STREET_SIZES.door[1] > MAN + 0.2 && STREET_SIZES.door[1] < MAN * 1.25, "a door a man walks through");
assert.ok(STREET_SIZES.eaves / MAN > 2.7 && STREET_SIZES.eaves / MAN < 3.2, "two floors");

const R = buildRoute([{ kind: "street", len: 100, speed: 14 }], 1, { x: 0, z: 0, h: 0 });
const make = (low: boolean, step: 0 | 1 | 2 | 3) => {
  const lots: Lot[] = [];
  for (let i = 0; 6 + i * 12.5 < 95; i++) for (const side of [1, -1]) {
    const s = 6 + i * 12.5, p = offsetAt(R, s, side * HOUSE_OFF), o = { mine: i === 0 && side > 0, car: (i === 1 && side < 0) || (i === 3 && side > 0), shop: i === 2 && side < 0 };
    lots.push({ i, s, side, x: p.x, z: p.z, ry: p.h + (side > 0 ? -Math.PI / 2 : Math.PI / 2), kind: frontAt(i, side, o), mine: o.mine, car: o.car });
  }
  return { lots, street: buildStreet(THREE, { R, lots, lamps: [], from: 0, to: 100, seed: 3, step, low, aniso: 4, boarded: step ? 0 : 0.3, toLet: 0.1, mouth: () => false }) };
};
const { lots, street } = make(false, 2);
for (const L of lots) for (const M of lots) if (L.side === M.side && M.i === L.i + 1) assert.notEqual(L.kind, M.kind, `next door alike at ${L.i}`);
for (let i = 0; i < 8; i++) assert.notEqual(frontAt(i, 1), frontAt(i, -1), "opposite alike");
assert.ok(new Set(lots.map((l) => l.kind)).size >= 5, "five sorts of front or more");
assert.equal(lots.filter((l) => l.kind === "shop").length, 1);
// nothing stands on the road or the pavement (x is off the road here)
for (const s of street.solids) { const [x, half] = s.k === "circle" ? [s.x, s.r] : s.k === "box" ? [s.x, Math.min(s.hx, s.hz)] : [99, 0]; assert.ok(Math.abs(x) - half >= ROAD_HALF + 2.2 - 0.35, `in the way at ${x}`); }
// the neighbour's car beside its house, clear of the pavement
assert.ok(HOUSE_OFF - HALF_DEEP - CAR_AT.z - 2.15 > ROAD_HALF + 2.2, "the parked car's tail is over the pavement");
const n = street.tris(), l = make(true, 2).street.tris(), sum = (a: number[]) => a.reduce((p, q) => p + q, 0);
console.log("street triangles", n, "low", l);
assert.ok(sum(n) < 14000, `medium ${sum(n)}`); assert.ok(sum(l) < 7500, `low ${sum(l)}`);
make(false, 0); make(false, 3);
console.log("street: ok");
