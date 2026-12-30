/** Which shorts belong to a YouTube video, or which YouTube video a short goes with. One tap ties them, a second tap lets go, and the window stays open. */
import { Plus } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { STAGE_NAMES } from "../../../../shared/lists";
import type { VideoCard } from "../../../../shared/types";
import { Answer, Button, cx, Dialog, SearchBox, Thumb } from "../../kit";
import { useQ } from "../../lib/hub";
import { useEdits } from "../plan/bits";
import { plain } from "../plan/order";
import list from "../edits/edits.module.css";
import css from "./family.module.css";

export function Together({ v, onClose, onNew }: { v: VideoCard; onClose: () => void; /** Only from a YouTube video: a short that isn't there yet. */ onNew?: () => void }) {
  const long = v.kind === "long", q = useQ("videos.list", {}), edits = useEdits(), [word, setWord] = useState(""), late = useDeferredValue(word), all = q.data, me = all?.find((x) => x.id === v.id) ?? v;
  const tied = (x: VideoCard) => (long ? x.partOf === v.id : me.partOf === x.id), [was, setWas] = useState<ReadonlySet<string> | null>(null);
  // Those that belong to it when the window opens stand first and stay there, so a slip can be put right with the same tap.
  if (all && !was) setWas(new Set(all.filter(tied).map((x) => x.id)));
  const words = plain(late).split(/\s+/).filter(Boolean), names = useMemo(() => new Map((all ?? []).map((x) => [x.id, x.code])), [all]);
  const rows = useMemo(() => (all ?? []).filter((x) => !x.archivedAt && x.id !== v.id && (x.kind === "long") !== long).filter((x) => { const t = plain(`${x.code} ${x.num} ${x.title} ${x.series ?? ""}`); return words.every((w) => t.includes(w)); }).sort((a, b) => a.num - b.num || b.kind.localeCompare(a.kind)), [all, long, v.id, late]); // eslint-disable-line react-hooks/exhaustive-deps
  const press = (x: VideoCard) => (long ? edits.set(x, { partOf: tied(x) ? null : v.id }) : edits.set(me, { partOf: tied(x) ? null : x.id }));
  const parts = [[long ? "Belong to it" : "It goes with", rows.filter((x) => was?.has(x.id))], ["Not out yet", rows.filter((x) => !was?.has(x.id) && x.stage !== "posted")], ["Out", rows.filter((x) => !was?.has(x.id) && x.stage === "posted")]] as const;
  return (
    <Dialog wide title={long ? `Shorts of ${v.code}` : `${v.code} goes with`} onClose={onClose} className={css.pick} foot={<Button go onClick={onClose}>Done</Button>}>
      <div className={css.head}><SearchBox data-first value={word} onValue={setWord} label="Search by title or number" />{onNew && <Button icon={Plus} onClick={onNew}>New short</Button>}</div>
      <Answer of={q} lines={8}>{() => (rows.length ? parts.map(([name, l]) => l.length > 0 && (
        <section key={name} aria-label={name} className={css.part}><h3>{name} <span>{l.length}</span></h3>
          <ul className={list.rows}>{l.map((x) => { const on = tied(x), other = long && x.partOf && x.partOf !== v.id ? names.get(x.partOf) : null; return <li key={x.id}><button type="button" aria-pressed={on} onClick={() => press(x)}><Thumb src={x.poster} title={x.title} kind={x.kind} words={false} className={cx(list.mini, x.kind === "long" && list.flat)} /><span><b>{x.code} {x.title}</b><small>{other ? `Goes with ${other} now` : STAGE_NAMES[x.stage]}</small></span><i className={cx(on && list.on)}>{on ? "Added" : "Add"}</i></button></li>; })}</ul>
        </section>)) : <p className="dim">{words.length ? "Nothing has that in its title." : long ? "There is no short yet." : "There is no YouTube video yet."}</p>)}</Answer>
    </Dialog>
  );
}
