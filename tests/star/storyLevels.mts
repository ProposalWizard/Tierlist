/** The story's map (lib/star/storyMode/levels.ts): every route has its levels in order, you come back at sane places, stars are kept. */
import raw from "../../lib/star/storyMode/book.json";
import type { StoryBook, StoryState } from "../../lib/star/storyMode/types";
import { answer, nextChapter, played, startStory, step } from "../../lib/star/storyMode/run";
import { again, backToMap, bestOf, breaks, keepStars, nowAt, spots, starsFor, trail, withStars } from "../../lib/star/storyMode/levels";
import { atChapter, atEnding, atScene, emptySave, readSave, writeSave, type StorySave } from "../../lib/star/storyMode/save";

let bad = 0;
const ok = (yes: boolean, what: string) => { if (!yes) { bad++; if (bad < 12) console.log("  FAIL", what); } };
const book = raw as unknown as StoryBook, stops = breaks(book);

ok(starsFor({ a: true, b: true }) === 3 && starsFor({ a: true, b: false }) === 2 && starsFor({ a: false }) === 1 && starsFor(null) === 0, "stars");
let least = 99, most = 0, visits = 0, longest = 0;
for (let seed = 1; seed <= 120; seed++) {
  let a = seed * 7919;
  const rnd = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; };
  let st: StoryState = startStory(book, 1), save: StorySave = atChapter(emptySave(), st), from = st.scene, seen: string[] = [], over = false, inOne = 0, here = -1;
  for (let i = 0; !over && i < 6000; i++) {
    const r = step(book, st), b = r.beat; st = r.st;
    if (b.kind === "scene") {
      save = keepStars(book, atScene(book, save, st), st.flags);
      const nodes = trail(book, save), at = nowAt(nodes, save);
      ok(nodes[at]?.scene === st.scene, `seed ${seed}: the map does not know where ${st.scene} is`);
      ok(at > here, `seed ${seed}: ${st.scene} is not further on`); here = at;
      const done = nodes.slice(0, at).filter((x) => x.kind === "match").map((x) => x.id);
      ok(done.join() === seen.join(), `seed ${seed} at ${st.scene}: behind you ${done} but you played ${seen}`);
      if (backToMap(stops, from, st.scene)) { visits++; from = st.scene; inOne = 0; }
    } else if (b.kind === "choice") st = answer(book, st, b.options[Math.floor(rnd() * b.options.length)].id).st;
    else if (b.kind === "play") {
      seen.push(b.match.id); longest = Math.max(longest, ++inOne);
      st = played(book, st, Object.fromEntries(b.match.moments.map((m) => [m.id, rnd() < 0.5])));
    } else if (b.kind === "chapter-end") { const n = nextChapter(book, st)!; save = keepStars(book, atChapter(save, n), st.flags); st = n; from = n.scene; inOne = 0; }
    else if (b.kind === "ending") { save = keepStars(book, atEnding(save, b.id), st.flags); over = true; }
  }
  ok(over, `seed ${seed}: no ending`);
  ok(seen.every((id) => bestOf(book, save, id) >= 1), `seed ${seed}: a level without a star`);
  ok(nowAt(trail(book, save), save) > 0, `seed ${seed}: over, but the map is at the start`);
  for (const id of seen) ok(again(book, save, id).moments.length > 0, `seed ${seed}: ${id} cannot be played again`);
  least = Math.min(least, seen.length); most = Math.max(most, seen.length);
  let kept = ""; const store = { get: () => kept, set: (v: string) => { kept = v; } };
  const up = withStars(save, seen[0], 3); writeSave(up, store);
  ok(readSave(book, store).stars?.[seen[0]] === 3 && withStars(up, seen[0], 1) === up, `seed ${seed}: stars not kept`);
}
for (const s of ["rec-half", "spot", "after", "wall-end", "nine", "secondhalf", "mic", "end-both"]) ok(!stops.has(s), `the map must not cut in before ${s}`);
for (let c = 1; c <= 8; c++) for (let n = 1; n <= 10; n++) for (const p of spots(c, n)) ok(p.x > 0.1 && p.x < 0.9 && p.y > 0.03 && p.y < 0.97, `chapter ${c}: a stop off the picture`);
console.log(`levels on a route: ${least} to ${most}; map visits a route: ${(visits / 120).toFixed(1)} and the 7 between chapters; most matches in one stretch: ${longest}`);
if (bad) { console.log(`${bad} failed`); process.exit(1); }
console.log("storyLevels: all good");
