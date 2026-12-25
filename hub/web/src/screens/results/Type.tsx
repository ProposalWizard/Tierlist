/** Numbers for accounts the hub can't read: typed in one row for each post, or pasted from a table. */
import { Check, ClipboardPaste, ExternalLink } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { accountName, posts } from "../../../../shared/reading";
import type { ResultRow } from "../../../../shared/results";
import { COUNTS, readCount, readTable, type Count, type Counts, type Pasted } from "../../../../shared/typed";
import type { Published } from "../../../../shared/types";
import { Button, cx, Dialog, Err, Field, Input, Pick, sure, TextBox, toast } from "../../kit";
import { useAct } from "../../lib/hub";
import { useWhen } from "../../lib/me";
import { full, many } from "../../lib/words";
import { Pic, useNarrow } from "./bits";
import { usePictures, type Seen } from "./look";
import css from "./results.module.css";

const NAMES: Record<Count, string> = { views: "Views", likes: "Likes", comments: "Comments", shares: "Shares", saves: "Saves" }, DAY = 86_400_000;
type Words = Record<Count, string>; const NONE: Words = { views: "", likes: "", comments: "", shares: "", saves: "" };
/** What is typed so far, as numbers. `bad`: the first one that isn't a number. */
const readAll = (w: Words): { n: Counts; bad: Count | null } => { const n: Counts = {}; let bad: Count | null = null; for (const k of COUNTS) { const v = readCount(w[k]); if (v === undefined) bad ??= k; else if (v !== null) n[k] = v; } return { n, bad }; };
/** Newest first: posts with no numbers, and young ones nobody looked at for a week. */
export function dueRows(s: Seen): ResultRow[] { const hand = new Set(s.r.accounts.filter((a) => a.how === "hand" && !a.archivedAt).map((a) => a.id)); return s.r.rows.filter((x) => hand.has(x.accountId) && (x.views == null ? s.g.now - x.at > 0.5 * DAY : s.g.now - x.at < 35 * DAY && s.g.now - (x.numbersAt ?? 0) > 7 * DAY)).sort((a, b) => b.at - a.at); }

/** One post, inside its own window. */
export function TypeOne({ post, onDone }: { post: Published; onDone: () => void }) {
  const [w, setW] = useState(NONE), [why, setWhy] = useState<string | null>(null), save = useAct("published.numbers", { says: "Saved.", failed: setWhy, done: onDone }), low = readAll(w).n.views;
  const go = () => { const { n, bad } = readAll(w); if (bad) { setWhy(`${NAMES[bad]}: type a number, like 1200 or 1.2k.`); return; } if (!Object.keys(n).length) { setWhy("Type at least one number."); return; } void save.run({ id: post.id, ...n }); };
  return <form className={css.typeone} onSubmit={(e) => { e.preventDefault(); go(); }}><div>{COUNTS.map((k, i) => <Field key={k} label={NAMES[k]}><Input inputMode="decimal" autoFocus={i === 0} autoComplete="off" value={w[k]} placeholder={post[k] == null ? "" : full(post[k])} onValue={(v) => { setW({ ...w, [k]: v }); setWhy(null); }} /></Field>)}</div>{why ? <Err>{why}</Err> : low != null && post.views != null && low < post.views ? <small className={css.warnt}>Lower than the {full(post.views)} from last time. Views normally only go up.</small> : <small className="dim">As they are on the site right now. Leave out what you can't see.</small>}<div className="row"><Button go submit busy={save.busy}>Save</Button><Button onClick={onDone}>Cancel</Button></div></form>;
}

export function TypeWindow({ s, onClose }: { s: Seen; onClose: () => void }) {
  // The list stays as it was when it opened, so a row doesn't jump away when it is saved.
  const [due] = useState(() => dueRows(s).map((x) => x.id)), [every, setEvery] = useState(!due.length), [paste, setPaste] = useState(false), hand = useMemo(() => new Set(s.r.accounts.filter((a) => a.how === "hand").map((a) => a.id)), [s]);
  const rows = useMemo(() => { const d = new Set(due); return s.g.rows.filter((x) => (every ? hand.has(x.accountId) : d.has(x.id))).sort((a, b) => b.at - a.at).slice(0, 120); }, [s, due, every, hand]), pictures = usePictures(rows.map((x) => x.videoId)), two = hand.size > 1, narrow = useNarrow();
  // Rows whose numbers aren't safe yet. Closing waits for the ones on their way, and asks about the ones that failed.
  const loose = useRef(new Map<string, Promise<boolean>>()), keep = (id: string, p: Promise<boolean> | null) => { if (p) loose.current.set(id, p); else loose.current.delete(id); };
  const close = async () => { (document.activeElement as HTMLElement | null)?.blur(); const n = (await Promise.all(loose.current.values())).filter((ok) => !ok).length; if (!n || (await sure({ title: `${many(n, "row")} ${n === 1 ? "isn't" : "aren't"} saved`, text: "Close it anyway?", yes: "Close", no: "Stay" }))) onClose(); };
  return (
    <Dialog title="Type in the numbers" wide onClose={() => void close()} foot={<><Button icon={ClipboardPaste} onClick={() => setPaste(true)}>Paste a table</Button><Button go onClick={() => void close()}>Done</Button></>}>
      <p className="dim">Open each post, and type what it says. A row is saved when you leave it.{rows.some((x) => x.views != null) && " Grey is what it said last time."}</p>
      <div className={css.typing} role="table" aria-label="Numbers to type in"><div role="row" className={css.thead}><span role="columnheader">Post</span>{COUNTS.map((k) => <span key={k} role="columnheader">{NAMES[k]}</span>)}<span /></div>{rows.map((x, i) => <TypeRow key={x.id} r={x} first={!i && !narrow} name={two ? accountName(s.g, x.accountId) : null} pictures={pictures} keep={keep} />)}</div>
      {!rows.length && <p>All up to date.</p>}
      {!every && s.g.rows.some((x) => hand.has(x.accountId) && !due.includes(x.id)) && <button type="button" className={css.link} onClick={() => setEvery(true)}>Show the other posts too</button>}
      {paste && <PasteWindow rows={s.g.rows.filter((x) => hand.has(x.accountId))} onClose={() => setPaste(false)} />}
    </Dialog>
  );
}
function TypeRow({ r, first, name, pictures, keep }: { r: ResultRow; first: boolean; name: string | null; pictures: Record<string, string>; keep: (id: string, p: Promise<boolean> | null) => void }) {
  const when = useWhen(), box = useRef<HTMLDivElement>(null), from = useRef<Count | null>(null), [w, setW] = useState(NONE), [state, setState] = useState<"" | "saved" | "bad">(""), [why, setWhy] = useState<string | null>(null), last = useRef(""), save = useAct("published.numbers", { failed: (m) => { setWhy(m); setState("bad"); last.current = ""; } }), { n, bad } = readAll(w), low = n.views != null && r.views != null && state !== "saved" && n.views < r.views;
  const leave = () => {
    if (bad) { setState("bad"); setWhy(`${NAMES[bad]} needs a number, like 1200 or 1.2k.`); keep(r.id, Promise.resolve(false)); return; }
    const key = JSON.stringify(n); if (!Object.keys(n).length) { keep(r.id, null); return; } if (key === last.current) return;
    last.current = key; setWhy(null); keep(r.id, save.run({ id: r.id, ...n }).then((ok) => { if (ok) { setState("saved"); keep(r.id, null); } return !!ok; }));
  };
  // It failed for want of a connection: saved by itself when that is back.
  useEffect(() => { if (state !== "bad" || bad) return; addEventListener("online", leave); return () => removeEventListener("online", leave); });
  // As in a sheet: Tab along a row, then Enter starts the next row in the column this one began in.
  const keys = (e: KeyboardEvent<HTMLInputElement>, k: Count) => { if (e.key === "Tab") { if (!e.shiftKey) from.current ??= k; return; } if (e.key !== "Enter" && e.key !== "ArrowDown" && e.key !== "ArrowUp") return; e.preventDefault(); const to = box.current?.[e.key === "ArrowUp" ? "previousElementSibling" : "nextElementSibling"], next = to?.querySelector<HTMLInputElement>(`[data-k="${e.key === "Enter" ? from.current ?? k : k}"]`); if (next) next.focus(); else if (e.key === "Enter") e.currentTarget.blur(); };
  return (
    <div ref={box} role="row" className={css.trow} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) { from.current = null; leave(); } }}>
      <div role="cell" className={css.post}><Pic r={r} pictures={pictures} /><div><b>{r.title}</b><small>{name && `${name}, `}{when.date(when.dayOf(r.at)).slice(4)}{r.link && /^https?:/.test(r.link) && <a href={r.link} target="_blank" rel="noreferrer" onKeyDown={(e) => { if (/^\d$/.test(e.key)) box.current?.querySelector("input")?.focus(); }}>Open it<ExternalLink size={13} aria-hidden /></a>}</small></div></div>
      {COUNTS.map((k) => <label key={k} role="cell"><span>{NAMES[k]}</span><Input data-k={k} autoFocus={first && k === "views"} aria-label={`${NAMES[k]} of ${r.title}`} inputMode="decimal" autoComplete="off" bad={state === "bad" && bad === k} value={w[k]} placeholder={r[k] == null ? "" : full(r[k])} onValue={(v) => { setW({ ...w, [k]: v }); setState(""); setWhy(null); }} onKeyDown={(e) => keys(e, k)} /></label>)}
      <span role="cell" className={css.mark}>{state === "saved" && <Check size={18} aria-label="Saved" />}</span>
      {(why || low) && <small role="status" className={cx(css.rowsay, why ? css.badt : css.warnt)}>{why ?? `Lower than the ${full(r.views)} from last time. Right?`}</small>}
    </div>
  );
}
/** A table copied from a sheet or a page. Shown first, saved after a look. */
function PasteWindow({ rows, onClose }: { rows: ResultRow[]; onClose: () => void }) {
  const when = useWhen(), narrow = useNarrow(), [text, setText] = useState(""), [mine, setMine] = useState<Record<number, string | null>>({}), got = useMemo(() => readTable(text, rows), [text, rows]), list = got.map((x, i): Pasted => ({ ...x, id: i in mine ? mine[i]! : x.id })), ok = list.filter((x) => x.id), twice = ok.length !== new Set(ok.map((x) => x.id)).size, save = useAct("numbers.save", { done: (r) => { toast(`Saved the numbers of ${posts(r.saved)}.`); onClose(); } });
  const options = useMemo(() => [...rows].sort((a, b) => b.at - a.at).slice(0, 200).map((x) => ({ value: x.id, label: `${x.title.slice(0, 60)} (${when.date(when.dayOf(x.at)).slice(4)})` })), [rows, when]);
  const which = (x: Pasted, i: number) => <Pick aria-label={`Which post is ${x.text}?`} value={x.id} empty="Leave this line out" options={options} onValue={(v) => setMine({ ...mine, [i]: v })} />;
  return (
    <Dialog title="Paste a table" wide onClose={onClose} foot={<><Button onClick={onClose}>Cancel</Button><Button go busy={save.busy} disabled={!ok.length || twice} onClick={() => void save.run({ rows: ok.map((x) => ({ id: x.id!, ...x.numbers })) })}>{ok.length ? `Save ${posts(ok.length)}` : "Save"}</Button></>}>
      <Field label="The table" help="One post on each line: its title or link, then views, likes, comments, shares, saves. A line with those names on top can put them in any order."><TextBox autoFocus rows={7} value={text} onValue={(v) => { setText(v); setMine({}); }} /></Field>
      {twice && <Err>Two lines are the same post. Pick another one, or none, for one of them.</Err>}
      {text.trim() && !list.length && <Err>No numbers found in that.</Err>}
      {list.length > 0 && narrow && <ul className={css.pasted}>{list.map((x, i) => <li key={i}><small className="dim">{x.text}</small>{which(x, i)}<span>{COUNTS.filter((k) => x.numbers[k] != null).map((k) => many(x.numbers[k]!, NAMES[k].slice(0, -1).toLowerCase())).join(", ")}</span></li>)}</ul>}
      {list.length > 0 && !narrow && <div className={css.scroll}><table className={css.same}><thead><tr><th scope="col">Post</th>{COUNTS.map((k) => <th key={k} scope="col">{NAMES[k]}</th>)}</tr></thead><tbody>{list.map((x, i) => <tr key={i}><td><small className="dim">{x.text}</small>{which(x, i)}</td>{COUNTS.map((k) => <td key={k}>{x.numbers[k] == null ? "–" : full(x.numbers[k])}</td>)}</tr>)}</tbody></table></div>}
    </Dialog>
  );
}
