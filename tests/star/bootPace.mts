/** NS-Flash really is the speed boot (O50): how far your legs carry you in a 3 second sprint. */
import assert from "node:assert";
import { BOOTS_ALL_LEVELS } from "../../lib/star/shopData";
import { bootPace } from "../../lib/star/bootPace";
import { newLegs, stepLegs } from "../../lib/star/legs";
const run = (pace: number) => { const l = newLegs({ pace, energy: 100 }), p = { x: 34, y: 0 }; for (let i = 0; i < 180; i++) stepLegs(l, p, { x: 0, y: 1 }, true, 1 / 60); return p.y; };
const flash = BOOTS_ALL_LEVELS.filter((b) => b.id.startsWith("speed"));
for (const f of flash) for (const b of BOOTS_ALL_LEVELS) if (b.level === f.level && b !== f) assert(bootPace(f) > bootPace(b), `${f.id} is quicker than ${b.id}`);
assert.equal(bootPace({ ...flash[0], matches: 0 }), 0, "a worn out pair gives nothing");
assert.equal(bootPace(null), 0);
const bare = run(60);
for (const f of flash) { const gain = run(60 + bootPace(f)) - bare; assert(gain > 0.3 && gain < 2, `level ${f.level}: ${gain.toFixed(2)} m`); console.log(`Flash level ${f.level}: ${gain.toFixed(2)} m further in 3 s (${bare.toFixed(1)} m without)`); }
console.log("bootPace: all checks pass");
