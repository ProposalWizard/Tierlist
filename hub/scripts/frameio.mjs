#!/usr/bin/env node
// Brings finished videos, statics, covers, captions and open comments from Frame.io into the hub. It only ever READS Frame.io.
//   node scripts/frameio.mjs --site <the hub> --space <profile id> --as Harry --look      says what it would do and changes nothing
//   the same without --look                                                               does it. Run it again and it only brings what is new.
//   --only "Short Form"   just this folder under Knowitball        --newest   only the newest version of each video
//   --put "Goalkeepers Wear Gloves=short 077"   where a file goes when the tool isn't sure ("=new" makes a new video). As often as needed.
//   --gb 3                leaves out files over 3 GB (default 6)   --api <address>   a pretend Frame.io, for the tests
// The hub's one-time set-up key comes from HUB_SETUP_KEY in the environment (scripts/deploy.mjs --frameio puts it in place and takes it away).
// Signing in to Frame.io comes first: docs/marketing/statics/SCHEDULE.md, "Frame.io login from a cloud chat".
import { spawnSync } from "node:child_process";
import { closeSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, readSync, rmSync, statSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
registerHooks({ resolve: (s, c, next) => { try { return next(s, c); } catch (e) { if (/^\.{1,2}\//.test(s)) return next(`${s}.ts`, c); throw e; } } });
const { readName, whichVideo, isFilm, isPicture } = await import("../shared/names.ts"), { likeness } = await import("../shared/match.ts");

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
/** "Monday 14th December 2026" or "Mon 14 Dec" → 2026-12-14. A day with no year takes the one its week folder says, else the year nearest to `now`. */
export function dayOf(path, now = new Date()) {
  for (const s of [...path].reverse()) {
    const m = /^(?:mon|tue|wed|thu|fri|sat|sun)\w*\s+(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\.?(?:\s+(\d{4}))?\s*$/i.exec(s.trim()), iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s.trim()); if (iso) return s.trim(); if (!m) continue;
    const mo = MONTHS.findIndex((x) => x.startsWith(m[2].toLowerCase().slice(0, 3))); if (mo < 0) continue; const week = path.map((p) => /\b(20\d\d)\s*W\d/.exec(p)?.[1]).find(Boolean);
    const year = Number(m[3] ?? week ?? [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1].sort((a, b) => Math.abs(Date.UTC(a, mo, +m[1]) - now) - Math.abs(Date.UTC(b, mo, +m[1]) - now))[0]); return `${year}-${String(mo + 1).padStart(2, "0")}-${String(+m[1]).padStart(2, "0")}`;
  }
  return null;
}
/** The words people put in comments for the upload: "CAPTION: …", "TITLE: …", "HASHTAGS: …". Everything else is feedback. */
export function readComments(comments) {
  const words = {}, notes = []; let cover = false;
  for (const c of comments) {
    const t = (c.text ?? "").trim(), m = /^(CAPTION|TITLE|TITLES|HASHTAGS|TAGS)\s*:\s*([\s\S]+)$/.exec(t); if (/^COVER\b/.test(t)) { cover = true; continue; } if (/^(UPLOAD COPY|QUIZ)\b/.test(t)) { words.copy = t; continue; }
    if (m) { const k = m[1].startsWith("TITLE") ? "title" : m[1] === "CAPTION" ? "caption" : "tags"; words[k] = m[2].trim(); continue; } if (t && !c.done) notes.push({ text: t, at: c.at, for: c.for ?? null });
  }
  return { words, notes, cover };
}
/** Seconds into the video. Frame.io says "00:00:07:12" (the last pair counts pictures) or a number of pictures. */
export const secondsOf = (t, fps = 30) => { if (t == null || t === "") return null; const s = String(t), m = /^(\d+):(\d{2}):(\d{2})(?:[:;](\d{2,3}))?$/.exec(s); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] + (m[4] ? +m[4] / fps : 0) : /^\d+(\.\d+)?$/.test(s) ? +s / fps : null; };

/**
 * Works out what every thing on Frame.io is, from where it lies and what it is called. Pure, so it can be tested.
 * `things`: { path, name, versions: [{ id, name, size, type, at }] }, oldest version first. `videos`: what the hub has. `have`: the sizes of files each video already has.
 */
export function sortOut(things, videos, now = new Date(), put = []) {
  const jobs = new Map(), left = [], made = [], unsure = [];
  const jobFor = (v) => { const k = v.id ?? v.key; if (!jobs.has(k)) jobs.set(k, { video: v, versions: [], covers: [], day: null, posted: false }); return jobs.get(k); };
  const rank = (t) => (t.path.some((p) => /^upload schedule/i.test(p)) ? 1 : 0); // The scheduled copies come last: they only tell us the day.
  for (const t of [...things].sort((a, b) => rank(a) - rank(b))) {
    const where = t.path.join(" / "), last = t.versions.at(-1), film = isFilm({ name: last.name, type: last.type ?? "" }), pic = isPicture({ name: last.name, type: last.type ?? "" }), day = dayOf(t.path, now), posted = t.path.some((p) => /^archive|^uploaded$/i.test(p)) || /[- ]POSTED\b/.test(last.name), say = (why) => left.push({ where, name: last.name, why });
    if (!film && !pic) { say("not a video or a picture"); continue; } if (t.path.some((p) => /^not used|^retired|^old\b|^before/i.test(p))) { say("set aside on Frame.io"); continue; }
    const inThumbs = t.path.some((p) => /^thumbnails?$|^covers?$/i.test(p)), coverName = /[- ]+COVER\b/i.test(last.name), inStatics = t.path.some((p) => /^statics?$/i.test(p)), folder = t.path.find((p) => /^(?:v?\d{2,3})\s/.test(p));
    const clean = last.name.replace(/[- ]+COVER\b.*(?=\.[a-z0-9]+$)/i, "").replace(/^\d{1,2}[:.]\d{2}\s*-\s*/, "").replace(/\s*-\s*(POSTED|SCHEDULED|READY)\b/i, ""), said = readName(clean);
    const kind = pic && !inThumbs && !coverName ? "static" : t.path.some((p) => /^short( form)?$/i.test(p)) || said.kind === "short" ? "short" : t.path.some((p) => /long form|^long$/i.test(p)) || said.kind === "long" ? "long" : null;
    // A thumbnail is called "option 3": its folder says which video it is for.
    const pool = [...videos, ...made], told = put.find((x) => last.name.toLowerCase().includes(x.part.toLowerCase())), byName = whichVideo(clean, pool, kind), byFolder = folder ? whichVideo(folder.replace(/^v/i, ""), pool, "long") : null, hit = inThumbs && byFolder?.id ? byFolder : byName.id && byName.sure ? byName : kind === "long" && byFolder?.id ? byFolder : byName, same = pool.find((v) => v.id === hit.id),
      // Two new videos can carry the same old number, or nearly the same title ("La Liga Winner", "La Liga Relegation"): only a sure match makes them one. A person's own word (--put) beats every guess.
      found = told ? pool.find((v) => told.num && v.kind === told.kind && v.num === told.num) : same?.fresh && said.title && !hit.sure ? undefined : same;
    if (told?.num && !found) { say(`there is no ${told.kind} ${String(told.num).padStart(3, "0")} in the hub`); continue; }
    if (found && !told && !found.fresh && !hit.sure && !(said.title && likeness(said.title, found.title) >= 0.9)) { unsure.push({ where, name: last.name, guess: `${String(found.num).padStart(3, "0")} ${found.title}` }); continue; }
    if (pic && (inThumbs || coverName)) { if (found) jobFor(found).covers.push({ ...last, used: t.path.some((p) => /^used$/i.test(p)) }); else say("a cover, and no video fits it"); continue; }
    if (pic && !inStatics) { say("a loose picture"); continue; }
    let v = found; if (!v) { const title = said.title || clean.replace(/\.[a-z0-9]+$/i, ""); v = { id: `new:${made.length + 1}`, fresh: true, kind: kind ?? "short", num: said.num, title: title.slice(0, 200) }; made.push(v); }
    const j = jobFor(v); if (day && (!j.day || day > j.day)) j.day = day; j.posted ||= posted;
    for (const x of t.versions) if (!j.versions.some((y) => y.size === x.size)) j.versions.push(x);
  }
  // Oldest first: by the "v3" in the name when every one has it, else by when it was put up.
  for (const j of jobs.values()) { const n = j.versions.map((x) => readName(x.name).version); j.versions = j.versions.map((x, i) => ({ x, n: n[i] })).sort((a, b) => (n.every((k) => k != null) && a.n - b.n) || String(a.x.at).localeCompare(String(b.x.at))).map((o) => o.x); j.covers.sort((a, b) => Number(b.used) - Number(a.used) || String(b.at).localeCompare(String(a.at))); }
  return { jobs: [...jobs.values()], left, unsure };
}

/* ------------------------------------------------ the work */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), mb = (n) => (n > 1e9 ? `${(n / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(n / 1e6))} MB`), many = (n, one, more = `${one}s`) => `${n} ${n === 1 ? one : more}`;
async function main() {
  const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : (process.argv[i + 1] ?? "").startsWith("--") || process.argv[i + 1] === undefined ? true : process.argv[i + 1]; };
  const SITE = String(arg("site", "")).replace(/\/$/, ""), SPACE = arg("space"), WHO = arg("as", "Harry"), LOOK = arg("look") === true, ONLY = arg("only"), NEWEST = arg("newest") === true, MOST = Number(arg("gb", 6)) * 1e9, API = String(arg("api", "https://api.frame.io")).replace(/\/$/, ""), KEY = process.env.HUB_SETUP_KEY;
  if (!SITE || !SPACE || !KEY) throw new Error("Say --site and --space, and put the set-up key in HUB_SETUP_KEY.");
  /* the hub */
  const hub = async (body) => { for (let i = 1; ; i++) { const r = await fetch(`${SITE}/api/setup`, { method: "POST", headers: { "content-type": "application/json", "x-hub-setup": KEY, origin: SITE }, body: JSON.stringify({ space: SPACE, as: WHO, label: "Frame.io", ...body }) }).catch(() => null), j = await r?.json().catch(() => null); if (r?.ok) return j.value; if (i > 4 || (r && r.status < 500 && r.status !== 429)) throw new Error(j?.message ?? `the hub said ${r?.status ?? "nothing"}`); await sleep(i * 1500); } };
  const run = (name, args = {}) => hub({ do: "as", name, with: args });
  /* Frame.io, reading only */
  const HOME = process.env.FRAMEIO_MCP_HOME ?? join(homedir(), ".frameio-mcp"), py = join(homedir(), ".local/share/uv/tools/frameio-mcp/bin/python"), token = () => JSON.parse(readFileSync(join(HOME, "tokens.json"), "utf8")).access_token;
  const again = () => { const r = spawnSync(py, ["-c", "import asyncio\nfrom frameio_mcp.client import Frame\nasync def go():\n    f=Frame(); f.sdk; await f._spa.get_token()\nasyncio.run(go())"], { encoding: "utf8" }); if (r.status) throw new Error("The Frame.io sign-in has run out. Do the two sign-in steps again."); };
  const ids = /^A, PROJECT, ROOT = '([^']+)', '[^']+', '([^']+)'/m.exec(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../../docs/marketing/videos/_shared/frameio_kib.py"), "utf8")), [, A, ROOT] = ids; let next = 0;
  const frame = async (path, tries = 0) => {
    const wait = next - Date.now(); if (wait > 0) await sleep(wait); next = Date.now() + (API.includes("127.0.0.1") ? 0 : 700); const r = await fetch(path.startsWith("http") ? path : `${API}${path}`, { headers: { authorization: `Bearer ${token()}`, accept: "application/json" } }).catch(() => null);
    if (r?.ok) return r.json(); if (r?.status === 401 && !tries) { again(); return frame(path, 1); } if (tries < 6 && (!r || r.status === 429 || r.status >= 500)) { await sleep((Number(r?.headers.get("retry-after")) || 2 ** tries) * 1000); return frame(path, tries + 1); } throw new Error(`Frame.io said ${r?.status ?? "nothing"} to ${path.replace(/[0-9a-f-]{36}/g, "…").split("?")[0]}`);
  };
  const all = async (path) => { const out = []; for (let p = `${path}${path.includes("?") ? "&" : "?"}page_size=100`; p; ) { const r = await frame(p); out.push(...(r.data ?? [])); p = r.links?.next ?? null; } return out; }, base = `/v4/accounts/${A}`;
  const file = (a) => ({ id: a.id, name: a.name, size: a.file_size ?? 0, type: a.media_type ?? "", at: a.created_at ?? "" }), things = [];
  async function walk(id, path) {
    for (const a of await all(`${base}/folders/${id}/children`)) {
      if (a.type === "folder") { await walk(a.id, [...path, a.name]); continue; }
      const versions = a.type === "version_stack" ? (await all(`${base}/version_stacks/${a.id}/children`)).map(file).sort((x, y) => x.at.localeCompare(y.at)) : [file(a)]; if (versions.length) things.push({ path, name: a.name, versions });
    }
  }
  const kb = (await all(`${base}/folders/${ROOT}/children`)).find((a) => a.type === "folder" && a.name === "Knowitball"); if (!kb) throw new Error("There is no Knowitball folder there.");
  console.log("Reading the folders on Frame.io (nothing is changed there) …"); let start = kb.id, path = []; if (typeof ONLY === "string") for (const p of ONLY.split("/")) { const f = (await all(`${base}/folders/${start}/children`)).find((a) => a.type === "folder" && a.name === p); if (!f) throw new Error(`There is no folder called "${p}".`); start = f.id; path.push(p); } await walk(start, path);
  /* what the hub has already */
  const videos = (await run("videos.list")).map((v) => ({ id: v.id, num: v.num, kind: v.kind, title: v.title, changedAt: v.changedAt, stage: v.stage, planDate: v.planDate, words: v.words, coverId: v.coverId })), put = process.argv.flatMap((x, i) => (x === "--put" ? [process.argv[i + 1] ?? ""] : [])).map((x) => { const m = /^(.+)=\s*(?:(new)|(short|long|static)\s+0*(\d+))\s*$/i.exec(x); if (!m) throw new Error(`--put "${x}" is not right. Write it like --put "part of the file name=short 077", or "=new".`); return { part: m[1], ...(m[2] ? {} : { kind: m[3].toLowerCase(), num: Number(m[4]) }) }; }), { jobs, left, unsure } = sortOut(things, videos, new Date(), put); let bytes = 0, files = 0, done = 0;
  const plan = []; for (const j of jobs) { const full = j.video.fresh ? null : await run("video.get", { id: j.video.id }), have = new Set((full?.versions ?? []).flatMap((r) => (r.urls ?? []).map((u) => u.bytes))); let want = j.versions.filter((x) => !have.has(x.size)); if (NEWEST) want = want.slice(-1); const big = want.filter((x) => x.size > MOST); want = want.filter((x) => x.size <= MOST); for (const x of big) left.push({ where: j.video.title, name: x.name, why: `over ${mb(MOST)}` }); bytes += want.reduce((s, x) => s + x.size, 0); files += want.length; plan.push({ ...j, full, want }); }
  console.log(`\n${many(things.length, "thing")} on Frame.io. ${files ? `${many(plan.filter((p) => p.want.length).length, "video has", "videos have")} something new: ${many(files, "file")}, ${mb(bytes)}.` : "There is nothing new for the hub."}`);
  for (const p of plan) console.log(`  ${(p.video.num ? String(p.video.num).padStart(3, "0") : "new").padEnd(4)} ${p.video.kind.padEnd(6)} ${p.video.title.slice(0, 58).padEnd(58)} ${p.want.length ? `${p.want.length} version${p.want.length > 1 ? "s" : ""}, ${mb(p.want.reduce((s, x) => s + x.size, 0))}` : "nothing new"}${p.day ? `, ${p.day}` : ""}${p.posted ? ", posted" : ""}${p.video.fresh ? "   not in the hub yet" : ""}`);
  if (unsure.length) { console.log(`\nNot sure which video these belong to, so they stay where they are. Say it with --put:`); for (const u of unsure) console.log(`  ${u.name.slice(0, 70).padEnd(70)} maybe ${u.guess}`); }
  if (left.length) { console.log(`\nLeft out (${left.length}):`); for (const l of left.slice(0, 60)) console.log(`  ${l.name.slice(0, 70).padEnd(70)} ${l.why}`); } if (LOOK) return console.log("\nOnly looked. Nothing was copied.");
  /* bringing it over */
  const dir = mkdtempSync(join(tmpdir(), "frameio-")), trouble = []; mkdirSync(dir, { recursive: true });
  const fetchFile = async (x) => { const d = (await frame(`${base}/files/${x.id}?include=media_links.original`)).data, u = d.media_links?.original?.download_url; if (!u) throw new Error("Frame.io gave no link to download it"); const to = join(dir, `f${Date.now()}`); for (let i = 1; ; i++) { try { const have = existsSync(to) ? statSync(to).size : 0, r = await fetch(u, have ? { headers: { range: `bytes=${have}-` } } : {}); if (!r.ok) throw new Error(`download ${r.status}`); await pipeline(Readable.fromWeb(r.body), createWriteStream(to, { flags: have && r.status === 206 ? "a" : "w" })); if (x.size && statSync(to).size !== x.size) throw new Error(`only ${statSync(to).size} of ${x.size} bytes came`); return to; } catch (e) { if (i > 5) throw e; await sleep(i * 2000); } } };
  const send = async (f, name, type, what, facts = {}) => {
    const size = statSync(f).size, up = await hub({ do: "upload", with: { name, type, bytes: size, what } }), q = new URLSearchParams(Object.entries(facts).filter(([, v]) => v).map(([k, v]) => [k, String(v)])), put = async (url, body) => { for (let i = 1; ; i++) { const r = await fetch(url, { method: "PUT", body }).catch(() => null), j = await r?.json().catch(() => null); if (r?.ok) return j.value; if (i > 5) throw new Error(j?.message ?? "the upload kept failing"); await sleep(i * 1500); } };
    if (up.parts < 2) return put(`${up.url}?${q}`, readFileSync(f)); const fd = openSync(f, "r"), parts = []; try { for (let i = 1; i <= up.parts; i++) { const b = Buffer.alloc(Math.min(up.partSize, size - (i - 1) * up.partSize)); readSync(fd, b, 0, b.length, (i - 1) * up.partSize); parts.push(await put(`${up.url}/${i}`, b)); } } finally { closeSync(fd); }
    const r = await fetch(`${up.url}/done`, { method: "POST", body: JSON.stringify({ parts, ...facts }) }), j = await r.json(); if (!r.ok) throw new Error(j.message); return j.value;
  };
  const ff = (...a) => spawnSync("ffmpeg", ["-v", "error", "-y", ...a], { encoding: "utf8" }).status === 0;
  for (const p of plan) {
    const name = p.video.title.slice(0, 50); try {
      let v = p.full?.video ?? p.video; if (p.video.fresh && p.want.length) { const taken = p.video.num && [...videos, ...plan.map((q) => q.made).filter(Boolean)].some((o) => o.kind === p.video.kind && o.num === p.video.num); v = await run("video.create", { kind: p.video.kind, title: p.video.title, who: null, ...(p.video.num && !taken ? { num: p.video.num } : {}), ...(p.day ? { planDate: p.day } : {}) }); p.made = v; } if (!v.id || String(v.id).startsWith("new:")) continue;
      const words = {}; let copy = null;
      for (const x of p.want) {
        const f = await fetchFile(x), still = p.video.kind === "static", probe = still ? null : JSON.parse(spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,avg_frame_rate:format=duration", "-of", "json", f], { encoding: "utf8" }).stdout || "{}"), st = probe?.streams?.[0] ?? {}, [a, b] = String(st.avg_frame_rate ?? "30/1").split("/").map(Number), fps = a && b ? a / b : 30, seconds = Number(probe?.format?.duration) || null;
        const r = await send(f, x.name, x.type || (still ? "image/png" : "video/mp4"), { to: "version", videoId: v.id, note: "From Frame.io" }, { seconds, width: st.width, height: st.height }), ver = r.version;
        if (!still && ver) { const poster = join(dir, "p.jpg"), sheet = join(dir, "s.jpg"), n = seconds <= 12 ? 12 : seconds <= 60 ? 20 : seconds <= 300 ? 24 : 30, tall = st.height > st.width, cols = tall ? (n > 20 ? 6 : n > 12 ? 5 : 4) : n > 24 ? 5 : 4; if (ff("-ss", String(Math.min(1.6, (seconds ?? 2) / 2)), "-i", f, "-frames:v", "1", "-vf", "scale='min(1280,iw)':-2", "-q:v", "3", poster)) await send(poster, "poster.jpg", "image/jpeg", { to: "poster", versionId: ver.id }); if (seconds && ff("-i", f, "-an", "-vf", `fps=${(n / seconds).toFixed(5)},scale=${tall ? 250 : 380}:-2,tile=${cols}x${Math.ceil(n / cols)}:margin=6:padding=6:color=0x111111`, "-frames:v", "1", "-q:v", "5", sheet)) await send(sheet, "sheet.jpg", "image/jpeg", { to: "sheet", versionId: ver.id }); }
        const cs = (await all(`${base}/files/${x.id}/comments?include=owner`)).map((c) => ({ text: c.text, done: !!c.completed_at, at: secondsOf(c.timestamp, fps) })), got = readComments(cs); Object.assign(words, got.words.caption && { caption: got.words.caption }, got.words.title && { title: got.words.title }); copy = got.words.copy ?? copy; if (ver) for (const n of got.notes) await run("note.add", { videoId: v.id, versionId: ver.id, text: n.text, ...(n.at != null && !still ? { atS: Math.min(n.at, seconds ?? n.at) } : {}) }).catch((e) => trouble.push(`${name}: a comment, ${e.message}`));
        rmSync(f, { force: true }); done += x.size; console.log(`  ${String(Math.round((done / Math.max(1, bytes)) * 100)).padStart(3)}%  ${x.name.slice(0, 70)}`);
      }
      if (p.covers[0] && !v.coverId && !p.full?.video?.coverId) { const f = await fetchFile(p.covers[0]); await send(f, p.covers[0].name, p.covers[0].type || "image/png", { to: "cover", videoId: v.id }); rmSync(f, { force: true }); }
      const now = v.words ?? {}, fresh = Object.fromEntries(Object.entries(words).filter(([k]) => !now[k])), change = { ...(Object.keys(fresh).length ? { words: { ...now, ...fresh } } : {}), ...(p.day && !v.planDate && !p.posted ? { planDate: p.day } : {}), ...(p.posted && v.stage !== "posted" ? { stage: "posted" } : {}) }; if (copy) await run("doc.save", { kind: "page", title: `Upload words: ${v.title}`.slice(0, 200), body: copy }).catch(() => {}); if (Object.keys(change).length) await run("video.update", { id: v.id, ...change });
    } catch (e) { trouble.push(`${name}: ${e.message}`); console.log(`  not done: ${name}: ${e.message}`); }
  }
  rmSync(dir, { recursive: true, force: true }); console.log(`\nDone. ${trouble.length ? `${trouble.length} did not work:\n  ${trouble.join("\n  ")}\nRun it again to try those once more.` : files ? "Everything came over." : "There was nothing to copy."}`); if (trouble.length) process.exitCode = 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(`\nStopped: ${e.message}`); process.exit(1); });
