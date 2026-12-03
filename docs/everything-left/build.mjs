#!/usr/bin/env node
// Builds list.json (what the Discord poster reads) and list.md (a page to read)
// from source.json: the groups in the order a player meets them.
//   node docs/everything-left/build.mjs
// Groups are lettered A, B, C… by position and items numbered A1, A2…. Each item
// keeps `was` (its first id): the analysis (analysis/*.json) and pictures
// (shots/<was>.jpg) are filed under it, and any old id written in a text is
// changed to the new one here.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
const dir = new URL("./", import.meta.url).pathname;
const groups = JSON.parse(readFileSync(dir + "source.json", "utf8"));
const newId = {};
groups.forEach((g, gi) => { g.key = String.fromCharCode(65 + gi); g.items.forEach((it, i) => { it.id = g.key + (i + 1); if (it.was) newId[it.was] = it.id; }); });
const fix = (s) => String(s).replace(/\b[A-Z]\d{1,2}\b/g, (m) => newId[m] ?? m);
const notes = existsSync(dir + "analysis") ? Object.assign({}, ...readdirSync(dir + "analysis").filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(dir + "analysis/" + f, "utf8")))) : {};
let moved = 0;
for (const g of groups) { g.note = fix(g.note ?? ""); for (const it of g.items) {
  for (const k of ["what", "check"]) it[k] = fix(it[k]);
  const n = notes[it.was]; if (n) for (const k of ["said", "good", "bad", "first"]) if (n[k]) { const t = fix(n[k]); if (t !== String(n[k])) moved++; it[k] = t.slice(0, 260); }
  if (it.was && existsSync(dir + `shots/${it.was}.jpg`)) it.image = `shots/${it.was}.jpg`;
} }
const total = groups.reduce((n, g) => n + g.items.length, 0);
const intro = [
  "# ✅ Everything Left",
  `Every feature and moment in Road to the Golden Ball, and everything outside it, in the order a player meets it. **${total} items in ${groups.length} groups.** Made on 3 Dec 2026 from a full read of the game's code.`,
  "",
  "**How to use it**",
  "• One message per item. Go top to bottom.",
  "• React ✅ when the item is finished and we are both happy.",
  "• React 🛠️ when it needs work, and start a thread on the message to say what.",
  "• React ❌ when we decide to cut it.",
  "• Most items also say what we have said about it, what is good, what is bad and a first step. Some have a picture.",
  "",
  "**Colours**",
  "🟢 in the game · 🟡 half built · 🔴 switched off or removed · ⚪ not built · ❔ not checked yet",
  "",
  "**Groups**",
  groups.map((g) => `${g.key} ${g.title} (${g.items.length})`).join(" · "),
].join("\n");
writeFileSync(dir + "list.json", JSON.stringify({ intro, groups }, null, 1));
const S = { in: "🟢", half: "🟡", off: "🔴", plan: "⚪", unknown: "❔" };
const md = [intro, ""];
for (const g of groups) {
  md.push(`## ${g.key} · ${g.title} (${g.items.length})`, g.note ?? "", "");
  for (const it of g.items) {
    md.push(`- [ ] ${S[it.state] ?? ""} **${it.id} ${it.name}.** ${it.what} *Look at: ${it.check}*`);
    if (it.said) md.push(`  - Said: ${it.said}`); if (it.good) md.push(`  - Good: ${it.good}`); if (it.bad) md.push(`  - Bad: ${it.bad}`); if (it.first) md.push(`  - First step: ${it.first}`);
  }
  md.push("");
}
writeFileSync(dir + "list.md", md.join("\n"));
const count = {}; for (const g of groups) for (const it of g.items) count[it.state] = (count[it.state] ?? 0) + 1;
console.log(total, "items,", groups.length, "groups", JSON.stringify(count), "intro chars", intro.length, "| analysis texts with an id changed:", moved);
