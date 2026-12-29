/**
 * EVERY HEAD YOU CAN CHOOSE HAS ITS PICTURE (29 Dec 2026: nine new haircuts reached Settings → Your look with no picture file,
 * and showed as broken pictures). The picker is components/star/HeadPicker.tsx, in the player maker and in Settings.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { TOON_HEAD_LABEL, TOON_PLAYER_HEADS, toonHeadPicture } from "../../lib/star/style3d/toon/bodies";
import { BOOT_FAMILY } from "../../lib/star/wearables";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const seen = new Map<string, string>();
for (const h of TOON_PLAYER_HEADS) {
  const f = `public${toonHeadPicture(h)}`, name = `${TOON_HEAD_LABEL[h]} (${h})`;
  if (!existsSync(f)) { check(false, `${name} has no picture: node scripts/people3d/head-pictures.mjs ${h}`); continue; }
  const b = readFileSync(f), bytes = b.toString("base64");
  check(b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP", `${name}: ${f} is not a webp picture`);
  check(statSync(f).size < 20_000, `${name}: ${f} is too heavy (${statSync(f).size} bytes; the row loads them all)`);
  check(!seen.has(bytes), `${name} has the same picture as ${seen.get(bytes)}`);
  seen.set(bytes, name);
}
// the shop's boots, chosen by picture the same way (BootPicture.tsx)
for (const b of Object.keys(BOOT_FAMILY)) for (let l = 1; l <= 5; l++) check(existsSync(`public/shop/boot-${b}-L${l}.webp`), `boot ${b} level ${l} has no picture`);

if (problems.length) { console.error("headPictures: FAILED\n  " + problems.join("\n  ")); process.exit(1); }
console.log(`headPictures: all ${seen.size} heads you can choose have their picture`);
