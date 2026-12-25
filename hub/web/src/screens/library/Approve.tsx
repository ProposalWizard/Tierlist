/** The yes to many at once. The list stands still from the moment the button is pressed: exactly these are approved, whatever comes in meanwhile. */
import { Check } from "lucide-react";
import { useState } from "react";
import { Button, Dialog, Thumb, toast } from "../../kit";
import { change } from "../../lib/hub";
import { usePeople, useSpace } from "../../lib/me";
import { many } from "../../lib/words";
import css from "./library.module.css";
import type { LibraryFile } from "./list";

const MOST = 500;
export function ApproveMany({ rows, onClose, onDone }: { rows: readonly LibraryFile[]; onClose: () => void; onDone: () => void }) {
  const { id: space } = useSpace(), people = usePeople(), [busy, setBusy] = useState(false), n = rows.length;
  async function go() {
    setBusy(true); let done = 0; const kept: { name: string; why: string }[] = [];
    for (let i = 0; i < n; i += MOST) { const r = await change(space, "version.approveMany", { ids: rows.slice(i, i + MOST).map((x) => x.id) }); if (!r) { setBusy(false); return; } done += r.changed.length; kept.push(...r.kept); }
    const left = kept.length > 2 ? `${kept.length} changed while you looked, so they still wait.` : kept.map((k) => `${k.name} ${k.why}, so it still waits.`).join(" ");
    toast([done ? `${many(done, "video")} approved.` : "", left].filter(Boolean).join(" ") || "They were approved already."); onDone();
  }
  return (
    <Dialog title={`Approve ${many(n, "video")}?`} onClose={onClose} onSubmit={() => void go()} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit data-first icon={Check} busy={busy}>Approve {n}</Button></>}>
      <p className="dim">{n > 1 ? `Exactly these ${n}. Nothing that comes in later.` : "Exactly this version."}</p>
      <ul className={css.yeslist}>{rows.map((r) => <li key={r.id}><Thumb src={r.poster} title={r.video.title} kind={r.video.kind} words={false} className={css.mini} /><span><b>{r.video.code} {r.video.title}</b><small>Version {r.n}, {r.label ?? people.name(r.by)}</small></span></li>)}</ul>
    </Dialog>
  );
}
