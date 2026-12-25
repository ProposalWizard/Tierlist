/** The window with everything that happened to one video: who, what, when, and whose Claude did it. */
import { ArrowUpRight } from "lucide-react";
import { useRef, useState } from "react";
import type { EventRow } from "../../../../shared/types";
import { Button, Dialog, sure, toast, useAccounts, Wait, Who } from "../../kit";
import { read, saying, useAct } from "../../lib/hub";
import { usePeople, useSpace, useWhen } from "../../lib/me";
import { lines } from "./lines";
import type { VideoData } from "./part";
import css from "./video.module.css";

/** The page brings the newest 40 along. */
const FIRST = 40, MORE = 60;
export function History({ data: { video, versions, events }, onClose }: { data: VideoData; onClose: () => void }) {
  const space = useSpace(), when = useWhen(), people = usePeople(), { q, get } = useAccounts(), [older, setOlder] = useState<{ rows: EventRow[]; busy: boolean; all: boolean }>({ rows: [], busy: false, all: events.length < FIRST });
  // Everything seen so far is kept, so a line that is written meanwhile never pushes another one out.
  const seen = useRef(new Map<number, EventRow>()); for (const e of [...older.rows, ...events]) seen.current.set(e.id, e); const known = [...seen.current.values()];
  const list = lines(known, versions, { tz: when.tz, account: (id) => get(id)?.name, person: people.name, video: `${video.code} ${video.title}` }, older.all);
  const more = async () => {
    setOlder((o) => ({ ...o, busy: true }));
    try { const rows = await read(space.id, "events.list", { videoId: video.id, before: Math.min(...known.map((e) => e.id)), limit: MORE }); setOlder({ rows, busy: false, all: rows.length < MORE }); }
    catch (e) { toast.bad(saying(e)); setOlder((o) => ({ ...o, busy: false })); }
  };
  // For a name that should never have stood here.
  const forget = useAct("video.forget", { done: () => { onClose(); toast("The old names and dates are gone."); } }), drop = async () => { if (await sure({ title: "Delete the old names and dates?", text: "Every change to this video's card goes out of its history. Its versions, approvals and posts stay in it. You can't get them back.", yes: "Delete them", danger: true })) void forget.run({ id: video.id }); };
  return (
    <Dialog title={`History of ${video.code}`} onClose={onClose}>
      {!q.data && !q.error ? <Wait lines={5} /> : (
        <ul className={css.past}>{list.map((l) => (
          <li key={l.id}>
            <p>{l.says}{l.link && <a href={l.link} target="_blank" rel="noreferrer">Open it<ArrowUpRight aria-hidden /></a>}</p>{l.more && <blockquote>{l.more}</blockquote>}
            <small><Who id={l.by} label={l.label} /><span title={when.ago(l.at)}>{when.at(l.at)}</span></small>
          </li>))}</ul>
      )}
      {!older.all && <Button busy={older.busy} onClick={() => void more()}>Show what was before</Button>}
      {space.may.own && known.some((e) => e.kind === "changed") && <Button text small className={css.wipe} busy={forget.busy} onClick={() => void drop()}>Delete the old names and dates</Button>}
    </Dialog>
  );
}
