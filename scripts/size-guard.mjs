#!/usr/bin/env node
/**
 * THE SIZE GUARD (lag plan item A, 28 Nov 2026).
 *
 * Harry, 28 Nov: "we have to get really smart about how we are gonna stop lag." The career's first
 * download grew about 24% in six weeks (15 Oct to 28 Nov) and nothing noticed. This guard notices.
 *
 * Runs INSIDE `npm run build`, twice, the same way the one-engine guard does (not as a prebuild hook,
 * which a changed build command would skip):
 *   node scripts/size-guard.mjs               before `next build`: each 3D place's files (public/)
 *                                             against its byte budget
 *   node scripts/size-guard.mjs --first-load  after `next build`: the real first-load JavaScript of
 *                                             /star-dev (= /road-to-the-golden-ball), gzipped, against
 *                                             its ceiling (read from .next/app-build-manifest.json)
 * Budgets: lib/star/places/placeBudgets.json (one file). Ceilings only go down.
 * A file and its packed twin (x.glb + x.ktx2.glb) count once, the bigger one: a phone downloads one.
 * It only reads file sizes: a second or two. --json prints the numbers.
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BUDGETS = "lib/star/places/placeBudgets.json";
const KB = 1024;

export function readBudgets(root = ROOT) {
  return JSON.parse(readFileSync(join(root, BUDGETS), "utf8"));
}

function filesUnder(root, entry) {
  const p = join(root, "public", entry);
  if (!existsSync(p)) return [];
  const st = statSync(p);
  if (st.isFile()) return [{ path: entry, size: st.size }];
  const out = [];
  const walk = (dir, rel) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const f = join(dir, e.name), r = `${rel}${e.name}`;
      if (e.isDirectory()) walk(f, `${r}/`);
      else out.push({ path: r, size: statSync(f).size });
    }
  };
  walk(p, entry.endsWith("/") ? entry : `${entry}/`);
  return out;
}

/** Bytes a place costs: its files, a .ktx2 twin counted once (the bigger). */
export function placeBytes(root, files) {
  const byKey = new Map();
  for (const entry of files) for (const f of filesUnder(root, entry)) {
    const key = f.path.replace(/\.ktx2(\.glb)$/, "$1");
    byKey.set(key, Math.max(byKey.get(key) ?? 0, f.size));
  }
  let total = 0;
  for (const v of byKey.values()) total += v;
  return { bytes: total, files: byKey.size };
}

export function checkPlaces(root = ROOT) {
  const b = readBudgets(root);
  const rows = [];
  for (const [id, p] of Object.entries(b.places)) {
    const { bytes, files } = placeBytes(root, p.files);
    rows.push({ id, kb: Math.round(bytes / KB), budgetKB: p.budgetKB, files, over: bytes > p.budgetKB * KB, empty: files === 0 });
  }
  return rows;
}

/** The real first load of a route after `next build`: its chunks plus the shared root chunks, gzipped. */
export function firstLoad(root = ROOT, route) {
  const dir = join(root, ".next");
  const app = JSON.parse(readFileSync(join(dir, "app-build-manifest.json"), "utf8"));
  const build = JSON.parse(readFileSync(join(dir, "build-manifest.json"), "utf8"));
  const files = new Set([...(build.rootMainFiles ?? []), ...(app.pages?.[route] ?? [])].filter((f) => f.endsWith(".js")));
  let raw = 0, gz = 0;
  for (const f of files) { const buf = readFileSync(join(dir, f)); raw += buf.length; gz += gzipSync(buf).length; }
  return { route, files: files.size, rawKB: Math.round(raw / KB), gzKB: Math.round(gz / KB) };
}

function main() {
  const json = process.argv.includes("--json");
  const b = readBudgets();
  if (process.argv.includes("--first-load")) {
    const fl = b.firstLoad;
    let r;
    try { r = firstLoad(ROOT, fl.route); } catch (e) {
      console.error(`SIZE GUARD: could not read the build's manifests (.next/app-build-manifest.json): ${e.message}. Run it after next build.`);
      process.exit(1);
    }
    if (json) { console.log(JSON.stringify(r)); return; }
    if (!fl.budgetGzKB) { console.log(`[size guard] first load of ${fl.route}: ${r.gzKB} KB gzipped (${r.rawKB} KB raw, ${r.files} files); no ceiling set yet.`); return; }
    if (r.gzKB > fl.budgetGzKB) {
      console.error(`\nSIZE GUARD: the first download of ${fl.route} (/road-to-the-golden-ball) is ${r.gzKB} KB gzipped, over its ceiling of ${fl.budgetGzKB} KB (${r.rawKB} KB raw, ${r.files} files).\n` +
        `Something heavy joined the first screen's code. Load it when it is first needed instead (a lazyScreen, a dynamic import, or lib/star/lateData.ts for a big data file).\n` +
        `Ceilings only go down (${BUDGETS}); raising it needs Harry, Mikey or Leo's word.\n`);
      process.exit(1);
    }
    console.log(`[size guard] first load of ${fl.route}: ${r.gzKB} KB gzipped of ${fl.budgetGzKB} KB (${r.rawKB} KB raw).`);
    return;
  }
  const rows = checkPlaces();
  if (json) { console.log(JSON.stringify(rows)); return; }
  const over = rows.filter((r) => r.over), empty = rows.filter((r) => r.empty);
  for (const r of rows) console.log(`[size guard] ${r.id.padEnd(10)} ${String(r.kb).padStart(6)} KB of ${String(r.budgetKB).padStart(6)} KB${r.over ? "  OVER" : ""}`);
  if (empty.length) {
    console.error(`\nSIZE GUARD: ${empty.map((r) => r.id).join(", ")} has no files at all. A folder moved? Update its "files" in ${BUDGETS}.\n`);
    process.exit(1);
  }
  if (over.length) {
    console.error(`\nSIZE GUARD: ${over.map((r) => `${r.id} is ${r.kb} KB, over its ${r.budgetKB} KB`).join("; ")}.\n` +
      `Each 3D place has a download budget so the game stays light on a phone. Shrink the new files (scripts/perf3d/shrink-models.mjs packs GLBs: meshopt, WebP, Draco) or remove an old one.\n` +
      `Ceilings only go down (${BUDGETS}); raising one needs Harry, Mikey or Leo's word, named in the place's note.\n`);
    process.exit(1);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
