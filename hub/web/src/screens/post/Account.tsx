/** One account's own version of the words: how they look there, and the boxes to change them. */
import { ChevronDown, ExternalLink, Undo2 } from "lucide-react";
import { useId, type ReactNode } from "react";
import { PLATFORM, type Kind, type Platform } from "../../../../shared/lists";
import type { Problem } from "../../../../shared/checks";
import { bookId, settingsFor, type Setting } from "../../../../shared/post";
import type { Account, PostOptions } from "../../../../shared/types";
import { hashtagsIn, lengthFor, limitsFor, seenText, sentText, tagLetters, type Words } from "../../../../shared/words";
import { clip } from "../../../../shared/time";
import { Button, cx, Err, Input, Pick, Switch, TextBox } from "../../kit";
import { useBasics } from "../../lib/me";
import { full } from "../../lib/words";
import css from "./post.module.css";
import { captionName } from "./say";
import { bookOf, useBooks, type Point } from "./times";
import type { Raw } from "./typing";

/** The words the way that place shows them: what everybody sees, then faint what comes after "more". */
export function Shown({ platform, kind, words, whole }: { platform: Platform; kind: Kind; words: Words; whole?: boolean }) {
  const s = seenText(platform, kind, words), title = s.title.join(""), text = s.text.join(""), twice = !!title && text === title; if (!title && !text) return <span className="dim">No words yet</span>;
  const tight = (x: string) => (whole ? x : x.replace(/\n\s*\n/g, "\n"));
  return (
    <span className={cx(css.shown, whole && css.whole)}>
      {s.title[0] && <b>{s.title[0]}{s.title[1] && <i>{s.title[1]}</i>}</b>}
      {text && !twice && <span>{tight(s.text[0])}{s.text[1] && <i> … more {tight(s.text[1]).trimStart()}</i>}</span>}
    </span>
  );
}

/** A label, how long the words are, and why they can't stay like that. */
export function Box({ label, n, max, note, problems, children }: { label: string; n?: number; max?: number | null; note?: string; problems: Problem[]; children: (id: string, bad: boolean) => ReactNode }) {
  const id = useId(), over = !!max && (n ?? 0) > max, bad = over || problems.some((p) => p.level === "stop");
  return (
    <div className={css.box}>
      <div><label htmlFor={id}>{label}</label>{n != null && max ? <span className={cx("nums", over && css.over)}>{full(n)} of {full(max)}</span> : note ? <span>{note}</span> : null}</div>
      {children(id, bad)}
      {problems.map((p) => (p.level === "stop" ? <Err key={p.text}>{p.text}</Err> : <span key={p.text} className={css.warnline}>{p.text}</span>))}
    </div>
  );
}

export interface EditorProps {
  account: Pick<Account, "id" | "name" | "platform" | "how" | "state">; kind: Kind;
  /** The letters in the boxes. */ raw: Raw; /** The same as words, for counting. */ words: Words;
  options: PostOptions | null; problems: Problem[]; /** These are not the usual words any more. */ changed: boolean;
  onType: (key: keyof Raw, value: string) => void; onLeave?: () => void; onOption: (key: Setting["key"], value: unknown) => void; onReset: () => void;
  /** Picks a moment in the video for the cover. Null: there is a cover picture, so it isn't used. */ onMoment?: (() => void) | null;
  /** A picture of how it will look. */ preview?: ReactNode;
}
export function Editor({ account: a, kind, raw, words, options, problems, changed, onType, onLeave, onOption, onReset, onMoment, preview }: EditorProps) {
  const l = limitsFor(a.platform, kind), sent = sentText(a.platform, kind, words), on = (...w: Problem["where"][]) => problems.filter((p) => w.includes(p.where)), name = PLATFORM[a.platform].name;
  const settings = a.how === "hand" ? [] : settingsFor(a.platform, kind).filter((s) => s.key !== "coverAt" || onMoment), tags = hashtagsIn(sent.text).length;
  return (
    <div className={css.editor}>
      <div className="stack">
        {l.hasTitle && <Box label={a.platform === "facebook_page" ? "Title (you can leave it out)" : "Title"} n={lengthFor(a.platform, sent.title)} max={l.titleMax} problems={on("title")}>{(id, bad) => <Input id={id} data-field="title" bad={bad} value={raw.title} onValue={(v) => onType("title", v)} onBlur={onLeave} />}</Box>}
        <Box label={captionName(a.platform)} n={lengthFor(a.platform, sent.text)} max={l.captionMax} problems={on("caption")}>{(id, bad) => <TextBox id={id} data-field="caption" bad={bad} rows={4} value={raw.caption} onValue={(v) => onType("caption", v)} onBlur={onLeave} />}</Box>
        <Box label="Hashtags" note={l.hashtagsMax && l.hashtagsMax < 20 ? `${tags} of ${l.hashtagsMax}` : undefined} problems={on("hashtags")}>{(id, bad) => <Input id={id} data-field="hashtags" bad={bad} value={raw.hashtags} placeholder="#football" onValue={(v) => onType("hashtags", v)} onBlur={onLeave} />}</Box>
        {(settings.length > 0 || a.platform === "youtube") && (
          <Fold title={`More for ${name}`} open={on("tags").length > 0}>
            {settings.map((s) => <Option key={s.key} of={s} value={options?.[s.key] ?? s.usual} onValue={(v) => onOption(s.key, v)} onMoment={onMoment ?? undefined} />)}
            {a.platform === "youtube" && <Box label="Search tags" n={tagLetters(words.tags)} max={l.tagChars} problems={on("tags")}>{(id, bad) => <Input id={id} data-field="tags" bad={bad} value={raw.tags} placeholder="real madrid, where are they now" onValue={(v) => onType("tags", v)} onBlur={onLeave} />}</Box>}
          </Fold>
        )}
        <Tips account={a} kind={kind} />
        {changed && <Button text small icon={Undo2} className={css.link} onClick={onReset}>Put the usual words back</Button>}
      </div>
      {preview}
    </div>
  );
}
function Option({ of: s, value, onValue, onMoment }: { of: Setting; value: unknown; onValue: (v: unknown) => void; onMoment?: () => void }) {
  const id = useId();
  if (s.key === "coverAt") return <div className={css.setting}><span>{s.label}<small>{typeof value === "number" ? clip(value, true) : "The platform picks one"}</small></span><Button small onClick={onMoment}>Pick a moment</Button></div>;
  if (s.choices) return <div className={css.setting}><label htmlFor={id}>{s.label}</label><Pick id={id} value={String(value ?? s.usual)} options={s.choices} onValue={(v) => onValue(v ?? s.usual)} /></div>;
  return <div className={css.setting}><Switch checked={!!value} onChecked={onValue}>{s.label}{s.note && <small>{s.note}</small>}</Switch></div>;
}
/** Words that open to show more. */
export function Fold({ title, open, children }: { title: string; open?: boolean; children: ReactNode }) {
  return <details className={css.fold} open={open || undefined}><summary><ChevronDown aria-hidden />{title}</summary><div className="stack">{children}</div></details>;
}

const WANT = ["Title", "Caption or description", "Hashtags and tags", "Cover or thumbnail"];
/** Three short tips from the rulebook for this platform and format. Our own notes come first. */
export function Tips({ account: a, kind }: { account: Pick<Account, "platform">; kind: Kind }) {
  const books = useBooks(), { rules } = useBasics(), id = bookId(a.platform, kind), book = bookOf(books, a, kind); if (!book || !id) return null;
  const ours = rules[id], off = new Set(ours?.off ?? []), pick = (t: string) => book.sections.find((s) => s.title === t)?.points.find((p) => !off.has(p.text) && !/^(No|Reels have no) (separate |)title/i.test(p.text)), points = WANT.map(pick).filter((p): p is Point => !!p), notes = (ours?.notes ?? []).slice(0, 2);
  const says = (p: Point) => { const s = p.src != null ? book.sources[p.src] : null; return s ? <a href={s.url} target="_blank" rel="noreferrer">{s.label}<ExternalLink aria-hidden /></a> : p.basis === "judgement" ? "Our best guess" : "Our own rule"; };
  return <Fold title={`Tips for ${book.name.replace(/\s*\(.*\)/, "")}`}><ul className={css.tips}>{notes.map((n) => <li key={n}>{n}<small>Your own note</small></li>)}{points.slice(0, 3 - Math.min(notes.length, 1)).map((p) => <li key={p.text}>{p.text}<small>{says(p)}</small></li>)}</ul></Fold>;
}
