/**
 * THE STORY RULES (job W, 28 Nov 2026; Harry approved rules 2 to 5 from docs/plans/STORY_SYSTEMS_RESEARCH.md
 * and STORY_SPINE_MECHANICS.md). Pure: reads the book, writes nothing. The report is
 * `npx tsx scripts/life/story-rules-check.mts`; tests/star/lifeArcs.mts fails rules 3 and 5.
 *
 *  2. REMIND, DON'T BRANCH: a later beat quotes back what you said. A story "calls back" when a line in
 *     a later beat (or its opening switch) reads an answer from an earlier beat: a value a reply set
 *     (`arc.x`), `told(tag)`, or another story's `told(arc-x:tag)` / `{told:arc-x}`. Counted, not failed.
 *  3. NOBODY GETS HURT BY A BLIND CHOICE: an outcome that injures, ends a career, costs a limb, a scandal
 *     or a loss carries `harm: { kind, clue }`. The clue is an earlier beat, this beat (said before you
 *     choose), or a feeder story; every way to it passes a choice that had a safe way out. Failed.
 *  4. BOND BEFORE STAKES: the person who carries a big moment (a harm outcome, or a story-ending cut scene
 *     with a strength-3 memory) has been met twice before: two earlier beats of the story, a role you
 *     always see (family, your old school pal, your agent, the gaffer, the club's people and its legend), the team-mate you are closest to (bond-desc), a feeder story with the same role, or a start
 *     that asks for it (`<slot>.met>=2`, `<slot>.memories>=2`, `<slot>.known>=1`). A warning list.
 *  5. A BAD OUTCOME OPENS A DOOR: an ending reached by harm, a turn-down, or a clear loss (bars down 4+
 *     in all, or the owner's bond down / grudge up) leads somewhere later: a memory some story reads, a
 *     scrapbook line some story reads, an echo (the person comes back), an item, a later beat, a
 *     promise, or a story that waits on it. Failed.
 */
import type { ArcBeat, ArcOutcome, LifeArc, TalkNode } from "./types";
import { bookTagsIn, endedIn, parseCond, spineTagsIn, tagsIn, toldIn } from "./cond";
import { spineProblems } from "./spine";
import { SNUB_TAG, SNUB_TWICE_TAG } from "./snubs";

export interface RuleHit { arc: string; where: string; what: string }

// ── Reading the book ──

/** Every `{if X}` condition inside a line. */
export const ifsIn = (line: string): string[] => Array.from(line.matchAll(/\{if ([^}]+)\}/g), (m) => m[1].trim());
/** Every `{arc.x}` value printed in a line. */
const arcVarsPrinted = (line: string): string[] => Array.from(line.matchAll(/\{arc\.([a-z]+)\}/g), (m) => m[1]);
const toldPrinted = (line: string): string[] => Array.from(line.matchAll(/\{told:(arc-[a-z0-9-]+)\}/g), (m) => m[1]);
/** arc.x words a condition reads. */
const arcVarsIn = (cond: string): string[] => Array.from(cond.matchAll(/\barc\.([a-z]+)\b/g), (m) => m[1]).filter((v) => v !== "clock");

function outsOf(b: ArcBeat): [string, ArcOutcome[]][] {
  const e = b.event;
  return [...Object.entries(e.talk?.ends ?? {}), ...e.choices.map((c) => [c.id, c.outcomes] as [string, ArcOutcome[]])];
}

/** The lines a beat shows (setup, says, reply labels, outcome texts, a gate's else). */
function linesOf(b: ArcBeat): string[] {
  const e = b.event;
  const out = [...e.setup, b.title];
  for (const n of Object.values(e.talk?.nodes ?? {})) { out.push(...(n.say ?? [])); for (const r of n.replies ?? []) out.push(r.label); }
  for (const ch of e.choices) out.push(ch.label);
  for (const [, os] of outsOf(b)) for (const o of os) out.push(o.text);
  return out.filter(Boolean);
}

/** Conditions that pick how a beat opens (talk start, beat requires, outcome ifs, result rows). */
function switchesOf(b: ArcBeat): string[] {
  const e = b.event;
  const out: string[] = [];
  const st = e.talk?.start;
  if (st && typeof st !== "string") out.push(st.if);
  out.push(...(b.requires ?? []));
  for (const n of Object.values(e.talk?.nodes ?? {})) { for (const r of n.replies ?? []) out.push(...(r.requires ?? [])); for (const [c] of n.result ?? []) if (c) out.push(c); }
  for (const [, os] of outsOf(b)) for (const o of os) if (o.if) out.push(o.if);
  return out.filter(Boolean);
}

/** The arc values an ANSWER sets in this beat: a reply's `var`, or the ending a reply led to (`arc.set`). */
function answerVars(b: ArcBeat): Set<string> {
  const out = new Set<string>();
  for (const n of Object.values(b.event.talk?.nodes ?? {})) for (const r of n.replies ?? []) for (const k of Object.keys(r.var ?? {})) out.add(k);
  for (const [, os] of outsOf(b)) for (const o of os) for (const k of Object.keys(o.arc?.set ?? {})) if (!/^activity\./.test(String(o.arc!.set![k]))) out.add(k);
  return out;
}
function toldTags(b: ArcBeat): Set<string> {
  const out = new Set<string>();
  for (const n of Object.values(b.event.talk?.nodes ?? {})) for (const r of n.replies ?? []) if (r.told) out.add(r.told);
  for (const ch of b.event.choices) if (ch.told) out.add(ch.told);
  return out;
}

// ── Rule 2: callbacks ──

export interface CallbackRow { arc: string; within: number; across: number; switches: number; eligible: boolean }

/** Does this story call back to an earlier answer? Counts per kind. */
export function callbacksOf(arc: LifeArc): CallbackRow {
  let within = 0, across = 0, switches = 0;
  const setBefore = new Set<string>(), toldBefore = new Set<string>();
  arc.beats.forEach((b, i) => {
    if (i > 0) {
      for (const line of linesOf(b)) {
        const conds = ifsIn(line);
        const vars = [...conds.flatMap(arcVarsIn), ...arcVarsPrinted(line)];
        const tolds = conds.flatMap(toldIn);
        if (vars.some((v) => setBefore.has(v)) || tolds.some(([a, t]) => !a && toldBefore.has(t))) within++;
        if (tolds.some(([a]) => a && a !== arc.id) || toldPrinted(line).some((a) => a !== arc.id)) across++;
      }
      for (const sw of switchesOf(b)) if (arcVarsIn(sw).some((v) => setBefore.has(v)) || toldIn(sw).some(([a, t]) => (!a && toldBefore.has(t)) || (a && a !== arc.id))) switches++;
    } else for (const line of linesOf(b)) if (ifsIn(line).flatMap(toldIn).some(([a]) => a && a !== arc.id) || toldPrinted(line).length) across++;
    for (const v of Array.from(answerVars(b))) setBefore.add(v);
    for (const t of Array.from(toldTags(b))) toldBefore.add(t);
  });
  return { arc: arc.id, within, across, switches, eligible: hasRepeatPerson(arc) };
}

/** A person who speaks in an earlier beat with a real choice and again in a later beat. */
export function hasRepeatPerson(arc: LifeArc): boolean {
  const seen = new Set<string>();
  for (const b of arc.beats) {
    const who = slotsSpeaking(b);
    if (Array.from(who).some((s) => seen.has(s))) return true;
    if (choiceCount(b) >= 2) for (const s of Array.from(who)) seen.add(s);
  }
  return false;
}
function slotsSpeaking(b: ArcBeat): Set<string> {
  const out = new Set<string>();
  if (b.event.speaker) out.add(b.event.speaker);
  for (const n of Object.values(b.event.talk?.nodes ?? {})) if (n.who && n.who !== "you") out.add(n.who);
  if (!out.size && b.event.cast[0]) out.add(b.event.cast[0].slot);
  return out;
}
function choiceCount(b: ArcBeat): number {
  return Math.max(b.event.choices.length, ...Object.values(b.event.talk?.nodes ?? {}).map((n) => (n.replies ?? []).length), 0);
}

// ── Rule 3: harm ──

/** Words in an outcome that mean someone is hurt (or a career ends, a limb is lost, a scandal, a loss). */
export const HARM_WORDS = /\b(injured|injury (?:ends|ruled|keeps)|broke (?:his|her|your) (?:leg|ankle|arm)|broken (?:leg|ankle|arm)|ruptur\w*|cruciate|ligaments?|amputat\w*|lost (?:his|her|a) leg|wheelchair|career (?:is )?over|never play(?:s|ed)? again|retire[sd]? (?:early|for good)|died|dies|passed away|car crash|crashed|in hospital|arrested|charged with|scandal|banned|(?:two|three|four|five|six)-match ban|(?:year|season)'?s? ban|over on (?:your|his|her) ankle)\b/i;

/** Is this outcome one that hurts? (marked `harm`, a scandal, your car taken, or the words.) */
export function harmOf(o: ArcOutcome): string | null {
  if (o.harm) return o.harm.kind;
  if (o.effects?.scandal) return "scandal";
  if (o.effects?.take) return "loss";
  const m = HARM_WORDS.exec(o.text ?? "");
  return m ? `words: "${m[0]}"` : null;
}

const harmful = (os: ArcOutcome[] | undefined) => (os ?? []).some((o) => !!harmOf(o));

/** Every way into a talk end: [node, reply] pairs and activity rows ([node, null]). */
function entriesOf(nodes: Record<string, TalkNode>, endId: string): { node: string; reply: string | null }[] {
  const out: { node: string; reply: string | null }[] = [];
  for (const [id, n] of Object.entries(nodes)) {
    for (const r of n.replies ?? []) if (r.end === endId) out.push({ node: id, reply: r.id });
    for (const [, to] of n.result ?? []) if (to === endId) out.push({ node: id, reply: null });
  }
  return out;
}

/** From this node, can you still keep clear of every harmful end? */
function canAvoid(nodes: Record<string, TalkNode>, ends: Record<string, ArcOutcome[]>, id: string, seen = new Set<string>()): boolean {
  if (seen.has(id)) return false;
  seen.add(id);
  const n = nodes[id];
  if (!n) return false;
  for (const r of n.replies ?? []) {
    if (r.end && !harmful(ends[r.end])) return true;
    if (r.goto && canAvoid(nodes, ends, r.goto, new Set(seen))) return true;
  }
  // An activity's result is not a choice: every row must stay clear for it to count.
  if (n.activity) return (n.result ?? []).every(([, to]) => (nodes[to] ? canAvoid(nodes, ends, to, new Set(seen)) : !harmful(ends[to])));
  return false;
}

/** Was this harmful end reached only through choices that had a safe way out? */
function decided(nodes: Record<string, TalkNode>, ends: Record<string, ArcOutcome[]>, endId: string, starts: string[], seen = new Set<string>()): boolean {
  if (endId.startsWith("@")) return true; // a turn-down, a let-it-ring, a walk-past: you chose not to
  const into = entriesOf(nodes, endId);
  if (!into.length) return false;
  return into.every(({ node, reply }) => {
    if (reply !== null) {
      // The reply itself is the choice: another reply here keeps you clear.
      const n = nodes[node];
      return (n.replies ?? []).some((r) => r.id !== reply && ((r.end && !harmful(ends[r.end])) || (r.goto && canAvoid(nodes, ends, r.goto))));
    }
    // An activity row: the choice was going into the game. Find who led to this node.
    if (seen.has(node)) return false;
    seen.add(node);
    const parents: { node: string; reply: string }[] = [];
    for (const [pid, pn] of Object.entries(nodes)) for (const r of pn.replies ?? []) if (r.goto === node) parents.push({ node: pid, reply: r.id });
    if (!parents.length) return false;
    return parents.every((p) => (nodes[p.node].replies ?? []).some((r) => r.id !== p.reply && ((r.end && !harmful(ends[r.end])) || (r.goto && r.goto !== node && canAvoid(nodes, ends, r.goto)))));
  });
}

export function harmProblems(arc: LifeArc): RuleHit[] {
  const out: RuleHit[] = [];
  const beatIdx = new Map(arc.beats.map((b, i) => [b.id, i]));
  const feeders = new Set((arc.start?.when ?? []).flatMap((w) => endedIn(w).map(([a]) => a)));
  arc.beats.forEach((b, bi) => {
    const e = b.event;
    for (const [endId, os] of outsOf(b)) os.forEach((o, oi) => {
      const kind = harmOf(o);
      if (!kind) return;
      const where = `${b.id}/${endId}${os.length > 1 ? `#${oi + 1}` : ""}`;
      if (!o.harm) { out.push({ arc: arc.id, where, what: `hurts (${kind}) but has no "harm": { kind, clue }` }); return; }
      const clue = o.harm.clue;
      const ci = beatIdx.get(clue);
      const sameBeatOk = clue === b.id && !!e.talk && Object.values(e.talk.nodes).some((n) => (n.say ?? []).length > 0);
      if (!(ci !== undefined && ci < bi) && !sameBeatOk && !(clue.startsWith("arc-") && feeders.has(clue))) out.push({ arc: arc.id, where, what: `its clue "${clue}" is not an earlier beat, this beat's talk, or a story it waits on` });
      // A decision: a card with another choice that stays clear, or a talk end reached only by choices with a way out.
      const isCard = e.choices.some((c) => c.id === endId);
      const ok = isCard ? e.choices.some((c) => c.id !== endId && !harmful(c.outcomes)) : !!e.talk && decided(e.talk.nodes, e.talk.ends, endId, []);
      if (!ok) out.push({ arc: arc.id, where, what: "hurts, but not because of a choice you made: no other answer at that point keeps you clear" });
    });
  });
  // A gate's else, a promise's broken, a shape ending: never a blind hurt either.
  const g = arc.shape?.gate?.else;
  if (g && harmOf(g)) out.push({ arc: arc.id, where: "shape.gate.else", what: "the quiet ending of an unearned beat may not hurt anyone" });
  return out;
}

// ── Rule 4: bond before stakes ──

/** Roles you always see: family, the gaffer, the club's people. */
export const ALWAYS_SEEN = new Set(["mum", "dad", "brother", "sister", "partner", "pal", "agent", "manager", "legend", "kitman", "groundsman", "physio", "canteen", "coach", "chairman"]);

export interface StakeRow { arc: string; beat: string; slot: string; role: string; before: number; why: string; harm: boolean }

/** The big moments and who carries them, with how often you had met that person first. */
export function stakesOf(arc: LifeArc, book: LifeArc[]): StakeRow[] {
  const out: StakeRow[] = [];
  const roleOfSlot = (slot: string) => arc.cast.find((s) => s.slot === slot)?.pick ?? arc.beats.flatMap((b) => b.event.cast).find((s) => s.slot === slot)?.pick ?? "";
  const startConds = [...(arc.start?.when ?? []), ...(arc.beats[0]?.requires ?? []), ...(arc.beats[0]?.event.trigger.requires ?? [])];
  const feederRoles = new Set<string>();
  for (const w of arc.start?.when ?? []) for (const [fid] of endedIn(w)) { const f = book.find((x) => x.id === fid); for (const s of f?.cast ?? []) feederRoles.add(s.pick); }
  arc.beats.forEach((b, bi) => {
    const carriers = new Map<string, boolean>();
    for (const [, os] of outsOf(b)) for (const o of os) {
      if (harmOf(o)) for (const s of [...(o.npc ?? []).map((x) => x.slot), ...(o.remember ?? []).map((x) => x.slot), ...Array.from(slotsSpeaking(b))]) carriers.set(s, true);
      const peak = !!o.arc?.end && !!(o.cutscene || b.cutscene) && (o.remember ?? []).some((r) => r.strength === 3);
      if (peak) for (const r of o.remember ?? []) if (r.strength === 3 && !carriers.has(r.slot)) carriers.set(r.slot, false);
    }
    for (const [slot, harm] of Array.from(carriers)) {
      if (slot === "you" || slot === "squad") continue;
      const role = roleOfSlot(slot);
      if (!role || role === "stranger") continue;
      const before = arc.beats.slice(0, bi).filter((x) => slotsSpeaking(x).has(slot) || linesOf(x).some((l) => l.includes(`{${slot}.`))).length;
      const slotWhere = [...arc.cast, ...arc.beats.flatMap((x) => x.event.cast)].find((s) => s.slot === slot)?.where ?? [];
      const knows = (cnd: string, pre: string) => new RegExp(`(^|[^a-z.])${pre}(met>=[2-9]|memories>=[2-9]|known>=[1-9]|bond>=[4-9][0-9])`).test(cnd.replace(/\s/g, "")) || cnd.includes(`mem(${slot},`);
      const asked = startConds.some((cnd) => knows(cnd, `${slot}\\.`)) || slotWhere.some((w) => knows(w, "") || /^mem\(/.test(w));
      let why = "";
      if (ALWAYS_SEEN.has(role)) why = "a role you always see";
      else if (role === "companion") why = "whoever is closest to you (a companion, picked by bond)";
      else if (role === "squad" && [...arc.cast, ...arc.beats.flatMap((x) => x.event.cast)].some((x) => x.slot === slot && x.order === "bond-desc")) why = "the team-mate you are closest to";
      else if (before >= 2) why = `${before} earlier beats`;
      else if (asked) why = "the start asks that you know them";
      else if (feederRoles.has(role)) why = "met in the story it follows";
      out.push({ arc: arc.id, beat: b.id, slot, role, before, why, harm });
    }
  });
  return out;
}

// ── Rule 5: a bad ending opens a door ──

export interface BookReads { mem: Set<string>; book: Set<string>; ended: Map<string, Set<string>> }

/** What the whole book reads: memory tags, scrapbook tags, and which endings other stories wait on. */
export function bookReads(book: LifeArc[]): BookReads {
  const mem = new Set<string>([SNUB_TAG, SNUB_TWICE_TAG]), bk = new Set<string>(), ended = new Map<string, Set<string>>();
  const read = (c: string) => {
    for (const t of tagsIn(c)) mem.add(t);
    for (const t of bookTagsIn(c)) bk.add(t);
    for (const [a, es] of endedIn(c)) { const s = ended.get(a) ?? new Set<string>(); if (!es.length) s.add("*"); for (const x of es) s.add(x); ended.set(a, s); }
  };
  for (const a of book) {
    for (const w of a.start?.when ?? []) read(w);
    for (const g of a.shape?.gate?.needs ?? []) read(g);
    for (const s of [...a.cast, ...a.beats.flatMap((b) => b.event.cast)]) for (const t of s.tags ?? []) mem.add(t);
    for (const b of a.beats) {
      for (const l of linesOf(b)) for (const c of ifsIn(l)) read(c);
      for (const c of switchesOf(b)) read(c);
      for (const c of b.event.trigger.requires ?? []) read(c);
      for (const cb of b.event.callbacks ?? []) mem.add(cb.ifMemory.split(":")[1] ?? "");
    }
  }
  return { mem, book: bk, ended };
}

/** Is this ending a sad or bad one? Why, or null. */
export function badWhy(arc: LifeArc, endId: string): string | null {
  for (const b of arc.beats) for (const [eid, os] of outsOf(b)) for (const o of os) {
    if (o.arc?.end !== endId) continue;
    if (harmOf(o)) return "someone is hurt";
    if (o.snub || eid.startsWith("@")) return "a turn-down";
    const e = o.effects ?? {};
    const bars = (e.boss ?? 0) + (e.team ?? 0) + (e.fans ?? 0) + (e.fame ?? 0) + (e.reputation ?? 0);
    const own = (o.npc ?? []).find((n) => n.slot === arc.owner);
    if (bars <= -4) return `bars ${bars}`;
    if (own && ((own.bond ?? 0) <= -5 || (own.grudge ?? 0) >= 10)) return "the owner turns on you";
  }
  return null;
}

/** Does this ending lead somewhere later? What, or null. */
export function doorOf(arc: LifeArc, endId: string, reads: BookReads): string | null {
  const waits = reads.ended.get(arc.id);
  if (waits && (waits.has("*") || waits.has(endId))) return "a story waits on it";
  for (const b of arc.beats) for (const [, os] of outsOf(b)) for (const o of os) {
    if (o.arc?.end !== endId) continue;
    if ((o.remember ?? []).some((r) => reads.mem.has(r.tag))) return "a memory a story reads";
    const bw = typeof o.book === "string" ? { tag: o.book } : o.book;
    if (bw && "echo" in bw && bw.echo) return "the person comes back (an echo)";
    if (bw && reads.book.has(bw.tag)) return "a scrapbook line a story reads";
    if (o.give || o.unlock || o.useKey) return "an item";
    if (o.arc?.next) return "a later beat";
    if (o.promise) return "a promise";
    if (o.snub) return "a turn-down the next story feels (snubs.ts)";
    if (o.spine) return "the spine";
  }
  return null;
}

export function doorProblems(arc: LifeArc, reads: BookReads): RuleHit[] {
  const out: RuleHit[] = [];
  for (const e of arc.ends) {
    const why = badWhy(arc, e.id);
    if (!why) continue;
    if (!doorOf(arc, e.id, reads)) out.push({ arc: arc.id, where: e.id, what: `a bad ending (${why}) that leads nowhere later: add a memory a story reads, an echo, an item, a later beat or a story that follows it` });
  }
  return out;
}

/** The whole report, for the script and the test. */
export function storyRules(book: LifeArc[]) {
  const reads = bookReads(book);
  const calls = book.map(callbacksOf);
  const harm = book.flatMap(harmProblems);
  const stakes = book.flatMap((a) => stakesOf(a, book));
  const weak = stakes.filter((s) => !s.why);
  const bad = book.flatMap((a) => a.ends.filter((e) => badWhy(a, e.id)).map((e) => ({ arc: a.id, end: e.id })));
  const doors = book.flatMap((a) => doorProblems(a, reads));
  return { calls, harm, stakes, weak, bad, doors, reads };
}

/** The `told` tags every condition in the book reads, for the checker: [reading story, story read, tag]. */
export function toldReads(book: LifeArc[]): [string, string, string][] {
  const out: [string, string, string][] = [];
  for (const a of book) for (const b of a.beats) {
    for (const l of linesOf(b)) { for (const c of ifsIn(l)) for (const [x, t] of toldIn(c)) out.push([a.id, x || a.id, t]); for (const x of toldPrinted(l)) out.push([a.id, x, ""]); }
    for (const c of switchesOf(b)) for (const [x, t] of toldIn(c)) out.push([a.id, x || a.id, t]);
  }
  for (const a of book) for (const w of a.start?.when ?? []) for (const [x, t] of toldIn(w)) out.push([a.id, x || a.id, t]);
  return out;
}

export const parses = (c: string) => typeof parseCond(c) !== "string";

// ── For the checker (validateArcs.ts validateArcBook): what fails the book ──

const HARM_KINDS = ["injury", "career", "limb", "scandal", "loss"];

/** Rules 2, 3, 5 and 7 as checker problems: a told(...) nothing writes, a bad told tag, a harm with an
 *  unknown kind, rule 3 and rule 5 problems, a spine story's own fields, a spine tag nothing writes. */
export function storyRuleProblems(arcs: LifeArc[]): { id: string; problem: string }[] {
  const out: { id: string; problem: string }[] = [];
  const told = new Map(arcs.map((a) => [a.id, new Set<string>()]));
  for (const a of arcs) for (const b of a.beats) for (const t of Array.from(toldTags(b))) {
    if (!/^[a-z0-9-]{1,24}$/.test(t)) out.push({ id: `${a.id}/${b.id}`, problem: `told "${t}": a short word (a-z, 0-9, dashes, 24 at most)` });
    told.get(a.id)!.add(t);
  }
  for (const [reader, arcId, tag] of toldReads(arcs)) {
    const set = told.get(arcId);
    if (!set) out.push({ id: reader, problem: `reads what you told "${arcId}", which is not in the book` });
    else if (tag && !set.has(tag)) out.push({ id: reader, problem: `reads told(${arcId === reader ? "" : `${arcId}:`}${tag}), which no reply in ${arcId} tells` });
    else if (!tag && !set.size) out.push({ id: reader, problem: `quotes {told:${arcId}}, but no reply there has "told"` });
  }
  const spineWritten = new Set<string>();
  for (const a of arcs) for (const b of a.beats) for (const [, os] of outsOf(b)) for (const o of os) {
    if (o.harm && !HARM_KINDS.includes(o.harm.kind)) out.push({ id: `${a.id}/${b.id}`, problem: `harm kind "${o.harm.kind}" is not one of ${HARM_KINDS.join(", ")}` });
    if (o.spine) { spineWritten.add(o.spine); if (!/^[a-z][a-z0-9-]{0,15}$/.test(o.spine)) out.push({ id: `${a.id}/${b.id}`, problem: `spine tag "${o.spine}" must be a short word` }); }
  }
  for (const a of arcs) for (const c of [...(a.start?.when ?? []), ...a.beats.flatMap((b) => [...switchesOf(b), ...linesOf(b).flatMap(ifsIn)])]) for (const t of spineTagsIn(c)) if (!spineWritten.has(t)) out.push({ id: a.id, problem: `reads spine('${t}'), which no outcome writes` });
  for (const a of arcs) for (const p of spineProblems(a)) out.push({ id: a.id, problem: p });
  const reads = bookReads(arcs);
  for (const h of [...arcs.flatMap(harmProblems), ...arcs.flatMap((a) => doorProblems(a, reads))]) out.push({ id: `${h.arc}/${h.where}`, problem: h.what });
  return out;
}
