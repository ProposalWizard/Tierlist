#!/usr/bin/env node
// Gathers what Knowitball already has written down in this repository, ready to move into a new hub:
//   node scripts/content.mjs [--out file.json]
// Videos (codes, titles, dates, scripts), saved examples with their write-ups, and the idea lists. Nothing is invented: a fact
// that is not in the files is left empty. scripts/deploy.mjs --content sends the result to the site.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "../.."), DOCS = "docs/marketing";
const read = (p) => (existsSync(join(REPO, p)) ? readFileSync(join(REPO, p), "utf8") : ""), json = (p, d) => { try { return JSON.parse(read(p)); } catch { return d; } };
/** Every table row in a text, as cells. */
const rows = (t) => t.split("\n").filter((l) => /^\s*\|/.test(l) && !/^\s*\|[\s:|-]+\|?\s*$/.test(l)).map((l) => l.trim().replace(/^\||\|$/g, "").split(/(?<!\\)\|/).map((c) => c.trim()));
/** Plain words out of a line of Markdown. */
const plain = (s) => s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\\([*_|])/g, (_, c) => ({ "*": "\u0001", _: "\u0002", "|": "|" })[c]).replace(/`([^`]*)`/g, "$1").replace(/\*{1,3}/g, "").replace(/(^|[\s(])_{1,2}(\S[^_]*)_{1,2}(?=[\s).,;:!?]|$)/g, "$1$2").replace(/\u0001/g, "*").replace(/\u0002/g, "_").replace(/\s+/g, " ").trim();
const cut = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n - 1) > n * 0.6 ? s.lastIndexOf(" ", n - 1) : n - 1).replace(/[\s,;:.-]+$/, "") + "…");
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
/** "Sat 26 Dec, midday" → day and time. The plan runs over New Year. */
function day(s, year) { const m = /(\d{1,2}) ([A-Z][a-z]{2})/.exec(s ?? ""); if (!m) return {}; const mo = MONTHS[m[2].toLowerCase()]; return { planDate: `${mo >= 9 ? year : year + 1}-${String(mo).padStart(2, "0")}-${m[1].padStart(2, "0")}`, ...(/midday/i.test(s) ? { planTime: "12:00" } : {}) }; }

/* ------------------------------------------------ not told yet */
const REGISTER = rows(read(`${DOCS}/videos/NAMING.md`).split("## Register")[1] ?? "").filter((r) => /^\d{3}$/.test(r[0]) && /^yes/i.test(r[4] ?? "")), PLAN = json(`${DOCS}/plans/every-video.json`, { videos: [] });
/** A video with a working name in the register ("… (working name until it is filmed)") comes in with that name and nothing else, and what the other lists say about it stays out. Its words come from its folder in the plan, so none of them stand here. */
const WORKING = /\s*\(working name[^)]*\)/i;
export const HELD = (() => { const w = REGISTER.filter((r) => WORKING.test(r[1])).flatMap((r) => PLAN.videos.filter((v) => v.id.startsWith(`${r[2]}-`)).map((v) => v.id.slice(r[2].length + 1).replace(/^ai-/, "").replaceAll("-", "[ -]"))); return w.length ? new RegExp(w.join("|"), "i") : /(?!)/; })();
/** A page without it: its chapter, its line in a table and its part of a list go, and the chapters after it move up. */
function told(t) {
  if (!HELD.test(t)) return t; let n = 0; const keep = t.split(/^(?=## )/m).filter((p) => !/^## /.test(p) || !HELD.test(p.split("\n")[0])).join("").split("\n").filter((l) => !/^\|/.test(l) || !HELD.test(l.split("|")[1] ?? ""));
  return keep.map((l) => (/ · /.test(l) && HELD.test(l) ? l.split(" · ").filter((p) => !HELD.test(p)).join(" · ") : l).replace(/^(## )\d+(?=\. )/, (_, h) => `${h}${++n}`)).join("\n");
}

/* ------------------------------------------------ what is out already on the main YouTube channel, read from its public pages (./posted.json) */
const OUT = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "posted.json"), "utf8")), isOut = (kind, code) => OUT.posts.find((p) => p.kind === kind && (p.code ?? String(p.num ?? "").padStart(3, "0")) === code);
const tubeLink = (p) => (p.kind === "short" ? `https://www.youtube.com/shorts/${p.id}` : `https://www.youtube.com/watch?v=${p.id}`);
/** A video that is out: its stage, and the day it went out. Its old plan is history. */
const gone = (v, p) => { if (!p) return v; const { planDate, planTime, ...rest } = v; return { ...rest, stage: "posted", at: Date.parse(p.at) }; };
/** What every short's number is, by the name it had before the hub: short-codes.json holds the numbers the hub gave out too. */
const LISTED = json(`${DOCS}/videos/short-codes.json`, {}).codes ?? {}, NUM = new Map(Object.entries(LISTED).map(([code, v]) => [v.key, Number(code)])), numbered = (v) => { const num = NUM.get(v.key); if (!num) return v; const { key, ...rest } = v; return gone({ ...rest, num }, isOut(v.kind, String(num).padStart(3, "0"))); };
/** The ones that went out without ever having a code. The hub gives them one, so the library holds every video of this way of working. */
export const unnamed = () => OUT.posts.filter((p) => p.name).reverse().map((p) => gone({ kind: p.kind, ...(p.num ? { num: p.num } : { key: `yt:${p.id}` }), title: p.name, series: p.series ?? null }, p));
export const published = () => OUT.posts.map((p) => ({ account: MAIN, link: tubeLink(p), title: p.title, kind: p.kind, at: Date.parse(p.at), views: p.views, ...(p.code ? { video: `${p.kind} ${p.code}` } : p.num ? { video: `${p.kind} ${p.num}` } : p.name ? { video: NUM.has(`yt:${p.id}`) ? `${p.kind} ${NUM.get(`yt:${p.id}`)}` : `key yt:${p.id}` } : {}) }));

/* ------------------------------------------------ shorts: every one that has been made, by its code */
const SERIES = [[/^ltw:|last-to-stay/, "Last To Win"], [/where-?now|^wn:/, "Where Are They Now"], [/^viral3d:/, "Viral 3D"], [/^every-(finish|season)/, "Every Finish"], [/^followers:/, "Followers"], [/^versus:/, "Ring Match"], [/keeper-town|match-never-ends/, "Roblox AI Animations"], [/secretly-best/, "Secretly The Best"], [/squad-value/, "Squad Value"], [/^maze/, "The Maze"], [/race|trophies/, "Races"], [/^3d:|shorts3d/, "3D Shorts"], [/^haaland-paradox/, "Explainer"]];
export function shorts() {
  const board = new Map(json("marketing/board.json", []).map((c) => [c.id, c]));
  return Object.entries(LISTED).map(([code, v]) => { const card = board.get(v.key), series = SERIES.find(([re]) => re.test(v.key))?.[1] ?? null; // Every one with a code is finished: it waits for somebody to look at it and say yes.
    return gone({ kind: "short", num: Number(code), title: v.title, stage: "review", who: "Harry", series, note: "Made before the hub. The finished file is on Frame.io.", ...(card?.postOn ? { planDate: card.postOn } : {}), ...script(v.key) }, isOut("short", code)); });
}
/* ------------------------------------------------ "Where are they now": 48 made on 24 and 25 December, finished, with their caption. They have no code yet */
export function whereNow() {
  const d = `${DOCS}/videos/wn50`, said = read(`${d}/captions.py`), asks = Object.fromEntries([...said.matchAll(/(?:^|;)([ABC])="([^"]*)"/gm)].map((m) => [m[1], m[2]])), text = (s) => s.replace(/\\(["'\\])/g, "$1");
  const caps = new Map([...said.matchAll(/^"(\w+)":\("((?:[^"\\]|\\.)*)",([ABC]|"[^"]*"),"([^"]*)"\)/gm)].map((m) => [m[1], { caption: `${text(m[2])}\n\n${asks[m[3]] ?? m[3].slice(1, -1)}`, hashtags: m[4].split(/\s+/).map((t) => t.replace(/^#/, "")).filter(Boolean) }]));
  // Spurs 2019 is short 076 already.
  return [...read(`${d}/choose.py`).matchAll(/"(\w+)":\((?:None|"[^"]*"),(?:None|\d+),"([^"]+)","(now|ended)"\)/g)].filter((m) => caps.has(m[1]) && m[1] !== "spurs19")
    .map(([, slug, team, how]) => ({ kind: "short", key: `wn50:${slug}`, title: `${team} ${how === "now" ? "Where Are They Now" : "Where Did They End Up"}`, stage: "review", who: "Harry", series: "Where Are They Now", note: "The finished file and its cover are on Frame.io, in Short Form, Bank, Where Are They Now.", words: caps.get(slug) })).sort((a, b) => a.title.localeCompare(b.title, "en"));
}
/* ------------------------------------------------ long videos: the register, the board and the plan to 18 January */
/** Its own script says: do not film or post from this. Then it waits, without a day, until it is written again. */
const HOLD = /^> \*\*FRAMING REPLACED/m, WAITS = "On hold since 25 Dec: a devlog shows a past build as the game right now, and the shorts follow the episode whose build they show. Do not film or post from this script.";
const waits = (v, says) => { if (!HOLD.test(says)) return v; const { planDate, planTime, ...rest } = v; return { ...rest, stage: "script", note: cut([WAITS, v.note].filter(Boolean).join("\n\n"), 1950) }; };
const STAGE = { idea: "idea", script: "script", "script-ok": "script", making: "making", edit: "making", check: "review", posted: "posted" };
export function longs() {
  const board = json("marketing/board.json", []), plan = PLAN;
  return REGISTER.map(([code, title, folder]) => {
    if (WORKING.test(title)) return { kind: "long", num: Number(code), title: plain(title.replace(WORKING, "")), stage: "making", who: "Harry", series: null, note: null };
    const dir = folder.split(",")[0].trim(), card = board.find((c) => c.id === dir || c.id.startsWith(`${code}-`)), now = plan.videos.find((v) => v.id === dir || v.id.startsWith(`${code}-`)), name = plain(title).replace(/\s*\((was|out since|The Slip)[^)]*\)/g, "").trim();
    const say = now ? [now.stateText, now.youDo && `Your part (${now.you}): ${now.youDo}`, now.why && `Why: ${now.why}`, now.open && `How it opens: ${now.open}`, now.took, now.short && `The short: ${now.short}`, ...(now.links ?? []).map(([l, u]) => `${l}: ${u}`)] : [card?.line];
    return { kind: "long", num: Number(code), title: now ? now.title : /\(Why Is Bellingham/.test(title) ? "Why Is Bellingham Always On The Floor?" : name, stage: now ? "making" : card ? STAGE[card.stage] ?? "making" : "making", who: "Harry", series: /Haaland Paradox|Raphinha|Mbappe Chop/.test(title) ? "Explainer" : /Imperialism/.test(title) ? "Imperialism" : /Claude|ChatGPT|An AI/.test(title) ? "AI v AI" : /Born as/i.test(title) ? "Born As" : null, note: cut(say.filter(Boolean).map((s) => plain(s)).join("\n\n"), 1950), ...(now ? day(now.date, Number(/\d{4}/.exec(plan.made ?? "2026")?.[0] ?? 2026)) : card?.postOn ? { planDate: card.postOn } : {}), ...script(dir) };
  }).map((v) => gone(waits(v, v.script ?? ""), isOut("long", String(v.num).padStart(3, "0"))));
}
/** The newest written script in a video's folder. */
function script(dir) {
  const d = `${DOCS}/videos/${dir}`; if (/[:/\\]|\.\./.test(dir) || !existsSync(join(REPO, d))) return {};
  for (const f of ["script-v7.md", "script-v6.md", "script-v5.md", "script-v4.md", "script-v3.md", "script-v2.md", "script.md", "kit/FILM.md", "concept.md"]) { const t = read(`${d}/${f}`).trim(); if (t) return { script: t.replace(/<!--[\s\S]*?-->\n?/g, "").slice(0, 90_000) }; } return {};
}

/* ------------------------------------------------ the 3D shorts: one video for each script. They never had a code of their own, so the hub gives them one */
export function threeD() {
  const d = "tools/shorts3d/episodes"; if (!existsSync(join(REPO, d))) return []; const files = readdirSync(join(REPO, d)).sort(), made = new Set(files.filter((f) => f.endsWith(".py")).map((f) => f.slice(0, 4)));
  // An episode can be a new version of a short that has its number already (219 was drawn four times): that short's own page names it, or it carries the same title. A version is never a video of its own.
  const own = readdirSync(join(REPO, `${DOCS}/videos`)).filter((f) => /^\d{3}-.*\.md$/.test(f)).map((f) => read(`${DOCS}/videos/${f}`)).join("\n"), named = new Set(Object.values(LISTED).map((v) => v.title.toLowerCase())), version = (e, f) => !NUM.has(`shorts3d:${e.code}`) && (own.includes(f.replace(/\.json$/, "")) || named.has(e.title.toLowerCase()));
  return files.filter((f) => /^e\d{3}_.*\.json$/.test(f)).flatMap((f) => {
    const e = json(`${d}/${f}`, null); if (!e?.title || !Array.isArray(e.lines) || version(e, f)) return []; const said = e.lines.map((l) => l[1]).filter(Boolean), facts = (e.facts ?? []).filter((x) => typeof x === "string");
    return [{ kind: "short", key: `shorts3d:${e.code}`, title: e.title, stage: made.has(f.slice(0, 4)) ? "making" : "script", who: "Harry", series: "3D Shorts", note: cut([`Episode ${Number(e.code)} of the 3D shorts.`, e.cover?.length && `Cover: ${e.cover.join(" ")}`, e.caption && `Caption: ${e.caption}`].filter(Boolean).join("\n\n"), 1900),
      script: [said.join("\n\n"), ...(facts.length ? ["## Where the facts come from", facts.map((x) => `- ${x}`).join("\n")] : [])].join("\n\n") }];
  });
}
/* ------------------------------------------------ the devlog shorts ("one daft bug at a time"): three with a day, the others written and waiting. No code of their own either */
export function devlogs() {
  const d = `${DOCS}/videos/v81-devlog-shorts`, conf = json(`${d}/config.json`, {}).shorts ?? {}, says = read(`${d}/script.md`), up = read(`${d}/kit/upload.md`), next = read(`${d}/next-ten.md`);
  const base = { kind: "short", who: "Harry", series: "How We Made The Game" }, table = (r) => `| ${r.join(" | ")} |`;
  const dated = Object.entries(conf).flatMap(([id, x]) => {
    const n = Number(id.slice(1)), t = rows(says.split(`<!-- table ${id} -->`)[1]?.split(`<!-- /table ${id} -->`)[0] ?? "").slice(1), words = (new RegExp(`^## Short ${n}:[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(up)?.[1] ?? "").trim(); if (!x.title || !t.length) return [];
    const upload = words.split(/^\*\*(.+?)\*\*\s*$/m).slice(1).reduce((o, part, i, all) => (i % 2 ? o : [...o, `### ${part}`, (all[i + 1] ?? "").replace(/^```\w*$/gm, "").trim()]), []).join("\n\n");
    return [{ ...base, key: `devlog:${id}`, title: x.title, stage: "making", planDate: x.post, note: "One bug, shown before and after. The voice in the first cut is only a guide: post the one with Harry's own voice.",
      script: [[table(["Time", "Voice", "On screen"]), table(["---", "---", "---"]), ...t.map((r) => table(r.slice(0, 3)))].join("\n"), upload && `## Upload words\n\n${upload}`].filter(Boolean).join("\n\n") }];
  });
  const list = new Map(rows(next.split(/^## /m)[0]).filter((r) => /^\d+/.test(r[0])).map((r) => [Number.parseInt(r[0], 10), r]));
  const waiting = [...next.matchAll(/^## (\d+)\. [^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/gm)].flatMap(([, n, body]) => {
    const r = list.get(Number(n)), lines = body.split("\n").filter((l) => /^> ?\S/.test(l)).map((l) => l.replace(/^> ?/, "").trim()), rest = body.split("\n").filter((l) => l.trim() && !/^>/.test(l)).join("\n").trim(); if (!r || !lines.length) return [];
    return [{ ...base, key: `devlog:s${n}`, title: plain(r[1]), stage: "script", note: cut([/hold/i.test(r[0]) && "On hold.", r[2] && `Before to now: ${plain(r[2])}`, r[4] && `The question at the end: ${plain(r[4])}`].filter(Boolean).join("\n\n"), 1900), script: [lines.join("\n\n"), "## Notes", lines.some((l) => l.includes("{DAY}")) && "{DAY} is the number of days since 25 July 2026, which is day 1.", rest].filter(Boolean).join("\n\n") }];
  });
  return [...dated.map((v) => waits(v, says)), ...waiting.map((v) => waits(v, next))];
}
/** The list of 240 ideas, as something you can read. */
function ideas3d(t) { return t.split("\n").filter((l) => l.trim() && !/^# One idea a line/.test(l)).map((l) => { if (l.startsWith("# ")) return `\n## ${({ TRUE: "True stories", WHY: "Why and how", WHATIF: "What if", BLOCK: "Block world", COULD: "Could they", SILENT: "No words" })[l.slice(2).trim()] ?? l.slice(2).trim().toLowerCase().replace(/^./, (c) => c.toUpperCase())}\n`; const [first, end] = l.split("|").map((x) => x.trim()); return `- **${first}** ${end ?? ""}`; }).join("\n").trim(); }

/* ------------------------------------------------ examples, with what Claude saw */
/** The parts of a breakdown, by their number: "## 3. Beats" or "**3. Beats (SEEN)**". */
function parts(t) { const o = {}; let k = null; for (const l of t.split("\n")) { const m = /^(?:#{1,3}\s*|\*\*)(\d)\.\s*([^*\n]*?)(?:\*\*)?\s*(.*)$/.exec(l) ?? (/^#{1,3}\s*STEAL/.test(l) ? [l, "8", "STEAL", ""] : null); if (m) { k = m[1]; o[k] = { head: m[2], body: m[3] ? `${m[3]}\n` : "" }; } else if (k) o[k].body += `${l}\n`; } return o; }
/** The old build numbers (v77) become the video's own code (016). */
const CODES = Object.fromEntries(rows(read(`${DOCS}/videos/NAMING.md`).split("## Register")[1] ?? "").flatMap((r) => { const v = /^(v\d\d)-/.exec(r[2] ?? ""); return v && /^yes/i.test(r[4] ?? "") ? [[v[1], r[0]]] : []; }));
const coded = (s) => s.replace(/\bv\d\d\b/g, (v) => CODES[v] ?? v);
const lines = (s) => s.split("\n").map((l) => plain(l.replace(/^\s*(?:[-*]|\d+\.)\s+/, ""))).filter((l) => l && !/^\|/.test(l));
export function breakdown(code) {
  const t = read(`${DOCS}/research/ref-breakdowns/${code}.md`) || read(`${DOCS}/research/ref-breakdowns/${code.toLowerCase()}.md`); if (!t) return null; const p = parts(t), steal = Object.values(p).find((x) => /STEAL/i.test(x.head)) ?? p[8]; if (!p[1] || !steal) return null;
  const open = rows(p[2]?.body ?? "").slice(1), beats = rows(p[3]?.body ?? "").slice(1).map((r) => cut(plain(`${r[0]}  ${r.slice(1, 3).join(". ")}`), 480)), first = open[0];
  return { hook: cut(plain(first ? `${first[0]}: ${first.slice(1, 3).filter(Boolean).join(" / ")}` : lines(p[2]?.body ?? p[1].body)[0] ?? ""), 950), beats: beats.slice(0, 40), why: cut(coded(clean(lines(p[1].body).join(" "), /^why people (?:watch(?:ed)?|click)[^:.]*[:.]\s*/i)), 2900), copy: cut(coded(lines(steal.body).filter((l) => !/^STEAL\b.{0,60}$/i.test(l)).map((l) => `• ${l}`).join("\n")), 2900), ...(p[4] ? { sound: cut(clean(lines(p[4].body).join(" "), /^(?:voice, text, music|voice and look|voice)[:.]?\s+/i), 950) } : {}) };
}
/** Drops a heading that was written into the first line, and starts with a capital. */
function clean(s, head) { const t = s.replace(head, "").replace(/^\((?:GUESSED|SEEN|MEASURED)\)[:.]?\s*/, ""); return t.charAt(0).toUpperCase() + t.slice(1); }
const views = (s) => { const m = /([\d.]+)\s*([kKmM])?/.exec(s ?? ""); return m ? Math.round(Number(m[1]) * (/k/i.test(m[2] ?? "") ? 1e3 : /m/i.test(m[2] ?? "") ? 1e6 : 1)) : null; };
const secs = (s) => { const m = /\((\d+):(\d{2})[),]/.exec(s ?? ""); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
export function examples() {
  const out = [], seen = new Set(), add = (x) => { const k = x.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""); if (seen.has(k)) return; seen.add(k); out.push(x); };
  // The videos being copied right now, most of them broken down in full.
  for (const f of ["reference-links-2026-12-25.md", "ai-vs-ai-ideas-2026-12-25.md"]) for (const r of rows(read(`${DOCS}/research/${f}`))) {
    const m = /^(https?:\/\/\S+)\s+(.+)$/.exec(r[1] ?? ""); if (!/^[A-Z]\d{1,2}$/.test(r[0]) || !m) continue; const [who, ...rest] = plain(m[2]).replace(/\s*\(\d+:\d\d[^)]*\)/, "").split(", "), b = breakdown(r[0]);
    add({ url: m[1], title: rest.join(", ").replace(/\s*\.?\s*Use instead.*$/i, "") || who, author: rest.length ? who : null, tags: [HELD.test(r[3] ?? "") ? "Format to copy" : r[3] ? plain(r[3]).split(",")[0].slice(0, 38) : "AI v AI"], views: views(r[2]), seconds: secs(m[2]), note: `${plain(r[2])} views on 25 Dec 2026.`, ...(b ? { read: HELD.test(r[3] ?? "") ? { ...b, copy: "The order of its beats." } : b } : {}) });
  }
  // Mikey's list of formats to copy.
  for (const r of rows(read(`${DOCS}/video-ideas.md`))) { if (!/^R\d+$/.test(r[0]) || !/^https/.test(r[1])) continue; const t = /(\d+):(\d\d)/.exec(r[3]); add({ url: r[1], title: cut(plain(r[4]).replace(/^"([^"]+)".*$/, "$1").split(/(?<=[a-z0-9)"]{3}[.?!]) /)[0].replace(/\.$/, ""), 120), author: /@/.test(r[2]) ? r[2].trim().replace(/\s*\(.*/, "") : null, tags: ["Format to copy"], seconds: t ? Number(t[1]) * 60 + Number(t[2]) : null, note: cut(`${plain(r[4])} Style: ${plain(r[5])}.`, 900) }); }
  // Shorts that did well for others, from the evergreen research.
  for (const r of rows(read(`${DOCS}/research/evergreen-formats-2026-12-10.md`))) { const u = /\((https?:\/\/[^)\s]+)\)/.exec(r.at(-1) ?? "")?.[1]; if (!/^\d+$/.test(r[0]) || !u || r.length < 5) continue; add({ url: u, title: plain(r[1]), author: plain(r[3]) || null, tags: ["Evergreen"], views: views(r[2]), note: `${plain(r[2])} views on 10 Dec 2026. Type: ${plain(r[4])}.` }); }
  return out;
}
/* ------------------------------------------------ pages for the notebook */
export function pages() {
  const page = (title, p, clean = told) => { const t = read(p).trim(); return t ? [{ title, body: clean(t).replace(/^#\s[^\n]*\n+/, "").slice(0, 190_000) }] : []; };
  return [...page("Start here", "hub/docs/start-here.md"), ...page("Video ideas (300 of them)", `${DOCS}/video-ideas.md`), ...page("3D shorts: 240 ideas", "tools/shorts3d/list/ideas.txt", ideas3d), ...page("The evergreen bank", `${DOCS}/youtube/BANK.md`), ...page("What the AI videos taught us", `${DOCS}/research/ref-breakdowns/SUMMARY-ai.md`), ...page("What the devlogs taught us", `${DOCS}/research/ref-breakdowns/SUMMARY-devlogs.md`), ...page("What the format videos taught us", `${DOCS}/research/ref-breakdowns/SUMMARY-formats.md`), ...page("Shorts for the long videos", `${DOCS}/plans/shorts-for-the-long-videos.md`), ...page("How we made the game: the series", `${DOCS}/plans/series-how-we-made-the-game.md`), ...page("Hooks, titles, hashtags and sounds", `${DOCS}/research/2026-12-02-hooks-titles-hashtags-sounds.md`)];
}
/** The accounts Harry named. Handles stay empty until each one is connected and says its own. The YouTube channel is known, so its views can be read from the first minute. */
const MAIN = "Knowitball YouTube";
export const ACCOUNTS = [
  { group: "Main", platform: "youtube", name: MAIN, handle: OUT.channel.handle, url: OUT.channel.url, externalId: OUT.channel.id, pictureUrl: OUT.channel.picture }, { group: "Main", platform: "instagram", name: "Knowitball Instagram" }, { group: "Main", platform: "tiktok", name: "Knowitball TikTok" }, { group: "Main", platform: "x", name: "Knowitball X" },
  { group: "Main", platform: "facebook_profile", name: "Knowit Ball", byHand: true }, { group: "Automated Page", platform: "facebook_page", name: "Knowitball Page" },
];
/** Every video once, those with a number first. One that stands in two lists comes from the one that says more about it: the list of numbers comes last. */
export function videos() {
  const once = new Set(), key = (v) => (v.num ? `${v.kind} ${v.num}` : v.key), all = [...longs(), ...[...devlogs(), ...whereNow(), ...unnamed(), ...threeD()].map(numbered), ...shorts()].filter((v) => !once.has(key(v)) && once.add(key(v)));
  return [...all.filter((v) => v.num), ...all.filter((v) => !v.num)];
}
export const gather = () => ({ accounts: ACCOUNTS, videos: videos(), published: published(), swipes: examples(), pages: pages() });

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const all = gather(), i = process.argv.indexOf("--out"); if (i > 0) writeFileSync(process.argv[i + 1], JSON.stringify(all));
  const n = (k) => all[k].length; console.log(`${n("videos")} videos (${all.videos.filter((v) => v.script).length} with a script, ${all.videos.filter((v) => v.planDate).length} with a day), ${n("swipes")} examples (${all.swipes.filter((s) => s.read).length} written up), ${n("pages")} pages, ${n("accounts")} accounts, ${n("published")} posts that are out.`);
  const by = {}; for (const v of all.videos) by[`${v.kind} ${v.stage}`] = (by[`${v.kind} ${v.stage}`] ?? 0) + 1; console.log(`  ${Object.entries(by).sort().map(([k, x]) => `${k} ${x}`).join(", ")}`);
  for (const v of all.videos.filter((v) => v.kind === "long")) console.log(`  ${String(v.num).padStart(3, "0")} ${v.title.padEnd(62)} ${v.stage.padEnd(8)} ${v.planDate ?? "-"} ${v.planTime ?? ""} ${v.script ? `${v.script.length} characters of script` : ""}`);
}
