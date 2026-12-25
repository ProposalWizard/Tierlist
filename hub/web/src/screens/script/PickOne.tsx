/** Picks one of our videos, a whiteboard or a page: to put into the text, or to say which video a page belongs to. */
import { Check, Plus } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Answer, Button, cx, Dialog, Field, Input, SearchBox, StageMark, Thumb } from "../../kit";
import { PLACED_ICON } from "../../kit/md";
import { useAct, useQ } from "../../lib/hub";
import { useSpace, useWhen } from "../../lib/me";
import css from "./script.module.css";

export interface Picked { id: string; name: string }
type What = "video" | "board" | "page";
interface Row extends Picked { sign: ReactNode; line: ReactNode }
const TITLES: Record<What, string> = { video: "One of our videos", board: "Whiteboard", page: "Page" }, STEP = 60;
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Draws a long list a piece at a time. */
function useMore(): [number, (el: HTMLElement | null) => void] {
  const [n, setN] = useState(STEP), eye = useRef<IntersectionObserver | null>(null);
  return [n, useCallback((el: HTMLElement | null) => { eye.current?.disconnect(); if (el) (eye.current = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) setN((x) => x + STEP); }, { rootMargin: "600px 0px" })).observe(el); }, [])];
}
/** The arrow keys go through the list, and from its first line back to the search box. */
const walk = (e: KeyboardEvent<HTMLElement>) => {
  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; const all = [...e.currentTarget.querySelectorAll<HTMLElement>("button")], i = all.indexOf(e.target as HTMLElement); if (i < 0) return; e.preventDefault();
  (all[i + (e.key === "ArrowDown" ? 1 : -1)] ?? (i ? null : e.currentTarget.closest("dialog")?.querySelector<HTMLElement>("input")))?.focus();
};
interface PickProps { title?: string; onPick: (p: Picked | null) => void; onClose: () => void; /** A first line that means "none of these". */ none?: string; /** The one it is now. */ now?: string | null; /** Leave this one out: a page can't be put into itself. */ not?: string; /** A new page belongs to this video. */ videoId?: string | null }
export function PickOne({ what, title, onPick, onClose, none, now, not, videoId }: PickProps & { what: What }) {
  const { may } = useSpace(), [q, setQ] = useState(""), [naming, setNaming] = useState(false), [n, more] = useMore(), pick = (p: Picked | null) => { onClose(); onPick(p); };
  const list = (rows: Row[]) => (
    <>
      {rows.length || (none && !q) ? <ul className={cx(css.list, css.things)} onKeyDown={walk}>
        {none && !q && <li><button type="button" onClick={() => pick(null)}><span className={css.sign} /><span className={css.says}><b>{none}</b></span>{now === null && <Check aria-label="Now" />}</button></li>}
        {rows.slice(0, n).map((r) => <li key={r.id}><button type="button" onClick={() => pick(r)}><span className={css.sign}>{r.sign}</span><span className={css.says}><b>{r.name}</b><span className={css.meta}>{r.line}</span></span>{now === r.id && <Check aria-label="Now" />}</button></li>)}
      </ul> : <p className="dim">{q ? `Nothing matches "${q}".` : what === "video" ? "There are no videos yet." : what === "board" ? "There are no whiteboards yet." : "There are no other pages yet."}</p>}
      {rows.length > n && <div ref={more} key={n} style={{ height: 1 }} />}
    </>
  );
  if (naming && what !== "video") return <NewOne what={what} start={q} videoId={videoId ?? null} onBack={() => setNaming(false)} onClose={onClose} onMade={pick} />;
  return (
    <Dialog wide title={title ?? TITLES[what]} onClose={onClose} foot={what !== "video" && may.edit ? <Button icon={Plus} onClick={() => setNaming(true)}>{what === "board" ? "New whiteboard" : "New page"}</Button> : undefined}>
      <SearchBox value={q} onValue={setQ} label="Search" autoFocus={!matchMedia("(pointer: coarse)").matches} onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "Enter") { e.preventDefault(); const first = e.currentTarget.closest("dialog")?.querySelector<HTMLElement>("li button"); if (e.key === "Enter" && q) first?.click(); else first?.focus(); } }} />
      {what === "video" ? <Videos q={q} not={not}>{list}</Videos> : <Notes what={what} q={q} not={not}>{list}</Notes>}
    </Dialog>
  );
}
interface ListOf { q: string; not?: string; children: (rows: Row[]) => ReactNode }
function Videos({ q, not, children }: ListOf) {
  const list = useQ("videos.list", {}), words = plain(q).split(/\s+/).filter(Boolean);
  const rows = useMemo(() => list.data && [...list.data].sort((a, b) => b.num - a.num).filter((v) => v.id !== not && words.every((w) => plain(`${v.code} ${v.title}`).includes(w))).map((v): Row => ({ id: v.id, name: v.title, sign: <Thumb src={v.poster} title={v.title} kind={v.kind} words={false} />, line: <><span className="nums">{v.code}</span><StageMark stage={v.stage} /></> })), [list.data, q, not]); // eslint-disable-line react-hooks/exhaustive-deps
  return <Answer of={list} lines={6}>{() => children(rows ?? [])}</Answer>;
}
function Notes({ what, q, not, children }: ListOf & { what: "board" | "page" }) {
  const when = useWhen(), [asked, setAsked] = useState(""), I = PLACED_ICON[what]; useEffect(() => { const t = setTimeout(() => setAsked(q.trim()), 200); return () => clearTimeout(t); }, [q]);
  const list = useQ("notebook.list", { inside: true, ...(asked ? { q: asked } : {}) }, { keep: true });
  return <Answer of={list} lines={6}>{(l) => children(l.rows.filter((r) => r.type === what && r.id !== not).map((r): Row => ({ id: r.id, name: r.title, sign: <I aria-hidden />, line: <>{r.video && <span className="cut">{r.video.code} {r.video.title}</span>}<span>{when.ago(r.at)}</span></> })))}</Answer>;
}
/** Asks for a name and makes it. */
export function NewOne({ what, start = "", videoId, onMade, onBack, onClose }: { what: "board" | "page"; start?: string; videoId: string | null; onMade: (p: Picked) => void; onBack?: () => void; onClose: () => void }) {
  const [name, setName] = useState(start), [why, setWhy] = useState<string | null>(null), page = useAct("doc.save", { failed: setWhy }), board = useAct("board.create", { failed: setWhy }), busy = page.busy || board.busy;
  const make = async () => { const t = name.trim(); if (busy) return; if (!t) { setWhy("Give it a name."); return; } const r = what === "page" ? await page.run({ kind: "page", title: t, videoId }) : await board.run({ title: t }); if (r) onMade({ id: r.id, name: r.title }); };
  return <Dialog title={what === "page" ? "New page" : "New whiteboard"} onClose={onClose} onSubmit={() => void make()} foot={<><Button onClick={onBack ?? onClose}>{onBack ? "Back" : "Cancel"}</Button><Button go submit busy={busy}>Make it</Button></>}><Field label="Name" error={why}><Input data-first value={name} onValue={(v) => { setName(v); setWhy(null); }} maxLength={120} enterKeyHint="done" /></Field></Dialog>;
}
