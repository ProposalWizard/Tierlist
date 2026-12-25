/** Uploads under way. They carry on while you move around the site. */
import { ChevronDown, ChevronUp, RotateCw, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Err, Meter } from "../kit";
import { useSpace } from "../lib/me";
import { cutOff, useUploads, type Uploading } from "../lib/upload";
import css from "./shell.module.css";
const mb = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${Math.round(n / 1e6)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
const still = (s: number) => (s < 55 ? `${Math.ceil(s / 5) * 5} seconds left` : s < 3570 ? `${Math.max(1, Math.round(s / 60))} min left` : `${Math.floor((s + 30) / 3600)} h ${Math.round(((s + 30) % 3600) / 60)} min left`);
const words = (u: Uploading) => (u.state === "waiting" ? "Next in line" : u.state === "reading" ? "Getting ready" : u.state === "finishing" ? "Nearly there" : u.offline ? "No connection. It carries on by itself." : [`${mb(u.sent)} of ${mb(u.bytes)}`, u.speed && `${mb(u.speed)} a second`, u.left && still(u.left)].filter(Boolean).join(", "));
export function Tray() {
  const space = useSpace(), list = useUploads(), all = list.filter((u) => !u.cut || u.space === space.id), [open, setOpen] = useState(false), many = all.length > 2, total = all.reduce((a, u) => a + u.bytes, 0), sent = all.reduce((a, u) => a + u.sent, 0);
  useEffect(() => void cutOff(space.id), [space.id]); if (!all.length) return null;
  return (
    <aside className={css.tray} aria-label="Uploads">
      {many && <button type="button" className={css.sum} aria-expanded={open} onClick={() => setOpen(!open)}><b>{all.length} uploads, {total ? Math.floor((sent / total) * 100) : 0}%</b>{open ? <ChevronDown aria-hidden /> : <ChevronUp aria-hidden />}</button>}
      {all.filter((u) => !many || open || u.state === "failed").map((u) => (
        <div key={u.id} className={css.up}>
          <div><b className="cut">{u.name}</b>{u.state !== "failed" && <span className="nums">{u.bytes ? Math.floor((u.sent / u.bytes) * 100) : 0}%</span>}</div>
          {u.state === "failed" ? <>{u.cut ? <p className="s">{u.why}</p> : <Err>{u.why}</Err>}<div className="row"><Button small go icon={u.cut ? Upload : RotateCw} onClick={u.again}>{u.cut ? "Choose the file" : "Try again"}</Button><Button small bare onClick={u.stop}>Leave it</Button></div></>
            : <><Meter at={u.bytes ? u.sent / u.bytes : 0} label={`Uploading ${u.name}`} /><div><span className="dim s nums">{words(u)}</span>{u.offline ? <Button text small onClick={u.again}>Try now</Button> : u.state !== "finishing" && <Button text small onClick={u.stop}>Stop</Button>}</div></>}
        </div>
      ))}
      {many && !open && <Meter at={total ? sent / total : 0} label="All uploads" />}
    </aside>
  );
}
