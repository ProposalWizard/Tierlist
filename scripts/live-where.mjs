#!/usr/bin/env node
/**
 * scripts/live-where.mjs — which file is that? For a change asked for in a
 * live share: the page's own file, and where the words they can see on the
 * screen are written. Found here in half a second, so the Claude chat doesn't
 * spend a search (and the tokens for one) on it. scripts/live-watch.mts prints
 * the answer with every change.
 *
 *   node scripts/live-where.mjs /admin 'Make the "Start live share" button bigger'
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Text about the site, not the site itself, and the frozen old look. */
const NOT_HERE = ["lib/patchNote*", "lib/teamRoom/brainBundle.json", "lib/adminGuides.ts", "components/star/legacy", "**/*.json"];

/** "/admin/videos/live/K7Q2XM?x=1" → "app/admin/videos/live/[code]/page.tsx" */
export function pageFile(page, root = process.cwd()) {
  const walk = (dir, left) => {
    if (!left.length && existsSync(path.join(root, dir, "page.tsx"))) return `${dir}/page.tsx`;
    let subs;
    try { subs = readdirSync(path.join(root, dir), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name); } catch { return null; }
    // (folders in brackets) are not part of the address; [one] stands for anything.
    const next = [...subs.filter((s) => /^\(.+\)$/.test(s)).map((s) => [s, left]), ...(left.length ? [...subs.filter((s) => s === left[0]), ...subs.filter((s) => /^\[/.test(s))].map((s) => [s, left.slice(1)]) : [])];
    for (const [s, rest] of next) { const hit = walk(`${dir}/${s}`, rest); if (hit) return hit; }
    return null;
  };
  return page ? walk("app", page.split(/[?#]/)[0].split("/").filter(Boolean)) : null;
}

/** Where the words in "quotes" are written: at most 3 places for each, 6 in all. */
export function wordsIn(text, root = process.cwd()) {
  const words = [...new Set([...text.matchAll(/["“]([^"“”\n]{3,60})["”]/g)].map((m) => m[1].replace(/[.,!?…]+$/, "").trim()).filter((w) => w.length > 2))].slice(0, 4), out = [];
  for (const w of words) {
    const r = spawnSync("git", ["grep", "-n", "-I", "-i", "-F", "--untracked", "-e", w, "--", "app", "components", "lib", ...NOT_HERE.map((p) => `:(exclude,glob)${p}${p.includes("*") || p.includes(".") ? "" : "/**"}`)], { cwd: root, encoding: "utf8", timeout: 8000 });
    // Exactly those words first, then screens before the rest.
    const hits = (r.stdout ?? "").split("\n").filter(Boolean).map((l) => { const m = l.match(/^([^:]+):(\d+):(.*)$/); return m && { at: `${m[1]}:${m[2]}`, score: (m[3].includes(w) ? 2 : 0) + (m[1].endsWith(".tsx") ? 1 : 0) }; }).filter(Boolean);
    hits.sort((a, b) => b.score - a.score);
    for (const h of hits.slice(0, 3)) out.push(`${h.at} ("${w}")`);
  }
  return out.slice(0, 6);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [page = "", ...text] = process.argv.slice(2);
  console.log([pageFile(page), ...wordsIn(text.join(" "))].filter(Boolean).join("\n") || "Nothing found.");
}
