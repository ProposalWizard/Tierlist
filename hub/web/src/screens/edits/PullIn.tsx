/** "Pull in": every video that is planned, being made or finished. One tap brings it to Edits, a second tap puts it back where it was, and the window stays open for the next one. */
import { useDeferredValue, useMemo, useState } from "react";
import { FORMATS, STAGE_NAMES, type Stage } from "../../../../shared/lists";
import { clip } from "../../../../shared/time";
import type { VideoCard } from "../../../../shared/types";
import { Answer, Button, cx, Dialog, SearchBox, Tabs, Thumb } from "../../kit";
import { useQ } from "../../lib/hub";
import { useWhen } from "../../lib/me";
import { useEdits } from "../plan/bits";
import { plain } from "../plan/order";
import css from "./edits.module.css";

const PARTS = [["planned", "Planned", ["idea", "script"]], ["making", "In progress", ["making"]], ["ready", "Ready to upload", ["ready"]]] as const satisfies readonly (readonly [string, string, readonly Stage[]])[];
type Part = (typeof PARTS)[number][0];
export function PullIn({ onClose }: { onClose: () => void }) {
  const q = useQ("videos.list", {}), when = useWhen(), edits = useEdits(), [part, setPart] = useState<Part | null>(null), [word, setWord] = useState(""), late = useDeferredValue(word), [from, setFrom] = useState<ReadonlyMap<string, Stage>>(new Map());
  const by = useMemo(() => {
    // One that was pulled in just now keeps its place, so a slip can be put right with the same tap.
    const home = (v: VideoCard) => { const s = v.stage === "review" ? from.get(v.id) : v.stage; return PARTS.find((p) => (p[2] as readonly Stage[]).includes(s!))?.[0]; }, m = new Map<Part, VideoCard[]>(PARTS.map((p) => [p[0], []]));
    // Finished ones whose film is here stand before the ones that still need it.
    for (const v of q.data ?? []) { const p = v.archivedAt ? undefined : home(v); if (p) m.get(p)!.push(v); }
    for (const l of m.values()) l.sort((a, b) => a.num - b.num); m.get("ready")!.sort((a, b) => Number(!a.latest) - Number(!b.latest) || a.num - b.num); return m;
  }, [q.data, from]);
  const words = plain(late).split(/\s+/).filter(Boolean), open = part ?? PARTS.find((p) => by.get(p[0])!.length)?.[0] ?? "planned", rows = words.length ? PARTS.flatMap((p) => by.get(p[0])!).filter((v) => { const t = plain(`${v.code} ${v.num} ${v.title} ${v.series ?? ""}`); return words.every((w) => t.includes(w)); }) : by.get(open)!;
  const press = (v: VideoCard) => { const was = v.stage === "review" ? from.get(v.id) : undefined; setFrom((m) => { const n = new Map(m); if (was) n.delete(v.id); else n.set(v.id, v.stage); return n; }); edits.set(v, { stage: was ?? "review" }); };
  const says = (v: VideoCard) => [words.length > 0 && STAGE_NAMES[from.get(v.id) ?? v.stage], v.planDate && `For ${when.day(v.planDate).replace(/^To/, "to")}`, v.latest ? v.latest.seconds != null && clip(v.latest.seconds) : (from.get(v.id) ?? v.stage) === "ready" && "Film not here yet"].filter(Boolean).join(", ") || v.series;
  return (
    <Dialog wide title="Pull in" onClose={onClose} className={css.pull} foot={<Button go onClick={onClose}>Done</Button>}>
      <div className={css.top}><SearchBox data-first value={word} onValue={setWord} label="Search by title or number" />{!words.length && <Tabs label="Where it is now" value={open} onValue={setPart} options={PARTS.map((p) => ({ value: p[0], label: p[1], count: by.get(p[0])!.length }))} />}</div>
      <Answer of={q} lines={8}>{() => (rows.length ? FORMATS.map((k) => { const l = rows.filter((v) => v.kind === k.kind); return l.length > 0 && (
        <section key={k.kind} aria-label={k.name}><h3>{k.name} <span>{l.length}</span></h3>
          <ul className={css.rows}>{l.map((v) => { const on = v.stage === "review", s = says(v); return <li key={v.id}><button type="button" aria-pressed={on} onClick={() => press(v)}><Thumb src={v.poster} title={v.title} kind={v.kind} words={false} className={cx(css.mini, v.kind === "long" && css.flat)} /><span><b>{v.code} {v.title}</b>{s && <small>{s}</small>}</span><i className={cx(on && css.on)}>{on ? "On Edits" : "Pull in"}</i></button></li>; })}</ul>
        </section>); }) : <p className="dim">{words.length ? "Nothing has that in its title." : "Nothing here right now."}</p>)}</Answer>
    </Dialog>
  );
}
