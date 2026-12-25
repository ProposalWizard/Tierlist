#!/usr/bin/env node
/**
 * scripts/live-ship.mjs — puts a change on the live site by itself, while the
 * Claude chat goes back to listening. Started by scripts/live-watch.mts --ship
 * when someone said "push it live" in a live share (Harry, 25 Dec 2026: "make
 * changes as quickly as possible and push them live").
 *
 *   node scripts/live-ship.mjs <commit …>     oldest first
 *
 * 1. Makes a throwaway copy of the live version (origin/main) with only these
 *    commits on top. The folder you work in is never touched.
 * 2. Checks it: the guards, the type check, the build and the tests. A test
 *    isn't this change's fault when it fails with the same words on the live
 *    version, or when it uses none of the changed files and passes when it
 *    runs again on its own. One that uses none of them and takes over 5 minutes
 *    isn't run a second time: it is named, nothing more.
 * 3. Pushes to main, never forced. If someone else pushed meanwhile, it starts
 *    again on top of theirs.
 * 4. Waits until the site really runs it, then says so out loud in the share.
 * One push at a time: the next one waits, then goes on top of this one.
 *
 *   --quick           only the tests that use a changed file (scripts/tests-for.mjs),
 *                     and Vercel's own build instead of one here as well
 *   --after           nothing is pushed: every test, once, on all that went live
 *                     with --quick since the last time. For when the share is over
 *   --dry             everything except the push
 *   --long <seconds>  what counts as long for a test that fails (300)
 *   --share <ref>     the live share to talk to · --job <n> · --site <url>
 *   --status <file>   where it writes how it is going
 *   --wait <file>     nothing else: wait for that push and print how it ended
 */
import { spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { testsFor } from "./tests-for.mjs";

const args = process.argv.slice(2), opt = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const taking = ["share", "job", "site", "status", "wait", "long"];
const commits = args.filter((a, i) => !a.startsWith("--") && !taking.some((n) => args[i - 1] === `--${n}`));
const quick = args.includes("--quick"), dry = args.includes("--dry"), after = args.includes("--after"), share = opt("share"), job = Number(opt("job")) || 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const read = (f) => { try { return JSON.parse(readFileSync(f, "utf8")); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };

if (opt("wait")) {
  let s;
  while ((s = read(opt("wait")))?.state === "running" && alive(s.pid)) await wait(2000);
  console.log(!s ? "No push was started." : s.state === "live" ? `LIVE: ${s.job ? `change ${s.job}` : "it"} is on the live site.` : `NOT LIVE: ${s.why ?? "the push stopped by itself."}`);
  process.exit(0);
}
if (!commits.length && !after) { console.error("Name the commits, e.g. node scripts/live-ship.mjs a1b2c3d"); process.exit(2); }

/** Files made by a script: a clash in them is settled by making them again. */
const MADE = [[/^brain\/_index.*\.md$/, ["python3", "scripts/brain/build_index.py"]], [/^lib\/teamRoom\/brainBundle\.json$/, ["node", "scripts/brain/bundle-for-site.mjs"]], [/^lib\/patchNoteHeadlines\.json$/, ["node", "scripts/patch-notes/build-headlines.mjs"]]];
/** Measured on 25 Dec 2026: 8.5 and 6.6 minutes. */
const VERCEL_MINUTES = 7, MANY_TESTS = 60, LONG = Number(opt("long") ?? 300);
/** The build reads these. Both are public (they are in every page of the site). */
const PUBLIC_ENV = { NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || "https://cagkgfketucousksgtbk.supabase.co", NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "none" };

const t0 = Date.now(), log = (s) => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${s}`);
const kids = new Set();
function run(cmd, a, cwd = process.cwd(), env = {}) {
  return new Promise((resolve) => {
    let out = "";
    const c = spawn(cmd, a, { cwd, detached: true, stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, GIT_EDITOR: "true", ...env } });
    kids.add(c);
    c.stdout.on("data", (d) => { out += d; }); c.stderr.on("data", (d) => { out += d; });
    c.on("error", (e) => { kids.delete(c); resolve({ ok: false, out: String(e) }); });
    c.on("close", (code) => { kids.delete(c); resolve({ ok: code === 0, out }); });
  });
}
/** Everything this started, and what those started. */
const stopAll = () => { for (const c of kids) { try { process.kill(-c.pid, "SIGKILL"); } catch { /* done already */ } } };
for (const s of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(s, () => { stopAll(); note("failed", "It was stopped."); process.exit(1); });
class Stop extends Error {}
const lastLines = (s, n) => s.trim().split("\n").slice(-n).join(" ");
const must = async (what, cmd, a, cwd) => { const r = await run(cmd, a, cwd); if (!r.ok) throw new Stop(`${what} ${lastLines(r.out, 4)}`); return r.out.trim(); };
const note = (state, why) => { if (opt("status")) writeFileSync(opt("status"), JSON.stringify({ state, why, job, quick, pid: process.pid, at: Date.now() })); };
note("running");

const ROOT = await must("Not in the project.", "git", ["rev-parse", "--show-toplevel"]);
process.chdir(ROOT);
async function say(state, text) {
  log(`${state}: ${text}`);
  if (share) await run("npx", ["tsx", "scripts/live-watch.mts", share, ...(opt("site") ? ["--site", opt("site")] : []), "--once", ...(state === "note" ? [] : [`--${state}`, String(job)]), "--say", text]);
}

/* ── One at a time ── */
const TMP = path.join(os.tmpdir(), "kib-ship"), LOCK = path.join(TMP, "pid"), copy = path.join(TMP, "new"), live = path.join(TMP, "live");
/** The live version before the first quick push that hasn't had every test yet (scripts/live-watch.mts looks for it too). */
const UNCHECKED = path.join(TMP, "unchecked");
async function takeTurn() {
  mkdirSync(TMP, { recursive: true });
  for (let told = false; ; told = true) {
    try { writeFileSync(LOCK, String(process.pid), { flag: "wx" }); return; } catch { /* someone has it */ }
    const by = Number(read(LOCK)) || 0;
    if (!by || !alive(by)) { rmSync(LOCK, { force: true }); continue; }
    if (!told) log("waiting for the push before this one");
    await wait(2000);
  }
}
async function endTurn() {
  if (Number(read(LOCK)) !== process.pid) return;
  for (const dir of [copy, live]) await remove(dir);
  rmSync(LOCK, { force: true });
}
async function remove(dir) {
  if (!existsSync(dir)) return;
  rmSync(path.join(dir, "node_modules"), { force: true }); // the link, never what it points to
  if (!(await run("git", ["worktree", "remove", "--force", dir])).ok) { rmSync(dir, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }); await run("git", ["worktree", "prune"]); }
}
async function treeAt(dir, commit) {
  await remove(dir);
  await must("Couldn't make a copy of the live version.", "git", ["worktree", "add", "-q", "--force", "--force", "--detach", dir, commit]);
  symlinkSync(path.join(ROOT, "node_modules"), path.join(dir, "node_modules"));
}

/** The live version with only these commits on top. Returns the files that differ. */
async function putOnTop(main) {
  await treeAt(copy, main);
  let r = await run("git", ["cherry-pick", ...commits], copy);
  while (!r.ok) {
    const clash = (await run("git", ["diff", "--name-only", "--diff-filter=U"], copy)).out.trim().split("\n").filter(Boolean);
    if (!clash.length) {
      // Nothing left of this commit: it is on the live site already.
      if (!/empty/i.test(r.out)) throw new Stop(`Those commits couldn't be put on the live version: ${lastLines(r.out, 1)}`);
      r = await run("git", ["cherry-pick", "--skip"], copy);
      continue;
    }
    const other = clash.filter((f) => !MADE.some(([re]) => re.test(f)));
    if (other.length) throw new Stop(`It clashes with the live version in ${other.join(", ")}. Make the change on top of origin/main, or bring those files up to date first.`);
    await run("git", ["checkout", "--ours", "--", ...clash], copy);
    for (const [re, [cmd, ...a]] of MADE) if (clash.some((f) => re.test(f))) await run(cmd, a, copy);
    await must("Couldn't finish.", "git", ["add", "-A", "--", "brain", "lib"], copy);
    r = await run("git", ["cherry-pick", "--continue"], copy);
  }
  return (await must("", "git", ["diff", "--name-only", main, "HEAD"], copy)).split("\n").filter(Boolean);
}

/* ── The checks ── */
/** The tests that failed, each with its failing lines. Without the numbers in them: those move by themselves. */
const failedIn = (out) => new Map(((out.trim().split("\n").pop()?.match(/ failed, in [\d.]+ min: (.+)$/) ?? [])[1]?.split(", ") ?? [])
  .map((f) => [f, new Set((out.split(`── ${f} ──`)[1]?.split("\n── ")[0].match(/^\s*(?:FAIL|✗|✘|not ok).*$/gm) ?? []).map((l) => l.trim().replace(/[\d.]+/g, "").slice(0, 90)))]));
async function runTests(names, dir, ...how) {
  // Always this folder's runner, so both sides print the same way.
  const r = await run("node", [path.join(ROOT, "scripts/run-star-tests.mjs"), ...how, ...names], dir), failed = failedIn(r.out);
  if (!r.ok && !failed.size) throw new Stop(`The tests stopped: ${lastLines(r.out, 3)}`);
  // How long each took, in seconds: its slowest part.
  const took = (f) => Math.max(0, ...[...r.out.matchAll(/^ +(?:pass|FAIL) +(\S+)(?: part \d+ of \d+)? +\((\d+)s\)$/gm)].filter((m) => m[1] === f).map((m) => Number(m[2])));
  return Object.assign(failed, { took });
}
async function test(main, changed) {
  const names = quick ? testsFor(changed, copy) : [];
  if (quick && !names.length) return log("no test uses these files");
  if (quick && names.length > MANY_TESTS) await say("note", `This one is deep in the game. ${names.length} tests use it, so checking takes a while.`);
  log(quick ? `${names.length} tests use the changed files` : "every test");
  const failed = await runTests(names, copy), uses = new Set(testsFor(changed, copy));
  // Run again, a long one would only say, half an hour later, what was wrong already.
  const long = [...failed.keys()].filter((f) => !uses.has(f) && failed.took(f) >= LONG), bad = [...failed.keys()].filter((f) => !long.includes(f));
  if (long.length) log(`these fail, but use nothing that changed and take long, so they aren't run again on the live version: ${long.join(", ")}`);
  if (!bad.length) return;
  log(`failed, so looking at why: ${bad.join(", ")}`);
  // The same tests on the live version. One that this change adds isn't there yet, so it is brought along.
  await treeAt(live, main);
  const added = bad.filter((f) => !existsSync(path.join(live, "tests/star", f)));
  for (const f of added) copyFileSync(path.join(copy, "tests/star", f), path.join(live, "tests/star", f));
  const old = await runTests(bad, live);
  // A new test that only crashes says nothing about the live version: the thing it tests isn't there.
  const broken = (f, lines) => !old.has(f) || [...lines].some((l) => !old.get(f).has(l)) || (added.includes(f) && !old.get(f).size);
  let mine = bad.filter((f) => broken(f, failed.get(f)));
  const same = bad.filter((f) => !mine.includes(f)), others = mine.filter((f) => !uses.has(f));
  if (others.length) {
    const again = await runTests(others, copy, "-j", "1"), chance = others.filter((f) => !again.has(f) || !broken(f, again.get(f)));
    mine = mine.filter((f) => !chance.includes(f));
    if (chance.length) log(`failed once, fine when run again, and they use nothing that changed: ${chance.join(", ")}`);
  }
  if (mine.length) throw new Stop(after ? `These tests fail on the live version now, and didn't before the quick pushes: ${mine.join(", ")}.` : `These tests fail because of it: ${mine.join(", ")}.`);
  if (same.length) log(`these fail on the live version too, so not because of this: ${same.join(", ")}`);
}
async function build() {
  const r = await run("node", [path.join(ROOT, "scripts/build.mjs"), ...(quick ? ["--checks", "--incremental", "--tsBuildInfoFile", path.join(TMP, "types.info")] : [])], copy, PUBLIC_ENV);
  if (!r.ok) throw new Stop(`A check failed: ${r.out.split("\n").filter((l) => /error|FAILED|✗|fail/i.test(l)).slice(0, 5).join(" | ") || lastLines(r.out, 3)}`);
  log(quick ? "guards and type check passed" : "guards, type check and build passed");
}
async function check(main, changed) {
  // The whole build and four tests at once are too much for one machine, so then they take turns.
  if (!quick) { await build(); await test(main, changed); return; }
  try { await Promise.all([build(), test(main, changed)]); } catch (e) { stopAll(); throw e; }
}

/** Every test, on all that quick pushes put live. What it finds is on the live site already, so say it plainly. */
async function everyTest() {
  await takeTurn();
  const base = existsSync(UNCHECKED) ? readFileSync(UNCHECKED, "utf8").trim() : "";
  if (!base) return log("nothing went live with only the quick checks");
  await must("Couldn't reach GitHub.", "git", ["fetch", "-q", "origin", "main"]);
  const now = await must("", "git", ["rev-parse", "origin/main"]);
  await treeAt(copy, now);
  const changed = (await must("", "git", ["diff", "--name-only", base, now], copy)).split("\n").filter(Boolean);
  log(`${now.slice(0, 9)} against ${base.slice(0, 9)}, the live version before: ${changed.join(", ")}`);
  await test(base, changed);
  rmSync(UNCHECKED);
  log("ALL FINE: every test ran on what went live");
}
if (after) {
  let code = 0;
  try { await everyTest(); } catch (e) { code = 1; log(`BROKEN ON THE LIVE SITE: ${e instanceof Stop ? e.message : e?.stack ?? e} Tell them now, then fix it or undo it.`); } finally { await endTurn(); }
  process.exit(code);
}

/* ── Is it there yet? ── */
/** What the live site is running: a new build has a new id. */
const buildId = async () => { try { return (await (await fetch(`${opt("site") ?? "https://knowitball.co.uk"}/?t=${Date.now()}`, { cache: "no-store" })).text()).match(/buildId\W+([\w-]{8,})/)?.[1] ?? null; } catch { return null; } };
async function untilLive(sha, before) {
  const repo = (await run("git", ["remote", "get-url", "origin"])).out.trim().match(/([^/:]+\/[^/]+?)(?:\.git)?$/)?.[1];
  for (let end = Date.now() + 30 * 60_000; Date.now() < end; await wait(10_000)) {
    const r = await run("gh", ["api", `repos/${repo}/commits/${sha}/status`, "--jq", "[.statuses[] | select(.context | test(\"vercel\"; \"i\"))][0] | [.state, .description] | @tsv"]);
    const [state, words] = r.ok ? r.out.trim().split("\t") : [];
    if (state === "success") return;
    if (state === "failure" || state === "error") {
      // A newer push takes over from this one and carries it too.
      await run("git", ["fetch", "-q", "origin", "main"]);
      const newest = (await run("git", ["rev-parse", "origin/main"])).out.trim();
      if (newest !== sha && (await run("git", ["merge-base", "--is-ancestor", sha, newest])).ok) { sha = newest; continue; }
      throw new Stop(`Vercel couldn't build it (${words}). The site is still the version before.`);
    }
    if (!r.ok && before) { const now = await buildId(); if (now && now !== before) return; }
  }
  throw new Stop("Vercel hasn't finished after 30 minutes. Look at the Team board.");
}

let code = 0;
try {
  await takeTurn();
  let sha = "";
  const before = await buildId();
  for (let round = 1; !sha; round++) {
    await must("Couldn't reach GitHub.", "git", ["fetch", "-q", "origin", "main"]);
    const main = await must("", "git", ["rev-parse", "origin/main"]), changed = await putOnTop(main);
    if (!changed.length) { sha = "there"; break; }
    log(`on top of ${main.slice(0, 9)}: ${changed.join(", ")}`);
    await check(main, changed);
    log("all checks passed");
    if (dry) { sha = "dry"; break; }
    const push = await run("git", ["push", "origin", "HEAD:refs/heads/main"], copy);
    if (push.ok) {
      sha = await must("", "git", ["rev-parse", "HEAD"], copy);
      if (quick && !existsSync(UNCHECKED)) writeFileSync(UNCHECKED, main);
    }
    else if (round >= 3 || !/reject|fetch first|non-fast-forward/i.test(push.out)) throw new Stop(`The push was refused: ${lastLines(push.out, 2)}`);
    else log("someone else pushed first: again, on top of theirs");
  }
  await endTurn();
  if (sha === "dry") { log("dry run: not pushed"); note("dry"); }
  else if (sha === "there") { note("live"); await say("live", "That one is already on the live site."); }
  else {
    await say("note", `It passed the checks and it's on its way. About ${VERCEL_MINUTES} minutes.`);
    await untilLive(sha, before);
    note("live");
    await say("live", job ? `Change ${job} is live. Refresh the page to see it.` : "It's live now. Refresh the page to see it.");
  }
} catch (e) {
  code = 1;
  const why = e instanceof Stop ? e.message : String(e?.stack ?? e);
  log(`FAILED: ${why}`);
  note("failed", why.slice(0, 1500));
  await say("problem", "That one didn't pass the checks, so it isn't live. I'm looking at it.");
} finally { await endTurn(); }
process.exit(code);
