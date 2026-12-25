#!/usr/bin/env node
/**
 * scripts/tests-for.mjs — which tests use these files? (25 Dec 2026, for quick
 * pushes from a live share: scripts/live-ship.mjs.)
 *
 *   node scripts/tests-for.mjs lib/liveShare.ts app/admin/AdminHub.tsx
 *
 * Prints the tests in tests/star that a change to those files can reach, one a
 * line. It follows every import, however deep, also `await import("…")`. A test
 * that opens files by name counts when it names the file or a folder it is in.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ENDS = ["", ".ts", ".tsx", ".mts", ".mjs", ".js", ".json", "/index.ts", "/index.tsx", "/index.js"];

export function testsFor(changed, root = process.cwd()) {
  const isFile = (f) => { try { return statSync(path.join(root, f)).isFile(); } catch { return false; } };
  const text = (f) => { try { return readFileSync(path.join(root, f), "utf8"); } catch { return ""; } };
  const resolve = (from, spec) => {
    const at = spec.startsWith("@/") ? spec.slice(2) : spec.startsWith(".") ? path.join(path.dirname(from), spec) : null;
    if (!at) return null;
    const tries = [...ENDS.map((e) => at + e), at.replace(/\.m?js$/, ".ts"), at.replace(/\.js$/, ".tsx")];
    return tries.map((t) => path.normalize(t)).find(isFile) ?? null;
  };
  const dir = "tests/star";
  const tests = existsSync(path.join(root, dir)) ? readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".mts")).map((f) => `${dir}/${f}`) : [];

  // Who imports whom, walked once from every test, then followed backwards from the changed files.
  const usedBy = new Map(), seen = new Set(), todo = [...tests];
  while (todo.length) {
    const f = todo.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    if (!/\.(m?[jt]sx?)$/.test(f)) continue;
    for (const m of text(f).matchAll(/(?:\bfrom|\bimport|\brequire)\s*\(?\s*["'`]([^"'`\n]+)["'`]/g)) {
      const to = resolve(f, m[1]);
      if (!to) continue;
      (usedBy.get(to) ?? usedBy.set(to, new Set()).get(to)).add(f);
      if (!seen.has(to)) todo.push(to);
    }
  }
  const files = changed.map((f) => path.normalize(f)), hit = new Set(files), back = [...files];
  while (back.length) for (const by of usedBy.get(back.pop()) ?? []) if (!hit.has(by)) { hit.add(by); back.push(by); }

  const byName = (t) => {
    const src = text(t);
    if (!/readFile|readdir|execFile|execSync|spawn|glob/i.test(src)) return false;
    const named = [...src.matchAll(/["'`]([\w@./\-[\]()]+)["'`]/g)].map((m) => path.normalize(m[1].replace(/^(?:\.\.?\/)+/, "")).replace(/\/$/, ""));
    return files.some((f) => named.some((n) => n === f || (n.length > 1 && f.startsWith(`${n}/`)) || (n.includes(".") && path.basename(f) === n)));
  };
  return tests.filter((t) => hit.has(t) || byName(t)).map((t) => path.basename(t)).sort();
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = process.argv.slice(2);
  if (!files.length) { console.error("Name the changed files, e.g. node scripts/tests-for.mjs lib/liveShare.ts"); process.exit(2); }
  console.log(testsFor(files).join("\n"));
}
