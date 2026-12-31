/**
 * NO STATSBOMB DATA OR CODE is left anywhere (its licence forbids a paid game;
 * rebuilt on Wyscout's CC BY data, 19 Oct 2026). Part 1 of realGoals.mts until
 * 25 Dec 2026. It reads every file, so every change has to pass it, and it
 * takes seconds: on its own a small change doesn't wait minutes for the goals.
 *
 * Run: npx tsx tests/star/noStatsbomb.mts
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

let failed = 0;
const ok = (c: boolean, what: string) => { if (!c) { failed++; console.error(`  FAIL ${what}`); } else console.log(`  ✓ ${what}`); };
/** The two tests that have to name it. */
const SELF = /(realGoals|noStatsbomb)\.mts$/;

{
  const bad: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (/statsbomb|kane-moments/i.test(f)) bad.push(p);
      if (statSync(p).isDirectory()) { if (f !== "node_modules" && !f.startsWith(".")) walk(p); continue; }
      if (!/\.(ts|tsx|mts|js|mjs|py|json)$/.test(f)) continue;
      const src = readFileSync(p, "utf8");
      if (/statsbombShots|data\/statsbomb|statsbomb\/open-data|statsbomb-shots|kane-moments\.json/.test(src) && !SELF.test(p)) bad.push(p);
    }
  };
  for (const d of ["app", "components", "lib", "public", "data", "scripts", "tools"]) walk(d);
  ok(bad.length === 0, `no StatsBomb file, import or data path left${bad.length ? ` (found: ${bad.join(", ")})` : ""}`);

  // Sim rebuild piece 1 (21 Oct 2026): no number may be sourced to it either.
  // No source line in the game, its tests, its scripts or its patch notes may
  // name it (the old 360 tables too). History lives in SESSION_LOG.md,
  // data/opendata/LICENCES.md, the brain (and lib/teamRoom/brainBundle.json, its built copy)
  // and the dated plans under docs/.
  const named: string[] = [];
  const word = /stats\s*bomb|\bsb[- ]?360\b/i;
  const scan = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) { if (f !== "node_modules" && !f.startsWith(".") && p !== join("scripts", "brain")) scan(p); continue; }
      if (!/\.(ts|tsx|mts|js|mjs|py|json|html|md)$/.test(f) || SELF.test(p) || p.endsWith("brainBundle.json")) continue;
      readFileSync(p, "utf8").split("\n").forEach((line, i) => { if (word.test(line)) named.push(`${p}:${i + 1}`); });
    }
  };
  for (const d of ["app", "components", "lib", "tests", "scripts", "tools", "patch-notes", "data/realmoments"]) scan(d);
  ok(named.length === 0, `no line in the game, tests, scripts or patch notes is sourced to it${named.length ? ` (found: ${named.slice(0, 8).join(", ")}${named.length > 8 ? ", …" : ""})` : ""}`);
}

if (failed) { console.error(`\n${failed} FAILED`); process.exit(1); }
console.log("\nall passed");
