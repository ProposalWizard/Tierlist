/** What works on each platform and format, with your own changes in a colour of their own. The books themselves are shared/rulebooks.json. */
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useSearchParams } from "wouter";
import type all from "../../../../shared/rulebooks.json";
import { Answer, Button, cx, Field, IconButton, Input, Pick, PlatformMark, toast } from "../../kit";
import { change, type ArgsOf, type HubError } from "../../lib/hub";
import { useBasics, useSpace, useWhen, type Basics } from "../../lib/me";
import { AddLine, Part, reason, useKeep } from "./bits";
import css from "./settings.module.css";

type Book = (typeof all)[number];
type Mine = Basics["rules"][string];
type Step = Omit<ArgsOf<"rule.change">, "id">;
const idOf = (b: Book) => `${b.platform}/${b.kind}`, clock = (s: number) => (s < 120 ? `${s} seconds` : s < 7200 ? `${Math.round(s / 6) / 10} minutes` : `${Math.round(s / 360) / 10} hours`);
const BASIS: Record<string, string> = { official: "Official", study: "A study", ours: "Our own videos", judgement: "Best guess" };

/** The books mark our own judgement inside the sentence. On screen it stands behind it, in the same words as everywhere else. */
const Guess = ({ of }: { of: string }) => { const words = of.replace(/\s*\(judgement\)/g, ""); return <>{words}{words !== of && <> <small className="dim">{BASIS.judgement}</small></>}</>; };

/** The hard limits, in a few short sentences. */
function limits(b: Book): string {
  const l = b.limits, out: string[] = [];
  if (l.titleMax) out.push(`Title up to ${l.titleMax} letters${l.titleShown ? `, about ${l.titleShown} show` : ""}`); if (l.captionMax) out.push(`Caption up to ${l.captionMax.toLocaleString("en-GB")} letters${l.captionShown && l.captionShown < l.captionMax ? `, about ${l.captionShown} show` : ""}`);
  if (l.hashtagsGood) { const [a, z] = l.hashtagsGood as [number, number]; out.push(z === 0 ? "No hashtags" : a === z ? `${z} hashtags` : a === 0 ? `Up to ${z} hashtags` : `${a} to ${z} hashtags`); }
  if (l.secondsMax) out.push(`${l.secondsMin ? `${clock(l.secondsMin)} to` : "Up to"} ${clock(l.secondsMax)}`); if (l.imagesMax) out.push(`Up to ${l.imagesMax} pictures`); if (l.ratio.length) out.push(l.ratio.length > 1 ? `${l.ratio.slice(0, -1).join(", ")} or ${l.ratio.at(-1)}` : l.ratio[0]!);
  out.push(l.linksClickable ? "Links can be tapped" : "Links can't be tapped"); return `${out.join(". ")}.`;
}

export default function Rulebooks() {
  const q = useQuery<Book[], HubError>({ queryKey: ["rulebooks"], queryFn: async () => (await import("../../../../shared/rulebooks.json")).default, staleTime: Infinity });
  return <Answer of={q} lines={6}>{(books) => <Shelf books={books} />}</Answer>;
}
function Shelf({ books }: { books: Book[] }) {
  const [params, set] = useSearchParams(), of = params.get("of") ?? "", book = books.find((b) => idOf(b) === of) ?? books.find((b) => b.platform === of) ?? books.find((b) => idOf(b) === "youtube/short") ?? books[0]!, [open, setOpen] = useState<readonly string[]>([]);
  const go = (id: string | null) => id && set((p) => { p.set("of", id); return p; }, { replace: true });
  return (
    <Part title="Rulebooks" sub="What works in each place, and how we know.">
      <div className={css.shelf}><PlatformMark platform={book.platform} size={26} /><Pick aria-label="Which rulebook" value={idOf(book)} onValue={go} options={books.map((b) => ({ value: idOf(b), label: b.name })).sort((a, b) => a.label.localeCompare(b.label))} /></div>
      <One key={idOf(book)} book={book} open={open} onOpen={(t) => setOpen(open.includes(t) ? open.filter((x) => x !== t) : [...open, t])} />
    </Part>
  );
}

function One({ book: b, open, onOpen }: { book: Book; open: readonly string[]; onOpen: (t: string) => void }) {
  const space = useSpace(), { rules } = useBasics(), when = useWhen(), keep = useKeep(), id = idOf(b), mine: Mine = rules[id] ?? {}, may = space.may.edit, off = mine.off ?? [], [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false);
  /** Saves one change, and shows it at once. The server puts it together with what someone else just did. */
  const save = (step: Step, now: (m: Mine) => Mine) => keep(reason((failed) => change(space.id, "rule.change", { id, ...step }, { failed, first: (see) => see("basics", (o) => ({ ...o, rules: { ...o.rules, [id]: now(o.rules[id] ?? {}) } })) })), (x) => x === null);
  const add = async (v: string) => { if (mine.notes?.some((n) => n.toLowerCase() === v.toLowerCase())) { setWhy("That one is there already."); return false; } setBusy(true); const w = await save({ add: v }, (m) => ({ ...m, notes: [...(m.notes ?? []), v] })); setBusy(false); setWhy(w); return !w; };
  const flip = (text: string, on: boolean) => void save(on ? { on: text } : { off: text }, (m) => ({ ...m, off: on ? m.off?.filter((x) => x !== text) : [...(m.off ?? []), text] })).then((w) => { if (w) toast.bad(w); });
  const take = (n: string) => void save({ take: n }, (m) => ({ ...m, notes: m.notes?.filter((x) => x !== n) })).then((w) => { if (w) toast.bad(w); });
  const source = (n: number | undefined, words: string) => { const s = n === undefined ? undefined : b.sources[n]; return s ? <a href={s.url} target="_blank" rel="noreferrer" title={s.label}>{words}</a> : words; };
  const sect = (title: string, count: ReactNode, body: () => ReactNode) => { const on = open.includes(title); return <section key={title} className={css.sect}><h3><button type="button" aria-expanded={on} onClick={() => onOpen(title)}><span>{title}</span>{count && <small>{count}</small>}<ChevronDown aria-hidden /></button></h3>{on && <div>{body()}</div>}</section>; };
  return (
    <>
      <p className={css.lead}>{b.inShort}</p>
      <div className={css.facts}>
        <Fact label="How often" value={mine.cadence} first={`${b.cadence.min === b.cadence.max ? b.cadence.min : `${b.cadence.min} to ${b.cadence.max}`} a ${b.cadence.per}`} note={<Guess of={b.cadence.why} />} may={may} max={200} onSave={(v) => save({ cadence: v }, (m) => ({ ...m, cadence: v ?? undefined }))} />
        <Fact label="Best times" value={mine.times?.join(", ")} first={b.times.best.join(", ")} note={b.times.note} help="Put a comma between them." may={may} max={400} onSave={(v) => { const all = (v ?? "").split(",").map((x) => x.trim()).filter(Boolean); return all.length > 12 ? Promise.resolve("Twelve times at most.") : all.some((x) => x.length > 40) ? Promise.resolve("Keep each time short, and put commas between them.") : save({ times: all }, (m) => ({ ...m, times: all })); }} />
        <div><span>Limits</span><p>{limits(b)}</p></div>
      </div>
      {(may || !!mine.notes?.length) && <section className={cx(css.own, !!mine.notes?.length && css.has)}>
        <h3>Your own rules</h3>
        {!!mine.notes?.length && <ul>{mine.notes.map((n) => <li key={n}><p>{n}</p>{may && <IconButton icon={X} label={`Take out: ${n}`} onClick={() => take(n)} />}</li>)}</ul>}
        {may && <AddLine label="Add a rule of your own" busy={busy} error={why} onAdd={add} maxLength={500} placeholder="Name the player in the first two seconds" />}
      </section>}
      <div className={css.sects}>
        {b.sections.map((s) => { const n = s.points.filter((p) => off.includes(p.text)).length; return sect(s.title, n ? `${n} switched off` : null, () => <ul className={css.points}>{s.points.map((p) => { const out = off.includes(p.text), src = "src" in p ? (p.src as number | undefined) : undefined; return (
          <li key={p.text} data-off={out || undefined}><p><span>{p.text}</span> <small>{source(src, BASIS[p.basis] ?? p.basis)}</small></p>{may && <Button text small aria-label={`${out ? "Use again" : "Not for us"}: ${p.text}`} onClick={() => flip(p.text, out)}>{out ? "Use again" : "Not for us"}</Button>}</li>); })}</ul>); })}
        {sect("The numbers to watch", null, () => <ul className={css.watch}>{b.numbers.map((n) => <li key={n.key}><b>{n.name}</b><dl><div><dt>Good</dt><dd><Guess of={n.good} /></dd></div><div><dt>Weak</dt><dd><Guess of={n.weak} /></dd></div><div><dt>Then</dt><dd>{n.then}</dd></div></dl></li>)}</ul>)}
        {sect("The words, step by step", null, () => { const e = b.words.example; return <div className={css.recipe}><ol className={css.steps}>{b.words.recipe.split(/\s*\d+\.\s+/).filter(Boolean).map((x) => <li key={x}>{x}</li>)}</ol><p className={css.lab}>For example</p><blockquote>{e.title && <b>{e.title}</b>}<p>{e.caption}</p>{!!e.hashtags.length && <p className="dim">{e.hashtags.join(" ")}</p>}{e.firstComment && <p><span className="dim">First comment:</span> {e.firstComment}</p>}</blockquote></div>; })}
        {sect("Where this comes from", `checked ${when.date(b.checked)}`, () => <ul className={css.from}>{b.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer">{s.label}</a></li>)}</ul>)}
      </div>
    </>
  );
}

/** One fact of the book. Your own version takes its place and says so. */
function Fact({ label, value, first, note, help, may, max, onSave }: { label: string; /** Yours, if you changed it. */ value?: string; first: string; note: ReactNode; help?: string; may: boolean; max: number; onSave: (v: string | null) => Promise<string | null> }) {
  const [draft, setDraft] = useState<string | null>(null), [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false), save = async (v: string | null) => { setBusy(true); const w = await onSave(v); setBusy(false); setWhy(w); if (!w) setDraft(null); };
  if (draft !== null) return <form className={css.change} noValidate onSubmit={(e) => { e.preventDefault(); void save(!draft.trim() || draft.trim() === first ? null : draft.trim()); }}><Field label={label} help={help} error={why}><Input autoFocus value={draft} onValue={(v) => { setDraft(v); setWhy(null); }} maxLength={max} bad={!!why} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); setDraft(null); setWhy(null); } }} /></Field><div className="row"><Button onClick={() => { setDraft(null); setWhy(null); }}>Cancel</Button><Button go submit busy={busy}>Save</Button></div></form>;
  return <div><span>{label}</span><div>{value ? <><p><b className={css.mine}>{value}</b></p><p className="dim s">Yours. The book says {first}.</p></> : <><p><b>{first}</b></p><p className="dim s">{note}</p></>}</div>{may && <div className={css.acts}><Button small onClick={() => setDraft(value ?? first)}>Change</Button>{value && <Button small busy={busy} onClick={() => void save(null)}>Put back</Button>}</div>}</div>;
}
