/** Older versions of a script or a page: who changed it and when, what that change did, and bringing one back. The same marks show what somebody else changed. */
import { ArrowLeft } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { read } from "../../../../shared/markdown";
import type { Doc, DocRev } from "../../../../shared/types";
import { Answer, Button, Check, cx, Dialog, sure, toast, Who } from "../../kit";
import { Blocks, pageLook } from "../../kit/md";
import { change, useAct, useQ } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { many } from "../../lib/words";
import { compare, counted } from "./changes";
import css from "./script.module.css";
import { usePhone } from "./Writer";

/** Two versions in one: what came is underlined, what went is struck through. `before` null: just the words. `head`: stands before the count of words. */
function Changes({ before, after, head, count = true }: { before: string | null; after: string; head?: ReactNode; count?: boolean }) {
  const list = useMemo(() => (before === null ? null : compare(before, after)), [before, after]), n = useMemo(() => list && counted(list), [list]), page = useMemo(() => read(after).content!, [after]);
  return (
    <>
      {(head || (count && n)) && <div className={css.counts}>{head}{count && n && (n.added || n.removed ? <>{n.added > 0 && <ins>{many(n.added, "word")} added</ins>}{n.removed > 0 && <del>{many(n.removed, "word")} taken out</del>}</> : <span className="dim">Nothing in the words changed.</span>)}</div>}
      <div className={cx(pageLook.md, pageLook.page)}><Blocks of={list ?? page} /></div>
    </>
  );
}
/** "Mikey's Claude" when a Claude wrote it for him. */
function useBy() { const { name } = usePeople(); return (r: Pick<DocRev, "by" | "via" | "label">) => r.label ?? (r.via === "claude" ? `${name(r.by)}'s Claude` : null); }

export function Versions({ doc, title, onClose }: { doc: Pick<Doc, "id" | "body" | "changedAt" | "changedBy" | "changedVia" | "changedLabel">; title: string; onClose: () => void }) {
  const space = useSpace(), when = useWhen(), by = useBy(), phone = usePhone(), q = useQ("doc.history", { id: doc.id }), [at, setAt] = useState<string | null>(phone ? null : "now"), [marked, setMarked] = useState(true);
  const back = useAct("doc.restore", { done: () => { onClose(); toast("That version is back.", { label: "Undo", go: () => void change(space.id, "doc.save", { id: doc.id, body: doc.body, keep: true }) }); } });
  // For words that should never have been here: emptying a page alone would leave them in this list.
  const forget = useAct("doc.forget", { done: () => { setAt(phone ? null : "now"); toast("The older versions are gone."); } }), drop = async () => { if (await sure({ title: "Delete all older versions?", text: "Only the page as it is now stays. You can't get them back.", yes: "Delete them", danger: true })) void forget.run({ id: doc.id }); };
  const row = (id: string, r: Pick<DocRev, "by" | "via" | "label" | "at">, now?: boolean) => <li key={id}><button type="button" aria-current={at === id || undefined} onClick={() => setAt(id)}><span className={css.says}><b>{now ? "Now" : when.at(r.at)}</b><span className={css.meta}><Who id={r.by} label={by(r)} />{now && <span>{when.ago(r.at)}</span>}</span></span></button></li>;
  const list = <Answer of={q} lines={4}>{(l) => <><ul className={cx(css.list, css.revs)} aria-label="Versions">{row("now", { by: doc.changedBy, via: doc.changedVia, label: doc.changedLabel ?? null, at: doc.changedAt }, true)}{l.map((r) => row(r.id, r))}</ul>{!l.length ? <p className="s dim">Older versions show here once it has been changed.</p> : space.may.own && <Button text small busy={forget.busy} onClick={() => void drop()}>Delete the older versions</Button>}</>}</Answer>;
  return (
    <Dialog wide className={css.versions} title={title} onClose={onClose} foot={at && at !== "now" && space.may.edit ? <Button go busy={back.busy} onClick={() => void back.run({ id: doc.id, revId: at })}>Bring this one back</Button> : undefined}>
      {phone ? (at ? <><Button bare small icon={ArrowLeft} onClick={() => setAt(null)}>All versions</Button><One id={doc.id} at={at} marked={marked} onMarked={setMarked} /></> : list) : <div className={css.sides}><div>{list}</div><div>{at && <One id={doc.id} at={at} marked={marked} onMarked={setMarked} />}</div></div>}
    </Dialog>
  );
}
function One({ id, at, marked, onMarked }: { id: string; at: string; marked: boolean; onMarked: (on: boolean) => void }) {
  const q = useQ("doc.version", { id, ...(at === "now" ? {} : { revId: at }) }, { keep: true });
  return <Answer of={q} lines={6}>{(v) => <Changes before={marked ? v.before : null} after={v.body} head={v.before !== null && <Check checked={marked} onChecked={onMarked}>Show what changed</Check>} />}</Answer>;
}

/** Somebody else changed the same words: what taking theirs would do to mine. */
export function Theirs({ who, mine, theirs, onUse, onKeep, onClose }: { who: ReactNode; mine: string; theirs: string; onUse: () => void; onKeep: () => void; onClose: () => void }) {
  return <Dialog wide title={<>{who} wrote this</>} onClose={onClose} foot={<><Button onClick={onUse}>Use theirs</Button><Button go onClick={onKeep}>Keep mine</Button></>}><p className="dim">Underlined is theirs, struck through is yours. Both stay in Older versions.</p><Changes before={mine} after={theirs} count={false} /></Dialog>;
}
