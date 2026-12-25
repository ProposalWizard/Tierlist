/** What a video is: its stage, who does it, its format, hook, series, audience and day. On a computer one row, on a phone one line that opens them all. */
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { KIND_NAMES } from "../../../../shared/lists";
import type { VideoCard } from "../../../../shared/types";
import { Button, cx, Dialog, StageMark } from "../../kit";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { Fields, useNarrow, type Edits } from "../plan/bits";
import { rowOf } from "../plan/order";
import css from "./video.module.css";

export function Facts({ v, edits }: { v: VideoCard; edits: Edits }) {
  const narrow = useNarrow(), { may } = useSpace(), when = useWhen(), people = usePeople(), [open, setOpen] = useState(false), close = () => setOpen(false), r = rowOf(v, when.tz, when.today);
  if (!narrow) return <div className={cx(css.facts, !may.edit && css.read)}><Fields v={v} edits={edits} row /></div>;
  return (
    <>
      <button type="button" className={css.line} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span><StageMark stage={v.stage} /><i>{KIND_NAMES[v.kind]}</i>{v.who && <i>{people.name(v.who)}</i>}<i className={cx(r.late && css.late)}>{r.day ? `${r.late ? "Late, " : ""}${when.day(r.day)}${r.time ? ` ${r.time}` : ""}` : "No date"}</i></span><ChevronDown aria-hidden />
      </button>
      {open && <Dialog title={v.code} onClose={close} onSubmit={close} foot={<Button go submit>Done</Button>}><div className={css.two}><Fields v={v} edits={edits} /></div></Dialog>}
    </>
  );
}
