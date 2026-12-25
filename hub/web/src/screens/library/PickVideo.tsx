/** Choosing a video from all of them: type a few letters or the number. */
import { Plus } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { KIND_NAMES } from "../../../../shared/lists";
import type { VideoCard } from "../../../../shared/types";
import { Button, Dialog, SearchBox, Thumb } from "../../kit";
import css from "./library.module.css";

const plain = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f'’]/g, "");
export function PickVideo({ videos, onPick, onNew, onClose, title = "Which video is it?" }: { videos: readonly VideoCard[]; onPick: (id: string) => void; /** Shows "New video" on top. */ onNew?: () => void; onClose: () => void; title?: string }) {
  const [q, setQ] = useState(""), late = useDeferredValue(q), found = useMemo(() => { const w = plain(late).split(/\s+/).filter(Boolean); return videos.filter((v) => { const t = plain(`${v.code} ${v.num} ${v.title} ${v.series ?? ""}`); return w.every((x) => t.includes(x)); }); }, [videos, late]);
  // Outside the window that opened it: a form inside a form would send the page itself away.
  return createPortal(
    <Dialog title={title} onClose={onClose} onSubmit={() => found[0] && q.trim() && onPick(found[0].id)} className={css.choose}>
      <SearchBox data-first autoFocus value={q} onValue={setQ} label="Search by title or number" />
      {onNew && !q.trim() && <Button icon={Plus} onClick={onNew}>New video</Button>}
      <ul className={css.found}>
        {found.slice(0, 60).map((v) => <li key={v.id}><button type="button" onClick={() => onPick(v.id)}><Thumb src={v.poster} title={v.title} kind={v.kind} words={false} className={css.mini} /><span><b>{v.code} {v.title}</b><small>{KIND_NAMES[v.kind]}, {v.latest ? `version ${v.latest.n}` : "no file yet"}</small></span></button></li>)}
        {!found.length && <li className="dim">Nothing has that in its title.</li>}
        {found.length > 60 && <li className="dim">Type a few letters to find the other {found.length - 60}.</li>}
      </ul>
    </Dialog>, document.body,
  );
}
