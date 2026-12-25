/** Uploads under way. They carry on while you move around the site. */
import { RotateCw, X } from "lucide-react";
import { Button, Err, IconButton, Meter } from "../kit";
import { forget, useUploads } from "../lib/upload";
import css from "./shell.module.css";
const mb = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} GB` : n >= 1e6 ? `${Math.round(n / 1e6)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`);
export function Tray() {
  const all = useUploads(); if (!all.length) return null;
  return (
    <aside className={css.tray} aria-label="Uploads">
      {all.map((u) => (
        <div key={u.id} className={css.up}>
          <div><b className="cut">{u.name}</b><span className="dim nums" style={{ flex: "none" }}>{u.state === "failed" ? "Stopped" : u.state === "finishing" ? "Nearly there" : u.state === "reading" ? "Getting ready" : `${mb(u.sent)} of ${mb(u.bytes)}`}</span></div>
          {u.state === "failed" ? <><Err>{u.why}</Err><div className="row"><Button small go icon={RotateCw} onClick={u.again}>Try again</Button><IconButton small icon={X} label="Forget this upload" onClick={() => forget(u.id)} /></div></> : <Meter at={u.bytes ? u.sent / u.bytes : 0} label={`Uploading ${u.name}`} />}
        </div>
      ))}
    </aside>
  );
}
