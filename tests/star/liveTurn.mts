/** Whose turn is it? lib/liveTurn.ts with made-up times: npx tsx tests/star/liveTurn.mts */
import { Turn, type TurnAct } from "../../lib/liveTurn";
import { TALK, tidyNames } from "../../lib/liveTalk";

let bad = 0;
const ok = (c: unknown, what: string) => { console.log(`${c ? "  ✓" : "  ✗"} ${what}`); if (!c) bad++; };
const names = (a: TurnAct[]) => a.map((x) => (x.do === "ask" ? `ask:${x.q}` : x.do === "line" ? `line:${x.text}` : x.do)).join(" | ");

/** Says a sentence word by word, 250 ms apart, as Chrome's live words. Returns everything it did and the time. */
function speak(turn: Turn, text: string, at: number, opts: { finalAfter?: number; finalText?: string } = {}) {
  const w = text.split(" "), from = at, acts: TurnAct[] = [];
  let now = at;
  for (let i = 1; i <= w.length; i++) { acts.push(...turn.tick(now), ...turn.hear(w.slice(0, i).join(" "), false, from, now)); now += 250; }
  const last = now - 250;
  if (opts.finalAfter != null) {
    for (let t = last; t < last + opts.finalAfter; t += 50) acts.push(...turn.tick(t));
    acts.push(...turn.hear(opts.finalText ?? text, true, from, last + opts.finalAfter));
  }
  return { acts, last, from };
}
/** An answer that is spoken from `at` for `ms`. */
function answer(turn: Turn, text: string, at: number, ms: number) { turn.says(text, true); turn.talkStarts(at); turn.talkEnds(at + ms); return at + ms; }

console.log("Asking early");
{
  const t = new Turn(), { acts, last } = speak(t, "Claude what do you think of that keeper", 10_000);
  ok(names(acts) === "chime", `while you talk it only makes its sound (${names(acts)})`);
  ok(t.tick(last + TALK.earlyMs - 1).length === 0, "nothing goes off before the short silence is over");
  ok(names(t.tick(last + TALK.earlyMs)) === "ask:what do you think of that keeper", `the question goes ${TALK.earlyMs} ms after the last word`);
  const fin = t.hear("Claude, what do you think of that keeper?", true, 10_000, last + 1000);
  ok(names(fin) === "line:Claude, what do you think of that keeper?", "the finished line, a second later, is written down and not asked again");
  ok(!t.mayTalk(last + TALK.holdMs - 1) && t.mayTalk(last + TALK.holdMs), `it may start talking ${TALK.holdMs} ms after the last word`);
}
{
  const t = new Turn(), a = speak(t, "Claude make the start button", 10_000);
  t.tick(a.last + 300);
  const more = t.hear("Claude make the start button bigger", false, 10_000, a.last + 500);
  ok(names(more) === "drop", "carrying on drops the answer that was on its way");
  ok(names(t.tick(a.last + 800)) === "ask:make the start button bigger", "and asks again with all of it");
}
{
  const t = new Turn(), a = speak(t, "Claude make the start button green", 10_000);
  t.tick(a.last + 300);
  const fin = t.hear("Claude make the start button grey", true, 10_000, a.last + 900);
  ok(names(fin) === "drop | line:Claude make the start button grey | ask:make the start button grey", "a word that was heard wrong is asked again");
}
{
  const t = new Turn(), a = speak(t, "Claude can you", 10_000);
  ok(t.tick(a.last + 400).length === 0, "“can you” on its own waits longer");
  ok(names(t.hear("Claude can you make it bigger", false, 10_000, a.last + 700)) === "" && names(t.tick(a.last + 1000)) === "ask:can you make it bigger", "and goes off with the rest");
}
{
  const t = new Turn(), a = speak(t, "Claude make that button", 10_000, { finalAfter: 700 });
  ok(names(a.acts).endsWith("ask:make that button | line:Claude make that button"), `a pause sends it (${names(a.acts)})`);
  const b = t.hear("bigger", false, a.last + 1200, a.last + 1200);
  ok(names(b) === "drop", "the rest of the sentence, 1.2 s later, drops the first answer");
  ok(names(t.tick(a.last + 1500)) === "ask:make that button bigger", "and joins the same question");
}
{
  const t = new Turn(), a = speak(t, "Claude make that button", 10_000, { finalAfter: 700 });
  t.says("Which button?", true); t.talkStarts(a.last + 1100);
  const b = t.hear("the green one bigger", false, a.last + 1300, a.last + 1300);
  ok(names(b) === "hush", "it had just started talking: it stops, you hadn't finished");
}

console.log("Just the name");
{
  const t = new Turn(), a = speak(t, "Claude", 10_000, { finalAfter: 600 });
  ok(names(a.acts) === "chime | line:Claude", "only the name: the sound, no question");
  const b = speak(t, "is the crowd too loud", 13_000, { finalAfter: 600 });
  ok(names(b.acts).includes("ask:is the crowd too loud"), "the next thing said is the question");
  const c = new Turn(); speak(c, "Claude", 10_000, { finalAfter: 600 });
  ok(!names(speak(c, "is the crowd too loud", 25_000, { finalAfter: 600 }).acts).includes("ask"), "not 14 seconds later");
}

console.log("Ordinary talk");
{
  const t = new Turn(), a = speak(t, "the keeper is far too slow to get down there", 10_000, { finalAfter: 700 });
  ok(names(a.acts) === "line:the keeper is far too slow to get down there", "is written down and nothing else");
  ok(names(speak(t, "I think Claude did a good job on this", 20_000, { finalAfter: 700 }).acts) === "line:I think Claude did a good job on this", "talking about Claude is not talking to it");
  ok(names(speak(t, "the crowd is loud Claude was right", 30_000, { finalAfter: 700 }).acts) === "line:the crowd is loud Claude was right", "not even when its name was the last word for a moment");
  ok(names(speak(t, "what is that Claude", 40_000, { finalAfter: 700 }).acts) === "chime | ask:what is that | line:what is that Claude", "its name at the end of a question works");
  ok(names(speak(t, "the keeper is slow Claude why did he not save that", 50_000, { finalAfter: 700 }).acts).endsWith("ask:why did he not save that | line:the keeper is slow Claude why did he not save that"), "and in the middle");
}

console.log("While it talks");
{
  const t = new Turn(), a = speak(t, "Claude what happened there", 10_000, { finalAfter: 600 });
  const s = "The keeper dived too early, so the near post was wide open.", at = a.last + 900;
  t.says(s, true); t.talkStarts(at);
  ok(names(t.hear("the keeper dived too early", false, at + 200, at + 1200)) === "", "its own voice through the speakers is ignored");
  ok(names(t.hear("the keeper dived too early stop", false, at + 200, at + 1500)) === "hush", "“stop” over the top of it works");
  ok(names(t.hear("the keeper dived too early stop", true, at + 200, at + 2300)) === "", "and is not written down as something you said");
}
{
  const t = new Turn(), a = speak(t, "Claude what happened there", 10_000, { finalAfter: 600 });
  const at = a.last + 900; t.says("The keeper dived too early, so the near post was wide open.", true); t.talkStarts(at);
  const b = speak(t, "that shot was going in anyway mate", at + 900, { finalAfter: 600 });
  ok(names(b.acts) === "line:that shot was going in anyway mate", "your own words over the top are kept, and it carries on");
  const c = speak(t, "Claude look at the crowd", at + 4000, { finalAfter: 600 });
  ok(names(c.acts).startsWith("chime") && names(c.acts).includes("ask:look at the crowd"), "its name over the top is a new question");
}

console.log("Straight after an answer");
{
  const t = new Turn(), a = speak(t, "Claude what happened there", 10_000, { finalAfter: 600 });
  const end = answer(t, "The keeper dived too early.", a.last + 900, 2000);
  ok(names(speak(t, "why did he do that", end + 2000, { finalAfter: 600 }).acts).includes("ask:why did he do that"), "a question 2 s later needs no name");
  const t2 = new Turn(); speak(t2, "Claude what happened there", 10_000, { finalAfter: 600 });
  const e2 = answer(t2, "The keeper dived too early.", 12_000, 2000);
  ok(!names(speak(t2, "yeah he was miles off", e2 + 2000, { finalAfter: 600 }).acts).includes("ask"), "a remark doesn't set it off");
  ok(!names(speak(t2, "why did he do that", e2 + 12_000, { finalAfter: 600 }).acts).includes("ask"), "nor does a question 12 s later");
  const t3 = new Turn(); speak(t3, "Claude make that bigger", 10_000, { finalAfter: 600 });
  const e3 = answer(t3, "Do you mean the green button?", 12_000, 2000);
  ok(names(speak(t3, "yeah the green one", e3 + 1500, { finalAfter: 600 }).acts).includes("ask:yeah the green one"), "it asked you something: your answer goes to it");
  const t4 = new Turn(); speak(t4, "Claude make that bigger", 10_000, { finalAfter: 600 });
  t4.says("Do you mean the green button?", true); t4.talkStarts(12_000); t4.talkEnds(14_000);
  const mixed = t4.hear("do you mean the green button yeah the green one", true, 12_100, 15_600);
  ok(names(mixed).includes("ask:yeah the green one"), `and when the microphone heard both, its own words are taken off (${names(mixed)})`);
  const t5 = new Turn(); speak(t5, "Claude what happened there", 10_000, { finalAfter: 600 });
  const e5 = answer(t5, "The keeper dived too early.", 12_000, 2000);
  ok(!names(speak(t5, "thanks", e5 + 800, { finalAfter: 600 }).acts).includes("ask"), "“thanks” is never a question");
}

console.log("On a phone (Harry's share E2HGRZ, 25 Dec 2026)");
{
  const phone = () => { const t = new Turn(); t.free = true; return t; };
  for (const [q, yes] of [["Can you see this", 1], ["Are you still see this now", 1], ["why is this button so small", 1], ["what do you think of this page", 1], ["how do I get back", 1],
    ["OK let's go to road to go to boom", 0], ["3-D places", 0], ["I think you stopped looking once I went to a different page", 0], ["what a goal", 0], ["when I press that it closes", 0], ["is it", 0]] as [string, number][]) {
    const a = names(speak(phone(), q, 10_000, { finalAfter: 600 }).acts).includes("ask");
    ok(a === !!yes, `“${q}”: ${yes ? "answered with no name" : "only written down"}`);
  }
  ok(!names(speak(new Turn(), "Can you see this", 10_000, { finalAfter: 600 }).acts).includes("ask"), "on a computer it still needs its name");
  const t = phone(); speak(t, "Jarvis can you see my screen", 10_000, { finalAfter: 600 });
  t.says("Yes, I can see it.", true); t.talkLost(13_500);
  ok(!t.busy && !t.talking, "its voice was blocked: it isn't stuck waiting");
  ok(names(speak(t, "Can you see this", 27_000, { finalAfter: 600 }).acts).includes("ask"), "and the next question is answered");
  const e = phone(); speak(e, "Can you see this", 10_000, { finalAfter: 600 });
  e.says("Yes. Do you want the big one?", true); e.talkStarts(12_000);
  ok(!names(e.hear("yes do you want the big one", true, 12_200, 14_000)).includes("ask"), "its own question through the phone's speaker isn't answered");
}

console.log("Never mind, off, typed");
{
  const t = new Turn(), a = speak(t, "Claude what do you think of this", 10_000);
  t.tick(a.last + 300);
  ok(names(t.hear("never mind", true, a.last + 1700, a.last + 2000)) === "drop | line:never mind", "“never mind” drops an answer that is on its way");
  const off = new Turn(); off.setOn(false);
  ok(names(speak(off, "Claude what is that", 10_000, { finalAfter: 600 }).acts) === "line:Claude what is that", "switched off: written down, not answered");
  ok(names(new Turn().typed("is this button too small", 5000)) === "ask:is this button too small", "typed words are always for Claude");
  ok(new Turn().typed("x", 5000).length === 1 && new Turn().mayTalk(5000), "and it may talk at once");
}
console.log("Stuck on its name (Harry's share 2P6CJJ, 25 Dec 2026)");
{
  const run = (n: number) => Array(n).fill("Claude").join(" ");
  const t = new Turn(), a = speak(t, run(30), 10_000, { finalAfter: 700 });
  ok(!names(a.acts).includes("ask") && !names(a.acts).includes("line"), `a run of 30 names is not asked and not written down (${names(a.acts)})`);
  ok(t.tick(a.last + 5000).length === 0 && !t.busy && !t.named(a.last + 700), "and nothing is left waiting after it");
  ok(tidyNames(`${run(33)} for some reason it just says hey ${run(200)}`) === "for some reason it just says", `the real words in it are kept (${tidyNames(`${run(33)} for some reason it just says hey ${run(200)}`)})`);
  const real = new Turn(), b = speak(real, `${run(11)} okay so this is just a complete test`, 10_000, { finalAfter: 700 });
  ok(!names(b.acts).includes("ask") && names(b.acts).endsWith("line:okay so this is just a complete test"), `talk after a run is written down, not answered (${names(b.acts)})`);
  const call = new Turn(), c = speak(call, "Claude Claude what is that", 10_000, { finalAfter: 700 });
  ok(names(c.acts).includes("ask:what is that"), `calling it twice still works (${names(c.acts)})`);
  ok(tidyNames("hey Claude make the button bigger") === "hey Claude make the button bigger", "an ordinary line is left alone");
}
console.log(bad ? `\n${bad} failed` : "\nAll passed");
process.exit(bad ? 1 : 0);
