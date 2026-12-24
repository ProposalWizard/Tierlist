#!/usr/bin/env node
/**
 * THE STORY PLAYER'S GRID LIST (job Q): one small JSON of every story for /star-stories-dev's grid, so the
 * page itself never bundles the book (264 story files, ~4 MB: Harry, 28 Nov 2026, the Vercel build ran out
 * of memory). The player (and the book) load only when a story is tapped.
 * Writes public/star/stories/index.json: id, title, one line, tier, stage, club, what is in it, endings,
 * "new tonight" (the stories that first came into the repo on the newest day any story came in, from git).
 * Run after stories change:  node scripts/life/story-index.mjs   (tests/star/storyPlayer.mts fails if it is stale)
 */
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const DIR = path.join(ROOT, "lib/star/life/book/arcs");
const OUT = path.join(ROOT, "public/star/stories/index.json");

/** The newest day stories came in (git), by file name; none when git is not there. */
function newest() {
  try {
    const log = execSync("git log --diff-filter=A --name-only --format=@@%ad --date=short -- lib/star/life/book/arcs/", { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const added = new Map();
    let day = "";
    for (const line of log.split("\n")) {
      if (line.startsWith("@@")) { day = line.slice(2); continue; }
      const m = /book\/arcs\/(.+)\.json$/.exec(line.trim());
      if (m && (!added.has(m[1]) || added.get(m[1]) > day)) added.set(m[1], day);
    }
    const top = [...added.values()].sort().pop() ?? "";
    return { day: top, files: new Set([...added].filter(([, d]) => d === top).map(([f]) => f)) };
  } catch { return { day: "", files: new Set() }; }
}

export function storyIndex(newFiles = new Set(), day = "") {
  const stories = [];
  for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith(".json")).sort()) {
    const a = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8"));
    const when = (a.start?.when ?? []).join(" ");
    const m = /\b(?:club|opponent|everClub):([a-z0-9-]+)/.exec(when);
    const castClub = (a.cast ?? []).find((c) => c.club && c.club !== "first")?.club;
    const slug = m?.[1] ?? castClub;
    const nodes = a.beats.flatMap((b) => Object.values(b.event.talk?.nodes ?? {}));
    const outs = a.beats.flatMap((b) => [...Object.values(b.event.talk?.ends ?? {}).flat(), ...(b.event.choices ?? []).flatMap((c) => c.outcomes)]);
    stories.push({
      id: a.id, title: a.title, line: a.summary, tier: a.start?.tier ?? "common", stage: a.start?.stage ?? "any",
      club: slug ? slug.replace(/-/g, " ").replace(/\b\w/g, (x) => x.toUpperCase()) : "Any club",
      shape: a.shape?.kind ?? "",
      game: nodes.some((n) => !!n.activity),
      cut: a.beats.some((b) => !!b.cutscene) || nodes.some((n) => (n.replies ?? []).some((r) => !!r.cutscene)) || outs.some((o) => !!o.cutscene),
      phone: a.beats.some((b) => b.stage === "phone"), talk3d: a.beats.some((b) => b.stage === "3d"),
      // a phone story adds a "you let it ring" ending (shapeEnds.ts)
      ends: a.ends.length + (a.shape?.kind === "phone" && !a.ends.some((e) => e.id === "let-it-ring") ? 1 : 0),
      waiting: a.needsActivity ?? null,
      isNew: newFiles.has(f.replace(/\.json$/, "")),
    });
  }
  return { day, stories };
}

if (process.argv[1] && import.meta.url.endsWith(path.basename(process.argv[1]))) {
  const n = newest();
  const idx = storyIndex(n.files, n.day);
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(idx) + "\n");
  console.log(`story index: ${idx.stories.length} stories (${idx.stories.filter((s) => s.isNew).length} new on ${n.day}), ${Math.round(fs.statSync(OUT).size / 1024)} KB`);
}
