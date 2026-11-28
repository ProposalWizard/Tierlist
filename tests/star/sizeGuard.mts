/**
 * THE SIZE GUARD (scripts/size-guard.mjs, lag plan item A, 28 Nov 2026): every 3D place is under
 * its byte budget today; a place that grows over it, a place whose folder vanished, and a first
 * load over its ceiling each fail with a clear message; a packed twin counts once.
 *   npx tsx tests/star/sizeGuard.mts
 */
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

// @ts-expect-error plain .mjs, no types
const G = await import("../../scripts/size-guard.mjs");
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

// ── today: every place under budget, and every budget at most 10% over what it measures ──
const rows = G.checkPlaces() as { id: string; kb: number; budgetKB: number; over: boolean; empty: boolean }[];
check(rows.length >= 8, `the budgets cover the places (${rows.length})`);
for (const r of rows) {
  check(!r.over && !r.empty, `${r.id}: ${r.kb} KB of ${r.budgetKB} KB`);
  check(r.budgetKB <= r.kb * 1.1 + 50, `${r.id}'s ceiling (${r.budgetKB} KB) sits close to what it measures (${r.kb} KB)`);
}
const run = (args: string[], cwd?: string) => spawnSync("node", [join(process.cwd(), "scripts/size-guard.mjs"), ...args], { encoding: "utf8", cwd });
const ok = run([]);
check(ok.status === 0, `the guard passes on the repo (exit ${ok.status}): ${ok.stderr}`);

// ── a fake repo: over budget, a twin counted once, a vanished folder, the first-load ceiling ──
const root = mkdtempSync(join(tmpdir(), "sizeguard-"));
try {
  mkdirSync(join(root, "public/star/garden3d"), { recursive: true });
  mkdirSync(join(root, "lib/star/places"), { recursive: true });
  writeFileSync(join(root, "public/star/garden3d/a.glb"), Buffer.alloc(300 * 1024));
  writeFileSync(join(root, "public/star/garden3d/a.ktx2.glb"), Buffer.alloc(500 * 1024));
  writeFileSync(join(root, "public/star/garden3d/b.webp"), Buffer.alloc(100 * 1024));
  const budgets = (garden: number, extra = {}) => writeFileSync(join(root, "lib/star/places/placeBudgets.json"), JSON.stringify({ places: { garden: { files: ["star/garden3d/"], budgetKB: garden }, ...extra }, firstLoad: { route: "/star-dev/page", budgetGzKB: 1 } }));
  budgets(700);
  const one = G.checkPlaces(root)[0];
  check(one.kb === 600 && one.files === 2, `a packed twin counts once, the bigger (got ${one.kb} KB in ${one.files} files)`);
  check(!one.over, "600 KB is under 700");
  budgets(550);
  check(G.checkPlaces(root)[0].over, "600 KB is over 550");
  // the CLI on the fake repo: copy the script beside it so ROOT is the fake repo
  mkdirSync(join(root, "scripts"), { recursive: true });
  writeFileSync(join(root, "scripts/size-guard.mjs"), (await import("node:fs")).readFileSync("scripts/size-guard.mjs"));
  const over = spawnSync("node", ["scripts/size-guard.mjs"], { encoding: "utf8", cwd: root });
  check(over.status === 1 && /SIZE GUARD: garden is 600 KB, over its 550 KB/.test(over.stderr), `over budget fails the build with the place named (exit ${over.status}): ${over.stderr.slice(0, 120)}`);
  budgets(700, { gone: { files: ["star/nowhere/"], budgetKB: 10 } });
  const gone = spawnSync("node", ["scripts/size-guard.mjs"], { encoding: "utf8", cwd: root });
  check(gone.status === 1 && /gone has no files/.test(gone.stderr), "a place whose folder vanished fails (no silent zero)");
  // first load: a fake build's manifests
  mkdirSync(join(root, ".next/static/chunks"), { recursive: true });
  const big = (await import("node:crypto")).randomBytes(40000); // does not squeeze: about 39 KB gzipped
  writeFileSync(join(root, ".next/static/chunks/main.js"), big);
  writeFileSync(join(root, ".next/static/chunks/page.js"), "console.log(1)");
  writeFileSync(join(root, ".next/build-manifest.json"), JSON.stringify({ rootMainFiles: ["static/chunks/main.js"] }));
  writeFileSync(join(root, ".next/app-build-manifest.json"), JSON.stringify({ pages: { "/star-dev/page": ["static/chunks/page.js", "static/css/x.css"] } }));
  const fl = G.firstLoad(root, "/star-dev/page");
  check(fl.files === 2 && fl.gzKB >= 1, `the first load reads the root and page chunks (${fl.files} files, ${fl.gzKB} KB gz)`);
  budgets(700);
  const flOver = spawnSync("node", ["scripts/size-guard.mjs", "--first-load"], { encoding: "utf8", cwd: root });
  check(flOver.status === 1 && /first download of \/star-dev\/page/.test(flOver.stderr), `a first load over its ceiling fails (exit ${flOver.status})`);
} finally { rmSync(root, { recursive: true, force: true }); }

if (problems.length) { console.log("FAIL\n - " + problems.join("\n - ")); process.exit(1); }
console.log(`sizeGuard: all checks passed (${rows.map((r) => `${r.id} ${r.kb}/${r.budgetKB}`).join(", ")} KB)`);
