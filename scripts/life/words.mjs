#!/usr/bin/env node
/**
 * THE WORDS OF THE STORIES, OUT AND BACK IN (Harry, 25 Dec 2026: "apply those rewrites across every piece of dialogue
 * in the whole game"). A writer edits words, never the story file's wiring.
 *
 *   node scripts/life/words.mjs show <id> [<id>…]        the story as a script, each line with its key
 *   node scripts/life/words.mjs apply <words.json>       { "<id>": { "<key>": "new words", … }, … } back into the files
 *   node scripts/life/words.mjs check [<id>…]            the talking rules as numbers (docs/life/HOW_PEOPLE_TALK.md)
 *   node scripts/life/words.mjs cut <id> <beatId>        take a scene out; whatever followed it follows its parent
 *
 * apply refuses: a key that is not in the story, a new or missing {placeholder}, a changed {if …} condition, a reply
 * that is too long for the clock, a dash or a curly quote. Nothing is written unless the whole story passes.
 */
import fs from "node:fs";
import path from "node:path";
const DIR = path.join(path.dirname(new URL(import.meta.url).pathname), "../../lib/star/life/book/arcs");
const MAX_LINE = 320, MAX_REPLY = 60;
const file = (id) => path.join(DIR, `${id.replace(/^arc-/, "")}.json`);
const read = (id) => { const f = file(id); if (!fs.existsSync(f)) { console.error(`no story file ${f}`); process.exit(1); } const raw = fs.readFileSync(f, "utf8"); return { f, raw, d: JSON.parse(raw) }; };
const indentOf = (raw) => { const m = raw.match(/^\{\n( +)/); return m ? m[1].length : 0; };
const write = (f, raw, d) => fs.writeFileSync(f, JSON.stringify(d, null, indentOf(raw) || undefined) + (raw.endsWith("\n") ? "\n" : ""));

/** Every line a player reads, as [key, holder, field, kind, who]. */
export function lines(d) {
  const out = [];
  const add = (key, o, f, kind, who) => { if (typeof o?.[f] === "string") out.push({ key, o, f, kind, who }); };
  for (const b of d.beats) {
    const e = b.event, B = b.id;
    add(`${B}.title`, b, "title", "title");
    add(`${B}.hint`, b, "hint", "hint");
    (e.setup ?? []).forEach((_, i) => add(`${B}.setup.${i}`, e.setup, i, "setup"));
    for (const [k, n] of Object.entries(e.talk?.nodes ?? {})) {
      (n.say ?? []).forEach((_, i) => add(`${B}.${k}.say.${i}`, n.say, i, "say", n.who));
      if (n.activity) { add(`${B}.${k}.activity.name`, n.activity, "name", "game"); add(`${B}.${k}.activity.intro`, n.activity, "intro", "game"); }
      for (const r of n.replies ?? []) add(`${B}.${k}.reply.${r.id}`, r, "label", "reply");
    }
    for (const [k, outs] of Object.entries(e.talk?.ends ?? {})) outs.forEach((o, i) => add(`${B}.end.${k}.${i}`, o, "text", "end"));
    for (const c of e.choices ?? []) {
      add(`${B}.choice.${c.id}`, c, "label", "reply");
      (c.outcomes ?? []).forEach((o, i) => add(`${B}.choice.${c.id}.out.${i}`, o, "text", "end"));
    }
  }
  for (const x of d.ends ?? []) { add(`final.${x.id}.title`, x, "title", "title"); add(`final.${x.id}.text`, x, "text", "final"); }
  return out;
}
const marks = (s) => (s.match(/\{[^}]*\}/g) ?? []).filter((m) => m !== "{/if}").map((m) => m.trim()).sort();
/** A name may come or go; a condition, a number from the game or a memory may not. */
const NAME = /^\{[a-z_]+\.(name|short|he|him|his|He|His|Him|first|last|nick)\}$/;
const hard = (s) => marks(s).filter((m) => !NAME.test(m));

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "show") {
  for (const id of args) {
    const { d } = read(id);
    console.log(`\n===== ${d.id} · ${d.title}\n${d.summary}\ncast: ${(d.cast ?? []).map((c) => c.slot).join(", ")}`);
    const L = new Map(lines(d).map((l) => [l.key, l]));
    for (const b of d.beats) {
      const e = b.event, a = b.after;
      console.log(`\n--- ${b.id} · ${b.title} · ${e.place} · ${b.cutscene ? `film ${b.cutscene} · ` : ""}${a ? `after ${JSON.stringify(a)}` : "opens the story"}${b.requires ? ` · needs ${JSON.stringify(b.requires)}` : ""}${e.trigger?.requires ? ` · trigger ${JSON.stringify(e.trigger.requires)}` : ""}`);
      for (const [k, l] of L) if (l.o === b || k.startsWith(`${b.id}.`)) {
        if (l.kind === "title") continue;
        let to = "";
        if (l.kind === "reply" && l.o.tone !== undefined) to = `  [${l.o.tone}${l.o.requires ? ` needs ${JSON.stringify(l.o.requires)}` : ""}] -> ${l.o.goto ?? (l.o.end ? `end ${l.o.end}` : "")}${l.o.told ? ` (tells: ${l.o.told})` : ""}`;
        if (l.kind === "end") to = `  ${l.o.if ? `IF ${l.o.if} ` : ""}${l.o.chance != null ? `chance ${l.o.chance} ` : ""}${l.o.arc ? `sets ${JSON.stringify(l.o.arc)}` : ""}`;
        console.log(`  ${k.slice(b.id.length + 1)}${l.who ? ` (${l.who})` : ""}: ${l.o[l.f]}${to}`);
      }
      for (const [k, n] of Object.entries(e.talk?.nodes ?? {})) if (n.result) console.log(`  ${k}.result: ${JSON.stringify(n.result)}`);
    }
    for (const x of d.ends ?? []) console.log(`\n  final.${x.id}.title: ${x.title}\n  final.${x.id}.text: ${x.text}`);
  }
} else if (cmd === "apply") {
  const words = JSON.parse(fs.readFileSync(args[0], "utf8"));
  let bad = 0, done = 0;
  for (const [id, map] of Object.entries(words)) {
    const { f, raw, d } = read(id);
    const L = new Map(lines(d).map((l) => [l.key, l]));
    const errs = [];
    for (const [k, v] of Object.entries(map)) {
      const l = L.get(k);
      if (!l) { errs.push(`${k}: no such line`); continue; }
      const old = l.o[l.f];
      const a = hard(old), b = hard(v);
      if (a.join("|") !== b.join("|")) errs.push(`${k}: conditions or game facts changed\n      was ${a.join(" ") || "none"}\n      now ${b.join(" ") || "none"}`);
      if ((v.match(/\{if /g) ?? []).length !== (v.match(/\{\/if\}/g) ?? []).length) errs.push(`${k}: an {if} is not closed`);
      if (/[—–]/.test(v)) errs.push(`${k}: a long dash`);
      if (/[“”‘’]/.test(v)) errs.push(`${k}: a curly quote`);
      if (l.kind === "reply" && v.length > MAX_REPLY) errs.push(`${k}: ${v.length} letters, the most is ${MAX_REPLY}`);
      if (v.replace(/\{[^}]*\}/g, "").length > MAX_LINE) errs.push(`${k}: too long (${v.length})`);
      if (!v.trim()) errs.push(`${k}: empty`);
    }
    if (errs.length) { bad++; console.log(`NOT CHANGED ${id}:\n    ${errs.join("\n    ")}`); continue; }
    let n = 0;
    for (const [k, v] of Object.entries(map)) { const l = L.get(k); if (l.o[l.f] !== v) { l.o[l.f] = v; n++; if (l.kind === "title" && k.split(".").length === 2 && !k.startsWith("final")) { const b = d.beats.find((x) => `${x.id}.title` === k); if (b?.event?.title) b.event.title = v; } } }
    write(f, raw, d); done += n; console.log(`${id}: ${n} lines`);
  }
  console.log(`${done} lines changed${bad ? `, ${bad} stories refused` : ""}`); process.exit(bad ? 1 : 0);
} else if (cmd === "cut") {
  const [id, beat] = args, { f, raw, d } = read(id);
  const b = d.beats.find((x) => x.id === beat); if (!b) { console.error("no such scene"); process.exit(1); }
  const kids = d.beats.filter((x) => x.after?.beat === beat);
  if (!b.after && kids.length) { console.error("this scene opens the story: cut it by hand"); process.exit(1); }
  for (const k of kids) k.after = { ...k.after, beat: b.after.beat };
  d.beats = d.beats.filter((x) => x !== b); write(f, raw, d);
  console.log(`cut ${beat}${kids.length ? `; now after ${b.after.beat}: ${kids.map((k) => k.id).join(", ")}` : ""}`);
} else if (cmd === "check") {
  const ids = args.length ? args : fs.readdirSync(DIR).filter((x) => x.endsWith(".json")).map((x) => x.replace(/\.json$/, ""));
  const CASUAL = /\b(yeah|yep|nah|mate|look|come on|go on|listen|right|alright|all right|oi|er|erm|eh|hang on|what\?|course|dunno|gonna|cheers|ta|sorry|you what|innit|reckon|oh|well|anyway|d'you|y'know|'ave|summat|owt|nowt)\b/gi;
  const PAT = [
    [/\b(?:it'?s|it was|this is|that's|that was) not (?:just |about |only )?[^.?!]{2,40}[,.;] (?:it'?s|it was|that's|this is)\b/gi, "not X, it's Y"],
    [/\bbecause (?:you|he|she|they|I)(?:'re| are|'s| is) the (?:one|only)\b/gi, "explains himself"],
    [/\b(?:somehow|something shifts|a beat|the weight of|unspoken|for the first time in)\b/gi, "stock phrase"],
    [/\b(?:which means|which is (?:the|how|what)|the way (?:he|she|you|they) (?:did|always|used))\b/gi, "tidy aside"],
  ];
  let T = { spoken: 0, casual: 0, long: 0, replies: 0, replyWords: 0, q: 0 }; const rows = [];
  for (const id of ids) {
    const { d } = read(id); let words = 0, cas = 0, longS = 0; const hits = [];
    for (const l of lines(d)) {
      const s = l.o[l.f].replace(/\{[^}]*\}/g, "x");
      for (const q of s.match(/"[^"]+"/g) ?? []) { const w = q.split(/\s+/).length; words += w; cas += (q.match(CASUAL) ?? []).length; for (const sent of q.split(/[.?!…]+/)) if (sent.trim().split(/\s+/).length > 14) longS++; }
      if (l.kind === "reply") { T.replies++; T.replyWords += s.split(/\s+/).length; }
      for (const [re, name] of PAT) for (const m of s.match(re) ?? []) hits.push(`${l.key}: ${name}: "${m}"`);
    }
    T.spoken += words; T.casual += cas; T.long += longS; rows.push([id, words, words ? Math.round((1000 * cas) / words) : 0, longS, hits]);
  }
  if (args.length) for (const [id, w, c, l, h] of rows) { console.log(`${id}: ${w} spoken words · ${c} everyday words per 1,000 (aim 30 to 60) · ${l} spoken sentences over 14 words (aim 0 to 3)`); for (const x of h) console.log(`    ${x}`); }
  console.log(`ALL ${rows.length}: ${T.spoken} spoken words · ${Math.round((1000 * T.casual) / T.spoken)} everyday words per 1,000 · ${T.long} long spoken sentences · answers average ${(T.replyWords / T.replies).toFixed(1)} words · ${rows.reduce((n, r) => n + r[4].length, 0)} stock patterns`);
} else { console.log("show <id> · apply <words.json> · check [<id>] · cut <id> <beatId>"); }
