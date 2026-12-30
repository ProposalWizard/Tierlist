#!/usr/bin/env node
// Puts the hub online, on our own Cloudflare account.
//   node scripts/deploy.mjs                     check, build, send, look at the result
//   node scripts/deploy.mjs --first             also: make the people and profiles (safe to run again)
//   node scripts/deploy.mjs --links Harry,Mikey a new private link for each, printed once. Whoever opens it first gets in
//   node scripts/deploy.mjs --content           also: move in the videos, examples and pages from this repository (never overwrites)
//   node scripts/deploy.mjs --frameio -- --look  also: copy finished videos over from Frame.io. What comes after -- goes to scripts/frameio.mjs
//   node scripts/deploy.mjs --restore <profile id | address-book> <day>    put a nightly copy back into an EMPTY one
//   node scripts/deploy.mjs --test              a separate test copy (hub-test, its own storage) with made-up people and videos, checked from outside
//   node scripts/deploy.mjs --test --content    a rehearsal: a fresh test copy with our real content instead. It prints private links of its own
//   node scripts/deploy.mjs --test --keep       only sends new code to the test copy that is there; its people and videos stay
//   node scripts/deploy.mjs --remove-test       takes the test copy and its storage away again
//   --quick skips the checks, --dry does everything except sending
// Needs CLOUDFLARE_ACCOUNT_ID in the environment. Nothing secret is ever printed or kept on this machine.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { carry } from "./carry.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), ".."), has = (n) => process.argv.includes(`--${n}`), after = (n, k = 1) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? null : process.argv[i + k] ?? null; };
const conf = JSON.parse(readFileSync(join(ROOT, "wrangler.jsonc"), "utf8").replace(/^\s*\/\/.*$/gm, "")), TEST = has("test") || has("remove-test"), KEEP = TEST && has("keep"), REAL = !TEST || KEEP || has("content"), NAME = conf.name + (TEST ? "-test" : ""), SITE = TEST ? conf.vars.SITE.replace(`//${conf.name}.`, `//${NAME}.`) : conf.vars.SITE, BUCKET = conf.r2_buckets[0].bucket_name + (TEST ? "-test" : ""), DRY = has("dry");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), step = (s) => console.log(`\n· ${s}`), stop = (s) => { console.error(`\nStopped: ${s}`); process.exit(1); };
if (!/^[0-9a-f]{32}$/.test(process.env.CLOUDFLARE_ACCOUNT_ID ?? "")) stop("CLOUDFLARE_ACCOUNT_ID is not set. It is never written in this repository.");
const env = { ...process.env, CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN || "sent-by-the-proxy", WRANGLER_SEND_METRICS: "false", WRANGLER_HIDE_BANNER: "true", CI: "1" }; for (const k of Object.keys(env)) if (k.startsWith("HUB_DEV")) delete env[k];
const bin = (n) => join(ROOT, "node_modules/.bin", n), sh = (cmd, args, quiet = false) => { const r = spawnSync(cmd, args, { cwd: ROOT, env, encoding: "utf8", stdio: quiet ? "pipe" : "inherit", maxBuffer: 1 << 26 }); return { ok: r.status === 0, out: `${r.stdout ?? ""}${r.stderr ?? ""}` }; };
/** The first list in what a program said. Warnings with brackets of their own may stand around it. */
const listIn = (t) => { const s = t.replace(/\x1b\[[0-9;]*m/g, ""); for (let a = s.indexOf("["); a >= 0; a = s.indexOf("[", a + 1)) for (let b = s.indexOf("]", a); b >= 0; b = s.indexOf("]", b + 1)) { try { const v = JSON.parse(s.slice(a, b + 1)); if (Array.isArray(v)) return v; } catch { /* a bracket further on */ } } stop("couldn't read the list of secrets."); };
/** Cloudflare asks busy accounts to slow down (971), so everything that only looks or can be repeated is tried again. */
async function cf(args, tries = 5) { for (let i = 1; ; i++) { const r = sh(bin("wrangler"), args, true); if (r.ok || i >= tries || !/\b971\b|\b10073\b|throttl|429|timed? ?out|ECONNRESET|fetch failed|50[0234]/i.test(r.out)) return r; await sleep(i * 8000); } }

/** Through curl, because this machine's proxy only signs what goes through it, and Node's own fetch goes around it. The key goes in by the back door (stdin), so it is in no list of programs. */
const api = (path, method = "GET") => { const r = spawnSync("curl", ["-sS", "-m", "60", "-X", method, "-H", "@-", `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}${path}`], { input: `authorization: Bearer ${env.CLOUDFLARE_API_TOKEN}\n`, encoding: "utf8" }); try { return JSON.parse(r.stdout); } catch { return { success: false, errors: [{ message: `no answer (${r.status})` }] }; } };

/** The test copy only: its name ends in -test, and nothing else is ever deleted by this script. */
if (has("remove-test")) {
  if (!/-test$/.test(NAME) || !/-test$/.test(BUCKET)) stop("that is not the test copy.");
  step("Taking the test copy away"); const w = await cf(["delete", "--name", NAME, "--force"]); console.log(w.ok ? `${NAME} is gone.` : w.out.slice(-500));
  for (let n = 0; ; ) { const l = api(`/r2/buckets/${BUCKET}/objects?per_page=500`); if (!l.success) { if (/971|throttl/i.test(JSON.stringify(l.errors))) { await sleep(20_000); continue; } console.log(JSON.stringify(l.errors)); break; } if (!l.result.length) { console.log(`${n} files deleted.`); break; } for (const o of l.result) { api(`/r2/buckets/${BUCKET}/objects/${o.key.split("/").map(encodeURIComponent).join("/")}`, "DELETE"); n++; await sleep(150); } }
  const b = await cf(["r2", "bucket", "delete", BUCKET]); console.log(b.ok ? `${BUCKET} is gone.` : b.out.slice(-500)); process.exit(w.ok && b.ok ? 0 : 1);
}
if (!has("quick")) {
  step("Checking"); for (const p of ["tsconfig.json", "tsconfig.worker.json"]) if (!sh(bin("tsc"), ["-p", p, "--noEmit"]).ok) stop("the type check found something."); if (!sh(bin("vitest"), ["run", "--reporter=dot"]).ok) stop("a test failed.");
}
step("Building"); { const r = sh(bin("vite"), ["build"], true); if (!r.ok) { console.log(r.out.slice(-3000)); stop("the build failed."); } console.log(`${carry(ROOT)} files of the site are carried inside the server.`); }
if (TEST) { const f = join(ROOT, "dist/hub/wrangler.json"), c = JSON.parse(readFileSync(f, "utf8")); c.name = c.topLevelName = NAME; c.vars.SITE = SITE; c.r2_buckets[0].bucket_name = BUCKET; c.limits = { cpu_ms: 30_000 }; writeFileSync(f, JSON.stringify(c)); }
if (DRY) { console.log("Built. Nothing was sent (--dry)."); process.exit(0); }

step("Storage"); { const r = await cf(["r2", "bucket", "list"]); if (!r.ok) { console.log(r.out.slice(-800)); stop("couldn't read the list of storage buckets."); } if (new RegExp(`^name:\\s+${BUCKET}\\s*$`, "m").test(r.out)) console.log(`${BUCKET} is there.`); else { const m = await cf(["r2", "bucket", "create", BUCKET, "--location", "weur"], 1); if (!m.ok) { console.log(m.out.slice(-800)); stop("couldn't make the storage bucket."); } console.log(`${BUCKET} made, in Western Europe.`); } }

// The master secret is made once and never again: it opens every saved login. If we can't tell whether it exists, we stop.
step("Secrets"); const list = await cf(["secret", "list", "--name", NAME, "--format", "json"]), fresh = !list.ok && /10007|does not exist|not found/i.test(list.out); if (!list.ok && !fresh) { console.log(list.out.slice(-800)); stop("couldn't tell whether the hub already has its master secret, so nothing was changed."); }
const there = fresh ? [] : listIn(list.out).map((s) => s.name), setup = (TEST && !KEEP) || has("first") || has("content") || has("links") || has("restore") || has("frameio") || has("shorts3d") ? randomBytes(32).toString("base64url") : null;
const secrets = { ...(there.includes("HUB_SECRET") ? {} : { HUB_SECRET: randomBytes(32).toString("base64url") }), ...(setup ? { HUB_SETUP_KEY: setup } : {}) }; console.log(there.includes("HUB_SECRET") ? "The master secret stays as it is." : "First time: a new master secret was made."); 
const dir = mkdtempSync(join(tmpdir(), "hub-")), file = join(dir, "s.json"); const tidy = () => rmSync(dir, { recursive: true, force: true }); process.on("exit", tidy);

/**
 * The new version's files go into the storage first, beside those of the versions before it (worker/page.ts hands them out). While the hub spreads over
 * Cloudflare's machines somebody can get the new page from one and ask another, still the old one, for its files; and an open page can need a file of its
 * own version days later. What is in there for two months and not in this version is taken out again. Nothing else in the storage is touched.
 */
step("Its files first"); {
  const box = "site/assets/", at = `/r2/buckets/${BUCKET}/objects`, mine = readdirSync(join(ROOT, "dist/client/assets")), kept = new Map(); let whole = false;
  for (let next = "", i = 0; i < 40; i++) { const l = api(`${at}?per_page=1000&prefix=${encodeURIComponent(box)}${next ? `&cursor=${encodeURIComponent(next)}` : ""}`); if (!l.success) break; for (const o of l.result) if (o.key.startsWith(box)) kept.set(o.key.slice(box.length), Date.parse(o.last_modified)); next = l.result_info?.is_truncated ? l.result_info.cursor : ""; if (!next) { whole = true; break; } }
  const line = (o) => Object.entries(o).map(([k, v]) => `${k} = ${JSON.stringify(v)}`).join("\n"), send = (files) => { const r = spawnSync("curl", ["-sS", "-Z", "--parallel-max", "8", "-K", "-"], { input: files.map((f) => line({ url: `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}${at}/${box}${f}`, "upload-file": join(ROOT, "dist/client/assets", f), "max-time": 60, header: `authorization: Bearer ${env.CLOUDFLARE_API_TOKEN}`, output: "/dev/null", "write-out": `%{http_code} ${f}\n` })).join("\nnext\n"), encoding: "utf8" }); return new Set(r.stdout.split("\n").filter((l) => l.startsWith("200 ")).map((l) => l.slice(4))); };
  let todo = mine.filter((f) => !kept.has(f)); const n = todo.length; for (let i = 0; i < 3 && todo.length; i++) { if (i) await sleep(4000); const ok = send(todo); todo = todo.filter((f) => !ok.has(f)); }
  const old = whole ? [...kept].filter(([f, t]) => t < Date.now() - 60 * 86_400_000 && !mine.includes(f)).slice(0, 200) : []; for (const [f] of old) api(`${at}/${box}${f}`, "DELETE");
  console.log(`${n - todo.length} new files put there, ${mine.length - n} were there already${old.length ? `, ${old.length} old ones taken out` : ""}.${todo.length ? ` ${todo.length} didn't go: whoever opens the site in the next minute may have to load it twice.` : ""}`);
}

step("Sending"); { const with_ = Object.keys(secrets).length ? ["--secrets-file", file] : []; if (with_.length) writeFileSync(file, JSON.stringify(secrets), { mode: 0o600 }); let r = await cf(["deploy", ...with_], 3);
  // Only paid Workers plans may name a limit, so the test copy tells us which plan the account is on.
  if (TEST) { if (!r.ok && /limits/i.test(r.out)) { console.log("This account is on Cloudflare's free Workers plan."); const f = join(ROOT, "dist/hub/wrangler.json"), c = JSON.parse(readFileSync(f, "utf8")); delete c.limits; writeFileSync(f, JSON.stringify(c)); r = await cf(["deploy", ...with_], 3); } else if (r.ok) console.log("This account is on Cloudflare's paid Workers plan."); }
  tidy(); console.log(r.out.split("\n").filter((l) => /Uploaded|Deployed|https:|Version|schedule|ERROR|error/i.test(l)).join("\n")); if (!r.ok) { console.log(r.out.slice(-1800)); stop("Cloudflare didn't take it. The site that was there still runs."); } }

const get = (p, o = {}) => fetch(SITE + p, { redirect: "manual", signal: AbortSignal.timeout(30_000), ...o });
step("Waiting for it to answer"); { let ok = false; for (let i = 0; i < 60 && !ok; i++) { try { ok = (await get("/api/ping")).ok; } catch { /* a new address takes a few minutes */ } if (!ok) await sleep(5000); } if (!ok) stop(`${SITE} doesn't answer yet. Run this again in a few minutes.`); console.log(SITE); }

/** One call to the set-up door. A new version takes a moment to be everywhere, so a closed door is tried again. */
async function set(body, tries = 12) { for (let i = 1; ; i++) { const r = await get("/api/setup", { method: "POST", headers: { "content-type": "application/json", origin: SITE, "x-hub-setup": setup }, body: JSON.stringify(body), signal: AbortSignal.timeout(120_000) }), j = await r.json().catch(() => ({})); if (r.ok) return j.value; if (r.status === 404 && /nothing at that address/i.test(j.message ?? "") && i < tries) { await sleep(5000); continue; } throw new Error(j.message ?? `it answered ${r.status}`); } }
async function close() {
  step("Closing the set-up door"); const r = await cf(["secret", "delete", "HUB_SETUP_KEY", "--name", NAME]); if (!r.ok) { console.log(r.out.slice(-800)); stop("the set-up key is still there. Run: wrangler secret delete HUB_SETUP_KEY --name hub"); }
  for (let i = 0; i < 24; i++) { const x = await get("/api/setup", { method: "POST", headers: { "content-type": "application/json", origin: SITE, "x-hub-setup": setup }, body: JSON.stringify({ do: "nothing" }) }).catch(() => null); if (x?.status === 404) return console.log("Closed: the key no longer opens anything."); await sleep(5000); } stop("the set-up door still opens. Look at it now.");
}
if (setup) {
  let wrong = null;
  try {
    const spaces = [{ name: "Knowitball", colour: "#14432a", people: [{ name: "Harry", role: "owner", canApprove: true }, { name: "Mikey", role: "owner", canApprove: true }, { name: "Leo", role: "member", canApprove: true }] }, { name: "Harry", colour: "#2a2f8f", people: [{ name: "Harry", role: "owner", canApprove: true }] }];
    if (!REAL) { step("Made-up people and videos"); process.env.HUB_DEV_SETUP_KEY = setup; process.env.HUB_DEV_PASSWORD ||= randomBytes(12).toString("base64url"); const { fill } = await import("./sample.mjs"); await fill(SITE); }
    else if (has("restore")) { step("Putting a copy back"); console.log(await set({ do: "restore", space: after("restore"), day: after("restore", 2) })); }
    else {
      step("People and profiles"); const s = await set({ do: "setup", with: { admin: "Harry", people: ["Mikey", "Leo"], spaces, links: (after("links") ?? (TEST && !KEEP ? "Harry" : "")).split(",").map((x) => x.trim()).filter(Boolean) } }); console.log(`${Object.keys(s.spaces).join(", ")} are there.`);
      if (has("content")) {
        step("Moving in"); const { gather } = await import("./content.mjs"), all = gather(), space = s.spaces.Knowitball, by = "Harry", send = async (what, rows, size) => { let n = 0; for (let i = 0; i < rows.length; i += size) { await set({ do: "load", space, with: { by, [what]: rows.slice(i, i + size) } }); n += Math.min(size, rows.length - i); } console.log(`${n} ${what} looked at. What was there already is untouched.`); };
        await send("accounts", all.accounts, 40); await send("videos", all.videos, 25); await send("published", all.published, 60); await send("swipes", all.swipes, 25); await send("pages", all.pages, 2);
        // The hub looks at every example and reads the channel by itself, a few at a time. Wait for it a while and say how far it is.
        step("What is there now"); const ask = (name, with_ = {}) => set({ do: "run", space, name, with: with_ }), v = await ask("videos.list"), by_ = {}; for (const x of v) by_[x.stage] = (by_[x.stage] ?? 0) + 1; console.log(`${v.length} videos: ${Object.entries(by_).map(([k, n]) => `${n} ${k}`).join(", ")}.`);
        const out = (await ask("results.data")).rows; console.log(`${out.length} posts that are out, ${out.filter((x) => x.videoId).length} of them know which video they are (${all.published.filter((x) => x.video).length} should).`);
        // The hub ties a post it finds to a video with the same words by itself. Say so where our list knows better: a person puts that right on Results.
        const codeOf = new Map(v.map((x) => [x.id, `${x.kind} ${x.num}`])); for (const p of all.published) { const m = /^(short|long|static) (\d+)$/.exec(p.video ?? ""), row = m && out.find((x) => x.link === p.link), is = row && codeOf.get(row.videoId); if (row && is !== `${m[1]} ${Number(m[2])}`) console.log(`Tied to another video: "${p.title.slice(0, 60)}" is ${m[1]} ${m[2]}, the hub says ${is ?? "none"}.`); }
        for (let i = 0, was = ""; i < 30; i++) { const w = await ask("swipes.list"), a = (await ask("accounts.list")).accounts, yes = w.filter((x) => x.thumb).length, wait = w.filter((x) => x.looking).length, line = `${yes} of ${w.length} examples have their picture${wait ? `, ${wait} to go` : ""}. ${a.filter((x) => x.syncedAt || x.syncNote).map((x) => `${x.name}: ${x.syncNote ?? "numbers read"}`).join(". ")}`; if (line !== was) console.log(was = line); if (!wait && a.some((x) => x.syncedAt)) break; await sleep(10_000); }
      }
      if (has("shorts3d")) {
        step("Adding the 3D short films"); const r = spawnSync("node", [join(ROOT, "scripts/shorts3d.mjs"), "--site", SITE, "--space", s.spaces.Knowitball], { stdio: "inherit", env: { ...process.env, HUB_SETUP_KEY: setup } });
        if (r.status) console.log("Some films did not go in. Run it again to try those.");
      }
      if (has("frameio")) {
        step("Copying from Frame.io"); const i = process.argv.indexOf("--"), r = spawnSync("node", [join(ROOT, "scripts/frameio.mjs"), "--site", SITE, "--space", s.spaces.Knowitball, "--as", "Harry", ...(i < 0 ? [] : process.argv.slice(i + 1))], { stdio: "inherit", env: { ...process.env, HUB_SETUP_KEY: setup } });
        if (r.status) throw new Error("the copy stopped early. Run it again: it goes on where it was.");
      }
      for (const [n, l] of Object.entries(s.links)) console.log(`\nPrivate link for ${n} (works once):\n${l}`);
    }
  } catch (e) { wrong = e; }
  await close(); if (wrong) stop(`set-up didn't finish: ${wrong.message}`);
}

step("Looking at it from outside"); let bad = 0; const ok = (n, y, m = "") => { if (!y) bad++; console.log(`${y ? "ok  " : "FAIL"} ${n}${y || !m ? "" : `  ${m}`}`); };
const home = await get("/"), html = await home.text(); ok("the site opens", home.ok && /<div id="root"/.test(html)); ok("it can't be shown inside another site", /frame-ancestors 'none'/.test(home.headers.get("content-security-policy") ?? "")); /* For a second or two after an update one of their computers can still have the old page. */ let main, says; for (let i = 0; i < 6; i++) { if (i) await sleep(1500); main = /src="\/assets\/([^"]+)"/.exec(i ? await (await get("/")).text() : html)?.[1]; says = (await (await get("/api/ping")).json()).version; if (main === says) break; } ok("an open page can tell that it is older", !!main && main === says, `${main} and ${says}`); ok("search engines are told to stay out", /noindex/.test(home.headers.get("x-robots-tag") ?? "") || /noindex/.test(html));
const me = await get("/api/me"); ok("a stranger sees nothing", me.status === 401 || (await me.clone().json()).value == null, String(me.status)); const st = await get("/api/s/knowitball/run", { method: "POST", headers: { "content-type": "application/json", origin: SITE }, body: '{"do":"videos.list","with":{}}' }); ok("and can't read a profile", st.status === 401, String(st.status));
const mcp = await get("/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: '{"jsonrpc":"2.0","id":1,"method":"tools/list"}' }); ok("the connector asks who you are", mcp.status === 401, String(mcp.status)); const m = await get("/m/x/y/z.mp4"); ok("a made-up file link opens nothing", m.status >= 400, String(m.status));
if (!REAL && !KEEP) { const r = spawnSync("node", [join(ROOT, "scripts/live-check.mjs"), "--site", SITE], { stdio: "inherit", env: process.env }); if (r.status) bad++; const f = after("password-to"); if (f && !f.startsWith("--")) writeFileSync(f, process.env.HUB_DEV_PASSWORD, { mode: 0o600 }); }
if (bad) stop(`${bad} thing${bad > 1 ? "s" : ""} to look at above.`); console.log(`\nOnline: ${SITE}`);
