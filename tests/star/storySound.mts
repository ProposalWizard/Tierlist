/**
 * Story mode's sound, on paper: every scene has a place, every [sound x] has a file, no file is missing or unused, the
 * words a sound hangs on are still in the script, and a chapter stays small enough to fetch on a phone.
 *
 * Then the real player plays the whole book against a desk that only writes down what it is asked for.
 *
 *   npx tsx tests/star/storySound.mts            (add "sizes" for the table of chapters, "log rec-late,rec-half FILE" for
 *                                                 what plays when in those scenes: tools/story-sound/mixdown.py)
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import raw from "../../lib/star/storyMode/book.json";
import type { StoryBook, StoryScene, StoryState } from "../../lib/star/storyMode/types";
import { afterCredits, answer, nextChapter, played, startStory, step } from "../../lib/star/storyMode/run";
import { LOOP_PAD, STORY_FILES } from "../../lib/star/storyMode/soundFiles";
import { CUES, FEET, HALF, LIE, MATCHES, PIECES, PLACES, SCENES, SCORE, cueOf, filesFor, isLie, lastWords, matchSound, offersLie, placeOf, readAt, soundFor, soundOf, takeOf, whereHeard } from "../../lib/star/storyMode/sound";
import { SFX_CATALOG } from "../../lib/star/sfxCatalog";
import { StoryPlayer, type StageLike } from "../../components/star/storyMode/player";
import { StorySound, type Clock } from "../../components/star/storyMode/storySound";
import type { Desk } from "../../components/star/storyMode/storyDesk";

const book = raw as unknown as StoryBook;
const here = path.dirname(fileURLToPath(import.meta.url)), sfx = path.join(here, "../../public/sfx");
let bad = 0;
const ok = (yes: boolean, what: string) => { if (!yes) { bad++; console.log("  FAIL", what); } };
const scenes = Object.values(book.scenes), matches = Object.values(book.matches);
const kb = (f: string) => { try { return fs.statSync(path.join(sfx, `${f}.mp3`)).size / 1024; } catch { return 0; } };

// ── every place sounds like something, and every sound the script asks for is there ──
for (const s of scenes) {
  const h = soundFor(s.id, s.place, s.mood);
  ok(Object.keys(h.mix).length > 0, `${s.id}: ${s.place}/${s.mood} has no place`);
  ok(Object.keys(h.mix).length <= 4, `${s.id}: ${Object.keys(h.mix).length} loops at once`);
  for (const x of s.steps) if (x.t === "dir" && x.verb === "sound") ok(!!cueOf(h.sounds?.[x.args[0]] ?? x.args[0]), `${s.id}: [sound ${x.args[0]}] has no file`);
}
for (const m of matches) ok(Object.keys(matchSound(m.id, m.place, m.mood).mix).length > 0 && !!MATCHES[m.id], `match ${m.id} has no crowd or place of its own`);
ok(soundOf("phone") === "story-phone" && soundOf("nothing-like-this") === null, "soundOf finds a file by name");
for (const k of Object.keys(PLACES)) ok(scenes.concat().some((s) => placeOf(s.place, s.mood) === PLACES[k]) || matches.some((m) => placeOf(m.place, m.mood) === PLACES[k]), `the place ${k} is in no scene`);

// ── the words are still in the script ──
const wordsOf = (s: StoryScene): string[] => s.steps.flatMap((x) => x.t === "line" || x.t === "narr" ? [x.text] : x.t === "choice" ? x.options.map((o) => o.say ?? o.text) : []);
for (const id of Object.keys(SCENES)) {
  const s = book.scenes[id];
  if (!s) { ok(false, `there is no scene ${id}`); continue; }
  for (const a of SCENES[id].at ?? []) ok(!a.on || wordsOf(s).some((t) => t.includes(a.on)), `${id}: nobody says "${a.on}" any more`);
  for (const k of Object.keys(SCENES[id].sounds ?? {})) ok(s.steps.some((x) => x.t === "dir" && x.verb === "sound" && x.args[0] === k), `${id}: there is no [sound ${k}]`);
}
for (const m of SCORE) {
  const [kind, id] = m.in.includes(" ") ? m.in.split(" ") : ["scene", m.in];
  const s = book.scenes[id];
  ok(kind === "match" ? !!book.matches[id] : kind === "ending" ? scenes.some((x) => x.steps.some((y) => y.t === "ending" && y.id === id)) : !!s, `music: there is no ${m.in}`);
  if (m.from === "[title]") ok(s?.steps.some((x) => x.t === "dir" && x.verb === "title"), `music: ${m.in} has no title`);
  else if (m.from) ok(!!s && wordsOf(s).some((t) => t.includes(m.from!)), `music: nobody says "${m.from}" in ${m.in}`);
  if (m.until === "[slow]") ok(s?.steps.some((x) => x.t === "dir" && x.verb === "slow"), `music: ${m.in} has no [slow]`);
  ok(m.why.length > 20, `music: ${m.in} says why`);
}
for (const id of Object.keys(MATCHES)) ok(!!book.matches[id], `there is no match ${id}`);
const musical = scenes.filter((s) => SCORE.some((m) => m.in === s.id));
ok(musical.length <= scenes.length / 4, `${musical.length} of ${scenes.length} scenes have music: most should have none`);

// ── lies: the held note comes for them and only for them ──
const choices = scenes.flatMap((s) => s.steps.flatMap((x) => x.t === "choice" ? [{ s, x }] : []));
const hides = choices.filter(({ s, x }) => offersLie(x.options, s.chapter));
ok(hides.length >= 6 && hides.length <= 12, `${hides.length} choices with the held note under them`);
ok(hides.every(({ x }) => x.options.some((o) => !isLie(o))), "there is always an honest answer under the held note");

// ── black: only the script's own cuts the place dead ──
ok(lastWords(book.scenes["five"]).has("Did it go in?") && !lastWords(book.scenes["five"]).has("Which corner?"), "five: black after 'Did it go in?', not before a match");
for (const s of scenes) ok(s.steps.some((x) => x.t === "dir" && x.verb === "black") === lastWords(s).size > 0, `${s.id}: its [black] is found from the words before it`);

// ── the files ──
const want = new Set<string>();
const files = (names: string[]) => names.forEach((f) => want.add(f));
for (const s of scenes) files(filesFor(book, s.id));
for (const f of Object.keys(CUES)) want.add(CUES[f as keyof typeof CUES].file);
for (const f of Object.keys(FEET)) want.add(FEET[f as keyof typeof FEET].file);
for (const f of Array.from(want)) {
  ok(fs.existsSync(path.join(sfx, `${f}.mp3`)), `no file ${f}.mp3`);
  if (f.startsWith("story-")) ok(!!STORY_FILES[f], `${f} is not in soundFiles.ts`);
}
const used = new Set(scenes.flatMap((s) => filesFor(book, s.id)));
for (const f of Object.keys(STORY_FILES)) {
  ok(used.has(f), `${f} is never heard`);
  ok(whereHeard(f).length > 12, `${f}: the Sound Board cannot say where it is heard`);
}
for (const f of fs.readdirSync(sfx)) if (/^story-.*\.mp3$/.test(f)) ok(!!STORY_FILES[f.slice(0, -4)], `${f} is in the folder and in no table`);
ok(fs.existsSync(path.join(sfx, "STORY-LICENSE.txt")), "the licence note lies beside the files");

/** Seconds an MP3 plays, from its frames. */
function seconds(f: string): number {
  const b = fs.readFileSync(path.join(sfx, `${f}.mp3`));
  const RATE: Record<number, number[]> = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
  const V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  let i = 0, t = 0;
  while (i + 4 < b.length) {
    if (b[i] !== 0xff || (b[i + 1] & 0xe0) !== 0xe0) { i++; continue; }
    const v = (b[i + 1] >> 3) & 3, r = (b[i + 2] >> 2) & 3, k = b[i + 2] >> 4, pad = (b[i + 2] >> 1) & 1;
    if (v === 1 || r === 3 || !k || k === 15) { i++; continue; }
    const rate = RATE[v][r], n = v === 3 ? 1152 : 576, bits = (v === 3 ? V1 : V2)[k] * 1000;
    t += n / rate; i += Math.floor((n / 8) * bits / rate) + pad;
  }
  return t;
}
for (const f of Object.keys(STORY_FILES)) {
  if (!fs.existsSync(path.join(sfx, `${f}.mp3`))) continue;
  const s = STORY_FILES[f], long = s.secs + (s.kind === "place" || s.loop ? 2 * LOOP_PAD : 0), is = seconds(f);
  ok(is > long - 0.02 && is < long + 0.15, `${f} is ${is.toFixed(2)} s, the table says ${long.toFixed(2)}`);
  if (s.kind === "place") ok(s.secs >= 8 && s.secs <= 20 && kb(f) >= 15 && kb(f) <= 160, `${f}: ${s.secs} s, ${kb(f).toFixed(0)} KB`);
  if (s.kind === "music") ok(kb(f) <= 350, `${f}: ${kb(f).toFixed(0)} KB of music`);
}
for (const c of Object.values(CUES) as { file: string; take?: number }[]) { const t = takeOf(c.file, c.take ?? 0); if (c.take !== undefined) ok(!!t && c.take < (STORY_FILES[c.file].takes ?? 1), `${c.file} has no version ${c.take}`); }
ok(!STORY_FILES["story-asks-piano"] || STORY_FILES["story-asks-piano"].secs > HALF, "the first half rings on past the bar the answer would start on");

// ── the Sound Board and the list of files know all of them ──
const manifest = JSON.parse(fs.readFileSync(path.join(sfx, "manifest.json"), "utf8")) as { sounds: { name: string }[] };
for (const f of Object.keys(STORY_FILES)) {
  ok(SFX_CATALOG.filter((x) => x.name === f && x.group === "Story mode" && x.wired).length === 1, `${f} is on the Sound Board once`);
  ok(manifest.sounds.filter((x) => x.name === f).length === 1, `${f} is in manifest.json once`);
}

// ── when somebody reads as far as the words ──
ok(readAt("One two three four", "three") === 0.35 + 0.28 * 2 && readAt("One two", "One") === 0 && readAt("One two", "") === 0 && readAt("One", "two") === -1, "readAt: the talk screen's pace");

// ── what a phone fetches ──
/** One go: which scenes of each chapter were seen. */
function go(rand: () => number): { seen: Map<number, Set<string>>; ending: string } {
  const seen = new Map<number, Set<string>>();
  let st: StoryState = startStory(book), ending = "none", after = false;
  for (let i = 0; i < 12000; i++) {
    const r = step(book, st); st = r.st; const b = r.beat;
    if (b.kind === "scene") { const n = b.scene.chapter; if (!seen.has(n)) seen.set(n, new Set()); seen.get(n)!.add(b.scene.id); }
    else if (b.kind === "choice") st = answer(book, st, b.options[Math.floor(rand() * b.options.length)].id).st;
    else if (b.kind === "play") st = played(book, st, Object.fromEntries(b.match.moments.map((m) => [m.id, rand() < 0.6])));
    else if (b.kind === "ending" && !after) { ending = b.id; const n = afterCredits(book, st); if (!n) break; st = n; after = true; }
    else if (b.kind === "chapter-end") { const n = after ? null : nextChapter(book, st); if (!n) break; st = n; }
    else if (b.kind === "ending") break;
  }
  return { seen, ending };
}
let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const most = new Map<number, { kb: number; ids: string[] }>(), fresh = new Map<number, number>();
for (let i = 0; i < 500; i++) {
  const { seen } = go(rand), had = new Set<string>();
  seen.forEach((ids, n) => {
    const f = new Set(Array.from(ids).flatMap((id) => filesFor(book, id))), size = Array.from(f).reduce((a, x) => a + kb(x), 0);
    if (size > (most.get(n)?.kb ?? 0)) most.set(n, { kb: size, ids: Array.from(ids) });
    // played in order, what an earlier chapter fetched is on the phone already
    const more = Array.from(f).filter((x) => !had.has(x)).reduce((a, x) => a + kb(x), 0); f.forEach((x) => had.add(x));
    fresh.set(n, Math.max(more, fresh.get(n) ?? 0));
  });
}
most.forEach((m, n) => ok(m.kb <= 900, `chapter ${n} can fetch ${m.kb.toFixed(0)} KB with nothing on the phone (900 is the most)`));
const total = Object.keys(STORY_FILES).reduce((a, f) => a + kb(f), 0);
ok(total <= 5 * 1024, `all of it is ${(total / 1024).toFixed(2)} MB (5 is the most)`);
if (process.argv.includes("sizes")) {
  Array.from(most.entries()).sort((a, b) => a[0] - b[0]).forEach(([n, m]) => {
    const f = Array.from(new Set(m.ids.flatMap((id) => filesFor(book, id)))).sort((a, b) => kb(b) - kb(a));
    console.log(`chapter ${n}: new ${fresh.get(n)!.toFixed(0)} KB, all of it ${m.kb.toFixed(0)} KB  ${f.map((x) => `${x.replace("story-", "")} ${kb(x).toFixed(0)}`).join(" · ")}`);
  });
}

// ── played: the real player, a made-up clock, and a desk that writes things down ──
type Note = { t: number; op: string; a: unknown[] };
class Time implements Clock {
  t = 0; private q: { at: number; f: () => void }[] = [];
  now() { return this.t; }
  after(s: number, f: () => void) { const x = { at: this.t + Math.max(0, s), f }; this.q.push(x); return () => { this.q = this.q.filter((y) => y !== x); }; }
  pass(s: number) {
    const end = this.t + s;
    for (;;) { const x = this.q.filter((y) => y.at <= end).sort((a, b) => a.at - b.at)[0]; if (!x) break; this.q = this.q.filter((y) => y !== x); this.t = Math.max(this.t, x.at); x.f(); }
    this.t = end;
  }
}
const soon = () => new Promise<void>((r) => setImmediate(r));
/** The whole story, or from one chapter until a scene that is not in `only`. pace: seconds for a line (null: as long as it takes to read). */
async function listen(o: { from?: StoryState; only?: string[]; pace: number | null; rand: () => number; first?: boolean; kick: number }) {
  const notes: Note[] = [], time = new Time(), wrong: string[] = [], heard = new Map<string, Note[]>(), captions: { t: number; who: string; text: string }[] = [];
  const op = (k: string) => (...a: unknown[]) => { const n = { t: time.t, op: k, a }; notes.push(n); const id = cur; if (!heard.has(id)) heard.set(id, []); heard.get(id)!.push(n); };
  let cur = "", ended = "", next: StoryState | null = o.from ?? startStory(book), lastLine = "";
  const desk = Object.fromEntries(["mix", "cue", "music", "cut", "duck", "hush", "level", "freeze", "want", "keep"].map((k) => [k, op(k)])) as unknown as Desk;
  const sound = new StorySound(desk, book, time, o.rand);
  sound.oops = (e) => { wrong.push(String(e)); };
  const stage: StageLike = { open: async () => {}, leave() {}, begin() {}, dir() {}, line() {}, choice() {}, answered() {}, next(s) { sound.soon(s.id); }, leave() {}, back: async () => {}, pause() {}, skip(s) { time.pass(s); } };
  const p = new StoryPlayer({ book, stage, sound, fast: { lines: false },
    onView: (v) => { if (v.scene && v.scene.id !== cur) cur = v.scene.id; sound.view(v); if (v.line && v.line.id !== lastLine) { lastLine = v.line.id; captions.push({ t: time.t, who: v.line.name, text: v.line.text }); } },
    onChapterEnd: (_, n) => { sound.leave(); time.pass(4); next = n === null ? null : nextChapter(book, p.st); },
    onEnding: (id) => { ended = id; sound.ending(id); sound.leave(); time.pass(25); next = null; } });
  while (next) {
    const st: StoryState = next; next = null; p.play(st);
    for (let i = 0; i < 20000 && !next && !ended; i++) {
      await soon();
      if (o.only && cur && !o.only.includes(cur)) { ended = "stopped"; break; }
      if (p.waiting === "line" && p.view.line) { const n = p.view.line.text.split(/\s+/).length; time.pass(o.pace ?? Math.max(1.2, 0.35 + 0.28 * n)); p.advance(); }
      else if (p.waiting === "answer" && p.view.answers) { time.pass(o.pace ?? 1.5); p.pick(p.view.answers[o.first ? 0 : Math.floor(o.rand() * p.view.answers.length)].id); }
      else if (p.waiting === "match" && p.view.match) { const m = p.view.match.match; time.pass(o.kick / 2); sound.hit(); time.pass(o.kick / 2); p.matchDone(Object.fromEntries(m.moments.map((x) => [x.id, o.rand() < 0.6]))); }
    }
  }
  p.stop(); const t1 = time.t; sound.stop(); time.pass(30);
  return { notes, heard, wrong, ended, captions, time, t1, sound };
}
const cues = (n: Note[]) => n.filter((x) => x.op === "cue").map((x) => (x.a[0] as { file: string }).file);
const songs = (n: Note[]) => n.filter((x) => x.op === "music" && x.a[0]);

const argv = process.argv, li = argv.indexOf("log");
if (li > 0) {
  const only = argv[li + 1].split(","), one = book.scenes[only[0]];
  const r = await listen({ from: { ...startStory(book, one.chapter), scene: one.id }, only, pace: null, rand, first: true, kick: 9 });
  fs.writeFileSync(argv[li + 2], JSON.stringify({ secs: r.t1, notes: r.notes.filter((n) => n.t <= r.t1), captions: r.captions, pad: LOOP_PAD, files: STORY_FILES }));
  console.log(`${only.join(", ")}: ${r.t1.toFixed(1)} s, ${cues(r.notes).length} sounds, written to ${argv[li + 2]}`);
}
const visited = new Set<string>(), rates: number[] = [], ends = new Set<string>();
for (let i = 0; i < 60; i++) {
  const tapping = i % 3 === 2, r = await listen({ pace: tapping ? 0.15 : null, rand, kick: 8 });
  ends.add(r.ended);
  ok(r.wrong.length === 0, `played ${i}: ${r.wrong[0]}`);
  ok(!!r.ended, `played ${i}: it never ended`);
  r.heard.forEach((_, id) => visited.add(id));
  // nothing goes on once the story is shut
  ok(r.notes.filter((n) => n.t > r.t1 + 0.01).every((n) => n.op !== "cue"), "a sound came after the story was closed");
  for (const n of r.notes) {
    if (n.op === "cue") { const c = n.a[0] as { file: string }; ok(want.has(c.file) && (n.a[3] as number ?? 0) <= 0, `an unknown or too loud sound ${c.file}`); }
    if (n.op === "mix") ok(Object.keys(n.a[0] as object).every((l) => !!STORY_FILES[`story-${l}`]), "a loop that does not exist");
  }
  // no music where the table has none (the lie's note, and what is carried over, apart)
  r.heard.forEach((n, id) => { const s = book.scenes[id]; if (!s) return; for (const m of songs(n)) { const f = (m.a[0] as { files: { file: string }[] }).files[0].file; const may = SCORE.some((x) => PIECES[x.piece].files[0].file === f) || f === "story-hiding"; ok(may, `${id}: ${f}`); } });
  if (!tapping) rates.push(cues(r.notes).length / (r.t1 / 60));
  // the story's own big moments, whoever taps
  const seen = r.captions.map((c) => c.text).join(" | ");
  for (const id of Object.keys(SCENES)) for (const a of SCENES[id].at ?? []) if (a.must && a.cue && a.on && r.heard.has(id) && seen.includes(wordsOf(book.scenes[id]).find((t) => t.includes(a.on))!)) ok(cues(r.heard.get(id)!).includes(cueOf(a.cue)!.file), `${id}${tapping ? " (tapped through)" : ""}: no sound on "${a.on}"`);
  // the window: shut, then an inch, and the wind is back
  const w = r.heard.get("box") ?? r.heard.get("box2");
  if (w) { const m = w.filter((n) => n.op === "mix").map((n) => Object.keys(n.a[0] as object)); const gap = m.findIndex((k) => k.includes("gap")); ok(gap > 0 && !m[0].includes("gap") && !m[0].includes("rain-roof"), "the final's van: shut first, then an inch"); ok(cues(w).includes("story-window"), "the final's van: nobody winds the window"); }
  const five = r.heard.get("five"); if (five) ok(five.some((n) => n.op === "cut"), "five: [black] is black");
}
ok(visited.size >= scenes.length * 0.9, `${visited.size} of ${scenes.length} scenes were played`);
const rate = rates.reduce((a, b) => a + b, 0) / rates.length;
ok(rate < 14, `${rate.toFixed(1)} sounds a minute is too many`);
console.log(`played 60 times: ${visited.size} of ${scenes.length} scenes, endings ${Array.from(ends).join(" ")}, ${rate.toFixed(1)} sounds a minute`);

console.log(bad ? `${bad} failed` : `ok: ${scenes.length} scenes, ${matches.length} matches, ${Object.keys(STORY_FILES).length} files, ${(total / 1024).toFixed(1)} MB; the most a chapter fetches is ${Math.max(...Array.from(fresh.values())).toFixed(0)} KB (${Math.max(...Array.from(most.values()).map((m) => m.kb)).toFixed(0)} with nothing on the phone); ${musical.length} scenes have music`);
process.exit(bad ? 1 : 0);
