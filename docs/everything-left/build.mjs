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
// Freshness check (freshness.json, keyed by `was`): a later decision rewrites the
// text; old leftovers and dropped ideas move to the last group. Ids never shift:
// a moved item leaves a gap in its old group's numbers.
const fresh = existsSync(dir + "freshness.json") ? JSON.parse(readFileSync(dir + "freshness.json", "utf8")).items : {};
const DUP = { V6: "A4", Y25: "A4", Y11: "N7", V8: "Y12" };
const plain = (t) => fix(String(t).replace(/\bSAW\b:?/g, "Seen:").replace(/\bREASONED\b:?/g, "Reasoned:")).slice(0, 400);
const out = [];
for (const g of groups) g.items = g.items.filter((it) => {
  const f = fresh[it.was]; if (!f) return true;
  if (f.verdict === "stale") { for (const k of ["what", "check", "said"]) if (f[k]) it[k] = fix(f[k]).slice(0, 400); return true; }
  if (DUP[it.was]) return false;
  delete it.good; delete it.bad; delete it.first;
  it.said = plain(f.why); it.kind = f.verdict;
  it.check = f.verdict === "legacy" ? fix(f.ask ?? "Bin it or leave it?") : "Not in the game and not on a current plan. Say if it should come back.";
  it.from = it.id; out.push(it); return false;
});
if (out.length) {
  out.sort((a, b) => (a.kind === b.kind ? 0 : a.kind === "legacy" ? -1 : 1));
  const key = String.fromCharCode(65 + groups.length);
  out.forEach((it, i) => { it.name = `${it.name} (was ${it.from})`; it.id = key + (i + 1); });
  groups.push({ key, title: "Old leftovers and dropped ideas", note: `Taken out of the journey on 3 Dec 2026. First ${out.filter((i) => i.kind === "legacy").length} old leftovers a player does not normally meet: bin it or leave it. Then ${out.filter((i) => i.kind === "gone").length} ideas that are not in the game and not planned now.`, items: out });
}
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
const _S = 0; const S = { in: "🟢", half: "🟡", off: "🔴", plan: "⚪", unknown: "❔" };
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
