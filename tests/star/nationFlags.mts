/** Every nation in the game shows a real flag: drawn (nationFlags.ts), or our own picture in public/flags (T29). */
import { existsSync } from "node:fs";
import { NATIONS } from "../../lib/star/intl/nations";
import { hasDrawnFlag } from "../../lib/star/nationFlags";
import { getFlagUrl } from "../../lib/nationalities";

const files = new Map<string, string>();
const bad: string[] = [];
let drawn = 0;
for (const n of NATIONS) {
  if (hasDrawnFlag(n.name)) { drawn++; continue; }
  const url = getFlagUrl(n.name);
  if (!url || !existsSync(`public${url}`)) bad.push(`${n.name}: no flag`);
  else if (files.has(url)) bad.push(`${n.name} and ${files.get(url)} share ${url}`);
  else files.set(url, n.name);
}
if (bad.length) { console.error(`nationFlags: FAIL\n - ${bad.join("\n - ")}`); process.exit(1); }
console.log(`PASS nationFlags: ${NATIONS.length} nations, ${drawn} drawn, ${files.size} from our own flag pictures, none missing`);
