#!/usr/bin/env node
/**
 * The story-play report (job Q): reads the headless run's results.json (scripts/life/story-play-all.mjs) and
 * the logic check (tests/star/storyPlayer.mts output, optional) and writes docs/plans/story-play-report.md:
 * how many stories play end to end, and every one that broke or left a note, with where and why.
 * Run:  node scripts/life/story-play-report.mjs <results.json> [--logic <storyPlayer output file>]
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const file = process.argv[2];
const rows = JSON.parse(fs.readFileSync(file, "utf8"));
const li = process.argv.indexOf("--logic");
const logic = li > 0 ? fs.readFileSync(process.argv[li + 1], "utf8").trim() : "";
const fixed = process.argv.indexOf("--fixed") > 0 ? fs.readFileSync(process.argv[process.argv.indexOf("--fixed") + 1], "utf8").trim() : "";

const waitingRows = rows.filter((r) => r.waiting);
const memRows = rows.filter((r) => !r.waiting && r.broke?.memory);
const all = [...rows];
rows.length = 0;
rows.push(...all.filter((r) => !r.waiting && !r.broke?.memory));
const by = new Map();
for (const r of rows) { const l = by.get(r.arc) ?? []; l.push(r); by.set(r.arc, l); }
const stories = [...by.keys()];
const firstOk = stories.filter((a) => by.get(a).find((r) => r.mode === "walk")?.end);
const allOk = stories.filter((a) => by.get(a).every((r) => r.end));
const twoRuns = stories.filter((a) => by.get(a).length > 1);
const red = rows.filter((r) => !r.end);
const notes = rows.filter((r) => r.end && r.issues?.length);
const ends = new Set(rows.filter((r) => r.end).map((r) => `${r.arc}:${r.end}`));
const secs = rows.reduce((a, r) => a + (r.secs || 0), 0);

// group the notes by kind
const kinds = new Map();
for (const r of rows) for (const n of r.issues ?? []) {
  const k = /no 3D picture/.test(n) ? "A 3D talk showed no 3D picture" : /game did not open/.test(n) ? "A mini-game did not open" : /blank screen/.test(n) ? "A blank screen" : "An error on the page";
  const l = kinds.get(k) ?? [];
  l.push({ arc: r.arc, mode: r.mode, n });
  kinds.set(k, l);
}

const L = [];
L.push("# Story play report (job Q)", "");
L.push(`Every story in the book played in the new story player (/star-stories-dev) by a headless Chromium at phone size (390 x 844), 3D on. Machine run, ${new Date().toISOString().slice(0, 10)}. **Nobody has looked at these on a real phone.**`, "");
const inBook = fs.readdirSync(path.join(ROOT, "lib/star/life/book/arcs")).filter((f) => f.endsWith(".json")).length;
const played = new Set(all.map((r) => r.arc)).size;
L.push("## The numbers", "");
if (played < inBook) L.push(`> **Not finished yet: ${played} of the ${inBook} stories in the book have been through the browser run.** The rest were cut off by the shared machine running out of memory; re-run the command at the bottom to carry on (it skips stories already done).`, "");
L.push(`- **${firstOk.length} of ${stories.length}** stories play start to finish with the first answer each time.`);
L.push(`- **${twoRuns.length}** stories with a cut scene on an answer were played a second time with the last answer each time (another branch, other cut scenes). **${allOk.length} of ${stories.length}** stories ended in every run.`);
L.push(`- **${ends.size}** different endings reached; ${rows.length} runs; ${Math.round(secs / 60)} minutes of play.`);
L.push(`- **${red.length}** runs broke (red). **${notes.length}** runs ended but left a note (amber).`);
if (logic) L.push(`- The rules check with no screens (\`npx tsx tests/star/storyPlayer.mts\`, every playable story by the dice, first and last answers): ${logic.split("\n")[0]}`);
L.push("", "How a run plays: the player makes a test career that suits the story (age, league, club, season, Europe, captain, caps, partner, injury, the story it follows played first), opens each beat on the game's own screen (3D talk, phone, game screen, mini-game, cut scene, card, invitation), answers, rolls each mini-game by the dice, plays each cut scene for about a second, and jumps the time between beats at once. It stops at the story's ending, or at the first thing that breaks.", "");
L.push(`Not counted above: **${new Set(waitingRows.map((r) => r.arc)).size}** stories wait for a game that is not built yet (they never play in the game either): ${[...new Set(waitingRows.map((r) => r.arc))].join(", ") || "none"}. **${memRows.length}** runs could not finish because the browser ran out of memory on the shared machine (not a story fault): ${memRows.map((r) => `${r.arc} (${r.mode === "walk" ? "first" : "last"})`).join(", ") || "none"}.`, "");
L.push("## What broke (red)", "");
if (!red.length) L.push("Nothing.", "");
else {
  L.push("| Story | Run | Where | Why |", "|---|---|---|---|");
  for (const r of red) L.push(`| ${r.arc} | ${r.mode === "walk" ? "first answers" : "last answers"} | \`${r.broke?.where ?? "?"}\` | ${String(r.broke?.why ?? "").replace(/\|/g, "/")}${r.errors?.length ? ` (page: ${r.errors[0].replace(/\|/g, "/").slice(0, 120)})` : ""}${r.trail?.screens ? ` · screens: ${r.trail.screens.slice(-160).replace(/\|/g, "/")}` : ""} |`);
  L.push("");
}
L.push("## Notes (amber: the story ended, something on the way is worth a look)", "");
if (!kinds.size) L.push("None.", "");
for (const [k, l] of kinds) {
  const arcs = [...new Set(l.map((x) => x.arc))];
  L.push(`### ${k} (${arcs.length} stor${arcs.length === 1 ? "y" : "ies"})`, "");
  for (const x of l.slice(0, 40)) L.push(`- ${x.arc} (${x.mode === "walk" ? "first" : "last"} answers): ${x.n}`);
  if (l.length > 40) L.push(`- … and ${l.length - 40} more in results.json`);
  L.push("");
}
const ei = process.argv.indexOf("--eye");
if (ei > 0) L.push("### Checked by eye", "", fs.readFileSync(process.argv[ei + 1], "utf8").trim(), "");
if (fixed) L.push("## Fixed in the story player while playing", "", fixed, "");
L.push("## How to run it again", "", "```bash", "npm run dev   # or any dev server", "node scripts/life/story-play-all.mjs --base http://localhost:3000 --out story-play-out", "node scripts/life/story-play-report.mjs story-play-out/results.json", "```", "");
fs.writeFileSync(path.join(ROOT, "docs/plans/story-play-report.md"), L.join("\n"));
console.log(`report: ${firstOk.length}/${stories.length} first-answer runs ended; ${red.length} broke; ${notes.length} with notes`);
