/** tests/star/liveTalk.mts — "Talk back" on a live share, pure parts (lib/liveTalk.ts), and the "plan" word. */
import { addLine, cleanLines, saysPlan, type LiveLine } from "@/lib/liveShare";
import { TALK, askIn, isEcho, isHush, pickPictures, takeSentences, talkText, windowFor } from "@/lib/liveTalk";
import { costUsd } from "@/lib/teamRoom/claudeBot";

let failed = 0;
const ok = (c: boolean, what: string) => { if (!c) { failed++; console.error(`  FAIL ${what}`); } else console.log(`  ✓ ${what}`); };

// ── Was it meant for Claude? The "no" lines are real ones from share SCFT6C. ──
ok(askIn("Claude, what's wrong with that keeper?") === "what's wrong with that keeper?", "name first");
ok(askIn("hey clawed is that offside") === "is that offside" && askIn("ok so Jarvis what is that") === "what is that", "misheard name, Jarvis, small words before");
ok(askIn("does that look right to you Claude") === "does that look right to you", "name last");
ok(askIn("Claude") === "" && askIn("hey Claude.") === "", "only the name: wait for the next line");
ok(askIn("respond last minute") === "respond last minute" && askIn("okay respond") === "okay respond", "\"respond\"");
for (const t of ["okay so I don't think Claude would respond in 5 to 20 seconds unless this is the first time", "the keeper is slow", "it gives a plan to the clawed chat", "how do we make it so you could respond almost instantaneously as well"])
  ok(askIn(t) === null, `just talk: "${t.slice(0, 44)}"`);

ok(windowFor("respond") === 30_000 && windowFor("respond last minute") === 60_000 && windowFor("look at the last two minutes") === 120_000 && windowFor("the last 45 seconds") === 45_000, "30 s, or what you say");
ok(windowFor("last 40 minutes") === TALK.maxWindowMs && windowFor("last 1 second") === 5000, "between 5 s and 5 min");
ok(isHush("stop") && isHush("Claude stop.") && isHush("shut up") && !isHush("stop the ball there"), "stop words, only on their own");
const reply = "The keeper starts moving about a second after the shot, so he looks late.";
ok(isEcho("the keeper starts moving about a second after", reply) && !isEcho("no I mean the defender on the left", reply) && !isEcho("anything", ""), "its own voice dropped, yours kept");

// ── "plan" ──
for (const t of ["okay plan", "I think that is limiting what we can do so yeah plan", "Plan.", "Claude plan"]) ok(saysPlan(t), `an order: "${t.slice(-24)}"`);
for (const t of ["when we finished this plan and you kind of log this", "that is a good plan", "what's the plan", "it should only plan it"]) ok(!saysPlan(t), `not an order: "${t}"`);

// ── Pictures ──
const ring = Array.from({ length: 60 }, (_, i) => ({ n: i + 1, at: i * 1000, change: i === 40 ? 0.9 : i === 41 ? 0.8 : i === 52 ? 0.5 : 0.02 }));
const got = pickPictures(ring, 60_000, 30_000);
ok(got.length === 3 && got.some((f) => f.n === 41) && !got.some((f) => f.n === 42) && got.some((f) => f.n === 53), "the biggest changes, not two of the same moment");
ok(got.every((f, i) => f.at >= 30_000 && (i === 0 || got[i - 1].at < f.at)), "inside the window, oldest first");
ok(pickPictures([], 1000, 30_000).length === 0, "none yet");

// ── The words ──
let lines: LiveLine[] = addLine([], "start of it", 1000, "voice", undefined, 3);
lines = addLine(lines, "that dive was late", 55_000, "voice");
lines = addLine(lines, "It was, yes.", 57_000, "claude");
ok(lines[0].frame === 3 && !("frame" in lines[1]), "a line keeps its picture number");
const back = cleanLines(JSON.parse(JSON.stringify(lines)));
ok(back[0].frame === 3 && back[2].by === "claude", "and survives the trip to the site");
const text = talkText({ question: "why?", name: "Harry", at: 60_000, windowMs: 30_000, lines, pictureTimes: [41_000, 60_000] });
ok(/<earlier>\n\[0:01\] Harry: start of it\n<\/earlier>/.test(text) && text.includes("[0:57] You (Claude): It was, yes.") && text.endsWith("Harry says to you now: why?"), "earlier talk, the last 30 seconds, then the question");
const a = takeSentences("He is late. It is about 1.5 seconds. Then he");
ok(a.ready.join("|") === "He is late.|It is about 1.5 seconds." && a.rest === "Then he", "whole sentences go to the voice, 1.5 isn't split");

// ── Money: 6,000 tokens in and a full-length answer ──
const each = costUsd(6000, TALK.maxTokens);
ok(each < 0.001 && TALK.capGbp / each > 5000, `about $${each} an answer; the limit is over 5,000 answers a month`);

if (failed) { console.error(`\n${failed} failed`); process.exit(1); }
console.log("\nliveTalk: all passed");
