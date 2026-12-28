/**
 * Formatted words (scripts, pages, write-ups) shown to read. The text is read into blocks and each block is drawn by itself, so
 * whatever is in it, it can only ever become words, never web code.
 */
import { Bookmark, Clapperboard, FileText, Paperclip, Shapes, type LucideIcon } from "lucide-react";
import { createElement, memo, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { addressesIn, isWeb, read, type Block } from "../../../shared/markdown";
import { readAddress, type Placed, type Ref } from "../../../shared/page";
import { useQ } from "../lib/hub";
import { cx } from "./controls";
import css from "./md.module.css";

/** What each thing in a page is called, and its sign. */
export const PLACED_NAMES: Record<Placed, string> = { swipe: "Example", video: "Video", board: "Whiteboard", page: "Page", file: "File" };
export const PLACED_ICON: Record<Placed, LucideIcon> = { swipe: Bookmark, video: Clapperboard, board: Shapes, page: FileText, file: Paperclip };
/** Where a thing lives in the hub. Files have no page of their own. */
export const placeOf = (what: Placed, id: string): string | null => (what === "swipe" ? `/swipe?open=${id}` : what === "file" ? null : `/${what}/${id}`);

const outside = { target: "_blank", rel: "noreferrer nofollow" } as const;
/** A file's address runs out after a while, so it is asked for when it is shown, and again before it is too old. `again`: it didn't load. A new address is asked for once in a while, so a broken file doesn't ask for ever. */
export function useFile(id: string) {
  const q = useQ("file.links", { ids: [id] }, { every: 40 * 60_000 }), last = useRef(0), [bad, setBad] = useState<string | null>(null), url = q.data?.[id] ?? null;
  return { url, gone: q.data ? !q.data[id] : false, /** This address doesn't work, and there is no newer one. */ broken: !!url && url === bad, again: () => { setBad(url); if (Date.now() - last.current > 30_000) { last.current = Date.now(); void q.refetch(); } } };
}
function FileLink({ id, children }: { id: string; children: ReactNode }) { const { url } = useFile(id); return url ? <a href={url} {...outside}>{children}</a> : <>{children}</>; }
function Picture({ id, name }: { id: string; name: string }) { const { url, gone, broken, again } = useFile(id); return url && !broken ? <img src={url} alt={name} loading="lazy" onError={again} /> : <span className={css.hole}>{gone ? `The picture "${name}" is gone.` : broken ? `The picture "${name}" can't be shown right now.` : ""}</span>; }

/** A placed thing by name, going to where it lives. */
function Named({ of: { what, id, name } }: { of: Ref }) {
  const I = PLACED_ICON[what], to = placeOf(what, id), inner = <><I aria-hidden />{name}</>;
  return to ? <Link className={css.ref} href={to} title={PLACED_NAMES[what]}>{inner}</Link> : <span className={css.ref}><FileLink id={id}>{inner}</FileLink></span>;
}

const TAGS: Record<string, string> = { bold: "strong", italic: "em", strike: "s", code: "code", added: "ins", removed: "del" };
/** The words of one line. Neighbours with the same formatting are one piece, so a link with a bold word in it stays one link. */
function words(nodes: readonly Block[] | undefined, deep = 0, linked = false): ReactNode[] {
  const out: ReactNode[] = [];
  for (let i = 0; i < (nodes?.length ?? 0);) {
    const n = nodes![i]!, m = n.marks?.[deep], k = i;
    if (n.type === "hardBreak") { out.push(<br key={i} />); i++; continue; }
    if (!m) { out.push(...(linked ? [n.text] : plain(n.text ?? "", i))); i++; continue; }
    const same = JSON.stringify(m); while (i < nodes!.length && JSON.stringify(nodes![i]!.marks?.[deep]) === same) i++;
    const inner = (l: boolean) => words(nodes!.slice(k, i), deep + 1, linked || l);
    if (m.type !== "link") { out.push(createElement(TAGS[m.type] ?? "span", { key: k }, ...inner(m.type === "code"))); continue; }
    const href = String(m.attrs!.href), to = readAddress(href), place = to && placeOf(to.what, to.id), title = (m.attrs!.title as string | null) ?? undefined;
    out.push(place ? <Link key={k} href={place} title={title}>{inner(true)}</Link> : to ? <FileLink key={k} id={to.id}>{inner(true)}</FileLink> : isWeb(href) ? <a key={k} href={href} title={title ?? href} {...outside}>{inner(true)}</a> : <span key={k}>{inner(false)}</span>);
  }
  return out;
}
/** Web addresses standing in plain words can be opened too. */
function plain(text: string, key: number): ReactNode[] {
  const found = addressesIn(text); if (!found.length) return [text]; const out: ReactNode[] = []; let at = 0;
  for (const a of found) { out.push(text.slice(at, a.from), <a key={`${key}-${a.from}`} href={a.href} {...outside}>{text.slice(a.from, a.to)}</a>); at = a.to; }
  return [...out, text.slice(at)];
}

/** Draws blocks. `placed` draws an example, a video… its own way (as a card). Without it they are named links. */
export function Blocks({ of, placed }: { of: readonly Block[]; placed?: (r: Ref) => ReactNode }) {
  const one = (b: Block, i: number): ReactNode => {
    const all = () => run(b.content ?? []), a = b.attrs ?? {}, change = a.change as "added" | "removed" | undefined;
    const block = (): ReactNode => {
      switch (b.type) {
        case "paragraph": return b.content ? <p key={i}>{words(b.content)}</p> : <p key={i} className={css.empty} />;
        case "heading": return createElement(`h${Number(a.level)}`, { key: i }, ...words(b.content));
        case "bulletList": return <ul key={i}>{all()}</ul>;
        case "orderedList": return <ol key={i} start={Number(a.start ?? 1)}>{all()}</ol>;
        case "taskList": return <ul key={i} className={css.ticks}>{all()}</ul>;
        case "listItem": return <li key={i} className={change && css[change]}>{all()}</li>;
        case "taskItem": return <li key={i} className={cx(a.checked === true && css.done, change && css[change])}><input type="checkbox" checked={!!a.checked} disabled aria-label={a.checked ? "Done" : "To do"} /><div>{all()}{a.ticked ? <ins className={css.ticked}>{a.ticked === "on" ? "Ticked off" : "Opened again"}</ins> : null}</div></li>;
        case "blockquote": return <blockquote key={i}>{all()}</blockquote>;
        case "codeBlock": return <pre key={i}><code>{b.content?.[0]?.text}</code></pre>;
        case "horizontalRule": return <hr key={i} />;
        case "table": return <div key={i} className={css.table}><table><tbody>{all()}</tbody></table></div>;
        case "tableRow": return <tr key={i} className={change && css[change]}>{all()}</tr>;
        case "tableHeader": case "tableCell": return createElement(b.type === "tableHeader" ? "th" : "td", { key: i, ...(a.align ? { style: { textAlign: a.align as "left" } } : {}) }, ...words(b.content));
        case "placed": { const r = a as unknown as Ref; return <div key={i} className={css.placed}>{placed ? placed(r) : r.what === "file" && r.picture ? <Picture id={r.id} name={r.name} /> : <Named of={r} />}</div>; }
        default: return null;
      }
    };
    return block();
  };
  /** Blocks under each other that all came, or all went, stand in one box. */
  const changeOf = (b: Block) => (/^(listItem|taskItem|tableRow)$/.test(b.type) ? null : (b.attrs?.change as "added" | "removed" | undefined) ?? null);
  const run = (list: readonly Block[]): ReactNode[] => { const out: ReactNode[] = []; for (let i = 0; i < list.length;) { const c = changeOf(list[i]!), k = i; if (!c) { out.push(one(list[i]!, i++)); continue; } while (i < list.length && changeOf(list[i]!) === c) i++; out.push(<div key={k} className={css[c]}><b className={css.sign}>{c === "added" ? "Added" : "Taken out"}</b>{list.slice(k, i).map(one)}</div>); } return out; };
  return <>{run(of)}</>;
}
/** `page`: the size of a page you came to read, not of a note in a corner. */
export const Md = memo(function Md({ children, page, placed }: { children: string; page?: boolean; placed?: (r: Ref) => ReactNode }) {
  const blocks = useMemo(() => read(children).content!, [children]);
  return <div className={cx(css.md, page && css.page)}><Blocks of={blocks} placed={placed} /></div>;
});
export { css as pageLook };
