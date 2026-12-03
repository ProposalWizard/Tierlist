#!/usr/bin/env node
/**
 * scripts/discord/post-checklist.mjs — post a checklist into one Discord channel,
 * one message per item, so each can be ticked with a ✅ reaction and talked
 * about in its own thread. (Harry, 3 Dec 2026: "Everything Left".)
 *
 *   node scripts/discord/post-checklist.mjs <list.json> --channel <id>            # look only
 *   node scripts/discord/post-checklist.mjs <list.json> --channel <id> --apply    # post / update
 *
 * list.json: { "intro": "text", "groups": [ { "key": "A", "title": "…", "note": "…",
 *              "items": [ { "id": "A1", "name": "…", "what": "…", "state": "…", "where": "…" } ] } ] }
 * Message ids are kept beside the list in <list>.posted.json, so a second run
 * EDITS what is there and only posts what is new. A message is removed only when its item has left the list.
 * Token: DISCORD_BOT_TOKEN, or none in a cloud session (the proxy adds it).
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const args = process.argv.slice(2);
const file = args[0];
const arg = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const CHANNEL = arg("--channel");
const APPLY = args.includes("--apply");
if (!file || !CHANNEL) { console.error("usage: post-checklist.mjs <list.json> --channel <id> [--apply]"); process.exit(1); }

const API = "https://discord.com/api/v10";
const TOKEN = process.env.DISCORD_BOT_TOKEN || "proxy-injected";
const list = JSON.parse(readFileSync(file, "utf8"));
const postedFile = file.replace(/\.json$/, ".posted.json");
const posted = existsSync(postedFile) ? JSON.parse(readFileSync(postedFile, "utf8")) : {};

// curl, not fetch: in a cloud session only curl goes through the proxy that adds the token.
async function api(method, path, body) {
  for (let tries = 0; tries < 8; tries++) {
    const out = execFileSync("curl", ["-sS", "-X", method, API + path, "-H", `Authorization: Bot ${TOKEN}`, "-H", "Content-Type: application/json",
      "-H", "User-Agent: KnowitballHelper (https://knowitball.co.uk, 1.0)", "-w", "\n%{http_code}", ...(body ? ["--data-binary", JSON.stringify(body)] : ["-H", "Content-Length: 0"])], { encoding: "utf8" });
    const cut = out.lastIndexOf("\n"); const text = out.slice(0, cut); const status = Number(out.slice(cut + 1));
    if (status === 429) { let j = {}; try { j = JSON.parse(text); } catch {} await new Promise((s) => setTimeout(s, Math.ceil((j.retry_after ?? 1) * 1000) + 150)); continue; }
    if (status < 200 || status >= 300) throw new Error(`${method} ${path} → ${status} ${text.slice(0, 300)}`);
    return text ? JSON.parse(text) : null;
  }
  throw new Error(`${method} ${path}: rate limited too many times`);
}

// Put one picture on a message that is already there (replaces any older picture).
function attach(id, path, content) {
  const payload = JSON.stringify({ content, attachments: [{ id: 0, filename: "picture.jpg" }] });
  const out = execFileSync("curl", ["-sS", "-X", "PATCH", `${API}/channels/${CHANNEL}/messages/${id}`, "-H", `Authorization: Bot ${TOKEN}`,
    "-H", "User-Agent: KnowitballHelper (https://knowitball.co.uk, 1.0)", "--form-string", `payload_json=${payload}`, "-F", `files[0]=@${path};filename=picture.jpg;type=image/jpeg`, "-w", "\n%{http_code}"], { encoding: "utf8" });
  const status = Number(out.slice(out.lastIndexOf("\n") + 1));
  if (status === 429) { execFileSync("sleep", ["2"]); return attach(id, path, content); }
  if (status < 200 || status >= 300) throw new Error(`picture on ${id} → ${status} ${out.slice(0, 200)}`);
}

const STATE = { in: "🟢 in the game", half: "🟡 half built", off: "🔴 switched off", plan: "⚪ not built", unknown: "❔ not checked" };
const itemText = (it) => {
  const lines = [`**${it.id} · ${it.name}**  ${STATE[it.state] ?? it.state ?? ""}`.trim()];
  if (it.what) lines.push(it.what);
  if (it.check) lines.push(`> Look at: ${it.check}`);
  if (it.said) lines.push(`🗣️ **Said:** ${it.said}`);
  if (it.good) lines.push(`👍 **Good:** ${it.good}`);
  if (it.bad) lines.push(`👎 **Bad:** ${it.bad}`);
  if (it.first) lines.push(`➡️ **First step:** ${it.first}`);
  return lines.join("\n").slice(0, 1900);
};
const groupText = (g) => [`# ${g.key} · ${g.title}`, g.note ?? "", `${g.items.length} items`].filter(Boolean).join("\n").slice(0, 1900);

const jobs = [];
if (list.intro) jobs.push({ key: "intro", content: list.intro.slice(0, 1900), pin: true });
for (const g of list.groups) {
  jobs.push({ key: `group:${g.key}`, content: groupText(g) });
  for (const it of g.items) jobs.push({ key: `item:${it.id}`, content: itemText(it), image: it.image ? file.replace(/[^/]*$/, "") + it.image : undefined });
}
console.log(`${jobs.length} messages (${list.groups.length} groups, ${list.groups.reduce((n, g) => n + g.items.length, 0)} items)${APPLY ? "" : "  — LOOK ONLY, add --apply"}`);

// An item taken off the list (or moved to another group) has its old message removed.
const live = new Set(jobs.map((j) => j.key)); let gone = 0;
for (const k of Object.keys(posted)) if (!live.has(k)) {
  if (!APPLY) { console.log("would remove", k); continue; }
  await api("DELETE", `/channels/${CHANNEL}/messages/${posted[k].id}`).catch((e) => console.log("remove failed", k, String(e).slice(0, 80)));
  delete posted[k]; gone++; writeFileSync(postedFile, JSON.stringify(posted, null, 1));
}
if (gone) console.log("removed", gone);
let made = 0, edited = 0, same = 0;
for (const j of jobs) {
  const was = posted[j.key];
  const sum = j.image ? createHash("sha1").update(readFileSync(j.image)).digest("hex") : undefined;
  if (was && was.content === j.content && was.image === sum) { same++; continue; }
  if (!APPLY) { console.log(was ? "would edit" : "would post", j.key); continue; }
  if (was) {
    if (sum && was.image !== sum) attach(was.id, j.image, j.content);
    else await api("PATCH", `/channels/${CHANNEL}/messages/${was.id}`, { content: j.content });
    posted[j.key] = { id: was.id, content: j.content, image: sum }; edited++;
  }
  else {
    const m = await api("POST", `/channels/${CHANNEL}/messages`, { content: j.content, flags: 4096, allowed_mentions: { parse: [] } });
    if (sum) attach(m.id, j.image, j.content);
    posted[j.key] = { id: m.id, content: j.content, image: sum }; made++;
    if (j.pin) await api("PUT", `/channels/${CHANNEL}/pins/${m.id}`).catch(() => {});
  }
  writeFileSync(postedFile, JSON.stringify(posted, null, 1));
}
console.log(`posted ${made}, edited ${edited}, unchanged ${same}`);
