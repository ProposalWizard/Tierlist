#!/usr/bin/env node
// Joins docs/everything-left/parts/*.json into list.json (groups in A to Z order,
// items numbered A1, A2…) and list.md (the same list as a page to read).
//   node docs/everything-left/build.mjs
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const dir = new URL("./", import.meta.url).pathname;
const groups = readdirSync(dir + "parts").filter((f) => f.endsWith(".json")).sort()
  .flatMap((f) => JSON.parse(readFileSync(dir + "parts/" + f, "utf8")))
  .sort((a, b) => a.key.localeCompare(b.key));
for (const g of groups) g.items.forEach((it, i) => { it.id = g.key + (i + 1); });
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
  for (const it of g.items) md.push(`- [ ] ${S[it.state] ?? ""} **${it.id} ${it.name}.** ${it.what} *Look at: ${it.check}*`);
  md.push("");
}
writeFileSync(dir + "list.md", md.join("\n"));
const count = {}; for (const g of groups) for (const it of g.items) count[it.state] = (count[it.state] ?? 0) + 1;
console.log(total, "items,", groups.length, "groups", JSON.stringify(count), "intro chars", intro.length);
