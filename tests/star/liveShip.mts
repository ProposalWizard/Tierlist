/**
 * tests/star/liveShip.mts — the script that puts a spoken change on the live
 * site (scripts/live-ship.mjs): what it lets through and what it stops. Tried
 * for real on a tiny pretend project. Its "GitHub" is a folder and its "Vercel"
 * is two words, so nothing leaves this machine.
 *
 *   npx tsx tests/star/liveShip.mts
 */
import { execFileSync, spawn } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

let fails = 0;
const ok = (name: string, pass: boolean, extra = "") => { if (!pass) fails++; console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass || !extra ? "" : `  (${extra})`}`); };

type Files = Record<string, string>;
type Try = { files: Files; env?: Record<string, string>; how?: string[]; /** Someone else's change, on the live version before ours. */ theirs?: Files; /** … or arriving while ours is being checked. */ meanwhile?: Files; /** Then "every test, afterwards", this many times. */ after?: number };
const root = mkdtempSync(path.join(tmpdir(), "live-ship-")), bin = path.join(root, "bin"), base = path.join(root, "base");
const env = { ...process.env, PATH: `${bin}:${process.env.PATH}`, GIT_AUTHOR_NAME: "Test", GIT_AUTHOR_EMAIL: "test@example.com", GIT_COMMITTER_NAME: "Test", GIT_COMMITTER_EMAIL: "test@example.com" };
const git = (dir: string, ...a: string[]) => execFileSync("git", a, { cwd: dir, env, encoding: "utf8" }).trim();
const put = (dir: string, files: Files) => { for (const [f, text] of Object.entries(files)) { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), text); } };
const commit = (dir: string, files: Files, words: string) => { put(dir, files); git(dir, "add", "-A"); git(dir, "commit", "-qm", words); return git(dir, "rev-parse", "HEAD"); };

/** Fails the first time it runs, then passes: a test with luck in it. */
const luck = (first: string, name: string) => `import { existsSync, writeFileSync } from "node:fs"; ${first}
const f = process.env.${name}; if (f && !existsSync(f)) { writeFileSync(f, "x"); console.log("FAIL  bad luck"); process.exit(1); } console.log("PASS  fine");`;

function project() {
  put(bin, {
    npx: '#!/bin/sh\nshift\nexec node --experimental-strip-types --no-warnings "$@"\n',
    gh: '#!/bin/sh\nprintf "%s\\tReady\\n" "${VERCEL:-success}"\n',
  });
  for (const f of ["npx", "gh"]) chmodSync(path.join(bin, f), 0o755);
  mkdirSync(path.join(base, "scripts"), { recursive: true });
  for (const f of ["live-ship.mjs", "run-star-tests.mjs", "tests-for.mjs"]) copyFileSync(path.join("scripts", f), path.join(base, "scripts", f));
  git(base, "init", "-q", "-b", "main");
  commit(base, {
    ".gitignore": "node_modules\n",
    // Stands in for the guards, the type check and the build.
    "scripts/build.mjs": `import { existsSync, rmSync } from "node:fs"; import { execFileSync } from "node:child_process";
const rival = process.env.RIVAL; if (rival && existsSync(rival)) { execFileSync("git", ["push", "-q", "origin", "main"], { cwd: rival }); rmSync(rival, { recursive: true }); }
if (existsSync("lib/wrong.ts")) { console.log("lib/wrong.ts(1,1): error TS2322: not a number"); process.exit(1); }`,
    "lib/a.ts": "export const a = 1;\n",
    "lib/old.ts": 'export const old = ["an old problem (3 found)"];\n',
    "tests/star/good.mts": 'import { a } from "../../lib/a.ts"; console.log("PASS ", a);',
    "tests/star/old.mts": 'import { old } from "../../lib/old.ts"; for (const l of old) console.log("FAIL ", l); process.exit(1);',
    "tests/star/luck.mts": luck("", "LUCK"),
    // Reads a file in a way nobody can see from outside, so the quick way misses it.
    "tests/star/hidden.mts": 'import { readFileSync } from "node:fs"; if (/3/.test(readFileSync(`l${"ib"}/a.ts`, "utf8"))) { console.log("FAIL  a is 3"); process.exit(1); } console.log("PASS  fine");',
    "tests/star/usesA.mts": luck('import "../../lib/a.ts";', "LUCK_A"),
  }, "start");
}

let n = 0;
/** One change, pushed for real to its own pretend GitHub. */
async function ship({ files, env: more = {}, how = [], theirs, meanwhile, after = 0 }: Try) {
  const dir = path.join(root, String(++n)), origin = path.join(dir, "origin.git"), work = path.join(dir, "work"), rival = path.join(dir, "rival"), tmp = path.join(dir, "tmp");
  mkdirSync(tmp, { recursive: true });
  git(root, "clone", "-q", "--bare", base, origin); git(root, "clone", "-q", origin, work); git(root, "clone", "-q", origin, rival);
  mkdirSync(path.join(work, "node_modules"));
  git(work, "checkout", "-q", "-b", "Harry");
  const sha = commit(work, files, "our change");
  if (theirs ?? meanwhile) commit(rival, (theirs ?? meanwhile)!, "their change");
  if (theirs) git(rival, "push", "-q", "origin", "main");
  const go = async (...a: string[]) => {
    const run = spawn("node", ["scripts/live-ship.mjs", ...a, "--site", "http://127.0.0.1:9"], { cwd: work, env: { ...env, TMPDIR: tmp, ...(meanwhile ? { RIVAL: rival } : {}), ...more } });
    let out = "";
    run.stdout.on("data", (d) => { out += d; }); run.stderr.on("data", (d) => { out += d; });
    return { code: await new Promise<number | null>((r) => run.on("close", r)), out };
  };
  const first = await go(sha, ...how), later: { code: number | null; out: string }[] = [];
  for (let i = 0; i < after; i++) later.push(await go("--after"));
  return { ...first, later, live: git(origin, "log", "--format=%s", "main").split("\n"), left: git(work, "worktree", "list").split("\n").length };
}
type Result = Awaited<ReturnType<typeof ship>>;
const last = (r: Result) => r.out.trim().split("\n").slice(-3).join(" / ");
const went = (name: string, r: Result, says?: RegExp) => ok(name, r.code === 0 && r.live[0] === "our change" && /live: It's live now/.test(r.out) && (!says || says.test(r.out)), last(r));
const stopped = (name: string, r: Result, says: RegExp) => ok(name, r.code === 1 && !r.live.includes("our change") && says.test(r.out), last(r));

try {
  project();
  const harmless = { "lib/a.ts": "export const a = 2;\n" };
  const [plain, split, broken, swapped, lucky, unlucky, wrong, vercel, race, clash, quick, missed, dry, long, longMine] = await Promise.all([
    ship({ files: harmless, after: 1 }),
    ship({ files: { "tests/star/split.mts": 'console.log("FAIL  an old line (5 found)"); process.exit(1);' } }),
    ship({ files: { "lib/new.ts": "export const n = 1;\n", "tests/star/new.mts": 'import { n } from "../../lib/new.ts"; if (n !== 2) { console.log("FAIL  two"); process.exit(1); }' } }),
    ship({ files: { "lib/old.ts": 'export const old = ["another problem (3 found)"];\n' } }),
    ship({ files: harmless, env: { LUCK: path.join(root, "luck") } }),
    ship({ files: harmless, env: { LUCK_A: path.join(root, "luck-a") } }),
    ship({ files: { "lib/wrong.ts": "x" } }),
    ship({ files: harmless, env: { VERCEL: "failure" } }),
    ship({ files: harmless, meanwhile: { "lib/theirs.ts": "export const t = 1;\n" } }),
    ship({ files: harmless, theirs: { "lib/a.ts": "export const a = 9;\n" } }),
    ship({ files: harmless, how: ["--quick"], after: 2 }),
    ship({ files: { "lib/a.ts": "export const a = 3;\n" }, how: ["--quick"], after: 2 }),
    ship({ files: harmless, how: ["--dry"] }),
    ship({ files: harmless, how: ["--long", "0"] }),
    ship({ files: { "lib/old.ts": 'export const old = ["another problem (3 found)"];\n' }, how: ["--long", "0"] }),
  ]);
  went("a good change goes live, also when an old test was failing already", plain, /fail on the live version too[^\n]*: old\.mts/);
  went("a new test that carries an old failure doesn't stop it", split, /fail on the live version too[^\n]*: old\.mts, split\.mts/);
  stopped("a new thing whose own test fails is stopped", broken, /fail because of it: new\.mts\./);
  stopped("one old failure swapped for a new one is stopped", swapped, /fail because of it: old\.mts\./);
  went("a long test that fails and uses nothing that changed isn't run a second time, only named", long, /aren't run again on the live version: old\.mts/);
  stopped("a long one that uses a changed file is", longMine, /fail because of it: old\.mts\./);
  went("bad luck in a test that uses nothing that changed doesn't stop it", lucky, /fine when run again[^\n]*: luck\.mts/);
  stopped("bad luck in a test that uses the changed file does", unlucky, /fail because of it: usesA\.mts\./);
  stopped("a type error is stopped, and named", wrong, /lib\/wrong\.ts\(1,1\): error TS2322/);
  ok("if Vercel can't build it, it says so", vercel.code === 1 && /Vercel couldn't build it/.test(vercel.out), last(vercel));
  went("someone else pushed first: it goes on top of theirs", race, /on top of theirs/);
  ok("… and theirs is still there", race.live[1] === "their change", race.live.join(", "));
  stopped("the same line changed by someone else is stopped, and the file named", clash, /clashes with the live version in lib\/a\.ts/);
  went("the quick way runs only the tests that use the file", quick, /2 tests use the changed files/);
  ok("… and afterwards every test runs once, and only once", quick.later[0].code === 0 && /ALL FINE/.test(quick.later[0].out) && quick.later[1].code === 0 && /nothing went live with only the quick checks/.test(quick.later[1].out), quick.later.map((l) => l.out).join(" / "));
  went("a problem the quick way can't see gets through", missed);
  ok("… and is found afterwards, by name, every time until it is fixed", missed.later.every((l) => l.code === 1 && /BROKEN ON THE LIVE SITE: These tests fail on the live version now, and didn't before the quick pushes: hidden\.mts\./.test(l.out)), missed.later.map((l) => l.out).join(" / "));
  ok("after a full push there is nothing left to check", plain.later[0].code === 0 && /nothing went live with only the quick checks/.test(plain.later[0].out), plain.later[0].out);
  ok("a dry run pushes nothing", dry.code === 0 && !dry.live.includes("our change"), last(dry));
  const all = [plain, broken, vercel, clash, quick, missed, dry];
  ok("it leaves no copies behind", all.every((r) => r.left === 1), all.map((r) => r.left).join(", "));
} finally {
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
