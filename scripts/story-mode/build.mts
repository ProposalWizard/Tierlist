/** The story scripts → lib/star/storyMode/book.json. `npx tsx scripts/story-mode/build.mts` (add --check to only check). */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseScripts } from "../../lib/star/storyMode/parse";
import { staticProblems, walk } from "../../lib/star/storyMode/check";

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../lib/star/storyMode");
export function readBook() {
  const files = fs.readdirSync(path.join(dir, "script")).filter((f) => f.endsWith(".txt")).sort().map((name) => ({ name, text: fs.readFileSync(path.join(dir, "script", name), "utf8") }));
  return parseScripts(files, { id: "half-each", title: "Half Each", line: "The scout came for your best mate. The club rang you." });
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const book = readBook();
  const bad = staticProblems(book);
  const w = walk(book, 1500);
  const avg = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
  const n = Object.values(book.scenes);
  const lines = n.flatMap((s) => s.steps);
  console.log(`${book.chapters.length} chapters, ${n.length} scenes, ${Object.keys(book.matches).length} matches, ${lines.filter((x) => x.t === "choice").length} choices`);
  console.log(`words written: ${lines.reduce((a, x) => a + (x.t === "line" || x.t === "narr" ? x.text.split(/\s+/).length : 0), 0)}; heard in one go: about ${Math.round(avg(w.words))}; time about ${Math.round(avg(w.minutes))} min`);
  console.log("endings:", Object.entries(w.endings).map(([k, v]) => `${k} ${Math.round((v / 1500) * 100)}%`).join(", "));
  const problems = [...bad, ...Array.from(new Set(w.problems))];
  for (const p of problems.slice(0, 60)) console.log("  !", p);
  console.log(problems.length ? `${problems.length} problems` : "no problems");
  if (!process.argv.includes("--check")) fs.writeFileSync(path.join(dir, "book.json"), JSON.stringify(book, null, 1) + "\n");
  process.exit(problems.length ? 1 : 0);
}
