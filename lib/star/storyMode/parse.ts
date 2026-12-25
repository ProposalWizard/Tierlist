/** The film script (plain text) → a StoryBook. Pure. The format is explained in docs/story-mode/HOW_TO_WRITE_IT.md. */
import type { ChoiceOption, Effect, FlagValue, How, Step, StoryBook, StoryFace, StoryMatch, StoryMood, StoryPlace, StoryScene } from "./types";
import { STORY_FACES, STORY_MOODS, STORY_PLACES } from "./types";

export class ScriptError extends Error {}
const HOWS = new Set(["shout", "quiet", "phone", "telly"]);

function value(s: string): FlagValue {
  const t = s.trim();
  if (t === "" || t === "yes" || t === "true") return true;
  if (t === "no" || t === "false") return false;
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : t;
}
export function parseEffects(s: string): Effect[] {
  return s.split(",").map((x) => x.trim()).filter(Boolean).map((x) => {
    const m = /^([\w.-]+?)\s*(\+|-)?\s*(?:=\s*(.*)|(\d+))?$/.exec(x);
    if (!m) throw new ScriptError(`cannot read "${x}"`);
    const [, key, sign, eq, num] = m;
    if (sign) return { key, op: sign as "+" | "-", value: Number(num ?? eq ?? 1) };
    return { key, op: "=", value: value(eq ?? num ?? "") };
  });
}

/** (grin, shout) → face and how. */
function manner(s: string | undefined, where: string): { face?: StoryFace; how?: How } {
  const out: { face?: StoryFace; how?: How } = {};
  for (const w of (s ?? "").split(",").map((x) => x.trim()).filter(Boolean)) {
    if (HOWS.has(w)) out.how = w as How;
    else if ((STORY_FACES as readonly string[]).includes(w)) out.face = w as StoryFace;
    else throw new ScriptError(`${where}: "${w}" is not a face or a way of speaking`);
  }
  return out;
}

export function parseScripts(files: { name: string; text: string }[], head: { id: string; title: string; line: string }): StoryBook {
  const book: StoryBook = { ...head, chapters: [], scenes: {}, matches: {}, recaps: {} };
  for (const f of files) {
    let chapter = 0;
    let scene: StoryScene | null = null;
    let match: StoryMatch | null = null;
    let recap: StoryBook["recaps"][string] | null = null;
    /** Open IFs and CHOICEs while reading one scene. */
    type Open = { k: "if"; at: number; outs: number[]; hadElse: boolean } | { k: "choice"; at: number; labels: Record<string, number>; outs: number[]; first: boolean };
    let open: Open[] = [];
    const rows = f.text.split(/\r?\n/);
    const where = (i: number) => `${f.name}:${i + 1}`;
    const close = (i: number) => { if (open.length) throw new ScriptError(`${where(i)}: a CHOICE or an IF is still open at the end of ${scene?.id}`); if (scene) scene.steps.push({ t: "end" }); };
    for (let i = 0; i < rows.length; i++) {
      const raw = rows[i].trim();
      const w = where(i);
      if (!raw || raw.startsWith("//")) continue;
      let m: RegExpExecArray | null;
      if ((m = /^CHAPTER\s+(\d+)\s*\|\s*(.+?)\s*\|\s*(.+)$/.exec(raw))) { chapter = Number(m[1]); book.chapters.push({ n: chapter, title: m[2], when: m[3], next: "", scenes: [] }); continue; }
      if ((m = /^NEXT:\s*(.+)$/.exec(raw))) { book.chapters[book.chapters.length - 1].next = m[1]; continue; }
      if ((m = /^MATCH\s+([\w-]+)\s*\|\s*([\w-]+)\s*\|\s*([\w-]+)\s*\|\s*(.+?)\s*\|\s*([\d]+-[\d]+)\s*\|\s*#(\d+)$/.exec(raw))) {
        close(i); scene = null; open = [];
        if (book.matches[m[1]]) throw new ScriptError(`${w}: two matches called ${m[1]}`);
        match = book.matches[m[1]] = { id: m[1], chapter, place: m[2] as StoryPlace, mood: m[3] as StoryMood, title: m[4], start: m[5], number: Number(m[6]), moments: [] };
        if (!STORY_PLACES.includes(match.place) || !STORY_MOODS.includes(match.mood)) throw new ScriptError(`${w}: no such place or mood`);
        continue;
      }
      if (match && (m = /^\*\s*([\w-]+)\s*\|\s*([\w+']+)\s*\|\s*([\w-]+)\s*\|\s*([\w-]+)\s*\|\s*([\d.]+)\s*\|\s*(.+?)(?:\s*\?\s*\((.+)\))?$/.exec(raw))) {
        match.moments.push({ id: m[1], minute: m[2], as: m[3], kind: m[4], hard: Number(m[5]), what: m[6], ...(m[7] ? { when: m[7] } : {}) });
        continue;
      }
      if ((m = /^RECAP\s+([\w-]+)\s*\|\s*(.+)$/.exec(raw))) {
        close(i); scene = null; match = null; open = [];
        if (book.recaps[m[1]]) throw new ScriptError(`${w}: two recaps for ${m[1]}`);
        recap = book.recaps[m[1]] = { chapter, title: m[2].trim(), did: {} };
        continue;
      }
      if (recap && !scene && (m = /^-\s*([\w-]+)\s*\|\s*(.+)$/.exec(raw))) { recap.did[m[1]] = m[2].trim(); continue; }
      if ((m = /^SCENE\s+([\w-]+)\s*\|\s*([\w-]+)\s*\|\s*([\w-]+)\s*\|\s*(.*)$/.exec(raw))) {
        close(i); match = null; open = [];
        if (book.scenes[m[1]]) throw new ScriptError(`${w}: two scenes called ${m[1]}`);
        if (!STORY_PLACES.includes(m[2] as StoryPlace)) throw new ScriptError(`${w}: no place called ${m[2]}`);
        if (!STORY_MOODS.includes(m[3] as StoryMood)) throw new ScriptError(`${w}: no mood called ${m[3]}`);
        scene = book.scenes[m[1]] = { id: m[1], chapter, place: m[2] as StoryPlace, mood: m[3] as StoryMood, card: m[4] === "-" ? "" : m[4], cast: [], steps: [] };
        book.chapters[book.chapters.length - 1].scenes.push(m[1]);
        continue;
      }
      if (!scene) throw new ScriptError(`${w}: "${raw}" is outside a scene`);
      const s: Step[] = scene.steps;
      if ((m = /^cast:\s*(.+)$/.exec(raw))) { scene.cast = m[1].split(",").map((x) => { const [id, at] = x.trim().split("@"); return at ? { id, at } : { id }; }); continue; }
      if ((m = /^when:\s*(.+)$/.exec(raw))) { scene.when = m[1]; continue; }
      if (raw.startsWith(">")) { s.push({ t: "narr", text: raw.slice(1).trim() }); continue; }
      if ((m = /^\[(\w[\w-]*)\s*(.*)\]$/.exec(raw))) { s.push({ t: "dir", verb: m[1], args: m[2].split(/\s+/).filter(Boolean) }); continue; }
      if ((m = /^SET\s+(.+)$/.exec(raw))) { s.push({ t: "set", effects: parseEffects(m[1]) }); continue; }
      if ((m = /^PLAY\s+([\w-]+)$/.exec(raw))) { s.push({ t: "play", match: m[1] }); continue; }
      if ((m = /^GOTO\s+([\w-]+)$/.exec(raw))) { s.push({ t: "next", scene: m[1] }); continue; }
      if ((m = /^ENDING\s+([\w-]+)$/.exec(raw))) { s.push({ t: "ending", id: m[1] }); continue; }
      if ((m = /^IF\s+(.+)$/.exec(raw))) { s.push({ t: "if", cond: m[1], else: -1 }); open.push({ k: "if", at: s.length - 1, outs: [], hadElse: false }); continue; }
      if ((m = /^ELSIF\s+(.+)$/.exec(raw)) || raw === "ELSE") {
        const o = open[open.length - 1];
        if (!o || o.k !== "if" || o.hadElse) throw new ScriptError(`${w}: ELSE without an IF`);
        s.push({ t: "jump", to: -1 }); o.outs.push(s.length - 1);
        (s[o.at] as { else: number }).else = s.length;
        if (m && raw !== "ELSE") { s.push({ t: "if", cond: m[1], else: -1 }); o.at = s.length - 1; } else o.hadElse = true;
        continue;
      }
      if (raw === "ENDIF") {
        const o = open.pop();
        if (!o || o.k !== "if") throw new ScriptError(`${w}: ENDIF without an IF`);
        if (!o.hadElse) (s[o.at] as { else: number }).else = s.length;
        for (const j of o.outs) (s[j] as { to: number }).to = s.length;
        continue;
      }
      if ((m = /^CHOICE\s+([\w-]+)(?:\s+(\d+))?$/.exec(raw))) { s.push({ t: "choice", id: m[1], ...(m[2] ? { clock: Number(m[2]) } : {}), options: [] }); open.push({ k: "choice", at: s.length - 1, labels: {}, outs: [], first: true }); continue; }
      if (raw.startsWith("- ")) {
        const o = open[open.length - 1];
        if (!o || o.k !== "choice" || !o.first) throw new ScriptError(`${w}: an answer outside a CHOICE`);
        // - (face) button words | what you say -> label {effects} ?cond
        m = /^-\s+(?:\(([\w-]+)\)\s*)?(.+?)\s*->\s*([\w-]+)(?:\s*\{(.+?)\})?(?:\s*\?(.+))?$/.exec(raw);
        if (!m) throw new ScriptError(`${w}: cannot read this answer: ${raw}`);
        const [text, say] = m[2].split(/\s+\|\s+/);
        const opt: ChoiceOption = { id: m[3], text: text.trim(), effects: m[4] ? parseEffects(m[4]) : [], to: -1, ...manner(m[1], w) };
        if (text.trim() === "...") { opt.silent = true; opt.say = ""; }
        else if (say !== undefined) opt.say = say.trim() === "-" ? "" : say.trim();
        if (m[5]) opt.when = m[5].trim();
        (s[o.at] as { options: ChoiceOption[] }).options.push(opt);
        continue;
      }
      if ((m = /^=\s*([\w-]+)$/.exec(raw))) {
        const o = open[open.length - 1];
        if (!o || o.k !== "choice") throw new ScriptError(`${w}: "= ${m[1]}" outside a CHOICE`);
        if (!o.first) { s.push({ t: "jump", to: -1 }); o.outs.push(s.length - 1); }
        o.first = false; o.labels[m[1]] = s.length;
        continue;
      }
      if (raw === "JOIN") {
        const o = open.pop();
        if (!o || o.k !== "choice") throw new ScriptError(`${w}: JOIN without a CHOICE`);
        for (const j of o.outs) (s[j] as { to: number }).to = s.length;
        for (const opt of (s[o.at] as { options: ChoiceOption[] }).options) opt.to = o.labels[opt.id] ?? s.length;
        for (const l of Object.keys(o.labels)) if (!(s[o.at] as { options: ChoiceOption[] }).options.some((x) => x.id === l)) throw new ScriptError(`${w}: "= ${l}" is no answer's label`);
        continue;
      }
      if ((m = /^([A-Z][A-Z0-9 ]*?)(?:\s*\(([^)]+)\))?:\s*(.+)$/.exec(raw))) { s.push({ t: "line", who: m[1].trim().toLowerCase().replace(/\s+/g, "-"), text: m[3], ...manner(m[2], w) }); continue; }
      throw new ScriptError(`${w}: cannot read "${raw}"`);
    }
    close(rows.length);
  }
  return book;
}
