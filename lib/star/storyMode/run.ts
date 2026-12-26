/** Plays a StoryBook. Pure: a state goes in, the next thing to show comes out. The screen (components/star/storyMode) and the tests both use it. */
import type { ChoiceOption, Effect, FlagValue, StoryBook, StoryMatch, StoryScene, StoryState, Step } from "./types";

export type Beat =
  | { kind: "scene"; scene: StoryScene }
  | { kind: "line"; who: string; text: string; face?: string; how?: string }
  | { kind: "narr"; text: string }
  | { kind: "dir"; verb: string; args: string[] }
  | { kind: "choice"; id: string; clock?: number; options: ChoiceOption[] }
  | { kind: "play"; match: StoryMatch }
  | { kind: "chapter-end"; chapter: number; next?: number }
  | { kind: "ending"; id: string };

export function startStory(book: StoryBook, chapter = 1, from?: StoryState): StoryState {
  const ch = book.chapters.find((c) => c.n === chapter) ?? book.chapters[0];
  return { v: 1, chapter: ch.n, scene: ch.scenes[0], at: -1, flags: { ...(from?.flags ?? {}) }, said: { ...(from?.said ?? {}) }, picked: { ...(from?.picked ?? {}) }, done: [...(from?.done ?? [])] };
}

/** "told and lies>=3 or !signed": words are flags; and binds tighter than or; brackets are not needed. */
export function test(cond: string | undefined, st: Pick<StoryState, "flags" | "picked">): boolean {
  if (!cond) return true;
  return cond.split(/\s+or\s+/).some((all) => all.split(/\s+and\s+/).every((raw) => {
    const c = raw.trim();
    const m = /^(!)?([\w.-]+)\s*(>=|<=|!=|=|>|<)?\s*(.*)$/.exec(c);
    if (!m) throw new Error(`cannot read the condition "${c}"`);
    const [, not, key, op, right] = m;
    const v: FlagValue | undefined = key.startsWith("picked.") ? st.picked[key.slice(7)] : st.flags[key];
    let ok: boolean;
    if (!op) ok = !!v;
    else if (op === "=" || op === "!=") { const r = right === "yes" ? "true" : right === "no" ? "false" : right; const same = v === undefined ? r === "false" || r === "0" || r === "none" : String(v) === r; ok = op === "=" ? same : !same; }
    else { const a = Number(v ?? 0), b = Number(right); ok = op === ">=" ? a >= b : op === "<=" ? a <= b : op === ">" ? a > b : a < b; }
    return not ? !ok : ok;
  }));
}

export function apply(flags: Record<string, FlagValue>, fx: Effect[]): Record<string, FlagValue> {
  const out = { ...flags };
  for (const e of fx) out[e.key] = e.op === "=" ? e.value : Number(out[e.key] ?? 0) + (e.op === "+" ? 1 : -1) * Number(e.value);
  return out;
}

/** {said.carwash} → the words you used at the car wash, ready to be quoted back at you. */
export function fill(text: string, st: StoryState): string {
  return text.replace(/\{said\.([\w-]+)\}/g, (_, id: string) => (st.said[id] ?? "").replace(/[.]$/, "")).replace(/\{flag\.([\w.-]+)\}/g, (_, k: string) => String(st.flags[k] ?? ""));
}

const nextScene = (book: StoryBook, st: StoryState): string | null => {
  const list = book.chapters.find((c) => c.n === st.chapter)!.scenes;
  for (let i = list.indexOf(st.scene) + 1; i < list.length; i++) if (test(book.scenes[list[i]].when, st)) return list[i];
  return null;
};

/** Move on one step. A choice and a match wait: call `answer` or `played` to go past them. */
export function step(book: StoryBook, was: StoryState): { st: StoryState; beat: Beat } {
  let st: StoryState = { ...was };
  for (let guard = 0; guard < 500; guard++) {
    let sc = book.scenes[st.scene];
    if (st.at < 0) {
      if (!test(sc.when, st)) {
        const n = nextScene(book, st);
        if (!n) return { st, beat: end(book, (st = finish(st))) };
        st = { ...st, scene: n, at: -1 };
        sc = book.scenes[n];
      }
      return { st: { ...st, at: 0 }, beat: { kind: "scene", scene: sc } };
    }
    const s: Step | undefined = sc.steps[st.at];
    if (!s || s.t === "end") {
      const n = nextScene(book, st);
      if (!n) { st = finish(st); return { st, beat: end(book, st) }; }
      st = { ...st, scene: n, at: -1 };
      continue;
    }
    switch (s.t) {
      case "jump": st = { ...st, at: s.to }; continue;
      case "if": st = { ...st, at: test(s.cond, st) ? st.at + 1 : s.else }; continue;
      case "set": st = { ...st, at: st.at + 1, flags: apply(st.flags, s.effects) }; continue;
      case "next": st = { ...st, scene: s.scene, at: -1 }; continue;
      case "ending": st = { ...finish(st), ending: s.id }; return { st, beat: { kind: "ending", id: s.id } };
      case "line": return { st: { ...st, at: st.at + 1 }, beat: { kind: "line", who: s.who, text: fill(s.text, st), face: s.face, how: s.how } };
      case "narr": return { st: { ...st, at: st.at + 1 }, beat: { kind: "narr", text: fill(s.text, st) } };
      case "dir": return { st: { ...st, at: st.at + 1 }, beat: { kind: "dir", verb: s.verb, args: s.args } };
      case "choice": return { st, beat: { kind: "choice", id: s.id, clock: s.clock, options: s.options.filter((o) => test(o.when, st)) } };
      case "play": return { st, beat: { kind: "play", match: matchFor(book, s.match, st) } };
    }
  }
  throw new Error(`the story is going round in circles at ${st.scene}`);
}
const finish = (st: StoryState): StoryState => ({ ...st, done: st.done.includes(st.chapter) ? st.done : [...st.done, st.chapter] });
const end = (book: StoryBook, st: StoryState): Beat => ({ kind: "chapter-end", chapter: st.chapter, next: book.chapters.find((c) => c.n === st.chapter + 1)?.n });

export function matchFor(book: StoryBook, id: string, st: StoryState): StoryMatch {
  const m = book.matches[id];
  return { ...m, moments: m.moments.filter((x) => test(x.when, st)) };
}

/** You picked an answer. Returns the state past it and the line you say (null = you say nothing). */
export function answer(book: StoryBook, st: StoryState, optionId: string): { st: StoryState; say: { text: string; face?: string } | null } {
  const s = book.scenes[st.scene].steps[st.at];
  if (s?.t !== "choice") throw new Error("nothing to answer here");
  const o = s.options.find((x) => x.id === optionId);
  if (!o) throw new Error(`no answer called ${optionId} at ${s.id}`);
  const say = o.say ?? o.text;
  return {
    st: { ...st, at: o.to, flags: apply(st.flags, o.effects), picked: { ...st.picked, [s.id]: o.id }, said: { ...st.said, [s.id]: say } },
    say: say ? { text: fill(say, st), face: o.face } : null,
  };
}

/** What the last kick of a match really did: in, saved, bar, post, over, high, wide, stopped (match/came.ts), and where it went in ("Bottom left"). */
export interface Tale { how: string; at?: string }

/** A match is over. `goals` = the moments that went right, by id. Flags after it: <match>.<moment> = yes/no, <match>.goals; and when the match says what the last kick did, <match>.how and <match>.at. */
export function played(book: StoryBook, st: StoryState, results: Record<string, boolean>, tale?: Tale): StoryState {
  const s = book.scenes[st.scene].steps[st.at];
  if (s?.t !== "play") throw new Error("no match to finish here");
  const flags = { ...st.flags };
  let good = 0;
  for (const [k, v] of Object.entries(results)) { flags[`${s.match}.${k}`] = v; if (v) good++; }
  flags[`${s.match}.goals`] = good;
  delete flags[`${s.match}.how`]; delete flags[`${s.match}.at`];
  if (tale) { flags[`${s.match}.how`] = tale.how; if (tale.at) flags[`${s.match}.at`] = tale.at; }
  return { ...st, at: st.at + 1, flags };
}

/** The short scene after the credits: what comes next. Null when there is none. */
export function afterCredits(book: StoryBook, st: StoryState): StoryState | null {
  const sc = Object.values(book.scenes).find((s) => s.when === "credits");
  return sc ? { ...st, scene: sc.id, at: -1, flags: { ...st.flags, credits: true } } : null;
}

/** The next chapter, carrying everything over. */
export function nextChapter(book: StoryBook, st: StoryState): StoryState | null {
  const n = book.chapters.find((c) => c.n === st.chapter + 1);
  return n ? startStory(book, n.n, st) : null;
}
