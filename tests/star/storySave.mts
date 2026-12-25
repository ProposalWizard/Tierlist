/**
 * Story mode's screens, without a browser: the player shows every beat of the story in order and waits for the right
 * thing, all five endings can be played to the end, and the save brings you back to where you were, even when the
 * script has changed or the phone will not keep anything.
 */
import raw from "../../lib/star/storyMode/book.json";
import type { StoryBook, StoryState } from "../../lib/star/storyMode/types";
import { nextChapter, startStory, step } from "../../lib/star/storyMode/run";
import { atChapter, atEnding, atScene, chapterIs, emptySave, endingIds, forkFor, forks, mend, readSave, writeSave, type StorySave, type StoryStore } from "../../lib/star/storyMode/save";
import { StoryPlayer, clockFor, joins, upcoming, type StageLike, type StoryView } from "../../components/star/storyMode/player";

let bad = 0;
const ok = (yes: boolean, what: string) => { if (!yes) { bad++; console.log("  FAIL", what); } };
const book = raw as unknown as StoryBook;

const sound = { scene() {}, play() {}, hush() {}, match() {} };
const stage = (log: string[]): StageLike => ({ open: async (s) => { log.push(`open ${s.id}`); }, begin() {}, dir() {}, line() {}, choice() {}, answered() {}, next() {}, leave() {}, back: async () => {}, pause() {} });

/** Plays from `st` to an ending, chapter by chapter, with these answers (the first answer for the rest). */
async function go(want: Record<string, string>, from: StoryState = startStory(book), goals = true) {
  let save: StorySave = emptySave();
  const log: string[] = [], views: StoryView[] = [];
  let st: StoryState | null = from, ending: string | null = null, rounds = 0;
  save = atChapter(save, from);
  while (st && !ending && rounds++ < 12) {
    const start: StoryState = st;
    st = await new Promise<StoryState | null>((done) => {
      const p = new StoryPlayer({
        book, stage: stage(log), sound, fast: { lines: true }, onView: (v) => views.push(v),
        onScene: (s) => { save = atScene(book, save, s); },
        onChapterEnd: (s, n) => { const nx = n === null ? null : nextChapter(book, s); if (nx) save = atChapter(save, nx); done(nx); },
        onEnding: (id) => { ending = id; save = atEnding(save, id); done(null); },
        auto: { pick: (id, o) => (o.find((x) => x.id === want[id]) ?? o[0]).id, match: (m) => Object.fromEntries(m.moments.map((x) => [x.id, goals])) },
      });
      p.play(start);
    });
  }
  return { ending: ending as string | null, save, log, views };
}

// ── every ending, played to the end by the screens' own player ──
const routes: Record<string, Record<string, string>> = {
  each: { chips: "tell", pen2: "no", club: "straight", nine: "devlin", press: "named" },
  pair: { chips: "tell", pen2: "no", club: "straight", nine: "pair", press: "named", fifth: "ellis" },
  other: { pen2: "no", club: "stan" }, both: { pen2: "pen", mic: "work" }, telly: { pen2: "pen", mic: "truth" },
};
ok(endingIds(book).sort().join() === "both,each,other,pair,telly", `the endings are ${endingIds(book).join()}`);
const saves: Record<string, StorySave> = {};
for (const [id, want] of Object.entries(routes)) {
  const r = await go(want);
  saves[id] = r.save;
  ok(r.ending === id, `the ${id} route ends at ${r.ending}`);
  ok(r.save.now === null && r.save.endings.join() === id, `${id}: the save after it says now=${r.save.now?.scene} endings=${r.save.endings.join()}`);
  ok(Object.keys(r.save.starts).length === 8, `${id}: ${Object.keys(r.save.starts).length} chapters kept`);
  ok(!!r.save.half, `${id}: half-time in the final is not kept`);
  const lines = r.views.filter((v) => v.line).map((v) => v.line!.id);
  ok(new Set(lines).size > 300, `${id}: only ${new Set(lines).size} lines were shown`);
  ok(r.views.every((v) => !v.answers || v.answers.length >= 2), `${id}: a question with fewer than two answers`);
  ok(r.views.every((v) => !(v.line && v.line.text.includes("{"))), `${id}: a line with a hole in it`);
}
ok((await go({}, startStory(book), false)).ending !== null, "missing every chance leaves the screens stuck");

// ── where the story can go another way: always a real place, and it can reach what it says ──
for (const [id, s] of Object.entries(saves)) {
  const f = forks(book, s);
  ok(f.length === 2 && f[0].id === "half" && f[1].id === "wall", `${id}: the ways back are ${f.map((x) => x.id).join()}`);
  ok(f[1].endings.length === 5, `${id}: from the wall only ${f[1].endings.join()} can be reached`);
  ok(f[0].endings.includes(id), `${id}: half-time cannot reach the ending it led to`);
  const next = forkFor(f, s);
  ok(!!next, `${id}: no way on to another ending`);
  if (next) { const e = next.endings.find((x) => !s.endings.includes(x))!; ok(!!e && !s.endings.includes(e), `${id}: the button leads nowhere new`); }
}
ok(forks(book, saves.other)[0].endings.join() === "other", "Stanmere's half-time should only lead to The other end");
ok(forkFor(forks(book, saves.telly), saves.telly)!.id === "half", "after On the telly the nearest new ending is from half-time");
ok(forkFor(forks(book, saves.other), saves.other)!.id === "wall", "after The other end the way on is the wall");

// ── the save ──
let kept: string | null = null;
const store: StoryStore = { get: () => kept, set: (v) => { kept = v; } };
writeSave(saves.each, store);
ok(JSON.stringify(readSave(book, store)) === JSON.stringify(saves.each), "a save does not come back the same");
let mid = atChapter(emptySave(), startStory(book));
let s = startStory(book);
for (let i = 0; i < 90; i++) { const r = step(book, s); if (r.beat.kind === "scene") mid = atScene(book, mid, r.st); if (r.beat.kind === "choice" || r.beat.kind === "play") break; s = r.st; }
writeSave(mid, store);
ok(readSave(book, store).now?.at === -1, "you do not come back to the start of the scene");
for (const junk of [null, "", "{", "[]", "{\"v\":9}", "{\"v\":1,\"now\":{\"v\":1,\"chapter\":44}}"]) { kept = junk; ok(readSave(book, store).now === null, `junk in the save: ${junk}`); }
const gone = mend(book, { ...startStory(book, 3), scene: "a-scene-that-went" });
ok(gone?.chapter === 3 && gone.scene === book.chapters[2].scenes[0], `a scene that is gone puts you at ${gone?.scene}`);
ok(mend(book, { v: 1, chapter: 2, scene: book.chapters[4].scenes[0] })?.scene === book.chapters[1].scenes[0], "a scene from another chapter is not caught");
ok(["done", "done", "now", "next", "locked"].every((w, i) => chapterIs(book, { ...emptySave(), starts: { 1: s, 2: s, 3: startStory(book, 3) }, now: startStory(book, 3) }, i + 1) === w), "the chapter cards");
ok(chapterIs(book, saves.each, 8) === "done" && chapterIs(book, emptySave(), 1) === "next", "the last and the first chapter cards");

// ── the clock: only where "say nothing" is one of the answers, because that is all it ever picks ──
let clocks = 0;
for (const sc of Object.values(book.scenes)) for (const x of sc.steps) {
  if (x.t !== "choice") continue;
  const c = clockFor(x.clock, x.options);
  if (c !== null) clocks++;
  ok(!x.clock === (c === null), `${sc.id}/${x.id} has a clock in the script and no answer for it to pick`);
}
ok(clocks >= 15, `only ${clocks} answers have a clock`);
const quiet = [{ id: "a", text: "a", effects: [], to: 0 }, { id: "b", text: "...", silent: true, effects: [], to: 0 }];
ok(clockFor(8, quiet, "long") === 16 && clockFor(8, quiet, "off") === null && clockFor(8, quiet.slice(0, 1)) === null, "the device's own clock setting is not kept");

// ── a kick that starts where you stand is the next shot, not a new screen ──
ok(joins(book.scenes["rec-late"], book.matches.firsthalf) && !joins(book.scenes["rec-half"], book.matches.sunday) && !joins(book.scenes.tunnel1, book.matches.debut), "which matches open on a card");

const up = upcoming(book, step(book, startStory(book)).st);
ok(up?.scene.id === "rec-half" && up.left > 5, `after the first scene comes ${up?.scene.id} in ${up?.left} lines`);

console.log(`${Object.keys(book.scenes).length} scenes, 5 endings played by the screens, ${clocks} answers with a clock`);
if (bad) { console.log(`storySave: ${bad} FAILED`); process.exit(1); }
console.log("storySave: ok");
