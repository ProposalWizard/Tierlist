#!/usr/bin/env node
// Run every tests/star/*.mts, several at once (Harry, 27 Sep 2026: make the
// checks faster — one file at a time took about 30 minutes).
//
//   node scripts/run-star-tests.mjs            all of them, 4 at a time
//   node scripts/run-star-tests.mjs -j 6       6 at a time
//   node scripts/run-star-tests.mjs keeper pen only files whose name contains "keeper" or "pen"
//
// Prints one line per file as it finishes, then the failures with the tail of
// their output. Exits 1 if any file failed.
import { spawn } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
let jobs = Math.max(1, Math.min(4, cpus().length));
const filters = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === "-j") jobs = Math.max(1, Number(args[++i]) || jobs);
  else filters.push(args[i]);
}

// The slowest go first (25 Dec 2026): lifeArcs took 38 minutes in one go (about 5 since 28 Dec). Started
// halfway down the list, it kept us waiting 25 minutes after all the others were done.
const SLOW = ["lifeArcs.mts", "nudgeSafeRange.mts", "realGoals.mts", "oneFormula.mts"];
// A test that is one long list of separate things runs in parts, side by side.
// It reads PART ("2/4") and does its share; here it still counts as one test. An
// older version of it that doesn't read PART runs in one go.
const PARTS = { "lifeArcs.mts": 4 };
const partsOf = (f) => (PARTS[f] && readFileSync(join(dir, f), "utf8").includes("process.env.PART") ? PARTS[f] : 1);
const late = (f) => (SLOW.includes(f) ? SLOW.indexOf(f) : SLOW.length);

const dir = "tests/star";
const files = readdirSync(dir)
  .filter((f) => f.endsWith(".mts"))
  .filter((f) => filters.length === 0 || filters.some((w) => f.includes(w)))
  .sort()
  .sort((a, b) => late(a) - late(b));

const started = Date.now();
const results = [];
const todo = files.flatMap((file) => { const n = partsOf(file); return Array.from({ length: n }, (_, i) => [file, i + 1, n]); });
let next = 0;

function runOne([file, part, parts]) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    let out = "";
    const child = spawn("npx", ["tsx", join(dir, file)], { stdio: ["ignore", "pipe", "pipe"], env: parts > 1 ? { ...process.env, PART: `${part}/${parts}` } : process.env });
    child.stdout.on("data", (d) => { out += d; });
    child.stderr.on("data", (d) => { out += d; });
    child.on("close", (code) => {
      const secs = ((Date.now() - t0) / 1000).toFixed(0);
      const ok = code === 0;
      console.log(`${ok ? "  pass" : "  FAIL"}  ${file}${parts > 1 ? ` part ${part} of ${parts}` : ""}  (${secs}s)`);
      const same = results.find((r) => r.file === file);
      if (!same) results.push({ file, ok, out });
      else if (!ok) { same.out = same.ok ? out : `${same.out}\n${out}`; same.ok = false; }
      resolve();
    });
  });
}

async function worker() {
  while (next < todo.length) await runOne(todo[next++]);
}

console.log(`${files.length} test files, ${jobs} at a time`);
await Promise.all(Array.from({ length: Math.min(jobs, todo.length) }, worker));

const failed = results.filter((r) => !r.ok).sort((a, b) => a.file.localeCompare(b.file));
for (const f of failed) {
  console.log(`\n── ${f.file} ──`);
  const lines = f.out.trim().split("\n");
  // The lines that failed further up come first: the tail alone would hide them.
  for (const l of lines.slice(0, -15)) if (/^\s*(FAIL|✗|✘|not ok)/.test(l)) console.log(l);
  console.log(lines.slice(-15).join("\n"));
}
const mins = ((Date.now() - started) / 60000).toFixed(1);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed, in ${mins} min${failed.length ? ": " + failed.map((f) => f.file).join(", ") : ""}`);
process.exit(failed.length ? 1 : 0);
