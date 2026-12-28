/**
 * scripts/live-watch.mts — the Claude chat's side of a live share (Admin home
 * → Live share; the idea: lib/liveShare.ts). Harry, 25 Dec 2026: "does it then
 * act in the Claude chat and make changes as quickly as possible and push them
 * live?"
 *
 *   npx tsx scripts/live-watch.mts K7Q2XM.3f9a1c2b4d5e
 *
 * Run it in the background and end the turn. It prints NOTHING while they play
 * and talk, because everything it prints wakes the chat, and every wake makes
 * the chat read itself again (1 Nov 2026: a wake for every sentence used about
 * 1% of Harry's weekly limit in five minutes). It ends, and so wakes the chat,
 * once for each of these:
 *   a change was asked for   what to change, one picture, and the next command
 *   "plan" was said          the whole session, once
 *   the share ended          the same
 *   a push it started failed why
 * It remembers what it has already told the chat (<out>/watch.json), so the
 * next run carries on from there.
 *
 * Talking back (needs the key, the part after the dot): the browser says --say
 * out loud and shows --picture. All in the same command that starts waiting
 * again, so a change costs one wake.
 *   --say "<sentence>"     what to say
 *   --done <n>             change n is made (also --doing, --live, --problem)
 *   --picture <file>       a picture of it
 *   --ship "<commit …>"    check these commits and put them on the live site
 *                          (scripts/live-ship.mjs, by itself in the background)
 *   --full                 with --ship: every test first (about 50 minutes)
 *
 * Other ways to run it:
 *   --last [seconds]       print the last 30 s (or more) once and stop: for
 *                          "respond" typed in the chat
 *   --once                 only send --say / --done, don't wait
 *
 * While it waits it also starts this repo's site on localhost:3100 and opens
 * the page they are on, so the picture of a change takes seconds, not minutes
 * (--no-site turns that off).
 *
 * Read only for everyone else: it fetches public files under live/<code>/.
 * --base and --site point it at a local copy of the site for testing.
 */
import { spawn, spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  JOB_WORDS, SAY_FILE, changeKind, cleanSays, clock, frameName, isOver, jobViews, linesAfter, livePath, liveRef, parseLiveRef, saysPlan,
  type JobView, type LiveLine, type LiveState, type SayNote,
} from "../lib/liveShare";
import { pageFile, wordsIn } from "./live-where.mjs";

const STORAGE = "https://cagkgfketucousksgtbk.supabase.co/storage/v1/object/public/tierlist-images";
const LOCAL_PORT = 3100;
/** After a change is asked for, wait for "and make it green too" before waking the chat. */
const SETTLE_MS = 2500, SETTLE_MAX_MS = 9000;
/**
 * How much "push it live" checks first. Harry, 25 Dec 2026: quick checks, yes
 * (RUL-TEAM-037). The guards, the type check and the tests that use a changed
 * file (about 2 minutes); Vercel's build is the last check, and a build that
 * fails never replaces the live site. When the share is over, every test runs
 * once on all that went live that way.
 */
const quickPush = !process.argv.includes("--full");
/** There is one when something went live with only the quick checks (scripts/live-ship.mjs). */
const UNCHECKED = path.join(os.tmpdir(), "kib-ship", "unchecked");
/** Pictures on the one sheet at the end. */
const SHEET_PICTURES = 12;

const args = process.argv.slice(2);
const has = (n: string) => args.includes(`--${n}`);
const opt = (n: string) => { const i = args.indexOf(`--${n}`), v = i >= 0 ? args[i + 1] : undefined; return v && !v.startsWith("--") ? v : undefined; };
const ref = args.map(parseLiveRef).find(Boolean);
if (!ref) { console.error("Give the live share code, e.g. npx tsx scripts/live-watch.mts K7Q2XM.3f9a1c2b4d5e"); process.exit(1); }
const { code, key } = ref;
const base = (opt("base") ?? STORAGE).replace(/\/$/, ""), site = (opt("site") ?? "https://knowitball.co.uk").replace(/\/$/, "");
const out = path.resolve(opt("out") ?? path.join(os.tmpdir(), "kib-live", code));
mkdirSync(out, { recursive: true });
const print = (s: string) => console.log(s);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const again = `npx tsx scripts/live-watch.mts ${liveRef(code, key)}${opt("base") ? ` --base ${base}` : ""}${opt("site") ? ` --site ${site}` : ""}`;

/* ── What it remembers between runs ── */
interface Memory { line: number; planned: number; big: { n: number; at: number; change: number }[]; site?: number }
const memFile = path.join(out, "watch.json");
const readFile = <T,>(f: string): T | null => { try { return JSON.parse(readFileSync(f, "utf8")) as T; } catch { return null; } };
const mem: Memory = { line: 0, planned: 0, big: [], ...readFile<Partial<Memory>>(memFile) };
const remember = () => writeFileSync(memFile, JSON.stringify(mem));
/** Pushes this chat started, one file each. One that stopped without a word has failed. */
interface Push { file: string; state: string; why?: string; job?: number; pid?: number; quick?: boolean }
const alive = (pid?: number) => { try { process.kill(pid ?? 0, 0); return !!pid; } catch { return false; } };
const pushes = (): Push[] => readdirSync(out).filter((f) => /^ship-\d+\.json$/.test(f)).map((f) => path.join(out, f)).map((file) => {
  const p = { state: "told", ...readFile<Omit<Push, "file">>(file), file };
  return p.state === "running" && !alive(p.pid) ? { ...p, state: "failed", why: "It stopped by itself." } : p;
});

/* ── Reading the share ── */
async function getJson<T>(file: string): Promise<T | null> {
  try {
    const r = await fetch(`${base}/${livePath(code, file)}?t=${Date.now()}`, { cache: "no-store" });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}
const says = async (): Promise<SayNote[]> => cleanSays(await getJson<unknown>(SAY_FILE) ?? []);
async function picture(n: number): Promise<string | null> {
  const file = path.join(out, frameName(n));
  if (existsSync(file)) return file;
  try {
    const r = await fetch(`${base}/${livePath(code, frameName(n))}`);
    if (!r.ok) return null;
    writeFileSync(file, Buffer.from(await r.arrayBuffer()));
    return file;
  } catch { return null; }
}

/* ── Talking back ── */
const run = (cmd: string, a: string[]) => spawnSync(cmd, a, { stdio: "ignore", timeout: 30_000 }).status === 0;
/** At most 1280 wide and a JPEG, so it is on their screen quickly. As it is when there is no tool for it. */
function lighter(file: string): string {
  const to = path.join(out, `say-${Date.now()}.jpg`);
  const py = "import sys\nfrom PIL import Image\ni=Image.open(sys.argv[1]).convert('RGB');i.thumbnail((1280,1600));i.save(sys.argv[2],quality=82)";
  return run("python3", ["-c", py, file, to]) || run("convert", [file, "-resize", "1280x1600>", "-quality", "82", to]) || run("ffmpeg", ["-y", "-i", file, "-vf", "scale='min(1280,iw)':-2", to]) ? to : file;
}
async function tell(text: string, state: string, job?: number, pic?: string): Promise<string | null> {
  if (!key) return "there is no key after the code, so this chat can't talk back into the share";
  const form = new FormData();
  form.set("code", code); form.set("key", key); form.set("text", text); form.set("state", state);
  if (job) form.set("job", String(job));
  if (pic) {
    if (!existsSync(pic)) return `there is no picture at ${pic}`;
    const f = lighter(pic);
    form.set("picture", new Blob([readFileSync(f)], { type: f.endsWith(".png") ? "image/png" : "image/jpeg" }), "picture");
  }
  for (let go = 0; ; go++) {
    try {
      const r = await fetch(`${site}/api/admin/live-share/say`, { method: "POST", body: form });
      if (r.ok) return null;
      const j = (await r.json().catch(() => ({}))) as { error?: string };
      if (r.status < 500 || go >= 2) return j.error ?? `the site answered ${r.status}`;
    } catch (e) { if (go >= 2) return (e as Error).message; }
    await wait(1500);
  }
}

/* ── This repo's own copy of the site, ready for a picture ── */
const localSite = `http://localhost:${LOCAL_PORT}`;
const up = (p = "/robots.txt", ms = 1500) => fetch(localSite + p, { signal: AbortSignal.timeout(ms) }).then(() => true, () => false);
let opened = "";
async function openSite(page: string) {
  if (!key || has("no-site")) return;
  if (!mem.site && !(await up())) {
    const log = openSync(path.join(out, "site.log"), "a");
    const next = `npx next dev -p ${LOCAL_PORT}`, child = spawn("sh", ["-c", existsSync("node_modules/next") ? next : `npm install --no-audit --no-fund && ${next}`], {
      detached: true, stdio: ["ignore", log, log],
      env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL || STORAGE.split("/storage")[0], NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "none" },
    });
    child.unref(); closeSync(log);
    mem.site = child.pid; remember();
  }
  // Opening the page they are on makes it ready before they ask for anything.
  if (page && page !== opened) { opened = page; void up(page, 180_000).then((ok) => { if (!ok) opened = ""; }); }
}
function closeSite() {
  if (!mem.site) return;
  try { process.kill(-mem.site); } catch { /* already gone */ }
  mem.site = undefined; remember();
}

/* ── What it prints ── */
const name = (s: LiveState) => s.who || "They";
const spoken = (l: LiveLine, s: LiveState) => `[${clock(l.at)}] ${l.by === "claude" ? (l.ms == null ? "CLAUDE (on the screen, no voice heard)" : "CLAUDE (out loud)") : name(s)}: ${l.text}`;

/** One sheet of pictures costs the chat about half of twelve single ones, and one look instead of twelve. */
async function sheet(list: { n: number; at: number }[], file: string): Promise<string[]> {
  const got = (await Promise.all(list.map(async (f) => ({ ...f, file: await picture(f.n) })))).filter((f): f is { n: number; at: number; file: string } => !!f.file);
  if (!got.length) return [];
  const py = `import sys,json,math
from PIL import Image,ImageDraw,ImageFont
l=json.loads(sys.argv[1]);cols=3 if len(l)>4 else 2 if len(l)>1 else 1;w=520 if cols>1 else 960
im=[Image.open(f['file']).convert('RGB') for f in l];h=max(round(i.height*w/i.width) for i in im);rows=math.ceil(len(l)/cols)
s=Image.new('RGB',(cols*w,rows*(h+24)),(18,22,20));d=ImageDraw.Draw(s)
try: t=ImageFont.load_default(18)
except TypeError: t=ImageFont.load_default()
for k,(i,f) in enumerate(zip(im,l)):
  x,y=k%cols*w,k//cols*(h+24);d.text((x+6,y+1),f['t'],fill=(255,255,255),font=t);s.paste(i.resize((w,round(i.height*w/i.width))),(x,y+24))
s.save(sys.argv[2],quality=80)`;
  return run("python3", ["-c", py, JSON.stringify(got.map((f) => ({ file: f.file, t: clock(f.at) }))), file]) ? [file] : got.map((f) => f.file);
}

async function printJobs(jobs: JobView[], lines: LiveLine[], s: LiveState) {
  const files = await Promise.all(jobs.map((j) => { const f = lines.find((l) => l.n === j.line)?.frame; return f ? picture(f) : null; }));
  jobs.forEach((j, i) => {
    print(`CHANGE ${j.n}, asked for at ${clock(j.at)}${j.page ? ` on the page ${j.page}` : ""}`);
    print(`  ${name(s)} said: "${j.ask || j.text}"`);
    print(`  In full (the quick AI wrote this; it saw the screen, but ${name(s)}'s own words decide): ${j.text}`);
    const where = [pageFile(j.page), ...wordsIn(`${j.ask} ${j.text}`)].filter(Boolean);
    if (where.length) print(`  Look here first: ${where.join(", ")}`);
    if (files[i]) print(`  The screen then: ${files[i]}`);
    print(j.live ? `  LIVE SITE: YES, ${name(s)} said so.` : `  LIVE SITE: no.`);
  });
  const one = jobs.length === 1, n = one ? jobs[0].n : "<n>", ship = jobs.some((j) => j.live), undo = jobs.some((j) => /\b(undo|revert|roll(ing)? ?(it )?back|(put|take|change) (it|that) (back|off|out))\b/i.test(`${j.ask} ${j.text}`));
  print(`\nDO THIS, quickly. ${name(s)} is waiting and can only hear you.`);
  print(`1. Make the change on your own branch: the smallest edit that does it. Open the picture only if the words aren't enough. Not sure what is meant? Skip to 4 and ask one short question with --problem ${n}.${ship ? " Do the words only ask to put an earlier change live? Then there is nothing to make: go straight to 4 with that change's commits." : ""}`);
  print(`2. Look at it once: node scripts/live-shot.mjs '${jobs[0].page || "/<page>"}' (this repo's site is running at ${localSite}, so don't run npm run build here; --click "<words on a button>" as often as needed). In the career game use scripts/star-sandbox instead.`);
  print(`3. Commit it.${ship ? "" : " Don't put it on the live site."}${undo ? " To undo one: git revert --no-edit <its commit>. If it is live already, ask before you ship the undo, unless the words above say so." : ""}`);
  print(`4. Say so and wait for the next thing, in ONE command in the background (timeout 2 hours), then end your turn:`);
  print(`   ${again} --done ${n} --picture <file> --say "<what changed, one short spoken sentence, no coder words>"${ship ? ` --ship "<commit>"` : ""}`);
  if (ship) print(`   --ship checks the commit (or commits, oldest first), puts only that on the live site and tells ${name(s)} when it is there: ${quickPush ? "about 10 minutes (with --full every test runs first: about 50)" : "about 50 minutes, because every test runs first"}. Say how long, and name any shared file, in --say. You are woken only if it fails.`);
  if (!one) print(`   One at a time: for each change but the last, the same command with --once.`);
}

async function printSession(why: string, lines: LiveLine[], s: LiveState) {
  const said = linesAfter(lines, mem.planned), since = said[0]?.at ?? 0, jobs = jobViews(lines, await says()).filter((j) => j.line > mem.planned);
  const going = pushes().find((p) => p.state === "running");
  if (going && isOver(s, Date.now())) print(`A push to the live site is still running${going.job ? ` (change ${going.job})` : ""}. Be told how it ends, in the background (timeout 2 hours): node scripts/live-ship.mjs --wait ${going.file}\n`);
  if (isOver(s, Date.now()) && (going?.quick || existsSync(UNCHECKED))) print(`What went live in this share had the quick checks only. Now run every test on it, in the background (timeout 2 hours), and tell ${name(s)} if one fails: node scripts/live-ship.mjs --after\n`);
  if (!said.length && mem.planned) { print(`LIVE SHARE ${code} is over. ${why} Nothing was said since the plan, so there is nothing new to do.`); return; }
  print(`LIVE SHARE ${code}. ${why}`);
  print(`${name(s)} shared for ${clock((s.stoppedAt ?? Date.now()) - s.startedAt)}. ${said.length} lines${mem.planned ? " since the last plan" : ""}, ${s.lastFrame} pictures.${s.voice === "on" ? "" : ` Voice: ${s.voice}.`}`);
  for (const a of s.away ?? []) print(`AWAY from our page ${clock(a.from)} to ${a.to == null ? "the end" : clock(a.to)} (${Math.round(((a.to ?? (s.stoppedAt ?? Date.now()) - s.startedAt) - a.from) / 1000)} s): awake ${a.beats} s, ${a.pictures} new pictures, ${a.words} lines heard, ${a.spoke} answers spoken.`);
  print(`\nWHAT WAS SAID`);
  for (const l of said) print(spoken(l, s));
  if (!said.length) print("(nothing)");
  if (jobs.length) {
    print(`\nCHANGES ASKED FOR`);
    for (const j of jobs) print(`${j.n}. ${j.text} (${JOB_WORDS[j.state]})`);
  }
  if (jobs.some((j) => j.state === "live")) print(`\nSomething went on the live site in this share. Write ONE patch note for all of it (RUL-TEAM-020), not one for each change. For Mikey only when Mikey asks.`);
  // The pictures that go with something they said, then the biggest changes on screen, in time order.
  const pick = new Map<number, number>();
  for (const l of said) if (l.by !== "claude" && l.frame && !pick.has(l.frame)) pick.set(l.frame, l.at);
  const talk = [...pick].map(([n, at]) => ({ n, at })), step = Math.max(1, talk.length / SHEET_PICTURES);
  const chosen = Array.from({ length: Math.min(SHEET_PICTURES, talk.length) }, (_, i) => talk[Math.floor(i * step)]);
  for (const b of [...mem.big].filter((b) => b.at >= since).sort((x, y) => y.change - x.change)) {
    if (chosen.length >= SHEET_PICTURES) break;
    if (!chosen.some((c) => c.n === b.n)) chosen.push({ n: b.n, at: b.at });
  }
  const files = await sheet(chosen.sort((x, y) => x.n - y.n), path.join(out, `sheet-${said[said.length - 1]?.n ?? 0}.jpg`));
  if (files.length) print(`\nPICTURES (the time is above each one): ${files.join(" ")}\nOne picture at full size: ${base}/${livePath(code, "f000123.jpg")} (its number)`);
  print(`\nDO THIS: look at the pictures once. Then write one short plan in plain English: what ${name(s)} wants changed (most important first, with the time it was said), what to keep, any question that wasn't answered, and what is already done. Don't build the rest until ${name(s)} says go.`);
  if (!isOver(s, Date.now())) print(`The share is still running. Start waiting again first, in the background (timeout 2 hours): ${again}`);
}

/* ── Go ── */
const jobFlag = (["done", "doing", "live", "problem"] as const).find((k) => has(k)), jobN = jobFlag ? Number(opt(jobFlag)) || 0 : 0;
const sending = has("say") || !!jobFlag || has("picture");
if (sending) {
  const err = await tell(opt("say") ?? "", jobFlag ?? "note", jobN || undefined, opt("picture"));
  if (err) print(`NOT SAID (${err}). Tell them here in the chat instead: ${opt("say") ?? ""}`);
}
if (opt("ship")) {
  const file = path.join(out, `ship-${Date.now()}.json`), log = openSync(file.replace(/json$/, "log"), "a");
  const child = spawn("node", ["scripts/live-ship.mjs", ...opt("ship")!.split(/[\s,]+/).filter(Boolean), "--share", liveRef(code, key), "--job", String(jobN), "--status", file, "--site", site, ...(quickPush ? ["--quick"] : [])], { detached: true, stdio: ["ignore", log, log] });
  writeFileSync(file, JSON.stringify({ state: "running", at: Date.now(), job: jobN, quick: quickPush, pid: child.pid }));
  child.unref(); closeSync(log);
}
if (has("once")) process.exit(0);

if (has("last")) {
  const s = await getJson<LiveState>("state.json"), lines = (await getJson<LiveLine[]>("transcript.json")) ?? [];
  if (!s) { print("Nothing is being shared with that code."); process.exit(0); }
  const secs = Math.max(5, Number(opt("last")) || 30), now = isOver(s, Date.now()) ? (s.stoppedAt ?? s.endsAt) - s.startedAt : Date.now() - s.startedAt, from = now - secs * 1000;
  for (const l of lines.filter((l) => l.at >= from)) print(spoken(l, s));
  const n = s.lastFrame, k = Math.min(9, n, Math.max(4, Math.round(secs / 5))), gap = Math.max(1, Math.floor(Math.min(secs, n) / k));
  const near = Array.from({ length: k }, (_, i) => n - (k - 1 - i) * gap).filter((f) => f >= 1).map((f) => ({ n: f, at: s.recent.find((r) => r.n === f)?.at ? s.recent.find((r) => r.n === f)!.at - s.startedAt : Math.max(0, now - (n - f) * 1000) }));
  print(`THE SCREEN, oldest first, the last one is now: ${(await sheet(near, path.join(out, "last.jpg"))).join(" ") || "(no pictures yet)"}`);
  print("Answer in a few short sentences.");
  process.exit(0);
}

if (key && !sending) void tell("", "here");
let state: LiveState | null = null, lines: LiveLine[] = [], count = -1, lostAt = 0, jobAt = 0, quietAt = 0;
for (;;) {
  const s = await getJson<LiveState>("state.json"), now = Date.now();
  if (!s) {
    lostAt ||= now;
    // Before it starts, wait 15 minutes; once running, a minute without it means it is gone.
    if (now - lostAt > (state ? 60_000 : 15 * 60_000)) {
      closeSite();
      if (state) await printSession("It can't be read any more (deleted, or the connection dropped). This is what came through.", lines, state);
      else print("NOTHING: no share with that code in 15 minutes. Ask for a new line from the Admin home.");
      break;
    }
    await wait(1000);
    continue;
  }
  lostAt = 0; state = s;
  for (const f of s.recent) if (changeKind(f.change) !== "small change" && !mem.big.some((b) => b.n === f.n)) mem.big.push({ n: f.n, at: f.at - s.startedAt, change: f.change });
  const over = isOver(s, now);
  if (s.lines !== count || over) {
    const all = s.lines ? await getJson<LiveLine[]>("transcript.json") : [];
    if (all) { if (s.lines !== count) quietAt = now; lines = all; count = s.lines; }
  }
  if (s.hearing) quietAt = now;
  if (over) {
    closeSite();
    await printSession(s.stoppedAt ? "Stop was pressed." : "Its hour is up.", lines, s);
    mem.line = mem.planned = lines[lines.length - 1]?.n ?? mem.line; remember();
    break;
  }
  const fresh = linesAfter(lines, mem.line);
  if (fresh.some((l) => l.by !== "claude" && saysPlan(l.text))) {
    await printSession(`"Plan" was said.`, lines, s);
    mem.line = mem.planned = lines[lines.length - 1].n; remember();
    break;
  }
  if (fresh.some((l) => l.job)) {
    jobAt ||= now;
    if (now - quietAt > SETTLE_MS || now - jobAt > SETTLE_MAX_MS) {
      const jobs = jobViews(lines, await says()).filter((j) => fresh.some((l) => l.n === j.line) && (j.state === "sent" || j.state === "doing"));
      mem.line = lines[lines.length - 1].n; remember();
      if (jobs.length) {
        // One after the other: two notes sent at the same moment can overwrite each other.
        const picked = (async () => { for (const j of jobs) await tell("", "doing", j.n); })();
        await Promise.all([printJobs(jobs, lines, s), Promise.race([picked, wait(3000)])]);
        break;
      }
    }
  }
  const ship = pushes().find((p) => p.state === "failed");
  if (ship) {
    print(`NOT LIVE: ${ship.job ? `change ${ship.job}` : "that push"} could not go on the live site. ${ship.why ?? ""}\nThe full log: ${ship.file.replace(/json$/, "log")}\nThe site is still the version before. ${name(s)} has been told it is stuck. Fix it, commit, then: ${again} --ship "<commit>" --done ${ship.job || "<n>"} --say "<one sentence>"`);
    writeFileSync(ship.file, JSON.stringify({ state: "told", job: ship.job }));
    break;
  }
  void openSite(s.page);
  remember();
  await wait(1000);
}
process.exit(0);
