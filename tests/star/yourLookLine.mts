/** Settings → Your look: the line under your picture (card F7).   npx tsx tests/star/yourLookLine.mts */
import { yourLookLine } from "../../lib/star/yourLookLine";
import { barberCut } from "../../lib/star/barber";
let bad = 0;
const eq = (a: string, b: string) => { if (a !== b) { bad++; console.log("FAIL", JSON.stringify(a), "should be", JSON.stringify(b)); } };
const c = { season: 4, week: 3, player: { firstName: "A", lastName: "B", age: 24, head3d: "h2", body3d: "c1", hairColour: "brown" } } as unknown as Parameters<typeof yourLookLine>[0];
eq(yourLookLine(c), "Quiff, slim build, brown hair");
eq(yourLookLine({ ...c, player: { ...c.player, head3d: "h3", age: 16 } } as typeof c), "Crop, slim build, brown hair");
const cut = barberCut({ ...c, money: 1e9, contract: { wage: 1000 } } as never, "fade", 0, "h2");
// (a style the barber has put away, RUL-3D-026: refused, your own cut stays)
eq(yourLookLine(cut.career ?? c), "Quiff, slim build, brown hair");
if (bad) process.exit(1);
console.log("yourLookLine: ok");
