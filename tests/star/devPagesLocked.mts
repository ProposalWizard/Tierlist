/**
 * Every test page has the team's lock (card D12: four were open to anyone with the address).
 * A page folder ending in -dev must have the DevGate in its own layout. The one exception is
 * the game itself, which lives in app/star-dev.
 *   npx tsx tests/star/devPagesLocked.mts
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";

const APP = new URL("../../app/", import.meta.url);
// star-dev is the game; draft-dev2 only sends you on to /draft-dev, which is locked.
const GAME = new Set(["star-dev", "draft-dev2"]);
const pages = readdirSync(APP).filter((d) => /-dev\d*$/.test(d) && !GAME.has(d));
const open = pages.filter((d) => {
  const f = new URL(`${d}/layout.tsx`, APP);
  return !existsSync(f) || !readFileSync(f, "utf8").includes("<DevGate");
});
if (pages.length < 20) { console.log(`only ${pages.length} test pages found: the test is looking in the wrong place`); process.exit(1); }
if (open.length) { console.log(`no lock on: ${open.join(", ")} (add a layout.tsx with <DevGate>, like app/star-dribble-dev)`); process.exit(1); }
console.log(`devPagesLocked: all ${pages.length} test pages have the team's lock`);
