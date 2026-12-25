/**
 * Story mode's sound, on paper: every scene has a place, every [sound x] has a file, no file is missing or unused, the
 * words a sound hangs on are still in the script, and a chapter stays small enough to fetch on a phone.
 *
 *   npx tsx tests/star/storySound.mts            (add "sizes" for the table of chapters)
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
  if (s.kind === "place") ok(s.secs >= 8 && s.secs <= 20 && kb(f) >= 35 && kb(f) <= 160, `${f}: ${s.secs} s, ${kb(f).toFixed(0)} KB`);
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
fresh.forEach((k, n) => ok(k <= 900, `chapter ${n} can fetch ${k.toFixed(0)} KB (900 is the most)`));
const total = Object.keys(STORY_FILES).reduce((a, f) => a + kb(f), 0);
ok(total <= 5 * 1024, `all of it is ${(total / 1024).toFixed(2)} MB (5 is the most)`);
if (process.argv.includes("sizes")) {
  Array.from(most.entries()).sort((a, b) => a[0] - b[0]).forEach(([n, m]) => {
    const f = Array.from(new Set(m.ids.flatMap((id) => filesFor(book, id)))).sort((a, b) => kb(b) - kb(a));
    console.log(`chapter ${n}: new ${fresh.get(n)!.toFixed(0)} KB, all of it ${m.kb.toFixed(0)} KB  ${f.map((x) => `${x.replace("story-", "")} ${kb(x).toFixed(0)}`).join(" · ")}`);
  });
}
void LIE; void PIECES;

console.log(bad ? `${bad} failed` : `ok: ${scenes.length} scenes, ${matches.length} matches, ${Object.keys(STORY_FILES).length} files, ${(total / 1024).toFixed(1)} MB; the most a chapter fetches is ${Math.max(...Array.from(fresh.values())).toFixed(0)} KB (${Math.max(...Array.from(most.values()).map((m) => m.kb)).toFixed(0)} with nothing on the phone); ${musical.length} scenes have music`);
process.exit(bad ? 1 : 0);
