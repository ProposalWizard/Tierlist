/** U20: "See it in the shop ›" in the 3D shop opens the aisle the item is really in (it was always Drip). */
import { aisleFor } from "../../lib/star/lifestyleLevels";
import { shopDisplays } from "../../lib/star/shop3d/catalogue";
import { LIFESTYLE_ALL_LEVELS, baseIdOf } from "../../lib/star/shopData";
import { styleGroupOf } from "../../lib/star/lifestyleLevels";

const problems: string[] = [];
const displays = shopDisplays({}, { h: true });
for (const d of Object.values(displays)) for (const it of d.items) {
  const got = aisleFor(d.id, it.id);
  const item = LIFESTYLE_ALL_LEVELS.find((x) => baseIdOf(x) === it.id);
  const want = d.id === "boots" || d.id === "cans" ? d.id : item && styleGroupOf(item);
  if (got !== want) problems.push(`${d.id}/${it.id}: opens ${got}, the item is in ${want}`);
}
if (aisleFor("car", "suv") !== "cars") problems.push("a car opens Cars");
if (aisleFor("homes", "penthouse") !== "homes") problems.push("a home opens Homes");
if (aisleFor("counter", "rolex") !== "drip" || aisleFor("counter", "smartwatch") !== "gadgets") problems.push("a watch opens the aisle it is sold in");
if (problems.length) { console.error("FAIL"); problems.forEach((p) => console.error("  ✗ " + p)); process.exit(1); }
console.log("PASS — every item in the 3D shop opens its own aisle");
