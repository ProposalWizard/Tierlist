/** Story mode: the script reads, every route ends, every ending can be reached, and people remember what you said. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readBook } from "../../scripts/story-mode/build.mts";
import { staticProblems, walk } from "../../lib/star/storyMode/check";
import { afterCredits, answer, nextChapter, played, startStory, step, test } from "../../lib/star/storyMode/run";
import type { StoryState } from "../../lib/star/storyMode/types";

let bad = 0;
const ok = (yes: boolean, what: string) => { if (!yes) { bad++; console.log("  FAIL", what); } };
const book = readBook();
const here = path.dirname(fileURLToPath(import.meta.url));

ok(JSON.stringify(book) === JSON.stringify(JSON.parse(fs.readFileSync(path.join(here, "../../lib/star/storyMode/book.json"), "utf8"))), "book.json is older than the script: run npx tsx scripts/story-mode/build.mts");
const st = staticProblems(book);
ok(!st.length, `mistakes in the script:\n    ${st.join("\n    ")}`);

const N = 1500;
const w = walk(book, N, 7);
ok(!w.problems.length, `mistakes in play:\n    ${Array.from(new Set(w.problems)).slice(0, 12).join("\n    ")}`);
// "The pair of you" has to be earned (two kind turns to Ellis, and Marv at City), so random answers find it less often.
for (const id of ["each", "pair", "other", "both", "telly"]) ok((w.endings[id] ?? 0) >= N * (id === "pair" ? 0.004 : 0.02), `ending ${id} came up ${w.endings[id] ?? 0} times in ${N}`);
const mins = w.minutes.reduce((a, b) => a + b, 0) / N;
ok(mins > 30 && mins < 90, `one go is about ${mins.toFixed(0)} minutes`);

/** Plays with a fixed answer for the choices named; the first answer for the rest. Returns every line heard. */
function go(want: Record<string, string>, goals = true) {
  let s: StoryState = startStory(book);
  const heard: string[] = [];
  for (let i = 0; i < 9000; i++) {
    const r = step(book, s); s = r.st; const b = r.beat;
    if (b.kind === "line" || b.kind === "narr") heard.push(b.text);
    else if (b.kind === "choice") { const o = b.options.find((x) => x.id === want[b.id]) ?? b.options[0]; const a = answer(book, s, o.id); s = a.st; if (a.say) heard.push(a.say.text); }
    else if (b.kind === "play") s = played(book, s, Object.fromEntries(b.match.moments.map((m) => [m.id, goals])));
    else if (b.kind === "ending") return { s, heard, ending: b.id };
    else if (b.kind === "chapter-end") { const n = nextChapter(book, s); if (!n) return { s, heard, ending: "none" }; s = n; }
  }
  return { s, heard, ending: "never" };
}
// He quotes your own words back at you.
const liar = go({ carwash: "dunno", chips: "no", cage: "bored", chippy: "brilliant", phone2: "paper", press: "dodge", pen2: "no", club: "ours", nine: "devlin" });
const words = Object.values(book.scenes).flatMap((s) => s.steps).flatMap((x) => (x.t === "choice" ? x.options.map((o) => [x.id, o.id, o.say ?? o.text] as const) : []));
const cage = words.find(([a, b]) => a === "cage" && b === "bored")![2].replace(/[.]$/, "");
ok(liar.heard.some((t) => t.includes("Cage.") && t.includes(cage)), "Marv does not quote what you said in the cage");
ok(liar.s.flags.lies !== undefined && Number(liar.s.flags.lies) >= 4, "four lies do not count as four");
// The endings the big choices lead to.
ok(liar.ending === "each" || liar.ending === "other", `the liar who hands it over ends at ${liar.ending}`);
ok(go({ chips: "tell", pen2: "no", club: "straight", nine: "devlin", press: "named" }).ending === "each", "honest all the way does not reach Half each");
ok(go({ chips: "tell", pen2: "no", club: "straight", nine: "pair", press: "named", ellis: "truth", pen: "give" }).ending === "pair", "putting us both on does not reach The pair of you");
ok(go({ pen2: "no", club: "stan" }).ending === "other", "sending him to Stanmere does not reach The other end");
ok(go({ pen2: "pen", mic: "work" }).ending === "both", "signing and keeping quiet does not reach Both halves");
ok(go({ pen2: "pen", mic: "truth" }).ending === "telly", "telling the truth on the telly does not reach its ending");
// Losing every match still finishes the story.
ok(go({}, false).ending !== "never" && go({}, false).ending !== "none", "missing every chance leaves you stuck");
// The scene after the credits plays, then stops.
const after = afterCredits(book, liar.s)!;
let a = after, seen = 0;
for (let i = 0; i < 60; i++) { const r = step(book, a); a = r.st; if (r.beat.kind === "scene") seen++; if (r.beat.kind === "chapter-end") break; }
ok(seen === 1, `after the credits ${seen} scenes play`);
ok(test("a and !b or c>=2", { flags: { a: true }, picked: {} }) && !test("a and b", { flags: { a: true }, picked: {} }), "conditions");

console.log(bad ? `story mode: ${bad} FAILED` : `story mode: all held (${N} plays, about ${mins.toFixed(0)} min each; ${Object.entries(w.endings).map(([k, v]) => `${k} ${Math.round((v / N) * 100)}%`).join(", ")})`);
process.exit(bad ? 1 : 0);
