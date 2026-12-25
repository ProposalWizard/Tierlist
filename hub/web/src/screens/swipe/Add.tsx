/** "Save an example": a link, or a file from this device. It is saved at once; its title and picture arrive by themselves. */
import { FileVideo, Image, Upload, X } from "lucide-react";
import { useState, type DragEvent } from "react";
import { linkKey, nameFor, siteOf } from "../../../../shared/link";
import { Button, cx, Dialog, Field, IconButton, Input, PlatformMark, TextBox, toast } from "../../kit";
import { useQ } from "../../lib/hub";
import { useSpace } from "../../lib/me";
import { bytes, cutText } from "../../lib/words";
import { canTake, choose, Picture, readFile, saveSwipe, sendFile, Tags } from "./bits";
import { choicesIn, formatFrom, linkOf } from "./find";
import css from "./swipe.module.css";

export interface Begin { link?: string; files?: File[] }
export function AddExample({ start, onClose, onOpen }: { start: Begin; onClose: () => void; /** Opens one we already have. */ onOpen: (id: string) => void }) {
  const space = useSpace(), [link, setLink] = useState(start.link ?? ""), [files, setFiles] = useState<File[]>(start.files ?? []), [note, setNote] = useState(""), [tags, setTags] = useState<string[]>([]), [why, setWhy] = useState<string | null>(null), [busy, setBusy] = useState(false), [over, setOver] = useState(false);
  const all = useQ("swipes.list", {}).data ?? [], url = linkOf(link), had = url ? all.find((s) => s.url && linkKey(s.url) === linkKey(url)) : undefined;
  const take = (f: File[]) => { const ok = f.filter(canTake); if (ok.length) { setFiles(ok); setWhy(null); } else if (f.length) setWhy("That file isn't a video or a picture."); };
  async function save() {
    if (busy) return; if (link.trim() && !url) { setWhy("That isn't a web link. Copy it from the video's Share button."); return; } if (!url && !files.length) { setWhy("Paste a link, or choose a file."); return; }
    setBusy(true); let n = 0, first: Awaited<ReturnType<typeof saveSwipe>> = null, failed = false;
    // Two files and no link are two examples. A link and a file are one.
    for (const f of files.length ? files : [null]) {
      const x = f ? await readFile(f) : null, at = n ? null : url, kind = formatFrom(x?.kind ?? null, { url: at, kind: null }), r = await saveSwipe(space.id, { ...(at ? { url: at } : { title: x!.name }), note: note.trim() || null, tags, ...(kind ? { kind } : {}), ...(x?.seconds ? { seconds: x.seconds } : {}) }, setWhy);
      // The ones that worked leave the window, so pressing Save again only sends the rest.
      if (!r) { if (n) { setFiles(files.slice(n)); setLink(""); } failed = true; break; } first ??= r; n++; if (f) void sendFile(space.id, r.id, f, !!r.file);
    }
    setBusy(false); if (failed || !first) return; const id = first.id; onClose();
    toast(n > 1 ? `Saved ${n} examples.` : first.wasAway ? "This one was put away. Now it's back." : first.already ? "You already had this one." : "Saved.", { label: "Open it", go: () => onOpen(id) });
  }
  const drop = { onDragOver: (e: DragEvent) => { e.preventDefault(); setOver(true); }, onDragLeave: () => setOver(false), onDrop: (e: DragEvent) => { e.preventDefault(); e.stopPropagation(); setOver(false); const t = e.dataTransfer.getData("text/uri-list") || e.dataTransfer.getData("text/plain"); if (e.dataTransfer.files.length) take([...e.dataTransfer.files]); else if (t) setLink(t); } };
  return (
    <Dialog title="Save an example" onClose={onClose} onSubmit={() => void save()} foot={<><Button onClick={onClose}>Cancel</Button><Button go submit busy={busy}>{had && !files.length ? "Add to it" : "Save to swipe file"}</Button></>}>
      <Field label="Link" error={why} help={url && !had ? <span className={css.help}><PlatformMark platform={siteOf(url)} size={15} /><span>{nameFor(url)}. Its title and picture arrive by themselves.</span></span> : undefined}>
        <Input autoFocus={!start.files?.length} inputMode="url" value={link} onValue={(v) => { setLink(v); setWhy(null); }} placeholder="Paste a link from TikTok, YouTube, Instagram…" maxLength={4000} bad={!!why} />
      </Field>
      {had && <div className={css.found}><Picture of={had} /><div className="stack" style={{ gap: 4, justifyItems: "start" }}><p>You already have this one.</p><b>{had.title}</b><Button small onClick={() => { onClose(); onOpen(had.id); }}>Open it</Button></div></div>}
      <div className={cx(css.drop, over && css.dropping)} {...drop}>
        {files.length ? files.map((f, i) => <div key={i} className={css.file}>{f.type.startsWith("image/") ? <Image size={20} aria-hidden /> : <FileVideo size={20} aria-hidden />}<span className="cut">{f.name}</span><span className="s dim">{bytes(f.size)}</span><IconButton icon={X} label={`Take off ${cutText(f.name, 30)}`} onClick={() => setFiles(files.filter((_, k) => k !== i))} /></div>)
          : <><p className={css.computer}>{url ? "Have the video too? Drop it here, then Claude can see it for sure." : "Or drop a video, a picture or a screenshot here"}</p><Button icon={Upload} onClick={() => void choose(true).then(take)}><span className={css.computer}>Choose a file</span><span className={css.phone}>{url ? "Add the video too" : "Choose a video or picture"}</span></Button></>}
      </div>
      <Field label="What do you like about it?"><TextBox value={note} onValue={setNote} maxLength={2000} rows={2} /></Field>
      <Tags value={tags} onValue={setTags} known={choicesIn(all, (s) => s.tags ?? [])} />
    </Dialog>
  );
}
