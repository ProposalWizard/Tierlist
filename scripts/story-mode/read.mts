/** Prints one play-through as a film script. `npx tsx scripts/story-mode/read.mts truth|lies|mixed [chapter] [choice/answer …]` */
import { readBook } from "./build.mts";
import { STORY_PEOPLE } from "../../lib/star/storyMode/check";
import { answer, nextChapter, played, startStory, step } from "../../lib/star/storyMode/run";
const [mode = "lies", only, ...force] = process.argv.slice(2);
const book = readBook();
let st = startStory(book);
const want = Object.fromEntries(force.filter((x) => x.includes("/")).map((x) => x.split("/")));
const out: string[] = [];
let ch = 1;
const say = (s: string) => { if (!only || only === "all" || Number(only) === ch) out.push(s); };
say(`# CHAPTER 1: ${book.chapters[0].title}`);
for (let i = 0; i < 9000; i++) {
  const r = step(book, st); st = r.st; const b = r.beat;
  if (b.kind === "scene") say(`\n[${b.scene.id} · ${b.scene.place} · ${b.scene.mood}] ${b.scene.card}`);
  else if (b.kind === "line") say(`${STORY_PEOPLE[b.who].name.toUpperCase()}: ${b.text}${b.how === "phone" ? "  (phone)" : b.how === "shout" ? "  (shouts)" : ""}`);
  else if (b.kind === "narr") say(`   ${b.text}`);
  else if (b.kind === "choice") {
    const lie = (o: typeof b.options[number]) => o.effects.some((e) => e.key === "lies");
    const truth = (o: typeof b.options[number]) => o.effects.some((e) => ["told", "tried", "named", "saidIt", "anotherLad", "toldEllis", "honestRef", "halfEach", "toldTelly", "owned", "straight"].includes(e.key));
    let o = b.options.find((x) => x.id === want[b.id]) ?? (mode === "truth" ? b.options.find(truth) : mode === "lies" ? b.options.find(lie) : undefined) ?? b.options[0];
    say(`   ${b.options.map((x) => (x === o ? `[[${x.text}]]` : x.text)).join("  /  ")}`);
    const a = answer(book, st, o.id); st = a.st; if (a.say) say(`JAMIE: ${a.say.text}`);
  } else if (b.kind === "play") { say(`   (PLAY: ${b.match.title}: ${b.match.moments.map((m) => m.id).join(", ")})`); st = played(book, st, Object.fromEntries(b.match.moments.map((m) => [m.id, process.env.MISS ? false : true]))); }
  else if (b.kind === "ending") { say(`\nENDING: ${b.id}   flags: ${JSON.stringify(st.flags)}`); break; }
  else if (b.kind === "chapter-end") { const n = nextChapter(book, st); if (!n) break; st = n; ch = st.chapter; say(`\n\n# CHAPTER ${ch}: ${book.chapters[ch - 1].title}`); }
}
console.log(out.join("\n"));
