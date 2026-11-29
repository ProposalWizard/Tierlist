#!/usr/bin/env node
/**
 * "New tonight" for the story player (/star-stories-dev, job Q): the stories whose file first came into
 * the repo on the newest day any story came in (git). Writes lib/star/life/storyNew.json; the page's
 * "New tonight" filter reads it. Re-run after a batch of stories lands:  node scripts/life/story-new-list.mjs
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const log = execSync("git log --diff-filter=A --name-only --format=@@%ad --date=short -- lib/star/life/book/arcs/", { cwd: ROOT, encoding: "utf8" });
const added = new Map();
let day = "";
for (const line of log.split("\n")) {
  if (line.startsWith("@@")) { day = line.slice(2); continue; }
  const m = /book\/arcs\/(.+)\.json$/.exec(line.trim());
  if (m && (!added.has(m[1]) || added.get(m[1]) > day)) added.set(m[1], day);
}
const newest = [...added.values()].sort().pop() ?? "";
const files = [...added].filter(([, d]) => d === newest).map(([f]) => f);
const ids = [];
for (const f of files) {
  try { ids.push(JSON.parse(fs.readFileSync(path.join(ROOT, "lib/star/life/book/arcs", `${f}.json`), "utf8")).id); } catch { /* gone since */ }
}
fs.writeFileSync(path.join(ROOT, "lib/star/life/storyNew.json"), JSON.stringify({ day: newest, ids: ids.sort() }, null, 1) + "\n");
console.log(`new on ${newest}: ${ids.length} stories`);
