#!/usr/bin/env node
/**
 * Unfinished work is copied to GitHub while it is being built.
 *
 * Why: on 26 Dec 2026 a cloud computer was replaced and every builder's
 * unpushed work went with it. Read docs/SAVED_WORK.md.
 *
 *   node scripts/backup/save-work.mjs new <name>       make a builder's folder (/home/user/wt/<name>) and turn saving on
 *   node scripts/backup/save-work.mjs save             save every builder's folder now
 *   node scripts/backup/save-work.mjs status           what is not on GitHub yet, and when it was last saved
 *   node scripts/backup/save-work.mjs restore <name>   rebuild a lost folder from its copy
 *   node scripts/backup/save-work.mjs hook             called after each tool use; saves when 15 minutes have passed
 *
 * A copy is one small file on the branch: saved-work/<name>.work.gz (plus a
 * .json saying what it is). It goes away by itself once the work is on the branch.
 * Nothing in anyone's folder is touched, and the copy is never forced over others' work.
 */
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { tmpdir } from "node:os";

const BRANCH = process.env.SAVE_WORK_BRANCH || "Harry";
const WT = process.env.SAVE_WORK_DIR || "/home/user/wt";
const EVERY_MS = 15 * 60e3;
const BIG = 4 * 1024 * 1024; // a file over this is named, not copied: push it for real
const MINE = "saved-work/";
const NEVER = [":(exclude)saved-work", ":(exclude).env*", ":(exclude,glob)**/.env*", ":(exclude,glob)**/*.pem",
  ":(exclude)lib/star/three3d/assetVersions.ts", ":(exclude)lib/teamRoom/brainBundle.json"];

const git = (args, o = {}) =>
  execFileSync("git", args, { maxBuffer: 1 << 30, stdio: ["pipe", "pipe", "pipe"], ...o, env: { ...process.env, ...o.env } });
const line = (args, o) => git(args, o).toString().trim();
const root = resolve(line(["rev-parse", "--path-format=absolute", "--git-common-dir"]), "..");
const common = line(["rev-parse", "--path-format=absolute", "--git-common-dir"]);
const ON = join(common, "save-work-on");
const LAST = join(common, "save-work-last.json");
const LOCK = join(common, "save-work-lock");
const last = () => { try { return JSON.parse(readFileSync(LAST, "utf8")); } catch { return { at: 0, ok: true }; } };

/** Every builder's folder: the ones under WT, never the main copy. */
function folders() {
  return line(["worktree", "list", "--porcelain"], { cwd: root }).split("\n\n")
    .map((b) => /^worktree (.+)$/m.exec(b)?.[1]).filter((p) => p && p.startsWith(WT + "/") && existsSync(p));
}

/** All of a folder's work that the branch does not have: finished, unfinished and brand-new files. */
function snapshot(dir) {
  const tmp = mkdtempSync(join(tmpdir(), "save-work-"));
  try {
    const env = { GIT_INDEX_FILE: join(tmp, "index") };
    const base = line(["merge-base", "HEAD", `origin/${BRANCH}`], { cwd: dir });
    // Start from the folder's own list, which knows what has not changed. An empty
    // list made git read all 3 GB of the project again: minutes, not seconds.
    copyFileSync(line(["rev-parse", "--path-format=absolute", "--git-path", "index"], { cwd: dir }), env.GIT_INDEX_FILE);
    git(["add", "-A", "--", "."], { cwd: dir, env });
    const tree = line(["write-tree"], { cwd: dir, env });
    const names = git(["diff", "--name-only", "-z", "--diff-filter=d", base, tree, "--", ".", ...NEVER], { cwd: dir }).toString().split("\0").filter(Boolean);
    const big = names.filter((n) => { try { return statSync(join(dir, n)).size > BIG; } catch { return false; } });
    // Files already the same on the branch are finished; leave them out.
    const patch = git(["diff", "--binary", "--full-index", base, tree, "--", ".", ...NEVER, ...big.map((b) => `:(exclude,literal)${b}`)], { cwd: dir });
    const differs = new Set(git(["diff", "--name-only", "-z", tree, `origin/${BRANCH}`], { cwd: dir }).toString().split("\0"));
    const waiting = names.filter((n) => differs.has(n));
    const gone = git(["diff", "--name-only", "-z", "--diff-filter=D", base, tree, "--", ".", ...NEVER], { cwd: dir }).toString().split("\0").filter(Boolean)
      .filter((n) => differs.has(n));
    // The files as they were before the work: with these a new computer needs no old history to put it back.
    const olds = [...new Set(git(["diff", "--raw", "--no-abbrev", base, tree, "--", ".", ...NEVER, ...big.map((b) => `:(exclude,literal)${b}`)], { cwd: dir })
      .toString().split("\n").map((l) => l.split(" ")[2]).filter((id) => id && !/^0+$/.test(id)))];
    const before = olds.map((id) => git(["cat-file", "blob", id], { cwd: dir }).toString("base64"));
    return { name: basename(dir), base, patch, before, files: waiting.length + gone.length, big };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

function save() {
  try { mkdirSync(LOCK); } catch {
    if (Date.now() - statSync(LOCK).mtimeMs < 10 * 60e3) return console.log("Already saving.");
    rmSync(LOCK, { recursive: true, force: true }); mkdirSync(LOCK);
  }
  try {
    for (let go = 1; ; go++) {
      git(["fetch", "-q", "origin", BRANCH], { cwd: root });
      const tip = line(["rev-parse", `origin/${BRANCH}`], { cwd: root });
      const tmp = mkdtempSync(join(tmpdir(), "save-work-"));
      const env = { GIT_INDEX_FILE: join(tmp, "index") };
      const said = [], failed = [];
      try {
        git(["read-tree", tip], { cwd: root, env });
        const put = (path, buf) => {
          const id = git(["hash-object", "-w", "--stdin"], { cwd: root, input: buf }).toString().trim();
          git(["update-index", "--add", "--cacheinfo", `100644,${id},${path}`], { cwd: root, env });
        };
        for (const dir of folders()) {
          // One folder that cannot be read (28 Dec 2026: one half deleted) must not stop the others being saved. Its last copy stays.
          let s;
          try { s = snapshot(dir); }
          catch (e) { failed.push(basename(dir)); said.push(`${basename(dir)}: NOT SAVED (${String(e.stderr || e.message).trim().slice(0, 120)}), its last copy is kept`); continue; }
          const file = `${MINE}${s.name}.work.gz`, about = `${MINE}${s.name}.json`;
          if (!s.files) git(["update-index", "--force-remove", file, about], { cwd: root, env });
          else {
            put(file, gzipSync(JSON.stringify({ patch: s.patch.toString("base64"), before: s.before }), { level: 9 }));
            put(about, JSON.stringify({ name: s.name, base: s.base, files: s.files, tooBig: s.big }, null, 2) + "\n");
          }
          said.push(`${s.name}: ${s.files ? `${s.files} files copied` : "nothing waiting"}${s.big.length ? ` · TOO BIG, push these for real: ${s.big.join(", ")}` : ""}`);
        }
        const tree = line(["write-tree"], { cwd: root, env });
        if (tree !== line(["rev-parse", `${tip}^{tree}`], { cwd: root })) {
          const c = line(["commit-tree", tree, "-p", tip, "-m", "Saved work: a copy of what is being built"], { cwd: root });
          try { git(["push", "-q", "origin", `${c}:refs/heads/${BRANCH}`], { cwd: root }); }
          catch (e) { if (go < 5) continue; throw e; }
        }
      } finally { rmSync(tmp, { recursive: true, force: true }); }
      writeFileSync(LAST, JSON.stringify({ at: Date.now(), ok: !failed.length, said, ...(failed.length ? { why: `not saved: ${failed.join(", ")}` } : {}) }));
      if (failed.length) process.exitCode = 1;
      return console.log(said.join("\n") || "No builders' folders.");
    }
  } catch (e) {
    writeFileSync(LAST, JSON.stringify({ at: Date.now(), ok: false, why: String(e.stderr || e.message).slice(0, 400) }));
    throw e;
  } finally { rmSync(LOCK, { recursive: true, force: true }); }
}

function restore(name) {
  git(["fetch", "-q", "origin", BRANCH], { cwd: root });
  const about = JSON.parse(git(["show", `origin/${BRANCH}:${MINE}${name}.json`], { cwd: root }));
  const { patch, before } = JSON.parse(gunzipSync(git(["show", `origin/${BRANCH}:${MINE}${name}.work.gz`], { cwd: root })));
  const dir = join(WT, name);
  if (existsSync(dir)) throw new Error(`${dir} is already there; not touching it.`);
  git(["worktree", "prune"], { cwd: root });
  for (const b of before) git(["hash-object", "-w", "--stdin"], { cwd: root, input: Buffer.from(b, "base64") });
  git(["worktree", "add", "-q", "--detach", dir, `origin/${BRANCH}`], { cwd: root });
  // Put it on top of today's branch. Where somebody changed the same lines since, both versions are left marked.
  try { git(["apply", "--3way", "--binary", "--whitespace=nowarn", "-"], { cwd: dir, input: Buffer.from(patch, "base64") }); }
  catch (e) {
    const clash = line(["diff", "--name-only", "--diff-filter=U"], { cwd: dir });
    if (!clash) throw e;
    console.log(`Changed by others too, sort these by hand:\n${clash}`);
  }
  console.log(`Back in ${dir}: ${about.files} files.${about.tooBig.length ? ` Missing (too big): ${about.tooBig.join(", ")}` : ""}`);
}

const [what, name] = process.argv.slice(2);
if (what === "new") {
  if (!/^[\w-]+$/.test(name || "")) throw new Error("Give the folder a plain name.");
  git(["fetch", "-q", "origin", BRANCH], { cwd: root });
  mkdirSync(WT, { recursive: true });
  git(["worktree", "add", "-q", "--detach", join(WT, name), `origin/${BRANCH}`], { cwd: root });
  writeFileSync(ON, "on\n");
  console.log(`${join(WT, name)} is ready. Its work is copied to GitHub every 15 minutes.`);
} else if (what === "save") save();
else if (what === "restore") { restore(name); writeFileSync(ON, "on\n"); }
else if (what === "status") {
  const l = last();
  console.log(l.at ? `Last save ${Math.round((Date.now() - l.at) / 60e3)} min ago: ${l.ok ? "worked" : `FAILED: ${l.why}`}` : "Never saved.");
  for (const d of folders()) { const s = snapshot(d); console.log(`${s.name}: ${s.files} files not on the branch`); }
} else if (what === "hook") {
  // Quiet and quick: most calls stop at the first line.
  if (!existsSync(ON) || Date.now() - last().at < EVERY_MS) process.exit(0);
  const l = last();
  if (!l.ok) console.log(JSON.stringify({ systemMessage: `Saving unfinished work to GitHub FAILED last time: ${l.why}` }));
  spawn(process.execPath, [process.argv[1], "save"], { cwd: root, detached: true, stdio: "ignore" }).unref();
} else { console.log("new <name> | save | status | restore <name>"); process.exit(1); }
