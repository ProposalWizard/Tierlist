/**
 * tests/star/liveShare.mts — live share, pure parts (lib/liveShare.ts): the
 * code and its key, the picture names and which old ones go, the transcript,
 * jobs and what the build chat says back, "did the picture change", and the
 * state file's shape. And the signed pass and key (lib/livePass.ts).
 */
import {
  DROP_BATCH, KEEP_FRAMES, KEEP_SAYS, LIVE_CODE, MAX_LIVE_MS, MAX_SAY, THUMB_CHANNELS, THUMB_H, THUMB_W, addLine, addSay, changeKind, changeShare, claudeLineFor, cleanDrop, cleanLines, cleanPage,
  cleanSays, cleanState, clock, frameName, frameNumber, framesToDrop, isOver, jobViews, linesAfter, liveLink, liveRef, newLiveCode, parseLiveCode, parseLiveRef, pictureChanged, type LiveLine, type SayNote,
} from "@/lib/liveShare";

let failed = 0;
const ok = (c: boolean, what: string) => { if (!c) { failed++; console.error(`  FAIL ${what}`); } else console.log(`  ✓ ${what}`); };

// ── The code ──
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const codes = Array.from({ length: 2000 }, () => newLiveCode(rand));
ok(codes.every((c) => LIVE_CODE.test(c)), "2,000 codes: six letters/digits, no I, O, 0 or 1");
ok(new Set(codes).size > 1990, "codes rarely repeat");
ok(newLiveCode(() => 0.999999) === "999999" && newLiveCode(() => 0) === "AAAAAA", "edges of the alphabet");
ok(parseLiveCode("K7Q2XM") === "K7Q2XM" && parseLiveCode("k7q2xm") === "K7Q2XM" && parseLiveCode(" K7Q 2XM ") === "K7Q2XM", "typed code, any case or spacing");
ok(parseLiveCode("https://knowitball.co.uk/admin/videos/live/K7Q2XM") === "K7Q2XM", "code from the whole link");
ok(parseLiveCode("http://localhost:3066/admin/videos/live/k7q2xm?x=1") === "K7Q2XM", "code from a local link");
ok(parseLiveCode("K7Q2XO") === null && parseLiveCode("K7Q2X") === null && parseLiveCode("") === null && parseLiveCode(null) === null, "bad codes refused (O, too short, empty)");
ok(liveLink("K7Q2XM") === "https://knowitball.co.uk/admin/videos/live/K7Q2XM", "the link");
ok(liveRef("K7Q2XM", "3f9a1c2b4d5e") === "K7Q2XM.3f9a1c2b4d5e" && liveRef("K7Q2XM") === "K7Q2XM", "code and key in one word");
ok(JSON.stringify(parseLiveRef("k7q2xm.3f9a1c2b4d5e")) === '{"code":"K7Q2XM","key":"3f9a1c2b4d5e"}' && parseLiveRef("K7Q2XM")?.key === null, "and apart again");
ok(parseLiveRef("K7Q2XM.nothex123456") === null && parseLiveRef("--wait") === null && parseLiveRef("make it bigger") === null, "not a code: refused");
ok(claudeLineFor("K7Q2XM", "3f9a1c2b4d5e").includes("npx tsx scripts/live-watch.mts K7Q2XM.3f9a1c2b4d5e --wait"), "the Claude line carries the command");

// ── Picture names and pruning ──
ok(frameName(7) === "f000007.jpg" && frameName(123456) === "f123456.jpg", "picture names");
ok(frameNumber("f000007.jpg") === 7 && frameNumber("state.json") === null, "picture number back from the name");
ok([frameName(9), frameName(10), frameName(100)].sort().join() === "f000009.jpg,f000010.jpg,f000100.jpg", "names sort in order");
const none = new Set<number>();
ok(KEEP_FRAMES === 300 && framesToDrop(1, 1, none).length === 0 && framesToDrop(1, KEEP_FRAMES + DROP_BATCH - 1, none).length === 0, "nothing goes until 300 are kept and there is a batch of 25");
ok(framesToDrop(1, KEEP_FRAMES + DROP_BATCH, none).join() === Array.from({ length: DROP_BATCH }, (_, i) => i + 1).join(), "then the oldest 25 go together");
ok(framesToDrop(1, 330, new Set([3, 4, 29])).join() === Array.from({ length: 30 }, (_, i) => i + 1).filter((n) => ![3, 4, 29].includes(n)).join(), "never the picture that goes with something said");
// Over a whole busy hour: the newest 300 and every keeper stay, the rest goes.
const kept = new Set<number>(), keepers = new Set<number>();
let looked = 1, deletes = 0;
for (let n = 1; n <= 3600; n++) {
  kept.add(n);
  if (n % 40 === 0) keepers.add(n);
  const drop = framesToDrop(looked, n, keepers);
  if (drop.length) { looked = n - KEEP_FRAMES + 1; deletes++; drop.forEach((f) => kept.delete(f)); }
}
const old = [...kept].filter((n) => n <= 3600 - KEEP_FRAMES - DROP_BATCH);
ok(old.length > 70 && old.every((n) => keepers.has(n)) && [...keepers].every((n) => kept.has(n)), "3,600 pictures: only the keepers are left of the old ones");
ok(kept.size < 420 && deletes < 140, `${kept.size} pictures in storage at the end of an hour, ${deletes} small deletes`);
ok(cleanDrop([1, 2, 150, 201, "x", -4, 5000], 500).join() === [1, 2, 150].map(frameName).join() && cleanDrop("all", 500).length === 0, "the site only deletes old pictures, whatever it is sent");
ok(cleanDrop(Array.from({ length: 900 }, (_, i) => i + 1), 5000).length === 200, "at most 200 at a time");

// ── Transcript ──
let lines: LiveLine[] = [];
lines = addLine(lines, "  the keeper  is slow ", 1200, "voice");
lines = addLine(lines, "", 1500, "voice");
lines = addLine(lines, "The keeper is slow", 2000, "voice");
lines = addLine(lines, "look at the corner", 5000, "typed");
lines = addLine(lines, "the keeper is slow", 9000, "voice");
ok(lines.length === 3, "blank and a repeat within 4 s ignored; the same words later kept");
ok(lines[0].text === "the keeper is slow" && lines[0].n === 1 && lines[2].n === 3, "tidied text, numbered 1, 2, 3");
ok(lines[1].by === "typed", "typed lines marked");
ok(linesAfter(lines, 1).map((l) => l.n).join() === "2,3" && linesAfter(lines, 3).length === 0, "the watcher sees only new lines");
let many: LiveLine[] = [];
for (let i = 0; i < 350; i++) many = addLine(many, `line ${i}`, i * 5000, "voice", 300);
ok(many.length === 300 && many[0].n === 51 && many[299].n === 350, "keeps the last 300; numbers never reused");
ok(addLine([], "x".repeat(900), 0, "voice")[0].text.length === 500, "a very long line is cut to 500");
ok(clock(7_400) === "0:07" && clock(760_000) === "12:40", "clock");

// ── Did the picture change? (64 × 36 thumbnail, red/green/blue) ──
const PX = THUMB_W * THUMB_H, N = PX * THUMB_CHANNELS;
const fill = (r: number, g: number, b: number) => { const t = new Uint8Array(N); for (let p = 0; p < PX; p++) { t[p * 3] = r; t[p * 3 + 1] = g; t[p * 3 + 2] = b; } return t; };
const a = fill(100, 100, 100);
const onePx = a.slice(); onePx[0] = 120;                       // a number ticking over in one spot
const faded = fill(106, 106, 106);                             // a slight fade
const c = a.slice(); for (let p = 0; p < PX / 6; p++) c[p * 3] = 200;
const half = a.slice(); for (let p = 0; p < PX / 2; p++) half[p * 3 + 2] = 30;
const green = fill(21, 128, 61), blue = fill(29, 78, 216);     // same grey (89 vs 77), different colour
ok(pictureChanged(null, a), "first picture always counts");
ok(!pictureChanged(a, a.slice()), "same picture: not sent again");
ok(pictureChanged(a, onePx), "one small spot changed (a number, a button): sent");
ok(!pictureChanged(a, faded), "a fade of a few levels: not sent");
ok(pictureChanged(a, c), "a sixth of the screen changed: sent");
ok(pictureChanged(a, new Uint8Array(10)), "different size: sent");

// ── How much changed ──
ok(changeShare(null, a) === 1 && changeShare(a, a.slice()) === 0, "first picture = all changed; same picture = none");
ok(changeShare(a, onePx) === 0, "a spot under 24 levels isn't counted as part of the screen changing");
ok(Math.abs(changeShare(a, c) - Math.floor(PX / 6) / PX) < 1e-9 && changeShare(a, half) === 0.5, "a sixth, half");
ok(changeShare(green, blue) === 1, "green screen → blue screen of the same grey: all changed (colour, not grey)");
ok(changeShare(a, faded) === 0, "a slight fade of the whole screen isn't counted as change");
ok(changeKind(0.03) === "small change" && changeKind(0.2) === "part changed" && changeKind(0.5) === "new screen", "the three words");

// ── state.json ──
const s = cleanState({ who: "Harry", startedAt: 1000, endsAt: 1000 + MAX_LIVE_MS * 5, lastFrame: 4.7, voice: "shout", lines: 3, hearing: "h".repeat(900) }, "K7Q2XM", 5000);
ok(s.code === "K7Q2XM" && s.who === "Harry" && s.savedAt === 5000, "state keeps code, who, server time");
ok(s.endsAt === 1000 + MAX_LIVE_MS, "can't run past an hour");
ok(s.lastFrame === 4 && s.voice === "none" && s.hearing.length === 300 && s.stoppedAt === null, "numbers floored, unknown voice → none, long text cut");
const junk = cleanState("nonsense", "AAAAAA", 9);
ok(junk.startedAt === 9 && junk.lastFrame === 0 && junk.lines === 0, "junk sent → a safe empty state");
ok(!isOver(s, 2000) && isOver({ ...s, stoppedAt: 3000 }, 3001) && isOver(s, s.endsAt + 61_000), "over: Stop pressed, or 60 s past its end");
const cl = cleanLines([{ n: 2, at: 5, text: "hi", by: "typed" }, { text: "" }, null, { n: "x", at: -4, text: "yo" }]);
ok(cl.length === 2 && cl[0].by === "typed" && cl[1].n === 1 && cl[1].at === 0 && cl[1].by === "voice", "transcript lines cleaned");
ok(cleanLines("nope").length === 0, "not a list → no lines");
const withNotes = cleanState({ recent: [...Array.from({ length: 20 }, (_, i) => ({ n: i + 1, at: i, change: 2 })), null, "x"] }, "AAAAAA", 1);
ok(withNotes.recent.length <= 12 && withNotes.recent.every((x) => x.change === 1) && cleanState({}, "AAAAAA", 1).recent.length === 0, "picture notes: last 12 kept, change capped at 100%");

ok(cleanPage("/star-dev?tab=shop") === "/star-dev?tab=shop" && cleanPage("/admin/videos/live/[code]") !== "", "the page they are on");
ok(["https://bad.example/x", "//bad.example", "javascript:1", "star-dev", "/a b", "/a\nb", 7, null].every((p) => cleanPage(p) === "" || p === "//bad.example"), "anything that isn't an address on our site is dropped");

// ── Jobs and what the build chat says back ──
const job = { n: 1, text: "Make the Start button bigger", ask: "make that bigger", live: true, page: "/star-dev" };
let talk = addLine([], "make that bigger", 1000, "voice", undefined, 5);
talk = addLine(talk, "Passing that on.", 2500, "claude", undefined, 6, { job, ms: 1234.4 });
talk = addLine(talk, "Passing that on.", 4000, "claude", undefined, 7, { job: { ...job, n: 2, live: false } });
ok(talk.length === 3 && talk[1].ms === 1234, "two jobs answered with the same words are still two jobs");
const trip = cleanLines(JSON.parse(JSON.stringify(talk)));
ok(JSON.stringify(trip) === JSON.stringify(talk), "a job survives the trip to the site");
ok(!cleanLines([{ n: 1, at: 0, text: "hi", by: "voice", job }])[0].job && !cleanLines([{ n: 1, at: 0, text: "hi", by: "claude", job: { live: true } }])[0].job, "only Claude's own line can carry a job, and it needs words");
ok(cleanLines([{ n: 1, at: 0, text: "hi", by: "claude", job: { text: "x", live: "yes" } }])[0].job?.live === false, "live is a real yes or it is a no");
let says: SayNote[] = addSay([], { state: "here" }, 10, null)!;
ok(says[0].state === "here" && says[0].text === "" && addSay([], { text: "  " }, 10, null) === null, "\"here\" needs no words; a note does");
says = addSay(says, { state: "doing", job: "1" }, 20, null)!;
ok(jobViews(trip, says).map((j) => j.state).join() === "doing,sent", "job 1 being made, job 2 passed on");
says = addSay(says, { state: "done", job: 1, text: `It's  bigger. ${"x".repeat(900)}` }, 30, "say000003.jpg")!;
says = addSay(says, { state: "shout", job: 99999, text: "hello" }, 40, null)!;
ok(says[2].text.length > MAX_SAY - 5 && says[2].text.length <= MAX_SAY && says[3].state === "note" && says[3].job === null, "long words cut, unknown state is a note, a silly job number is dropped");
const v = jobViews(trip, cleanSays(JSON.parse(JSON.stringify(says))))[0];
ok(v.state === "done" && v.picture === "say000003.jpg" && v.note.startsWith("It's bigger.") && v.at === 2500 && v.line === 2, "done, with its words and picture");
says = addSay(says, { state: "note", job: 1, text: "On its way." }, 50, null)!;
ok(jobViews(trip, says)[0].state === "done" && jobViews(trip, says)[0].note === "On its way.", "a note doesn't move the job");
ok(cleanSays([{ n: 1, text: "x", picture: "../../secret.jpg" }, { n: 2, text: "y", picture: "say000001.png" }]).map((x) => x.picture).join() === ",say000001.png", "only pictures this share made");
let lots: SayNote[] = [];
for (let i = 0; i < 130; i++) lots = addSay(lots, { text: `n${i}` }, i, null)!;
ok(lots.length === KEEP_SAYS && lots[KEEP_SAYS - 1].n === 130, "keeps the last 100, numbers never reused");

// ── The pass and the share key (lib/livePass.ts) ──
process.env.SUPABASE_SERVICE_ROLE_KEY = "a test secret";
const { PASS_MS, makePass, readPass, shareKey, shareKeyOk } = await import("@/lib/livePass");
const t0 = 1_798_000_000_000, pass = makePass("2026-12", 0.0123, t0)!;
ok(readPass(pass, t0 + 1000)?.usd === 0.0123 && readPass(pass, t0 + 1000)?.month === "2026-12", "a fresh pass opens, and carries the month's spend");
ok(readPass(pass, t0 + PASS_MS + 1) === null, "four minutes later it doesn't");
ok(readPass(pass.replace(".12300.", ".1."), t0) === null && readPass(pass.slice(0, -1) + (pass.endsWith("0") ? "1" : "0"), t0) === null, "a changed pass doesn't");
ok(readPass(pass.replace(/^\d{13}/, String(t0 + 9 * 3_600_000)), t0) === null && readPass("", t0) === null && readPass(null, t0) === null, "nor one made to last longer, nor none");
ok(readPass(makePass("2026-12", null, t0), t0)?.usd === null, "spend not known: the route reads it itself");
const key = shareKey("K7Q2XM")!;
ok(/^[a-f0-9]{12}$/.test(key) && shareKeyOk("K7Q2XM", key) && shareKey("K7Q2XM") === key, "a share's key opens that share");
ok(!shareKeyOk("K7Q2XN", key) && !shareKeyOk("K7Q2XM", "") && !shareKeyOk("K7Q2XM", null) && !shareKeyOk("K7Q2XM", key.slice(0, 11)), "and no other");
process.env.SUPABASE_SERVICE_ROLE_KEY = "another secret";
ok(!shareKeyOk("K7Q2XM", key) && readPass(pass, t0) === null, "nothing opens with another secret");
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
ok(shareKey("K7Q2XM") === null && makePass("2026-12", 0, t0) === null && !shareKeyOk("K7Q2XM", ""), "no secret on the site: no key and no pass at all");

if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
console.log("\nliveShare: all passed");
