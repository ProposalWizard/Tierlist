/** Saved examples shown somewhere else: beside a script, on a whiteboard. */
import { Plus, X } from "lucide-react";
import { useDeferredValue, useState } from "react";
import type { SwipeView } from "../../../../shared/types";
import { Answer, Button, Dialog, Empty, IconButton, SearchBox, toast } from "../../kit";
import { useQ } from "../../lib/hub";
import { useSpace } from "../../lib/me";
import { Picture, saveSwipe } from "./bits";
import { beatOf, fits, linkOf } from "./find";
import { OneExample } from "./One";
import css from "./swipe.module.css";

/** One example, small. Tapping it opens the example over the page (what Claude saw, and the video itself). */
export function ExampleCard({ swipe: s, onRemove }: { swipe: SwipeView; /** Shows a "take it off" button. */ onRemove?: () => void }) {
  const [open, setOpen] = useState(false), why = s.read?.hook ? beatOf(s.read.hook).words : s.note;
  return (
    <figure className={css.mini}>
      <button type="button" onClick={() => setOpen(true)} title={s.title}><Picture of={s} /><b>{s.title}</b>{why && <p className="s dim">{why}</p>}</button>
      {onRemove && <IconButton small icon={X} label={`Take off ${s.title}`} className={css.off} onClick={onRemove} />}
      {open && <OneExample id={s.id} first={s} onClose={() => setOpen(false)} />}
    </figure>
  );
}

const ANY = { platform: "", tag: "", kind: "", hook: "", read: "" };
/** Picks examples from the swipe file. A link that isn't saved yet can be pasted here too. */
export function PickExamples({ picked, onPick, onClose }: { /** Already picked: these are shown ticked. */ picked: string[]; onPick: (id: string, on: boolean) => void; onClose: () => void }) {
  const q = useQ("swipes.list", {}), space = useSpace(), [find, setFind] = useState(""), slow = useDeferredValue(find), [busy, setBusy] = useState(false), on = new Set(picked), link = linkOf(find);
  // Picked ones first, as they were when the window opened: nothing jumps while you tick.
  const [first] = useState(() => new Set(picked));
  const keep = async () => { if (!link || busy) return; setBusy(true); const r = await saveSwipe(space.id, { url: link }, toast.bad); setBusy(false); if (r) { onPick(r.id, true); setFind(""); toast("Saved and picked."); } };
  return (
    <Dialog title="Pick examples" onClose={onClose} wide foot={<Button go onClick={onClose}>{picked.length ? `Done, ${picked.length} picked` : "Done"}</Button>}>
      <SearchBox autoFocus label="Search, or paste a link" value={find} onValue={setFind} onKeyDown={(e) => { if (e.key === "Enter" && link) { e.preventDefault(); void keep(); } }} />
      <Answer of={q}>{(all) => {
        const list = all.filter((s) => fits(s, { ...ANY, q: slow })).sort((a, b) => Number(first.has(b.id)) - Number(first.has(a.id)));
        if (!list.length) return link && space.may.edit ? <Empty title="Not in the swipe file yet" action={<Button go icon={Plus} busy={busy} onClick={() => void keep()}>Save it and pick it</Button>}>{link}</Empty> : <Empty>{all.length ? "Nothing matches that." : "The swipe file is empty. Paste a link above to save the first one."}</Empty>;
        return <div className={css.picks}>{list.map((s) => <label key={s.id} className={css.pickme}><input type="checkbox" checked={on.has(s.id)} onChange={(e) => onPick(s.id, e.target.checked)} aria-label={s.title} /><Picture of={s} /><b>{s.title}</b></label>)}</div>;
      }}</Answer>
    </Dialog>
  );
}
