/** One box that finds anything in the profile. Opens with Ctrl K, ⌘ K or the menu. */
import { FileText, Handshake, Shapes } from "lucide-react";
import { useDeferredValue, useState, type ReactNode } from "react";
import { Link } from "wouter";
import { Answer, Dialog, PlatformMark, SearchBox, StageMark, Thumb } from "../kit";
import { useQ } from "../lib/hub";
import { videoHref } from "../lib/video";
import css from "./shell.module.css";

export function Find({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState(""), word = useDeferredValue(q.trim()), found = useQ("find", { q: word }, { on: word.length > 0, keep: true });
  const part = (title: string, rows: { id: string; href: string; mark: ReactNode; name: string; under?: ReactNode }[]) => rows.length > 0 && <section key={title}><h3>{title}</h3>{rows.map((r) => <Link key={r.id} href={r.href} onClick={onClose}>{r.mark}<span><b className="cut" style={{ display: "block", fontWeight: 600 }}>{r.name}</b>{r.under && <small className="dim">{r.under}</small>}</span></Link>)}</section>;
  return (
    <Dialog title="Find anything" onClose={onClose} wide>
      <SearchBox label="Search videos, examples, scripts, partners" value={q} onValue={setQ} autoFocus onKeyDown={(e) => { if (e.key === "Enter") (e.currentTarget.closest("dialog")?.querySelector(`.${css.found} a`) as HTMLElement | null)?.click(); }} />
      <div className={css.found}>
        {!word ? <p className="dim">Titles, codes, notes, the words in scripts and on whiteboards, and what Claude saw in an example.</p> : (
          <Answer of={found}>{(r) => {
            const none = !r.videos.length && !r.swipes.length && !r.pages.length && !r.boards.length && !r.partners.length;
            return none ? <p className="dim">Nothing has “{word}” in it.</p> : <>
              {part("Videos", r.videos.map((v) => ({ id: v.id, href: videoHref(v), mark: <Thumb src={v.poster} title={v.title} kind={v.kind} words={false} style={{ width: 62, height: 40 }} />, name: `${v.code} ${v.title}`, under: <StageMark stage={v.stage} /> })))}
              {part("Swipe file", r.swipes.map((s) => ({ id: s.id, href: `/swipe?open=${s.id}`, mark: <PlatformMark platform={s.platform} size={22} />, name: s.title, under: s.author })))}
              {part("Scripts and pages", r.pages.map((d) => ({ id: d.id, href: d.videoId ? `/video/${d.videoId}?tab=script` : `/page/${d.id}`, mark: <FileText size={22} aria-hidden />, name: d.title, under: d.kind === "script" ? "Script" : "Page" })))}
              {part("Whiteboards", r.boards.map((b) => ({ id: b.id, href: (b.videoId ? `/video/${b.videoId}?tab=board` : `/board/${b.id}`) + (b.thing ? `${b.videoId ? "&" : "?"}thing=${b.thing}` : ""), mark: <Shapes size={22} aria-hidden />, name: b.code ? `${b.code} ${b.title}` : b.title, under: b.words })))}
              {part("Partners", r.partners.map((p) => ({ id: p.id, href: `/swipe?view=partners&open=${p.id}`, mark: <Handshake size={22} aria-hidden />, name: p.name })))}
            </>;
          }}</Answer>
        )}
      </div>
    </Dialog>
  );
}
