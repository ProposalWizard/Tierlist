/**
 * What every tool is made of. A tool is a few of the hub's own rules, run one after another for one chat, and an answer in words.
 * It decides nothing itself: who may do what, what needs a yes and what clashes is all in worker/core.
 * Everything here runs inside the profile's own object, so one use of a tool is one call, and its changes happen together or not at all.
 */
import { RULES, type ActionName, type ArgsOf, type ResultOf, type RuleName } from "../../core/areas";
import { guard, oops, type Actor, type Def, type z } from "../../core/kit";
import { KIND_NAMES, PLATFORM, STAGE_NAMES, type Kind, type Platform } from "../../../shared/lists";
import type { JOB_WORDS } from "../../../shared/jobs";
import { ago, clockOf, dayOf, daysBetween, midWhen, niceDay, short } from "../../../shared/time";
import type * as T from "../../../shared/types";

/** Where to send a file that a chat asked to upload. */
export interface Plan { fileId: string; url: string; partSize: number; parts: number; ends: number }
/** What a tool gives back: words; words with one of our pictures; or files that need a place to go to first. */
export type Said = string | { text: string; picture: string; /** Said instead, when the picture is too big for a chat. */ big: string } | { files: T.FileRow[]; say: (at: Plan[]) => string };

/** One chat at work in one profile. */
export class Desk {
  readonly who: Actor; readonly site: string; readonly now: number;
  readonly ask: <N extends RuleName>(name: N, args: ArgsOf<N>) => ResultOf<N>;
  private _basics: ResultOf<"basics"> | null = null; private _accounts: ResultOf<"accounts.list"> | null = null;
  constructor(o: { who: Actor; site: string; now: number; ask: <N extends RuleName>(name: N, args: ArgsOf<N>) => ResultOf<N> }) { this.who = o.who; this.site = o.site; this.now = o.now; this.ask = o.ask; }

  get basics() { return (this._basics ??= this.ask("basics", {})); }
  get space() { return this.basics.space; }
  get today() { return dayOf(this.now, this.space.tz); }
  get groups() { return (this._accounts ??= this.ask("accounts.list", {})).groups; }
  get accounts() { return (this._accounts ??= this.ask("accounts.list", {})).accounts; }

  /** May this chat use this rule? The same check as the rule itself makes. */
  may(name: RuleName): boolean { try { guard(name, RULES[name] as unknown as Def, this.who); return true; } catch { return false; } }
  name(id: string | null | undefined): string { return !id ? "nobody" : id === "hub" ? "the hub" : line(this.basics.people.find((p) => p.id === id)?.name ?? "someone", 40); }
  /** This key stands for its person: their own Claude, or the one that makes their videos. Any other bot only belongs to whoever made its key, so what is meant for that person isn't meant for the bot. */
  get own(): boolean { return this.who.via !== "bot" || (this.can("script") && !this.team); }
  /** "Mikey", "Mikey's Claude", "Grok" */
  by(x: { by: string; via: T.Via; label?: string | null }): string { return x.label ? line(x.label, 60) : x.via === "claude" ? `${this.name(x.by)}'s Claude` : this.name(x.by); }
  /** Has its job this word (shared/jobs.ts)? A chat that may do everything has them all. */
  can(word: Exclude<(typeof JOB_WORDS)[number], "team">): boolean { return !this.who.only || this.who.only.includes(word); }
  /** Does this chat have this tool? An answer never names one that it doesn't have. */
  has(name: string): boolean { const t = TOOLS.get(name); return !!t && sees(t, this); }

  private get sayers(): T.Person[] { return this.basics.people.filter((x) => x.canApprove && x.role !== "viewer" && !x.goneAt); }
  /** Who can say yes: "Harry or Mikey" */
  get yes(): string { const p = this.sayers.map((x) => line(x.name, 40)); return p.length ? either(p) : "Someone who may approve"; }
  /** This is a bot that works for the whole team: it may pass on the yes of anybody who can say yes, and has to say whose it is. */
  get team(): boolean { return !!this.who.only?.includes("team"); }
  /** Who can say yes right here in the chat. Null: nobody, it has to be on the site. */
  get here(): string | null { return !this.may("post.approve") ? null : this.team ? this.yes : line(this.who.name, 40); }
  /** Who can say yes, but only on the site. */
  get there(): string | null { const p = this.sayers.filter((x) => !this.here || (!this.team && x.id !== this.who.personId)).map((x) => line(x.name, 40)); return p.length ? either(p) : null; }

  /** Who does on the site what this chat can't: its own person when that one works on things here, else anybody who does. */
  get hands(): string { const all = this.basics.people.filter((x) => x.role !== "viewer" && !x.goneAt), me = this.own ? all.find((x) => x.id === this.who.personId) : null, p = (me ? [me] : all).map((x) => line(x.name, 40)); return !p.length ? "Somebody who works on this" : p.length > 4 ? "Anybody who works on this" : either(p); }

  url(path = ""): string { return `${this.site}/${this.space.handle}${path ? `/${path}` : ""}`; }
  /** "Thu 31 Dec 18:00", and which day that is when it is close. */
  when(ms: number): string { const day = dayOf(ms, this.space.tz); return `${niceDay(day, this.today)} ${clockOf(ms, this.space.tz)}${this.near(day)}`; }
  /** The same in the middle of a sentence: "today, 18:00". */
  mid(ms: number): string { return midWhen(ms, this.space.tz, this.now); }
  /** Something that comes soon: "in a moment", "at 18:10", "tomorrow, 00:05". */
  soon(ms: number): string { return ms <= this.now + 45_000 ? "in a moment" : dayOf(ms, this.space.tz) === this.today ? `at ${clockOf(ms, this.space.tz)}` : this.mid(ms); }
  day(day: string): string { return niceDay(day, this.today) + this.near(day); }
  private near(day: string) { const n = daysBetween(this.today, day); return n === 0 ? " (today)" : n === 1 ? " (tomorrow)" : n === -1 ? " (yesterday)" : ""; }
  ago(ms: number): string { return ago(ms, this.now); }
}

/* ---------------------------------------------------------------- words */
/** Signs nobody sees, and signs that turn the reading direction round. The flags of England, Scotland and Wales are made of such signs, so those stay. */
const HIDDEN = /(\u{1F3F4}\u{E0067}\u{E0062}(?:\u{E0065}\u{E006E}\u{E0067}|\u{E0073}\u{E0063}\u{E0074}|\u{E0077}\u{E006C}\u{E0073})\u{E007F})|[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff\ufff9-\ufffb]|[\u{E0000}-\u{E0FFF}]/gu;
export const seen = (s: string | null | undefined): string => (s ?? "").replace(/\r\n?/g, "\n").replace(HIDDEN, (_, flag?: string) => flag ?? "");
/** What somebody typed, with every run of white space as one space. Do this first: a pattern that looks for "some spaces, then a word" takes minutes on a very long run of spaces. */
export const tidy = (s: string): string => s.replace(/\s+/g, " ").trim();
/** Any words as one line, cut to a length. */
export function line(s: string | null | undefined, most = 90): string { const one = tidy(seen(s)), l = [...one]; return l.length <= most ? one : `${l.slice(0, most - 1).join("").trimEnd()}…`; }
/** Somebody's own words inside a sentence: one line, in quotes that the words themselves can't close. */
export const quote = (s: string | null | undefined, most = 90): string => `"${line(s, most).replace(/["“”]/g, "'")}"`;
/** The same for something of several lines, like a note more than one hand has written in: a slash stands where a new line began, or nobody can tell who said what. */
export const quoteLines = (s: string | null | undefined, most = 90): string => quote(seen(s).trim().replace(/\s*\n\s*/g, " / "), most);
/** Somebody's own words exactly as they are, every line marked, so they can't be taken for the hub's own words. */
export const block = (s: string, most = 9000): string => { const l = [...seen(s).trim()], cut = l.length > most; return `${(cut ? l.slice(0, most).join("") : l.join("")).split("\n").map((x) => `| ${x}`).join("\n")}${cut ? `\n(${n(l.length - most, "letter")} more left out)` : ""}`; };
/** "1 note", "3 notes" */
export const n = (k: number, one: string, many = `${one}s`): string => `${k.toLocaleString("en-GB")} ${k === 1 ? one : many}`;
export const list = (xs: string[], word = "and"): string => (xs.length < 2 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} ${word} ${xs.at(-1)}`);
export const either = (xs: string[]): string => list(xs, "or");
/** The parts that say something, with dots between them. */
export const dots = (...xs: (string | 0 | null | undefined | false)[]): string => xs.filter(Boolean).join(" · ");
export const views = (k: number | null | undefined): string | null => (k == null ? null : `${short(k)} ${k === 1 ? "view" : "views"}`);

/** A heading with lines under it. Nothing at all when there are none, and "and 3 more" when there are too many. */
export function part(title: string, lines: string[], most = Infinity, more = ""): string | null {
  if (!lines.length) return null; const left = lines.length - most; return [title, ...lines.slice(0, most).map((l) => `- ${l}`), ...(left > 0 ? [`- and ${left} more${more ? `: ${more}` : ""}`] : [])].join("\n");
}
export const parts = (...xs: (string | 0 | null | undefined | false)[]): string => xs.filter(Boolean).join("\n\n");
/** As many lines as fit. `next`: the number of the first one left out. */
export function fit(lines: string[], from: number, most: number): { shown: string[]; next: number | null } {
  const shown: string[] = []; let size = 0; for (let i = from; i < lines.length; i++) { size += lines[i]!.length + 3; if (size > most && shown.length) return { shown, next: i }; shown.push(lines[i]!); } return { shown, next: null };
}
/** Clients take about 20,000 letters comfortably. Longer texts are given in pieces, cut at the end of a line. */
export const MOST = 20_000, PIECE = 16_000;
export function piece(text: string, from: number): { text: string; next: number | null } {
  const rest = text.slice(from); if (rest.length <= PIECE) return { text: rest, next: null };
  const cut = rest.slice(0, PIECE), end = Math.max(cut.lastIndexOf("\n"), cut.lastIndexOf(". ") + 1), at = end > PIECE / 2 ? end : PIECE; return { text: rest.slice(0, at), next: from + at };
}

/* ---------------------------------------------------------------- lines about things */
/** What a video is called everywhere: short 047 "Why Raphinha left" */
export const called = (v: { kind: Kind; code: string; title: string }, most = 80): string => `${v.kind} ${v.code} ${quote(v.title, most)}`;
/** "KnowItBall (YouTube)", or just "Knowitball TikTok" when the name says it already. */
export function place(a: { name: string; platform: Platform }): string { const p = PLATFORM[a.platform].name, name = line(a.name, 40); return name.toLowerCase().includes(p.split(" ")[0]!.toLowerCase()) && p !== "X" ? name : `${name} (${p})`; }
export const places = (as: { name: string; platform: Platform }[], most = 5): string => (as.length > most ? `${as.slice(0, most - 1).map(place).join(", ")} and ${as.length - most + 1} more` : as.map(place).join(", "));
/** The day and time of a plan: "Sun 3 Jan 18:00". A plan is not a booking, so wherever this stands, the word "planned" stands with it. */
export const planOf = (d: Desk, v: Pick<T.Video, "planDate" | "planTime">): string | null => (v.planDate ? `${d.day(v.planDate)}${v.planTime ? ` ${v.planTime}` : ""}` : null);
/** Its next post, when that one is on another day than the plan. The post is what counts, but somebody who reads only the plan would tell the person the wrong day. */
export const otherDay = (d: Desk, v: T.VideoCard): string | null => (v.planDate && v.stage !== "posted" && v.nextPostAt && ["draft", "approved", "sending"].includes(v.postState ?? "") && dayOf(v.nextPostAt, d.space.tz) !== v.planDate ? `its post is ${v.postState === "draft" ? "for" : "booked for"} ${d.when(v.nextPostAt)}` : null);
/** One video as one line, for lists. */
export function videoLine(d: Desk, v: T.VideoCard, most = 60): string {
  const at = v.nextPostAt && v.postState !== "done" ? d.when(v.nextPostAt) : null, draft = v.postState === "draft", failed = v.postState === "failed" || v.postState === "part";
  const when = at ? (draft ? `post for ${at} needs a yes` : `${failed ? "post of" : "booked for"} ${at}`) : draft ? "its post has no time yet" : v.planDate && v.stage !== "posted" ? `planned ${planOf(d, v)}` : null;
  const state = draft ? null : failed ? "did not go out everywhere" : v.latest && !v.latest.approved && v.stage !== "posted" ? `v${v.latest.n} needs a yes` : null;
  return dots(called(v, most), v.archivedAt && "put away", STAGE_NAMES[v.stage].toLowerCase(), v.who && d.name(v.who), when, state, v.openNotes > 0 && v.stage !== "posted" && n(v.openNotes, "open note"), v.out > 0 && `out on ${v.out}${v.views != null ? `, ${views(v.views)}` : ""}`, v.id);
}
/** What a planned video has and what it still misses, so nobody has to open five of them to know: "has a script, no video or words yet". With a video there, its script is no question any more. */
export function lacks(v: T.VideoCard): string {
  const words = !!v.ownWords || Object.values(v.words ?? {}).some((x) => !!x?.length), yes = (...xs: (string | false | null)[]) => xs.filter((x): x is string => !!x), has = yes(v.latest ? `v${v.latest.n} (${v.latest.approved ? "approved" : "needs a yes"})` : v.hasScript && "a script", words && "words");
  const no = yes(!v.latest && !v.hasScript && v.kind !== "static" && "script", !v.latest && (v.kind === "static" ? "picture" : "video"), !words && "words", !!v.latest && !v.postState && "post"); return yes(has.length > 0 && `has ${list(has)}`, no.length > 0 && `no ${either(no)} yet`, v.postState === "draft" && "its post has no time yet").join(", ");
}
/** One name, however it was typed. */
export const sameName = (x: string, y: string): boolean => tidy(x).toLowerCase() === tidy(y).toLowerCase();
export const kindWord = (k: Kind | null | undefined): string | null => (k ? KIND_NAMES[k].toLowerCase() : null);

/* ---------------------------------------------------------------- declaring a tool */
/** How a video is named in an input. */
export const VIDEO = "047, long 14, its id, title or link";
/** An input whose parts are said in its description, not spelled out: every letter of a tool is paid for in every chat. What is sent is checked all the same. */
export const BRIEF = { brief: true } as const;
export interface Tool {
  name: string; title: string; /** When to use it. One that not every key can use in the same way says it differently for each. */ about: string | ((d: Desk) => string); args: z.ZodObject;
  /** What this chat can't use is left out of what it is shown: whole inputs, and choices of one. It costs nothing there, and nobody is sent to something that will be refused. */ fits?: (d: Desk) => { hide?: string[]; only?: Record<string, readonly string[]> };
  /** The actions it can use. None: it only reads. A chat sees the tool when it may use at least one of them. */
  uses: readonly ActionName[];
  run: (d: Desk, a: never) => Said;
}
const TOOLS = new Map<string, Tool>();
export const tool = <S extends z.ZodObject>(t: Omit<Tool, "args" | "run"> & { args: S; run: (d: Desk, a: z.output<S>) => Said }): Tool => { const it = t as unknown as Tool; TOOLS.set(it.name, it); return it; };
/** Seen when this chat may use at least one of the things it does. So a chat that may not pass on a yes has no yes tool: what it gets ready says who can, and where. A key that can't look around (the save button's) only gets to save. */
export const sees = (t: Tool, d: Desk): boolean => (!d.may("videos.list") ? t.name === "save_example" && d.may("swipe.save") : !t.uses.length || t.uses.some((u) => d.may(u)));
export { oops };
