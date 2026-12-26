/** Finds mistakes in a StoryBook before a player does. Used by the build and by tests/star/storyMode.mts. */
import type { StoryBook, StoryState } from "./types";
import { answer, nextChapter, played, startStory, step } from "./run";

export const LIMIT = { line: 175, narr: 150, answer: 40, card: 48 };
/** The people in the story. A name that is not here is a typing mistake. */
export const STORY_PEOPLE: Record<string, { name: string; colour: string }> = {
  you: { name: "Jamie", colour: "#7fd4ff" }, marv: { name: "Marv", colour: "#ffc24b" }, dad: { name: "Dad", colour: "#a9c48b" }, mum: { name: "Mum", colour: "#f2a0b5" },
  len: { name: "Len", colour: "#c9b38a" }, vic: { name: "Vic", colour: "#e58e5a" }, ellis: { name: "Ellis", colour: "#9fb6ff" }, garrity: { name: "Garrity", colour: "#7fe0b0" },
  cass: { name: "Cass", colour: "#ff9b73" }, nicky: { name: "Nicky", colour: "#ffe07a" }, clive: { name: "Clive", colour: "#c7a6e8" }, keith: { name: "Keith", colour: "#d3c1a5" },
  tull: { name: "Ray Tull", colour: "#b0d0d8" }, rep1: { name: "Reporter", colour: "#cfd6de" }, rep2: { name: "Reporter", colour: "#cfd6de" }, ref: { name: "The ref", colour: "#f5f07a" },
  steward: { name: "Steward", colour: "#ffd23b" }, baz: { name: "Baz", colour: "#9ad0c2" },
};

export function staticProblems(book: StoryBook): string[] {
  const bad: string[] = [];
  const set = new Set<string>(["credits"]);
  const used = new Map<string, string>();
  const cond = (c: string | undefined, w: string) => { for (const k of (c ?? "").split(/\s+(?:and|or)\s+/)) { const m = /^!?([\w.-]+)/.exec(k.trim()); if (m && !m[1].startsWith("picked.")) used.set(m[1], w); else if (m) { const id = m[1].slice(7); const v = /=\s*([\w-]+)/.exec(k)?.[1]; const opts = Object.values(book.scenes).flatMap((s) => s.steps).filter((x) => x.t === "choice" && x.id === id).flatMap((x) => (x.t === "choice" ? x.options.map((o) => o.id) : [])); if (!opts.length) bad.push(`${w}: no choice called ${id}`); else if (v && !opts.includes(v)) bad.push(`${w}: ${id} has no answer ${v}`); } } };
  const seenChoice = new Map<string, string>();
  for (const m of Object.values(book.matches)) { for (const k of ["goals", "how", "at"]) set.add(`${m.id}.${k}`); for (const x of m.moments) { set.add(`${m.id}.${x.id}`); cond(x.when, `match ${m.id}/${x.id}`); if (!STORY_PEOPLE[x.as]) bad.push(`match ${m.id}/${x.id}: who is ${x.as}?`); } }
  const playedMatches = new Set<string>();
  for (const s of Object.values(book.scenes)) {
    cond(s.when, s.id);
    if (s.card.length > LIMIT.card) bad.push(`${s.id}: the card is ${s.card.length} letters (most ${LIMIT.card})`);
    const here = new Set(s.cast.map((c) => c.id));
    for (const c of Array.from(here)) if (!STORY_PEOPLE[c]) bad.push(`${s.id}: who is ${c}?`);
    s.steps.forEach((x, i) => {
      const w = `${s.id}#${i}`;
      if (x.t === "line") {
        if (!STORY_PEOPLE[x.who]) bad.push(`${w}: who is ${x.who}?`);
        else if (!here.has(x.who) && x.how !== "phone" && x.how !== "telly") bad.push(`${w}: ${x.who} talks but is not in the cast`);
        if (x.text.length > LIMIT.line) bad.push(`${w}: ${x.text.length} letters (most ${LIMIT.line}): ${x.text}`);
      }
      if (x.t === "narr" && x.text.length > LIMIT.narr) bad.push(`${w}: ${x.text.length} letters (most ${LIMIT.narr}): ${x.text}`);
      if ((x.t === "line" || x.t === "narr") && /[—–‘’“”…]/.test(x.text)) bad.push(`${w}: plain marks only: ${x.text}`);
      if (x.t === "dir" && ["move", "pose", "clip", "exit", "enter"].includes(x.verb) && !here.has(x.args[0])) bad.push(`${w}: [${x.verb} ${x.args.join(" ")}] but ${x.args[0]} is not in the cast`);
      if (x.t === "if") cond(x.cond, w);
      if (x.t === "set") x.effects.forEach((e) => set.add(e.key));
      if (x.t === "next" && !book.scenes[x.scene]) bad.push(`${w}: no scene called ${x.scene}`);
      if (x.t === "play") { if (!book.matches[x.match]) bad.push(`${w}: no match called ${x.match}`); playedMatches.add(x.match); }
      if (x.t === "choice") {
        if (seenChoice.has(x.id)) bad.push(`${w}: two choices called ${x.id} (${seenChoice.get(x.id)})`);
        seenChoice.set(x.id, w);
        if (x.options.length < 2 || x.options.length > 4 + (x.options.some((o) => o.when) ? 1 : 0)) bad.push(`${w}: ${x.options.length} answers`);
        if (x.options.filter((o) => !o.when).length < 2) bad.push(`${w}: fewer than two answers that are always there`);
        for (const o of x.options) { cond(o.when, w); o.effects.forEach((e) => set.add(e.key)); if (o.text.length > LIMIT.answer) bad.push(`${w}: the answer "${o.text}" is ${o.text.length} letters (most ${LIMIT.answer})`); }
      }
    });
  }
  for (const m of Object.keys(book.matches)) if (!playedMatches.has(m)) bad.push(`match ${m} is never played`);
  for (const [k, w] of Array.from(used.entries())) if (!set.has(k)) bad.push(`${w}: nothing ever sets "${k}"`);
  for (const [id, r] of Object.entries(book.recaps)) {
    const opts = Object.values(book.scenes).flatMap((s) => s.steps).find((x) => x.t === "choice" && x.id === id);
    if (!opts || opts.t !== "choice") { bad.push(`recap ${id}: no such choice`); continue; }
    for (const o of opts.options) if (!r.did[o.id]) bad.push(`recap ${id}: nothing written for "${o.id}"`);
    for (const k of Object.keys(r.did)) if (!opts.options.some((o) => o.id === k)) bad.push(`recap ${id}: no answer called ${k}`);
  }
  return bad;
}

export interface WalkReport { endings: Record<string, number>; scenes: Record<string, number>; options: Record<string, number>; words: number[]; minutes: number[]; problems: string[] }

/** Plays the whole story `n` times with a seeded dice and says what it saw. */
export function walk(book: StoryBook, n: number, seed = 1): WalkReport {
  const out: WalkReport = { endings: {}, scenes: {}, options: {}, words: [], minutes: [], problems: [] };
  let a = seed >>> 0;
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let k = 0; k < n; k++) {
    let st: StoryState = startStory(book);
    // Each play-through has a character: how often it tells the truth, how good it is at football.
    const honest = rnd(), good = rnd();
    let words = 0, secs = 0;
    for (let i = 0; i < 6000; i++) {
      const r = step(book, st);
      st = r.st;
      const b = r.beat;
      if (b.kind === "scene") out.scenes[b.scene.id] = (out.scenes[b.scene.id] ?? 0) + 1;
      else if (b.kind === "line" || b.kind === "narr") {
        if (/\{|undefined|""/.test(b.text)) out.problems.push(`${st.scene}: a gap in the words: ${b.text}`);
        const w = b.text.split(/\s+/).length; words += w; secs += 0.35 + 0.28 * w;
      } else if (b.kind === "dir") { if (b.verb === "wait") secs += Number(b.args[0]); }
      else if (b.kind === "choice") {
        if (b.options.length < 2) { out.problems.push(`${st.scene}: only ${b.options.length} answers at ${b.id}`); }
        const open = b.options.filter((o) => o.effects.some((e) => ["told", "tried", "named", "saidIt", "honestRef", "toldTelly", "halfEach"].includes(e.key)));
        const pick = open.length && rnd() < honest * 0.6 ? open[Math.floor(rnd() * open.length)] : b.options[Math.floor(rnd() * b.options.length)];
        const id = `${b.id}/${pick.id}`; out.options[id] = (out.options[id] ?? 0) + 1;
        const res = answer(book, st, pick.id); st = res.st; secs += 2.5;
      } else if (b.kind === "play") {
        if (!b.match.moments.length) out.problems.push(`${st.scene}: the match ${b.match.id} has nothing to play`);
        st = played(book, st, Object.fromEntries(b.match.moments.map((m) => [m.id, rnd() < 0.25 + 0.6 * good]))); secs += b.match.moments.length * 25;
      } else if (b.kind === "ending") { out.endings[b.id] = (out.endings[b.id] ?? 0) + 1; break; }
      else if (b.kind === "chapter-end") { const nx = nextChapter(book, st); if (!nx) { out.problems.push(`play ${k}: the story stops without an ending (${st.scene}, flags ${JSON.stringify(st.flags)})`); break; } st = nx; }
      if (i === 5999) out.problems.push(`play ${k}: never ends (${st.scene})`);
    }
    out.words.push(words); out.minutes.push(secs / 60);
  }
  for (const s of Object.values(book.scenes)) if (!out.scenes[s.id] && s.when !== "credits") out.problems.push(`nobody ever sees ${s.id}`);
  for (const s of Object.values(book.scenes)) for (const x of s.steps) if (x.t === "choice" && out.scenes[s.id]) for (const o of x.options) if (!out.options[`${x.id}/${o.id}`]) out.problems.push(`nobody ever picks ${x.id}/${o.id}`);
  return out;
}
