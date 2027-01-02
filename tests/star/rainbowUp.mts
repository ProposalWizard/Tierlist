/** The rainbow flick always leaves the ground, however slow the phone draws (a long frame must not step over the launch). npx tsx tests/star/rainbowUp.mts */
import assert from "node:assert";
import { newCarry, stepCarry, skillCarry } from "../../lib/star/carry";
import { INPUTS } from "../../lib/star/skillInputs";
import { mulberry32 } from "../../lib/star/season";
const input = INPUTS.find((i) => i.id === "rainbow")!;
for (const fps of [60, 45, 30, 20]) {
  let asked = 0, up = 0;
  for (let i = 0; i < 100; i++) {
    const c = newCarry({ you: { x: 34, y: 45 }, ball: { x: 34, y: 44.4 }, men: [], mates: [], keeper: { x: 34, y: 1 }, test: { technique: 90, pace: 65, opp: 45 }, rng: mulberry32(i + 1) } as never);
    const dt = () => (1 / fps) * (0.9 + 0.2 * ((i * 37 % 100) / 100)); c.stick = { x: 0, y: -1 };
    for (let t = 0; t < 0.7 + i * 0.003; t += dt()) stepCarry(c, dt());
    skillCarry(c, { input, side: 1 } as never, false); let air = false, did = false;
    for (let t = 0; t < 1.6 && !c.end; t += dt()) { stepCarry(c, dt()); did ||= c.move?.id === "rainbow"; air ||= !!c.air; }
    if (did) { asked++; if (air) up++; }
  }
  console.log(`${fps} frames a second: ball up ${up} of ${asked}`); assert(asked > 80 && up === asked);
}
console.log("rainbowUp: ok");
