/**
 * tests/star/liveWatch.mts — the script a Claude chat runs to listen to a live
 * share (scripts/live-watch.mts): when it wakes the chat, when it stays quiet,
 * and what it tells the chat to do. The real script, on pretend shares served
 * from this file, so nothing leaves this machine.
 *
 *   npx tsx tests/star/liveWatch.mts
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { addLine, addSay, cleanState, type LiveJob, type LiveLine, type SayNote } from "../../lib/liveShare.ts";

let fails = 0;
const ok = (name: string, pass: boolean, extra = "") => { if (!pass) fails++; console.log(`${pass ? "PASS" : "FAIL"}  ${name}${pass || !extra ? "" : `  (${extra.replace(/\s+/g, " ").slice(-400)})`}`); };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const root = mkdtempSync(path.join(tmpdir(), "live-watch-")), KEY = "3f9a1c2b4d5e", T0 = Date.now() - 60_000;
interface Share { lines: LiveLine[]; stoppedAt: number | null; says: SayNote[] }
const shares = new Map<string, Share>();
const server = createServer(async (q, r) => {
  const send = (status: number, body: unknown) => { r.writeHead(status, { "content-type": "application/json" }); r.end(JSON.stringify(body)); };
  const [, code, file] = (q.url ?? "").match(/^\/live\/([A-Z0-9]{6})\/([\w.]+)/) ?? [], s = shares.get(code);
  if (s && file === "transcript.json") return send(200, s.lines);
  if (s && file === "say.json") return send(200, s.says);
  if (s && file === "state.json") return send(200, cleanState({ who: "Harry", startedAt: T0, stoppedAt: s.stoppedAt, voice: "on", lines: s.lines.length, page: "/admin" }, code, Date.now()));
  if (q.method === "POST" && q.url === "/api/admin/live-share/say") {
    const chunks: Buffer[] = [];
    for await (const c of q) chunks.push(c as Buffer);
    const form = await new Response(Buffer.concat(chunks), { headers: { "content-type": q.headers["content-type"] ?? "" } }).formData();
    const to = shares.get(String(form.get("code")));
    if (!to || form.get("key") !== KEY) return send(403, { error: "Wrong code or key for this share." });
    to.says = addSay(to.says, { text: form.get("text"), job: form.get("job"), state: form.get("state") }, Date.now(), null) ?? to.says;
    return send(200, { ok: true });
  }
  send(404, {});
});
await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
const at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

let made = 0;
/** A new pretend share in which these things were said. */
function share(...said: string[]) {
  const code = `TEST${"ABCDEFGH"[made++]}2`, s: Share = { lines: [], stoppedAt: null, says: [] }, dir = path.join(root, code);
  const say = (text: string, by: LiveLine["by"] = "voice", job?: LiveJob) => { s.lines = addLine(s.lines, text, Date.now() - T0, by, undefined, 0, job ? { job } : {}); };
  for (const text of said) say(text);
  shares.set(code, s); mkdirSync(path.join(dir, "kib-ship"), { recursive: true });
  /** The real script. Its own TMPDIR, so it sees only this share's pushes. */
  const watch = (...how: string[]) => {
    const p = spawn("npx", ["tsx", "scripts/live-watch.mts", `${code}.${KEY}`, "--base", at, "--site", at, "--no-site", "--out", path.join(dir, "out"), ...how], { env: { ...process.env, TMPDIR: dir } });
    const w = { out: "", over: false, end: Promise.resolve() as Promise<void> };
    p.stdout.on("data", (d) => { w.out += d; }); p.stderr.on("data", (d) => { w.out += d; });
    w.end = new Promise((r) => { p.on("close", () => { w.over = true; r(); }); });
    return w;
  };
  return { s, say, dir, watch };
}
const bigger = (live: boolean): LiveJob => ({ n: 1, text: 'Make the "Start live share" button on the Admin home bigger.', ask: "make that button bigger", live, page: "/admin" });

try {
  await Promise.all([
    (async () => {
      const a = share("this bit looks good", "I like the green"), w = a.watch();
      await wait(5000);
      a.say("the plan for tomorrow is a video");
      await wait(1500);
      ok("it says nothing and keeps listening while they only talk", !w.over && w.out === "", w.out);
      a.say("Passing that on: a bigger button.", "claude", bigger(false));
      const asked = Date.now();
      await Promise.race([w.end, wait(15_000)]);
      ok("a change wakes the chat within 6 seconds", w.over && Date.now() - asked < 6000, `${Date.now() - asked} ms ${w.out}`);
      ok("… with their own words, the page's file and the next command", /CHANGE 1, asked for at 1:0\d on the page \/admin/.test(w.out) && w.out.includes('Harry said: "make that button bigger"') && w.out.includes("app/admin/page.tsx") && /--done 1 --picture <file> --say/.test(w.out), w.out);
      ok("… and nothing about the live site", w.out.includes("LIVE SITE: no.") && !w.out.includes("--ship"), w.out);
      ok("the share is told it is being made", a.s.says.some((x) => x.state === "doing" && x.job === 1), JSON.stringify(a.s.says));
      const next = a.watch();
      await wait(4500);
      ok("the same change never wakes it twice", !next.over && next.out === "", next.out);
      a.s.stoppedAt = Date.now();
      await next.end;
      ok("Stop ends it, with all that was said", /Stop was pressed/.test(next.out) && next.out.includes("I like the green") && next.out.includes("write one short plan"), next.out);
      ok("nothing went live, so no tests to run afterwards", !next.out.includes("--after"), next.out);
    })(),
    (async () => {
      const b = share("nice"), w = b.watch();
      b.say("Putting it on the live site.", "claude", bigger(true));
      await Promise.race([w.end, wait(20_000)]);
      ok("“push it live” is passed on, with how long it takes", w.out.includes("LIVE SITE: YES, Harry said so.") && /--ship "<commit>"/.test(w.out) && /when it is there: about 10 minutes \(with --full every test runs first: about 50\)/.test(w.out), w.out);
    })(),
    (async () => {
      const c = share("the shop is slow", "the menu is too small", "okay plan"), w = c.watch();
      await Promise.race([w.end, wait(20_000)]);
      ok("“plan” wakes it with everything, share still running", /"Plan" was said/.test(w.out) && w.out.includes("the shop is slow") && w.out.includes("The share is still running. Start waiting again first"), w.out);
    })(),
    (async () => {
      const d = share("make it live quickly");
      d.s.stoppedAt = Date.now();
      writeFileSync(path.join(d.dir, "kib-ship", "unchecked"), "abc123");
      const w = d.watch();
      await Promise.race([w.end, wait(20_000)]);
      ok("something went live with the quick checks: every test is asked for at the end", /quick checks only\. Now run every test on it.*node scripts\/live-ship\.mjs --after/.test(w.out), w.out);
    })(),
    (async () => {
      const e = share("push it");
      mkdirSync(path.join(e.dir, "out"), { recursive: true });
      writeFileSync(path.join(e.dir, "out", "ship-1.json"), JSON.stringify({ state: "failed", why: "These tests fail because of it: shop.mts.", job: 2 }));
      const w = e.watch();
      await Promise.race([w.end, wait(20_000)]);
      ok("a push that failed wakes it, with the reason", /NOT LIVE: change 2 could not go on the live site\. These tests fail because of it: shop\.mts\./.test(w.out), w.out);
      const once = e.watch("--once", "--done", "2", "--say", "It is green now");
      await once.end;
      ok("talking back reaches the share", once.out === "" && e.s.says.some((x) => x.state === "done" && x.job === 2 && x.text === "It is green now"), once.out + JSON.stringify(e.s.says));
    })(),
  ]);
} finally {
  server.close();
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
