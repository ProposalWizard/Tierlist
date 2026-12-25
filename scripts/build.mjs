#!/usr/bin/env node
/**
 * scripts/build.mjs — the steps of a build, side by side where they can be
 * (25 Dec 2026). One after another, the live build of 25 Dec spent 156 s on
 * the guards and the type check before the real build started.
 *
 *   node scripts/build.mjs            everything
 *   node scripts/build.mjs --checks   only the guards and the type check
 *
 * Any step that fails stops the rest and fails the build, so a broken version
 * never goes live. On a small machine (under 12 GB or 4 cores) the real build
 * waits for the checks: together they ran out of memory on Vercel's old 8 GB
 * machine (28 Nov 2026, next.config.mjs).
 *
 * The type check uses tsconfig.check.json: tsconfig.json without .next/types.
 * The real build throws that folder away and writes it again while the check
 * runs, so the check would trip over files that are gone (25 Dec 2026).
 */
import { spawn } from "node:child_process";
import os from "node:os";

const node = (...a) => a;
/** Small files the build needs, made first and in this order. */
const PREPARE = [node("scripts/build-start.mjs"), node("scripts/patch-notes/build-headlines.mjs"), node("scripts/brain/bundle-for-site.mjs")];
const CHECKS = [
  node("scripts/one-engine-guard.mjs"), node("scripts/size-guard.mjs"), node("scripts/admin-look-guard.mjs"), node("scripts/marketing/private-names-guard.mjs"),
  node("--max-old-space-size=4096", "node_modules/typescript/bin/tsc", "--noEmit", "-p", "tsconfig.check.json", ...process.argv.slice(2).filter((a) => a !== "--checks")),
];
const BUILD = [node("--max-old-space-size=6144", "node_modules/next/dist/bin/next", "build"), node("scripts/size-guard.mjs", "--first-load")];

const running = new Set();
const nameOf = (a) => a.find((x) => !x.startsWith("--")).replace(/^.*\/(?=[^/]+$)/, "");
let failed = false;
/** Runs one step. `live` prints as it goes; else all at once when it is done, so two steps never mix. */
function step(a, live) {
  return new Promise((resolve) => {
    if (failed) return resolve();
    const t0 = Date.now(), child = spawn(process.execPath, a, { stdio: live ? "inherit" : ["ignore", "pipe", "pipe"] });
    running.add(child);
    let out = "";
    child.stdout?.on("data", (d) => { out += d; }); child.stderr?.on("data", (d) => { out += d; });
    child.on("close", (code) => {
      running.delete(child);
      if (failed) return resolve();
      process.stdout.write(`${out}[build] ${nameOf(a)} ${code === 0 ? "ok" : `FAILED (${code})`} in ${((Date.now() - t0) / 1000).toFixed(0)} s\n`);
      if (code !== 0) { failed = true; for (const c of running) c.kill(); }
      resolve();
    });
  });
}
const inOrder = async (list, live) => { for (const a of list) await step(a, live); };
const together = (list) => Promise.all(list.map((a) => step(a, false)));

const t0 = Date.now(), checksOnly = process.argv.includes("--checks");
const roomy = os.totalmem() >= 12e9 && os.cpus().length >= 4;
await inOrder(PREPARE, true);
if (checksOnly) await together(CHECKS);
else if (roomy) await Promise.all([together(CHECKS), inOrder(BUILD, true)]);
else { await together(CHECKS); await inOrder(BUILD, true); }
console.log(`[build] ${failed ? "FAILED" : "done"} in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
process.exit(failed ? 1 : 0);
