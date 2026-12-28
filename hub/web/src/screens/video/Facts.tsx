/** What a video is: its stage, who does it, its format, hook, series, audience and day. On a computer one row, on a phone one line that opens them all. */
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { STAGE_NAMES } from "../../../../shared/lists";
import type { VideoCard } from "../../../../shared/types";
import { Button, cx, Dialog, StageMark } from "../../kit";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { Fields, useNarrow, type Edits } from "../plan/bits";
import { rowOf } from "../plan/order";
import css from "./video.module.css";

export function Facts({ v, edits }: { v: VideoCard; edits: Edits }) {
  const narrow = useNarrow(), { may } = useSpace(), when = useWhen(), people = usePeople(), [open, setOpen] = useState(false), close = () => setOpen(false), r = rowOf(v, when.tz, when.today);
  if (!narrow) return <div className={cx(css.facts, !may.edit && css.read)}><Fields v={v} edits={edits} row /></div>;
  const who = v.who && people.name(v.who), day = r.day ? `${r.late ? "Late, " : ""}${when.day(r.day)}${r.time ? ` ${r.time}` : ""}` : "No date";
  return (
    <>
      <button type="button" className={css.line} aria-haspopup="dialog" aria-label={`Details: ${[STAGE_NAMES[v.stage], who, day].filter(Boolean).join(", ")}`} onClick={() => setOpen(true)}>
        <span><StageMark stage={v.stage} />{who && <i>{who}</i>}<i className={cx(r.late && css.late)}>{day}</i></span><ChevronDown aria-hidden />
      </button>
      {open && <Dialog title={`Details of ${v.code}`} onClose={close} onSubmit={close} foot={<Button go submit>Done</Button>}><div className={css.two}><Fields v={v} edits={edits} /></div></Dialog>}
    </>
  );
}
