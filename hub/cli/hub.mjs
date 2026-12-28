#!/usr/bin/env node
/**
 * The content hub from a terminal: one file, Node 20 or newer, nothing to install.
 *
 *   curl -fsSO https://hub.knowitball.workers.dev/hub.mjs
 *   node hub.mjs login      asks for a key (in the hub: Settings, Claude and other chats, Make a key)
 *   node hub.mjs today
 *   node hub.mjs help
 *
 * It talks to the hub and to nobody else. Your key stays in .knowitball in your home folder and is never printed.
 */
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { chmodSync, createReadStream, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import http from "node:http";
import https from "node:https";
import { isIP } from "node:net";
import { cpus, homedir, tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import tls from "node:tls";
import { fileURLToPath } from "node:url";

const HUB = "https://hub.knowitball.workers.dev", MB = 1024 ** 2, HOME = join(homedir(), ".knowitball"), WHERE = "in the hub: Settings, Claude and other chats, Make a key";
/** Something a person can understand and do something about. Exit 1: it didn't work. 2: the command was typed wrong. */
class Sorry extends Error { constructor(message, exit = 1) { super(message); this.exit = exit; } }

/* ------------------------------------------------ the screen */
/** Titles, notes and comments can come from anybody, so nothing that moves the cursor or hides text gets to the screen. */
const clean = (s) => String(s).replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, "");
/** The answer itself. */
const say = (s) => void process.stdout.write(`${clean(s)}\n`);
/** Everything around it, so the answer can go into a file or another program. */
const tell = (s) => void process.stderr.write(`${clean(s)}\n`);
const asJson = (v) => say(JSON.stringify(v ?? null, null, 2));
const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const size = (n) => (n >= 1024 * MB ? `${(n / 1024 / MB).toFixed(1)} GB` : n >= 10 * MB ? `${Math.round(n / MB)} MB` : n >= MB ? `${(n / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
/** 0:07, 12:04, 1:02:09. With tenths when asked: 0:07.4. The same as clip() in shared/time.ts. */
export function clip(seconds, tenths = false) {
  const s = Math.max(0, seconds), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = Math.floor(s % 60);
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(r).padStart(2, "0")}${tenths ? `.${Math.floor((s * 10) % 10)}` : ""}`;
}

/* ------------------------------------------------ what it remembers, in your home folder */
const KEYS = join(HOME, "hub.json"), SEEN = join(HOME, "scripts.json"), SENDING = join(HOME, "uploads");
/** Only you can read these files, and a half written one never takes the place of a good one. */
function keep(file, value) {
  mkdirSync(HOME, { recursive: true, mode: 0o700 }); if (file.startsWith(SENDING)) mkdirSync(SENDING, { recursive: true, mode: 0o700 });
  try { chmodSync(HOME, 0o700); } catch { /* Windows has no such rights */ }
  const half = `${file}.${process.pid}.new`; writeFileSync(half, JSON.stringify(value, null, 1), { mode: 0o600 }); renameSync(half, file);
}
/** For things that are only handy: when they can't be written down, that is all right. */
const remember = (file, value) => { try { keep(file, value); } catch { /* fine */ } };
const forget = (file) => rmSync(file, { force: true });
function remembered(file, none) {
  try { return JSON.parse(readFileSync(file, "utf8")) ?? none; } catch (e) {
    if (e.code !== "ENOENT" && file === KEYS) throw new Sorry(`${file} can't be read (${e.code ?? "it is damaged"}). Delete it, then sign in again: hub login`); return none;
  }
}
const saved = () => { const s = remembered(KEYS, {}); return { use: s.use ?? null, keys: s.keys ?? {} }; };
/** A key only ever goes to the address it was made for, and never over a line that others can read. */
function siteOf(s) {
  let u; try { u = new URL(s); } catch { throw new Sorry(`${s} is not an address.`, 2); }
  if (u.protocol !== "https:" && !(u.protocol === "http:" && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname))) throw new Sorry("The address has to start with https://", 2);
  return u.origin;
}
/** The key to use: HUB_KEY when that is set, else the one that was saved for this profile. */
function myKey(o) {
  const own = process.env.HUB_KEY?.trim();
  if (own) { if (o.profile) throw new Sorry("HUB_KEY is set, and a key is for one profile. Take it away to use --profile.", 2); return { key: own, site: siteOf(process.env.HUB_SITE || HUB) }; }
  const { use, keys } = saved(), all = Object.entries(keys); if (!all.length) throw new Sorry(`You're not signed in here yet. Make a key (${WHERE}), then run: hub login`);
  if (!o.profile) return keys[use] ?? all[0][1];
  const w = String(o.profile).toLowerCase(), hit = keys[w] ?? all.find(([, k]) => k.name.toLowerCase() === w)?.[1];
  if (!hit) throw new Sorry(`There is no key here for ${o.profile}, only for ${all.map(([, k]) => k.name).join(" and ")}. To add one: hub login`); return hit;
}

/* ------------------------------------------------ the line to the hub */
/** The tests don't want to wait. */
const TRIES = 7, WAIT = process.env.HUB_WAIT_MS ? Number(process.env.HUB_WAIT_MS) : 1000, pause = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** A Claude chat in the cloud only reaches the addresses on its own list, and only its person can add one. */
const cloud = (host) => `In a cloud chat: open the cloud menu in the title bar, Edit, Network access, and add ${host} under Allowed domains. Then try again.`, refused = (n) => n === 403 || n === 407;
/** Work computers, and every Claude session in the cloud, often reach the internet only through a proxy. */
function proxyFor(u) {
  const e = process.env, p = u.protocol === "https:" ? e.HTTPS_PROXY || e.https_proxy || e.ALL_PROXY || e.all_proxy : null, h = u.hostname; if (!p) return null;
  const direct = (e.NO_PROXY || e.no_proxy || "").split(/[\s,]+/).filter(Boolean).some((x) => { const n = x.replace(/:\d+$/, "").replace(/^\*?\.?/, "").toLowerCase(); return x === "*" || (n && (h === n || h.endsWith(`.${n}`))); });
  const to = new URL(p.includes("://") ? p : `http://${p}`); return direct || !/^https?:$/.test(to.protocol) ? null : to;
}
class Tunnel extends https.Agent {
  constructor(proxy, o) { super(o); this.way = proxy; }
  createConnection(o, done) {
    const p = this.way, lib = p.protocol === "https:" ? https : http, to = `${o.host}:${o.port}`, who = p.username ? { "proxy-authorization": `Basic ${Buffer.from(`${decodeURIComponent(p.username)}:${decodeURIComponent(p.password)}`).toString("base64")}` } : {};
    const q = lib.request({ host: p.hostname.replace(/^\[|\]$/g, ""), port: p.port || (lib === https ? 443 : 80), method: "CONNECT", path: to, headers: { host: to, ...who }, agent: false, timeout: 30_000 });
    q.once("connect", (r, socket) => {
      if (r.statusCode === 200) return done(null, tls.connect({ ...o, socket, servername: o.servername || (isIP(o.host) ? undefined : o.host) }));
      socket.destroy(); return done(new Sorry(`The proxy of this computer doesn't let it reach ${o.host} (it answered ${r.statusCode}).${process.env.CLAUDE_CODE_REMOTE || refused(r.statusCode) ? ` ${cloud(o.host)}` : ""}`));
    });
    q.once("timeout", () => q.destroy(slow())); q.once("error", (e) => done(e)); q.end();
  }
}
const slow = () => Object.assign(new Error("slow"), { code: "ETIMEDOUT" }), lines = new Map();
function lineTo(u) {
  const was = lines.get(u.origin); if (was) return was;
  const o = { keepAlive: true, maxSockets: 8 }, proxy = proxyFor(u), own = process.env.NODE_EXTRA_CA_CERTS ? null : process.env.SSL_CERT_FILE || process.env.CURL_CA_BUNDLE;
  if (own && u.protocol === "https:") try { o.ca = [...tls.rootCertificates, readFileSync(own, "utf8")]; } catch { /* the usual certificates will do */ }
  const line = proxy ? new Tunnel(proxy, o) : new (u.protocol === "https:" ? https : http).Agent(o); lines.set(u.origin, line); return line;
}
/** One request. A piece of a file is read from the disk while it goes, so a big file never sits in memory. */
function once({ method, url, headers = {}, body, piece, wait = 60_000, moved }) {
  return new Promise((ok, no) => {
    const u = new URL(url), long = piece ? piece.to - piece.from : body ? Buffer.byteLength(body) : 0; let answered = false;
    const q = (u.protocol === "https:" ? https : http).request(u, { method, agent: lineTo(u), headers: { "user-agent": "hub.mjs", accept: "application/json", ...headers, ...(method === "GET" ? {} : { "content-length": String(long) }) } }, (r) => {
      const all = []; let n = 0; answered = true; r.on("error", no); r.on("data", (b) => { n += b.length; if (n > 40 * MB) r.destroy(new Sorry("That answer is too big.")); else all.push(b); });
      // An answer before all of the file has gone (a link that has run out) ends the sending too.
      r.on("end", () => { if (!q.writableFinished) q.destroy(); ok({ status: r.statusCode, headers: r.headers, text: Buffer.concat(all).toString("utf8") }); });
    });
    q.setTimeout(wait, () => q.destroy(slow())); q.on("error", (e) => { if (!answered) no(e); });
    if (!piece) { q.end(body); return; }
    const file = createReadStream(piece.path, { start: piece.from, end: piece.to - 1, highWaterMark: MB });
    file.on("data", (b) => moved?.(b.length)); file.on("error", () => q.destroy(new Sorry(`${piece.path} can't be read any more.`))); q.on("close", () => file.destroy()); file.pipe(q);
  });
}
const OFFLINE = "the hub's address can't be found, so this computer may be offline", WHY = { ENOTFOUND: OFFLINE, EAI_AGAIN: OFFLINE, ECONNREFUSED: "nothing answers at the hub's address", ETIMEDOUT: "nothing came back for a minute" };
/** The request never left this computer, so nothing can have happened. */
const STAYED = new Set(["ENOTFOUND", "EAI_AGAIN", "ECONNREFUSED", "EHOSTUNREACH", "ENETUNREACH"]);
/**
 * Sends a request, and again when the line drops or the hub is out of breath. `sure`: doing it twice does no harm. Without that, a request whose
 * answer got lost is not sent again, because it may have been done.
 */
async function send(o) {
  for (let i = 1; ; i++) {
    let why, r = null, later = Math.min(30, 2 ** (i - 1)) * WAIT, went = 0;
    try {
      r = await once({ ...o, moved: o.moved && ((n) => { went += n; o.moved(n); }) });
      const again = r.status >= 500 || [408, 425, 429].includes(r.status), never = [425, 429, 503].includes(r.status) /* not even looked at */, ours = r.status === 429 && !o.piece && !!read(r)?.message; if (!again || ours || !(o.sure || never)) return r;
      why = `the hub answered ${r.status}`; const ask = Number(r.headers["retry-after"]); if (ask > 0) later = Math.min(60, ask) * WAIT;
    } catch (e) {
      if (e instanceof Sorry) throw e;
      if (/CERT|SELF_SIGNED|UNABLE_TO|ERR_TLS/.test(e.code ?? "")) throw new Sorry(`This computer doesn't trust the certificate of ${new URL(o.url).host} (${e.code}). On a work network, set NODE_EXTRA_CA_CERTS to that network's certificate file.`);
      why = WHY[e.code] ?? "the connection dropped"; if (!o.sure && !STAYED.has(e.code)) throw new Sorry("The connection dropped before the answer came, so it may or may not have been done. Look first, then try again.");
    }
    o.moved?.(-went); if (i >= TRIES) { if (r) return r; throw new Sorry(`It didn't work after ${TRIES} tries: ${why}.`); }
    if (i === 2) tell(`${why[0].toUpperCase()}${why.slice(1)}. Trying again.`); await pause(later);
  }
}
const read = (r) => { try { return JSON.parse(r.text); } catch { return null; } };
/** What the hub said, or its own sentence about why not. */
function valueOf(r, url) {
  const a = read(r); if (r.status < 300 && a && "value" in a) return a.value;
  if (a?.message) throw new Sorry(r.status === 401 ? `${a.message} Make a new one (${WHERE}), then run: hub login` : a.message);
  throw new Sorry(r.status >= 500 || r.status === 429 ? `The hub can't answer right now (${r.status}). Try again in a minute.` : `${new URL(url).host} gave an answer that isn't from the hub (${r.status}). ${refused(r.status) ? cloud(new URL(url).hostname) : "Is that the right address?"}`);
}
/** The hub's own door for keys. */
async function door(k, verb, body, sure = true) { const url = `${k.site}/api/s/key/${verb}`; return valueOf(await send({ method: "POST", url, headers: { "x-hub-key": k.key, "content-type": "application/json" }, body: JSON.stringify(body), sure }), url); }
/** One rule of the hub, by its own name. */
const rule = (k, name, args = {}, sure = true) => door(k, "run", { do: name, with: args }, sure);
/** The connector, the same one every Claude chat uses, so its tools and their words are the same everywhere. */
async function connector(k, method, params, sure) {
  const url = `${k.site}/mcp`, headers = { "x-hub-key": k.key, "content-type": "application/json", accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18" };
  const r = await send({ method: "POST", url, headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }), sure, wait: 120_000 }), a = read(r); if (a?.result) return a.result;
  if (r.status === 401) throw new Sorry(`That key doesn't work. It may have been switched off. Make a new one (${WHERE}), then run: hub login`); if (a?.error?.message) throw new Sorry(a.error.message); return valueOf(r, url);
}
const LOOKS = new Set(["today", "calendar", "find", "open", "results"]);
async function tool(k, o, name, args) {
  const r = await connector(k, "tools/call", { name, arguments: args }, LOOKS.has(name)), text = r.content.filter((c) => c.type === "text").map((c) => c.text).join("\n\n"), pics = r.content.filter((c) => c.type === "image"); if (r.isError) throw new Sorry(text);
  // A terminal can't show a picture, but whoever reads this can open a file.
  const folder = pics.length ? mkdtempSync(join(tmpdir(), "hub-")) : "", pictures = pics.map((p, i) => { const f = join(folder, `picture-${i + 1}.${/png|webp/.exec(p.mimeType)?.[0] ?? "jpg"}`); writeFileSync(f, Buffer.from(p.data, "base64")); return f; });
  if (o.json) return asJson({ text, ...(pictures.length ? { pictures } : {}) }); say(text); for (const p of pictures) say(`The picture is in ${p}`);
}

/* ------------------------------------------------ files on their way in */
const FILM = /\.(mp4|mov|m4v|webm|mkv|avi)$/i, PICTURE = /\.(jpe?g|png|webp|gif|avif|heic)$/i, ONE_GO = 60 * MB, AT_ONCE = 3;
function onDisk(path) {
  let s; try { s = statSync(path); } catch { throw new Sorry(`There is no file ${path} on this computer.`); }
  if (s.isDirectory()) throw new Sorry(`${path} is a folder. Name the file itself.`); if (!s.size) throw new Sorry(`${path} is empty.`); return { path, size: s.size, at: s.mtimeMs };
}
/** A video that is still being exported looks finished to a computer. It grows, though. */
async function finished(path) {
  const a = onDisk(path); if (Date.now() - a.at > 10_000) return a; await pause(1.5 * WAIT);
  const b = onDisk(path); if (a.size !== b.size) throw new Sorry(`${path} is still growing. Wait until the export is done, then send it.`); return b;
}
/** How far it is: one line that changes in a terminal, and a line now and then where every line stays. */
function meter(total, before) {
  const live = process.stderr.isTTY, start = Date.now(); let got = before, last = live ? 0 : start;
  const show = () => {
    const s = (Date.now() - start) / 1000, fast = (got - before) / s, at = `${Math.floor((got / total) * 100)}% of ${size(total)}`;
    process.stderr.write(live ? `\r\u001b[2K${at}${s > 2 && fast > 0 ? `, ${size(fast)} a second, ${clip((total - got) / fast)} left` : ""}` : `${at}\n`);
  };
  return { moved: (n) => { got += n; if (Date.now() - last > (live ? 200 : 15_000)) { last = Date.now(); show(); } }, end: () => { if (live) process.stderr.write("\r\u001b[2K"); } };
}
/** Where it writes down how far an upload is. The link itself is not in the name. */
const noteFor = (...what) => join(SENDING, `${createHash("sha256").update(what.join("\n")).digest("hex").slice(0, 32)}.json`);
/** What a link is for, and how big its parts are. */
const about = async (link) => valueOf(await send({ method: "GET", url: link, sure: true }), link);
/**
 * Sends one file to its link. Big files go in parts, three at a time. What has arrived is written down, so the same command again goes on where it
 * stopped: a chat often lets a command run for only two minutes. `facts`: length and size, maybe still being read.
 */
async function sendFile(f, link, want, { facts = {}, file = noteFor(link, f.size, f.at) } = {}) {
  const done = async (body) => send({ method: "POST", url: `${link}/done`, headers: { "content-type": "application/json" }, body: JSON.stringify(body), sure: true, wait: 180_000 });
  // It came in before, and only the answer got lost.
  if (want.in != null) { forget(file); if (want.in === f.size) return valueOf(await done({ bytes: f.size }), link); throw new Sorry("Another file has already come in on this link, so nothing was changed. Ask for a new link."); }
  if (!want.partSize || f.size <= ONE_GO) {
    const m = meter(f.size, 0), q = new URLSearchParams(await facts).toString();
    try { return valueOf(await send({ method: "PUT", url: q ? `${link}?${q}` : link, piece: { path: f.path, from: 0, to: f.size }, sure: true, moved: m.moved, wait: 120_000 }), link); } finally { m.end(); }
  }
  const each = want.partSize, n = Math.ceil(f.size / each), long = (i) => Math.min(each, f.size - (i - 1) * each), was = remembered(file, {}), have = was.each === each ? (was.parts ?? {}) : {};
  const todo = Array.from({ length: n }, (_, i) => i + 1).filter((i) => !have[i]), before = f.size - todo.reduce((a, i) => a + long(i), 0), m = meter(f.size, before); let bad = null;
  tell(before ? `Going on where it stopped: ${size(before)} of ${size(f.size)} is in already.` : `Sending ${basename(f.path)} (${size(f.size)}) in ${count(n, "part")}.`);
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let i; !bad && (i = todo.shift());) try {
      const from = (i - 1) * each, r = valueOf(await send({ method: "PUT", url: `${link}/${i}`, piece: { path: f.path, from, to: from + long(i) }, sure: true, moved: m.moved, wait: 120_000 }), link);
      have[i] = r.etag; remember(file, { ...was, each, parts: have });
    } catch (e) { bad ??= e; }
  }));
  m.end(); if (bad) throw new Sorry(`${bad.message} Run the same command again: it goes on where it stopped.`, bad.exit);
  const now = onDisk(f.path); if (now.size !== f.size || now.at !== f.at) { forget(file); throw new Sorry(`${f.path} changed while it was on its way. Is it still being exported? Send it again when it is done.`); }
  const r = await done({ parts: Object.entries(have).map(([part, etag]) => ({ part: Number(part), etag })), bytes: f.size, ...(await facts) });
  if (r.status < 500) forget(file); return valueOf(r, link);
}

/* ------------------------------------------------ pictures out of a video, so every Claude can look at it */
const children = new Set(), HANDS = Math.max(2, Math.min(4, cpus().length));
function run(cmd, args, input) {
  return new Promise((ok, no) => {
    const p = spawn(cmd, args, { stdio: [input ? "pipe" : "ignore", "pipe", "pipe"], windowsHide: true }), late = setTimeout(() => p.kill("SIGKILL"), 60_000), all = []; let n = 0, err = ""; children.add(p); const end = () => { clearTimeout(late); children.delete(p); };
    p.stdout.on("data", (b) => { n += b.length; if (n > 64 * MB) p.kill("SIGKILL"); else all.push(b); }); p.stderr.on("data", (b) => { if (err.length < 4000) err += b; });
    p.on("error", (e) => { end(); no(e); }); p.on("close", (c) => { end(); if (c === 0) ok(Buffer.concat(all)); else no(new Error(err.trim().split("\n").pop() || `${cmd} stopped`)); });
    if (input) { p.stdin.on("error", () => {}); p.stdin.end(input); }
  });
}
/** Nothing in a file may make ffmpeg open an address. A picture is handed over by itself (as bytes), because a % in a picture's name means something to ffmpeg. */
const from = (src) => ["-protocol_whitelist", "file,pipe", "-i", typeof src === "string" ? `file:${src}` : "pipe:0"], bytes = (src) => (typeof src === "string" ? undefined : src);
/** How long and how big it is the way it is shown: phones film lying down and say "turn it". */
async function measure(src) {
  const a = JSON.parse(await run("ffprobe", ["-v", "error", ...from(src), "-select_streams", "V:0", "-show_streams", "-show_format", "-of", "json"], bytes(src))), s = a.streams?.[0]; if (!(s?.width > 0 && s.height > 0)) return null;
  const turned = Math.abs(Math.round(Number(s.side_data_list?.find((x) => x.rotation != null)?.rotation ?? s.tags?.rotate ?? 0))) % 180 === 90, [x, y] = (s.sample_aspect_ratio ?? "").split(":").map(Number), w = Math.round(s.width * (x > 0 && y > 0 ? x / y : 1));
  return { width: turned ? s.height : w, height: turned ? w : s.height, seconds: Math.round((Number(s.duration) || Number(a.format?.duration) || 0) * 100) / 100 };
}
/** One frame of a video, or one picture, as plain red, green, blue and see-through. */
async function frame(src, at, w, h) {
  const b = await run("ffmpeg", ["-nostdin", "-v", "error", ...(at == null ? [] : ["-ss", at.toFixed(3)]), ...from(src), "-map", "0:V:0", "-frames:v", "1", "-vf", `scale=${w}:${h}:flags=bicubic`, "-f", "rawvideo", "-pix_fmt", "rgba", "pipe:1"], bytes(src));
  if (b.length !== w * h * 4) throw new Error("there is no picture there"); return b;
}
const jpeg = (p, q) => run("ffmpeg", ["-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${p.w}x${p.h}`, "-i", "pipe:0", "-frames:v", "1", "-c:v", "mjpeg", "-pix_fmt", "yuvj420p", "-q:v", String(q), "-f", "image2pipe", "pipe:1"], p.b);
/** As good as fits in one answer to a chat: grass and a crowd in every frame make a sheet three times as heavy as plain colours do. */
const light = async (p, q) => { let b = await jpeg(p, q); for (const x of [8, 12, 18, 24, 31]) { if (b.length <= SHEET_MOST) break; b = await jpeg(p, x); } return b; };

/** The same numbers as shared/sheet.ts, because the site makes these sheets too. A test holds them together. */
export const SHEET_WIDE = 1000, SHEET_GAP = 6, SHEET_MOST = 105_000;
function grid(n, cols, ratio) {
  const rows = Math.ceil(n / cols), w = Math.floor((SHEET_WIDE - SHEET_GAP * (cols + 1)) / cols), h = Math.max(1, Math.round(w / ratio));
  return { width: cols * (w + SHEET_GAP) + SHEET_GAP, height: rows * (h + SHEET_GAP) + SHEET_GAP, cols, rows, w, h, at: Array.from({ length: n }, (_, i) => ({ x: SHEET_GAP + (i % cols) * (w + SHEET_GAP), y: SHEET_GAP + Math.floor(i / cols) * (h + SHEET_GAP) })) };
}
export function sheetOf(seconds, width, height) {
  const tall = height >= width, n = seconds <= 12 ? 12 : seconds <= 60 ? 20 : seconds <= 300 ? 24 : tall ? 30 : 28, cols = tall ? (n > 20 ? 6 : n > 12 ? 5 : 4) : 4;
  return { ...grid(n, cols, width / height), times: Array.from({ length: n }, (_, i) => (seconds * (i + 0.5)) / n) };
}
export function stillsOf(n, width, height) { return { ...grid(n, n < 2 ? 1 : n <= 4 ? 2 : n <= 12 ? 3 : n <= 20 ? 4 : 5, Math.max(0.5, width / height)), times: [] }; }

/** Figures of five dots by seven, so a sheet needs no font of this computer. */
const DOTS = {
  0: "01110 10001 10001 10001 10001 10001 01110", 1: "00100 01100 00100 00100 00100 00100 01110", 2: "01110 10001 00001 00010 00100 01000 11111", 3: "11111 00010 00100 00010 00001 10001 01110",
  4: "00010 00110 01010 10010 11111 00010 00010", 5: "11111 10000 11110 00001 00001 10001 01110", 6: "00110 01000 10000 11110 10001 10001 01110", 7: "11111 00001 00010 00100 01000 01000 01000",
  8: "01110 10001 10001 01110 10001 10001 01110", 9: "01110 10001 10001 01111 00001 00010 01100", ":": "0 0 1 0 1 0 0", ".": "0 0 0 0 0 1 1",
};
/** A picture to put frames and times on. */
class Paper {
  constructor(w, h) { this.w = w; this.h = h; this.b = Buffer.alloc(w * h * 3, 0x11); }
  put(pic, x, y, w, h) {
    for (let r = 0; r < h; r++) for (let c = 0, i = r * w * 4, o = ((y + r) * this.w + x) * 3; c < w; c++, i += 4, o += 3) { const a = pic[i + 3] / 255; for (let k = 0; k < 3; k++) this.b[o + k] = Math.round(pic[i + k] * a + this.b[o + k] * (1 - a)); }
  }
  box(x, y, w, h, v, much) { for (let r = y; r < Math.min(y + h, this.h); r++) for (let c = x; c < Math.min(x + w, this.w); c++) for (let k = 0, o = (r * this.w + c) * 3; k < 3; k++) this.b[o + k] = Math.round(this.b[o + k] * (1 - much) + v * much); }
  label(x, y, text) {
    const all = [...text].map((c) => DOTS[c].split(" ")); this.box(x, y, all.reduce((a, d) => a + d[0].length * 2 + 2, 8), 23, 0, 0.8);
    let at = x + 5; for (const d of all) { d.forEach((row, r) => [...row].forEach((on, c) => { if (on === "1") this.box(at + c * 2, y + 4 + r * 2, 2, 2, 255, 1); })); at += d[0].length * 2 + 2; }
  }
}
async function eachOf(list, hands, work) { const todo = [...list.entries()]; await Promise.all(Array.from({ length: hands }, async () => { for (let x; (x = todo.shift());) await work(x[1], x[0]); })); }
/** How much there is to see: next to nothing for a plain black or white frame. */
function interest(pic, w, h) {
  const down = Math.max(1, Math.floor(h / 48)), over = Math.max(1, Math.floor(w / 48)); let n = 0, sum = 0, sq = 0;
  for (let r = 0; r < h; r += down) for (let c = 0; c < w; c += over) { const i = (r * w + c) * 4, y = pic[i] * 0.3 + pic[i + 1] * 0.59 + pic[i + 2] * 0.11; n++; sum += y; sq += y * y; } return Math.sqrt(Math.max(0, sq / n - (sum / n) ** 2));
}
/** A still for the lists, and a sheet of frames all through the video. */
async function shotsOf(path, { width, height, seconds }) {
  const k = Math.min(1, 1280 / Math.max(width, height)), w = Math.round(width * k), h = Math.round(height * k); let best = null, top = -1;
  for (const s of [Math.min(0.6, seconds / 3), Math.min(1.6, seconds / 2), Math.min(3, seconds * 0.6), 0]) { const pic = await frame(path, s, w, h).catch(() => null), i = pic ? interest(pic, w, h) : -1; if (i > top) { top = i; best = pic; } if (i > 32) break; }
  if (!best) throw new Error("it has no picture"); const still = new Paper(w, h); still.put(best, 0, 0, w, h);
  const plan = sheetOf(seconds, width, height), sheet = new Paper(plan.width, plan.height); let seen = 0;
  await eachOf(plan.times, HANDS, async (s, i) => { const { x, y } = plan.at[i], pic = await frame(path, s, plan.w, plan.h).catch(() => null); if (pic) { seen++; sheet.put(pic, x, y, plan.w, plan.h); } sheet.label(x, y, clip(s, seconds < 20)); });
  if (seen < plan.times.length / 2) throw new Error("most of its frames can't be read"); return { frames: plan.times.length, poster: await jpeg(still, 3), sheet: await light(sheet, 5) };
}
/** The pictures of a static, small and numbered on one sheet: the real ones are often far too heavy for a chat to look at. */
async function stillsSheet(paths) {
  const all = paths.map((p) => readFileSync(p)), sizes = []; await eachOf(all, HANDS, async (b, i) => { sizes[i] = await measure(b); }); if (sizes.some((s) => !s)) throw new Error("one of the pictures can't be read");
  const plan = stillsOf(all.length, sizes[0].width, sizes[0].height), sheet = new Paper(plan.width, plan.height);
  await eachOf(all, HANDS, async (b, i) => {
    const s = sizes[i], { x, y } = plan.at[i], k = Math.min(plan.w / s.width, plan.h / s.height), w = Math.max(1, Math.round(s.width * k)), h = Math.max(1, Math.round(s.height * k));
    sheet.put(await frame(b, null, w, h), x + Math.floor((plan.w - w) / 2), y + Math.floor((plan.h - h) / 2), w, h); if (all.length > 1) sheet.label(x, y, String(i + 1));
  }); return light(sheet, 4);
}

/* ------------------------------------------------ sending, with everything around it */
const NO_FFMPEG = "There is no ffmpeg on this computer, so the hub makes", LATER = "when somebody opens the video";
/** The still or the sheet that goes with a file. Extra: without them the file is in all the same. */
const besides = (link, what, body) => send({ method: "PUT", url: `${link}/${what}`, body, sure: true }).then((r) => valueOf(r, link)).then(() => true, () => false);
/** A video: its still and its sheet are made while it is on its way. */
async function sendFilm({ f, link, file }) {
  const want = await about(link), first = FILM.test(f.path) ? measure(f.path).catch((e) => (e.code === "ENOENT" ? "none" : null)) : Promise.resolve(null);
  const facts = first.then((m) => (m && m !== "none" ? { ...(m.seconds ? { seconds: m.seconds } : {}), width: m.width, height: m.height } : {})), shots = want.look === false ? null : first.then((m) => (m === "none" ? "none" : m?.seconds ? shotsOf(f.path, m) : null)).catch(() => null);
  const r = await sendFile(f, link, want, { facts, ...(file ? { file } : {}) }), s = await shots; if (!shots) return { r, extra: null };
  if (s === "none") return { r, extra: `${NO_FFMPEG} the still and the sheet of frames ${LATER}.` }; if (!s) return { r, extra: `No still or sheet of frames came out of this file, so the hub tries it ${LATER}.` };
  await besides(link, "poster", s.poster); return { r, extra: (await besides(link, "sheet", s.sheet)) ? `With a still and a sheet of ${s.frames} frames, so a chat can look at it.` : `The still and the sheet of frames didn't get through, so the hub makes them ${LATER}.` };
}
/** Pictures: one by itself, or all those of a static, which become one version when the last one is in. */
async function sendPictures(pairs) {
  const said = []; await eachOf(pairs, AT_ONCE, async ({ f, link, file }, i) => { said[i] = await sendFile(f, link, await about(link), file ? { file } : {}); }); const r = said.find((x) => x.version) ?? said.at(-1); if (!r.version) return { r, extra: null };
  const sheet = await stillsSheet(pairs.map(({ f }) => f.path)).catch(() => null); return { r, extra: sheet && (await besides(pairs.at(-1).link, "sheet", sheet)) ? "With a small sheet of its pictures, so a chat can look at it." : null };
}
async function sendAll(o, pairs) {
  const all = pairs.every(({ f }) => PICTURE.test(f.path)) ? [await sendPictures(pairs)] : []; if (!all.length) for (const p of pairs) all.push(await sendFilm(p));
  if (o.json) asJson(all.length === 1 ? all[0].r : all.map((x) => x.r)); else for (const { r } of all) say(r.long ? `${r.says} ${r.long}` : r.says); for (const { extra } of all) if (extra) tell(extra); return all[0].r;
}

/* ------------------------------------------------ keys */
/** Reads what is typed without showing it. */
function hidden(words) {
  return new Promise((ok, no) => {
    const i = process.stdin; let s = ""; process.stderr.write(words); i.setRawMode(true); i.setEncoding("utf8"); i.resume();
    const end = () => { i.off("data", on); i.setRawMode(false); i.pause(); process.stderr.write("\n"); };
    const on = (t) => { for (const c of t) { if (c === "\r" || c === "\n") { end(); ok(s); return; } if (c === "\u0003" || c === "\u0004") { end(); no(new Sorry("Stopped.", 130)); return; } if (c === "\u007f" || c === "\b") s = s.slice(0, -1); else if (c >= " ") s += c; } }; i.on("data", on);
  });
}
/** What is piped in. */
async function piped() { const all = []; for await (const b of process.stdin) all.push(b); return Buffer.concat(all).toString("utf8"); }
async function login(o, [given]) {
  const site = siteOf(o.site ?? (process.env.HUB_SITE || HUB)), key = (given ?? (process.stdin.isTTY ? await hidden("Paste your key, then press Enter (it doesn't show): ") : await piped())).trim();
  if (!/^hub_[A-Za-z0-9_-]{20,}$/.test(key)) throw new Sorry(`That isn't a key. A key starts with hub_ and is shown once, when you make it (${WHERE}).`);
  const w = await door({ site, key }, "who", {}), s = saved(), more = Object.keys(s.keys).some((h) => h !== w.space.handle); s.keys[w.space.handle] = { site, key, name: w.space.name, label: w.label ?? w.name }; s.use = w.space.handle; keep(KEYS, s);
  say(`Signed in to ${w.space.name} as ${w.label ?? w.name}.${more ? " This is the usual profile now. For another one: --profile NAME, or hub profile NAME." : ""} Try: hub today`);
}
function logout(o) {
  const s = saved(), want = o.profile && String(o.profile).toLowerCase(), out = Object.entries(s.keys).filter(([h, k]) => !want || h === want || k.name.toLowerCase() === want); if (!out.length) throw new Sorry(want ? `There is no key here for ${o.profile}.` : "There is no key here.");
  for (const [h] of out) delete s.keys[h]; if (!s.keys[s.use]) s.use = Object.keys(s.keys)[0] ?? null; if (s.use) keep(KEYS, s); else forget(KEYS);
  say(`The key for ${out.map(([, k]) => k.name).join(" and ")} is gone from this computer. To end it everywhere, switch it off in the hub: Settings, Claude and other chats.`);
}
async function who(o) {
  const s = saved(), one = process.env.HUB_KEY || o.profile, list = one || !Object.keys(s.keys).length ? [myKey(o)] : Object.values(s.keys), all = [];
  for (const k of list) all.push(await door(k, "who", {}).then((w) => ({ profile: w.space.name, name: w.label ?? w.name, person: w.name, mayPassOnAYes: !!w.canApprove, site: k.site }), (e) => ({ profile: k.name ?? "This key", problem: e.message, site: k.site })));
  if (o.json) return asJson(all); const usual = list.length > 1 ? list.indexOf(s.keys[s.use]) : -1;
  all.forEach((w, i) => say(`${w.profile}${i === usual ? " (used when you don't say which)" : ""}: ${w.problem ?? `${w.name}, in the name of ${w.person}. ${w.mayPassOnAYes ? `It may pass on ${w.person}'s yes to a post.` : "It can't say yes to a post."}`} ${w.site}`));
}
function profile(o, [name]) {
  const s = saved(); if (!name) throw new Sorry(`Say which: ${Object.values(s.keys).map((k) => k.name).join(" or ") || "there is no key here yet"}.`, 2);
  const k = myKey({ profile: name }); s.use = Object.keys(s.keys).find((h) => s.keys[h].key === k.key); keep(KEYS, s); say(`${k.name} is the usual profile now.`);
}

/* ------------------------------------------------ videos, scripts, notes */
const list = (v) => [v].flat().map(String), comma = (v) => list(v).flatMap((x) => x.split(",")).map((x) => x.trim()).filter(Boolean);
/** "047", an id, a link from the hub, or words from its title. */
async function video(k, what) {
  const q = /\/video\/([a-z0-9]+)/.exec(what)?.[1] ?? String(what), r = await rule(k, "video.find", { q }); if (r.video) return r.video;
  throw new Sorry(`${r.why ?? `There is no video ${what}.`}${r.close.length ? ` Did you mean ${r.close.slice(0, 4).map((v) => `${v.code} "${v.title}" (${v.id})`).join(", ")}?` : ""}`);
}
/** A script or a page, out of the hub into a file, and back. It knows which version you started from, so nobody's changes get lost. */
async function text(o, what, page) {
  const k = myKey(o), v = page ? null : await video(k, what), d = await rule(k, "doc.get", v ? { videoId: v.id } : { id: /\/page\/([a-z0-9]+)/.exec(what)?.[1] ?? what }), name = v ? `the script of ${v.code} "${v.title}"` : `"${d.title}"`, me = `hub ${page ? "page" : "script"} ${/\s/.test(what) ? `"${what}"` : what}`;
  const seen = remembered(SEEN, {}), saw = (x) => remember(SEEN, Object.fromEntries([...Object.entries(seen).filter(([id]) => id !== x.id).slice(-300), [x.id, x.rev]]));
  if (o.from === undefined) {
    if (!d) throw new Sorry(`${v.code} "${v.title}" has no script yet. To write one: ${me} --from script.md`); saw(d); if (o.json) return asJson(d);
    if (!o.save) { say(d.body.replace(/\n$/, "")); return tell(`(${name}, rev ${d.rev})`); }
    writeFileSync(o.save, d.body && `${d.body.replace(/\n$/, "")}\n`); return say(`Saved in ${o.save}: ${name}, ${count(d.body.length, "letter")}, rev ${d.rev}. To send it back: ${me} --from ${o.save}`);
  }
  if (o.from !== "-") onDisk(o.from); const body = (o.from === "-" ? await piped() : readFileSync(o.from, "utf8")).replace(/^\ufeff/, "").replace(/\r\n?/g, "\n"), rev = o.rev === undefined ? seen[d?.id] : Number(o.rev); if (o.rev !== undefined && !Number.isInteger(rev)) throw new Sorry("--rev is a number, like --rev 12", 2);
  if (d?.body.trim() && rev === undefined && d.body.trim() !== body.trim()) throw new Sorry(`There is a text there already (rev ${d.rev}), and nothing was saved. Get it first, so nothing of it is lost: ${me} --save theirs.md. Or say which one yours was made from: --rev ${d.rev}`);
  const r = await rule(k, "doc.save", { ...(d ? { id: d.id } : { videoId: v.id, kind: "script" }), body, ...(d && rev !== undefined ? { rev } : {}) }, false).catch((e) => { throw / changed this /.test(e.message) ? new Sorry(`${e.message.split(". ")[0]}, so nothing was saved. Get theirs: ${me} --save theirs.md, put your change in it, and send that back.`) : e; });
  saw(r); return o.json ? asJson({ id: r.id, rev: r.rev }) : say(`Saved ${name}: ${count(r.body.length, "letter")}, rev ${r.rev}.`);
}
function notes(o, [what, ...more]) {
  if (!what) throw new Sorry("Say which video, for example: hub notes 047", 2); const words = more.join(" ");
  if (o.answer && !words) throw new Sorry('Say the answer too: hub notes 047 --answer NOTE "Fixed in version 3"', 2); if (words && !o.answer) throw new Sorry('To add a note: hub notes 047 --add "The start is slow" --at 0:07', 2);
  return tool(myKey(o), o, "notes", {
    video: what, ...(o.version ? { version: String(o.version) } : {}), ...(o.add ? { add: list(o.add).map((t) => ({ text: t, ...(o.at ? { at: String(o.at) } : {}), ...(o.picture ? { picture: Number(o.picture) } : {}) })) } : {}),
    ...(o.answer ? { answer: [{ note: String(o.answer), text: words }] } : {}), ...(o.done ? { done: comma(o.done) } : {}), ...(o.reopen ? { reopen: comma(o.reopen) } : {}), ...(o.all ? { all: true } : {}),
  });
}

/* ------------------------------------------------ upload */
/** Works out where the files go, and says what doesn't fit before anything is sent. Gives what the hub calls the place, for each file. */
async function placeFor(k, o, all) {
  const films = all.filter((f) => FILM.test(f.path)), pics = all.filter((f) => PICTURE.test(f.path)), FILMS = "a video file (mp4 or mov)", PICS = "a picture (jpg, png or webp)";
  const only = (ok, words) => { const no = all.find((f) => !ok.includes(f)); if (no) throw new Sorry(`${basename(no.path)} can't go there: ${words}.`); }, one = () => { if (all.length > 1) throw new Sorry("One file at a time. Only a static can have several pictures.", 2); };
  if (o.example) { one(); return { what: () => ({ to: "swipe", swipeId: String(o.example) }) }; }
  if (o.page) { one(); const d = await rule(k, "doc.get", { id: String(o.page) }); return { page: d, what: () => ({ to: "doc", docId: d.id }) }; }
  if (o.board) { one(); only(pics, `a whiteboard takes ${PICS}`); const id = /^b[a-z0-9]{9}$/.test(o.board) ? o.board : (await rule(k, "board.read", { videoId: (await video(k, o.board)).id })).boardId; if (!id) throw new Sorry("That video has no whiteboard yet. Write something on it first."); return { what: () => ({ to: "board", boardId: id }) }; }
  let v;
  if (o.new) {
    const m = films[0] ? await measure(films[0].path).catch(() => null) : null, kind = o.kind ?? (pics.length ? "static" : m && (m.width > m.height || m.seconds > 180) ? "long" : "short"); if (kind === "static") only(pics, `a static needs ${PICS}`); else { one(); only(films, `it isn't ${FILMS}`); }
    if (o.code && !/^\d{1,5}$/.test(o.code)) throw new Sorry("--code is the number the video should get, like 218.", 2);
    v = await rule(k, "video.create", { title: String(o.new), kind, ...(o.code ? { num: Number(o.code) } : {}) }, false); tell(`Made ${v.code} "${v.title}" (${v.kind}).`);
  } else v = await video(k, o.video);
  if (o.cover) { one(); only(pics, `a cover is ${PICS}`); return { video: v, what: () => ({ to: "cover", videoId: v.id }) }; }
  if (v.kind === "static") only(pics, `${v.code} "${v.title}" is a static, so it needs ${PICS}`); else { one(); only(films, `${v.code} "${v.title}" is a ${v.kind}, so it needs ${FILMS}`); }
  const group = all.length > 1 ? `u${randomBytes(6).toString("hex")}` : null; return { video: v, what: (i) => ({ to: "version", videoId: v.id, ...(o.note ? { note: String(o.note) } : {}), ...(o.ready ? { ready: true } : {}), ...(group ? { group, of: all.length, index: i } : {}) }) };
}
async function upload(o, paths) {
  if (!paths.length) throw new Sorry('Say which file: hub upload cut.mp4 --video 047 --note "New ending"', 2); if (["video", "new", "example", "board", "page"].filter((x) => o[x]).length !== 1) throw new Sorry('Say where it goes: --video 047, --new "Title", --example ID, --board ID or --page ID', 2);
  const k = myKey(o), all = []; for (const p of paths) all.push(await finished(resolve(p))); const to = await placeFor(k, o, all), pairs = [];
  try {
    for (const [i, f] of all.entries()) {
      // The same command again, after it was cut off, goes on with the link it had. A link is a door for one file, so it is kept where only you can read it.
      const what = to.what(i), file = noteFor(k.site, f.path, f.size, f.at, JSON.stringify(what)), was = remembered(file, {}); let link = was.ends > Date.now() + 60_000 ? was.link : null; if (link && !(await about(link).then(() => true, () => false))) link = null;
      if (!link) { const p = await door(k, "upload", { name: basename(f.path), type: "", bytes: f.size, what }); link = p.url; if (all.length === 1) remember(file, { link, ends: p.ends }); } pairs.push({ f, link, file });
    }
    const r = await sendAll(o, pairs); for (const p of pairs) forget(p.file); if (!to.page) return;
    // Read again: somebody may have written in it while the file was on its way.
    const d = await rule(k, "doc.get", { id: to.page.id }), line = `${PICTURE.test(all[0].path) ? "!" : ""}[${r.name.replace(/[[\]\n]/g, " ").trim()}](hub:file/${r.fileId})`; await rule(k, "doc.save", { id: d.id, body: `${d.body.trimEnd()}${d.body.trim() ? "\n\n" : ""}${line}\n`, rev: d.rev }, false); tell(`It is at the end of "${d.title}".`);
  } catch (e) { if (o.new && to.video && e instanceof Sorry) e.message += ` ${to.video.code} is made already, so from now on: --video ${to.video.id}`; throw e; }
}
/** Sends files to one-use links that a chat was given. No key is read or sent. */
async function put(o, args) {
  if (!args.length || args.length % 2) throw new Sorry("Say the file and its link: hub.mjs put FILE LINK", 2); const pairs = [];
  for (let i = 0; i < args.length; i += 2) { const link = args[i + 1].replace(/\/$/, ""); siteOf(link); if (!/^\/u\/[\w.~-]+$/.test(new URL(link).pathname)) throw new Sorry(`${args[i + 1]} is not an upload link of the hub.`, 2); pairs.push({ f: await finished(resolve(args[i])), link }); }
  await sendAll(o, pairs);
}

/* ------------------------------------------------ everything else a Claude can do */
async function json(s) {
  const t = s === undefined ? "{}" : s === "-" ? await piped() : s.startsWith("@") ? readFileSync(onDisk(s.slice(1)).path, "utf8") : s;
  try { return JSON.parse(t); } catch (e) { throw new Sorry(`That isn't right JSON: ${e.message}. It looks like '{"video":"047"}'`, 2); }
}
const toolsOf = async (k) => (await connector(k, "tools/list", {}, true)).tools;
/** The input that the bare words after a tool's name are for. */
const MAIN = { find: "search", open: "what", calendar: "from", results: "from", save_video: "video", save_example: "link", save_partner: "name", prepare_post: "video", change_post: "post", approve: "what", mark_posted: "video", write: "to", jobs: "do" };
/** Any tool of the connector as a command, with its inputs as --names. */
async function anyTool(name, argv) {
  const g = globals(argv), k = myKey(g), all = await toolsOf(k), t = all.find((x) => x.name === name.replace(/-/g, "_")); if (!t) throw new Sorry(`There is no command ${name}. See: hub help`, 2);
  const props = t.inputSchema.properties ?? {}, is = (p, ...types) => [p.type, ...(p.anyOf ?? []).map((x) => x.type)].flat().some((x) => types.includes(x)), { flags, rest } = sort(argv, new Set(Object.keys(props).filter((x) => is(props[x], "boolean")))), args = {};
  const shape = (n, v) => {
    const p = props[n]; if (!p) throw new Sorry(`${t.name} has no --${n}. It takes ${Object.keys(props).map((x) => `--${x}`).join(", ") || "nothing"}.`, 2);
    if (is(p, "array")) return typeof v === "string" && /^\s*\[/.test(v) ? JSON.parse(v) : p.items?.type === "object" ? list(v).map((x) => JSON.parse(x)) : comma(v); if (Array.isArray(v)) throw new Sorry(`Say --${n} once.`, 2);
    if (is(p, "object")) return JSON.parse(v); if (is(p, "boolean")) return v === true || /^(true|yes|on|1)$/i.test(v); if (!is(p, "integer", "number")) return String(v); if (!Number.isFinite(Number(v))) throw new Sorry(`--${n} is a number.`, 2); return Number(v);
  };
  try { for (const [n, v] of Object.entries(flags)) if (!GLOBAL.has(n)) args[n] = shape(n, v); if (rest.length) { const m = MAIN[t.name]; if (!m || args[m] !== undefined) throw new Sorry(`${t.name} can't use "${rest.join(" ")}". It takes ${Object.keys(props).map((x) => `--${x}`).join(", ") || "nothing"}.`, 2); args[m] = shape(m, rest.join(" ")); } }
  catch (e) { throw e instanceof SyntaxError ? new Sorry(`That isn't right JSON: ${e.message}`, 2) : e; } return tool(k, g, t.name, args);
}

const HELP = `The content hub from a terminal.

First     login                              asks for a key (${WHERE})
Look      today                              what needs a yes, what goes out, what is next
          find cunha slip                    also --what examples, --stage review, --who me
          video 047                          also --parts script,notes,posts,versions,whiteboard,history
          calendar "this week"               results --short
Words     script 047                         prints it, or --save script.md
          script 047 --from script.md        sends it back, and tells you when somebody changed it meanwhile
          page ID                            the same for a page
Notes     notes 047                          the open ones
          notes 047 --add "Too slow" --at 0:07
          notes 047 --answer NOTE "Fixed in version 3"      --done NOTE,NOTE
Files     upload cut.mp4 --video 047 --note "New ending"
          upload 1.png 2.png 3.png --video 012              one static, in this order
          upload cover.jpg --video 047 --cover              also --example ID, --board ID, --page ID
          upload cut.mp4 --new "Title" [--code 218]         makes the video first
          upload final.mp4 --video 047 --ready              finished: straight to Ready to upload
A job     ask "Write the script" --video 047 [--for Mikey]   for whichever Claude looks next, or for Mikey's
The rest  tools                              everything a Claude can do in the hub. Each works as a command:
          prepare_post 047 --time 21:00 --accounts "main accounts"
          use TOOL '{"video":"047"}'         the same with JSON (- reads what is piped in, @file reads a file)
          run RULE '{"id":"..."}'            one rule of the hub by its own name. Answers in JSON
Keys      who     profile NAME     logout

--json            the answer as JSON
--profile NAME    another profile you have a key for
put FILE LINK     sends a file to a one-use link. Needs no key`;

const GLOBAL = new Set(["json", "help", "profile", "site"]), YES = new Set(["cover", "all", "ready"]);
/** --name value, --name=value, --switch, and the words in between. The same name twice makes a list. */
function sort(argv, yes = YES) {
  const flags = {}, rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], m = /^--([a-z][\w-]*)(?:=([\s\S]*))?$/i.exec(a); if (a === "--") { rest.push(...argv.slice(i + 1)); break; } if (a === "-h") { flags.help = true; continue; } if (!m) { rest.push(a); continue; }
    const n = m[1].replace(/-/g, "_"), v = m[2] ?? (n === "json" || n === "help" || yes.has(n) ? true : argv[++i]); if (v === undefined) throw new Sorry(`--${m[1]} needs something after it.`, 2); flags[n] = n in flags && !GLOBAL.has(n) ? [flags[n], v].flat() : v;
  } return { flags, rest };
}
/** The few that go with every command, before it is known what the others mean. */
const globals = (argv) => { const o = {}; argv.forEach((a, i) => { const m = /^--(json|help|profile|site)(?:=(.*))?$/.exec(a); if (m) o[m[1]] = m[1] === "json" || m[1] === "help" ? true : (m[2] ?? argv[i + 1]); else if (a === "-h") o.help = true; }); return o; };
async function main(argv) {
  let i = 0; while (argv[i]?.startsWith("-")) i += /^--(profile|site)$/.test(argv[i]) ? 2 : 1;
  const cmd = argv[i], others = argv.filter((_, x) => x !== i), g = globals(others); if (!cmd || cmd === "help" || g.help) return say(HELP); if (g.site && cmd !== "login") throw new Sorry("--site only goes with login: a key belongs to one address.", 2);
  /** Reads the rest for a command with these --names. */
  const take = (...names) => { const { flags, rest } = sort(others), odd = Object.keys(flags).find((n) => !GLOBAL.has(n) && !names.includes(n)); if (odd) throw new Sorry(`${cmd} has no --${odd}. See: hub help`, 2); return [flags, rest]; };
  const need = (rest, words) => { if (!rest.length) throw new Sorry(words, 2); return rest.join(" "); };
  switch (cmd) {
    case "login": return login(...take()); case "logout": return logout(...take()); case "who": return who(...take()); case "profile": return profile(...take()); case "put": return put(...take());
    case "today": { const [o] = take(); return tool(myKey(o), o, "today", {}); }
    case "video": { const [o, rest] = take("parts", "from"); return tool(myKey(o), o, "open", { what: need(rest, "Say which video, for example: hub video 047"), ...(o.parts ? { parts: comma(o.parts) } : {}), ...(o.from ? { from: Number(o.from) } : {}) }); }
    case "script": case "page": { const [o, rest] = take("save", "from", "rev"); return text(o, need(rest, cmd === "page" ? "Say which page, by its id. This lists them: hub find --what pages" : "Say which video, for example: hub script 047"), cmd === "page"); }
    case "notes": return notes(...take("version", "add", "at", "picture", "answer", "done", "reopen", "all"));
    case "upload": return upload(...take("video", "new", "code", "kind", "note", "ready", "cover", "example", "board", "page"));
    case "ask": { const [o, rest] = take("video", "example", "kind", "for"); return tool(myKey(o), o, "jobs", { do: "add", text: need(rest, 'Say what you want done: hub ask "Write the script" --video 047'), ...Object.fromEntries(["video", "example", "kind", "for"].filter((x) => o[x]).map((x) => [x, String(o[x])])) }); }
    case "tools": { const [o] = take(), l = await toolsOf(myKey(o)); return o.json ? asJson(l) : say(l.map((t) => `${t.name}\n  ${t.description}\n  ${Object.keys(t.inputSchema.properties ?? {}).map((x) => `--${x}`).join(" ") || "takes nothing"}`).join("\n\n")); }
    case "use": { const [o, [name, s]] = take(); if (!name) throw new Sorry("Say which tool. This lists them: hub tools", 2); return tool(myKey(o), o, name, await json(s)); }
    case "run": { const [o, [name, s]] = take(); if (!name) throw new Sorry(`Say which rule, for example: hub run videos.list '{"stage":"review"}'`, 2); return asJson(await rule(myKey(o), name, await json(s), false)); }
    default: return anyTool(cmd, others);
  }
}

/** Only when it is run, so the tests can read its numbers. */
const mine = () => { try { return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; } };
if (mine()) {
  if (Number(process.versions.node.split(".")[0]) < 20) { console.error(`This needs Node 20 or newer. This computer has ${process.versions.node}.`); process.exit(1); }
  const stop = (exit) => { for (const p of children) p.kill("SIGKILL"); for (const l of lines.values()) l.destroy(); process.exitCode = exit; setTimeout(() => process.exit(exit), 3000).unref(); };
  process.stdout.on("error", () => process.exit(0)); process.on("SIGINT", () => { stop(130); process.exit(130); });
  // What an upload wrote down is of no use once its link has run out.
  try { for (const f of readdirSync(SENDING)) if (Date.now() - statSync(join(SENDING, f)).mtimeMs > 3 * 86_400_000) forget(join(SENDING, f)); } catch { /* nothing to tidy */ }
  main(process.argv.slice(2)).then(() => stop(0), (e) => { tell(e instanceof Sorry ? e.message : `Something went wrong in hub.mjs: ${e?.message ?? e}`); stop(e instanceof Sorry ? e.exit : 1); });
}
