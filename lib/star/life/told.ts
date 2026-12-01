/**
 * WHAT YOU TOLD THEM (job W, rule 2 "remind, don't branch", Harry 28 Nov 2026). Later scenes quote back
 * what you actually said ("You told me you'd be there"), in the same story or in another one seasons on.
 *
 *  - A reply (or a card choice) carries `"told": "<tag>"` (a short word: `be-there`, `blamed-ref`).
 *    Picking it writes the tag for that story into `life.tl`: "code:tag" (story code, arcPack.ts)
 *    joined by spaces, 40 at most (the oldest goes first; about 0.5 KB at worst). Never wiped when the
 *    story is packed, so another story can read it years later.
 *  - Any condition reads it: `told(be-there)` (this story) or `told(arc-the-van:be-there)` (another).
 *    `{if told(be-there)}You told me you'd be there.{/if}` inside a line.
 *  - `{told:arc-the-van}` inside a line prints the words of the reply you picked there (its label), so a
 *    line can quote you exactly. Empty when you never told that story anything.
 *  - The checker (validateArcs.ts) fails a `told(...)` nothing writes. The report:
 *    `npx tsx scripts/life/story-rules-check.mts` (rule 2 counts the stories that call back).
 */
import type { LifeArc, LifeState } from "./types";
import { ALL_ARCS } from "./arcBook";
import { arcCode } from "./arcPack";

/** A story's save code from its id (the book's own `code` when it has one). */
export function codeOfArc(id: string): string {
  let k = CODE_OF.get(id);
  if (k === undefined) { const a = ALL_ARCS.find((x) => x.id === id); k = arcCode(a ?? { id }); if (a) CODE_OF.set(id, k); }
  return k;
}
/** Cached: conditions ask for it at every moment (a story added later, a draft, is looked up once). */
const CODE_OF = new Map<string, string>();

export const MAX_TOLD = 40;
const TAG_RE = /^[a-z0-9-]{1,24}$/;

export const toldOk = (tag: string) => TAG_RE.test(tag);

function wordsOf(tl: string | undefined): [string, string][] {
  const out: [string, string][] = [];
  for (const w of (tl ?? "").split(" ")) {
    const i = w.indexOf(":");
    if (i > 0) out.push([w.slice(0, i), w.slice(i + 1)]);
  }
  return out;
}

/** Write what you told a story (a tag already there for that story moves to the end). Mutates `life`. */
export function toldWrite(life: LifeState, code: string, tags: string[]): void {
  if (!tags.length) return;
  let ws = wordsOf(life.tl);
  for (const t of tags) {
    if (!toldOk(t)) continue;
    ws = ws.filter(([c, x]) => !(c === code && x === t));
    ws.push([code, t]);
  }
  while (ws.length > MAX_TOLD) ws.shift();
  life.tl = ws.map(([c, t]) => `${c}:${t}`).join(" ");
}

/** Did you tell that story this? (no tag = anything at all). */
export function toldHas(life: LifeState, code: string, tag?: string): boolean {
  return wordsOf(life.tl).some(([c, t]) => c === code && (!tag || t === tag));
}

/** The last thing you told that story (its tag), or undefined. */
export function toldLast(life: LifeState, code: string): string | undefined {
  const ws = wordsOf(life.tl).filter(([c]) => c === code);
  return ws.length ? ws[ws.length - 1][1] : undefined;
}

/** Every `told` tag a story writes, with the label of the reply or choice that writes it. */
export function toldTagsOf(arc: LifeArc): Map<string, string> {
  const out = new Map<string, string>();
  for (const b of arc.beats) {
    for (const n of Object.values(b.event.talk?.nodes ?? {})) for (const r of n.replies ?? []) if (r.told) out.set(r.told, r.label);
    for (const ch of b.event.choices) { const t = (ch as { told?: string }).told; if (t) out.set(t, ch.label); }
  }
  return out;
}

/** The words of the last reply you picked that told `arcId` something ("" if none), for {told:arc-x}. */
export function toldWords(life: LifeState, arcId: string): string {
  const tag = toldLast(life, codeOfArc(arcId));
  const arc = ALL_ARCS.find((x) => x.id === arcId);
  if (!tag || !arc) return "";
  return (toldTagsOf(arc).get(tag) ?? "").replace(/^[.…\s]+/, "").replace(/\{[^}]*\}/g, "").trim();
}
