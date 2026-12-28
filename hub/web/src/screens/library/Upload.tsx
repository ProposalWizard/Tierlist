/** The upload window: which file goes on which video. Opened from the library, the plan and a video's Review part. */
import { ArrowLeft, ArrowRight, FileWarning, Film, FolderOpen, Plus, TriangleAlert, Upload as UploadIcon, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as Point } from "react";
import { inTurn, isPicture, three, versionsOf } from "../../../../shared/names";
import { noFilm } from "../../../../shared/stand";
import { clip } from "../../../../shared/time";
import type { VideoCard } from "../../../../shared/types";
import { Button, cx, Dialog, Err, IconButton, Input, KindPick, Seg, Wait } from "../../kit";
import { change, useQ } from "../../lib/hub";
import { useSpace } from "../../lib/me";
import { glance } from "../../lib/frames";
import { typeOf, uploadFiles, useUploads } from "../../lib/upload";
import { bytes, many } from "../../lib/words";
import { pickFiles, useDrop } from "./files";
import css from "./library.module.css";
import { PickVideo } from "./PickVideo";
import { freshOf, rowOf, settled, sortIn, tell, useless, type Row } from "./rows";

export function Upload({ onClose, files, video, ready }: { onClose: () => void; /** Files already dropped or picked. */ files?: File[]; /** The video they belong to, when that is known. */ video?: { id: string; code: string; title: string }; /** Opened from Ready to upload: what comes in there is finished, unless somebody says otherwise. */ ready?: boolean }) {
  const { id: space } = useSpace(), q = useQ("videos.list", {}), lib = useQ("library.list", {}), videos = useMemo(() => q.data ?? [], [q.data]), known = video?.id ?? null, there = !!q.data, all = useRef(videos); all.current = videos;
  const [rows, setRows] = useState<Row[]>([]), [reading, setReading] = useState(0), [nag, setNag] = useState(false), [busy, setBusy] = useState(false), body = useRef<HTMLDivElement>(null), line = useRef<Promise<unknown>>(Promise.resolve()), latest = useRef(rows); latest.current = rows;
  const add = useCallback((fs: File[]) => { if (!fs.length) return; setReading((n) => n + 1); line.current = line.current.then(async () => { const next = await sortIn(fs, latest.current, all.current, known); latest.current = next; setRows(next); }).finally(() => setReading((n) => n - 1)); }, [known]);
  // The names are compared with every video there is, so that list comes first.
  const first = useRef(files); useEffect(() => { if (there && first.current) { const f = first.current; first.current = undefined; add(f); } }, [there, add]);
  const over = useDrop(there ? add : null), pick = async () => add(await pickFiles()), set = (id: number, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const coming = useUploads(), get = (id: string | null) => videos.find((v) => v.id === id) ?? null, n = versionsOf(rows, (id) => (get(id)?.latest?.n ?? 0) + coming.filter((u) => u.videoId === id && !u.cut).length);
  const already = (r: Row) => (f: File) => lib.data?.find((x) => x.videoId === r.to && x.urls[0]?.name === f.name && x.urls[0].bytes === f.size)?.n ?? null, about = (r: Row) => tell(r, get(r.to), already(r));
  const goes = rows.filter((r) => !useless(r)), /* A video that was finished without its film only gets its film now. */ [said, setSaid] = useState<boolean | null>(null), done = said ?? ready ?? (goes.length > 0 && goes.every((r) => { const v = get(r.to); return !!v && noFilm(v); })), open = goes.filter((r) => !settled(r) && !about(r).stop), stuck = goes.filter((r) => about(r).stop), total = goes.reduce((a, r) => a + r.files.length, 0);
  /** Two sets of pictures for one static are one set. */
  const join = (id: number, p: Partial<Row>) => setRows((rs) => { const next = rs.map((r) => (r.id === id ? { ...r, ...p, error: null } : r)), me = next.find((r) => r.id === id), other = me?.pics && me.to ? next.find((r) => r.id !== id && r.pics && r.to === me.to) : null; return other && me ? next.filter((r) => r.id !== id).map((r) => (r.id === other.id ? { ...r, files: [...r.files, ...me.files] } : r)) : next; });
  async function go() {
    if (stuck.length || open.length || goes.some((r) => r.fresh && !r.fresh.title.trim())) { setNag(true); setTimeout(() => body.current?.querySelector("[data-open]")?.scrollIntoView({ block: "center", behavior: "smooth" }), 0); return; }
    setBusy(true); const left = new Set(goes.map((r) => r.id));
    for (const r of inTurn(goes)) {
      const f = r.fresh, to = r.to ?? (await change(space, "video.create", { title: f!.title.trim(), kind: f!.kind, ...(f!.num ? { num: f!.num } : {}) }, { failed: (why, e) => set(r.id, e.code === "clash" && f!.num ? { error: `${why} This one gets the next free number instead.`, fresh: { ...f!, num: null } } : { error: why }) }))?.id; if (!to) continue;
      const v = get(to); left.delete(r.id); void uploadFiles(space, r.files, { to: "version", videoId: to, ...(r.read.version ? { n: r.read.version } : {}), ...(done ? { ready: true } : {}) }, { note: r.note.trim() || undefined, name: v ? `${v.code} ${v.title}` : f?.title.trim() });
    }
    setBusy(false); if (!left.size) onClose(); else setRows((rs) => rs.filter((r) => left.has(r.id)));
  }
  const what = total > 1 ? many(total, goes.every((r) => r.pics) ? "picture" : "file") : "";
  return (
    <Dialog wide={rows.length > 0 || reading > 0} title={video ? `Upload to ${video.code}` : "Upload"} onClose={onClose} onSubmit={() => void (goes.length ? go() : pick())} className={css.upload}
      foot={rows.length > 0 && <>{goes.length > 0 && <Button text icon={Plus} className={css.more} onClick={() => void pick()}>Add more</Button>}<Button className={css.cancel} onClick={onClose}>Cancel</Button>{goes.length > 0 ? <Button go submit icon={UploadIcon} busy={busy || reading > 0}>Upload{what && ` ${what}`}</Button> : <Button go submit icon={FolderOpen}>Choose files</Button>}</>}>
      <div ref={body} className={css.rows}>
        {!rows.length && !reading && there && <div className={cx(css.dropbox, over && css.over)}><UploadIcon aria-hidden /><p>Drop files here</p><Button go icon={FolderOpen} onClick={() => void pick()}>Choose files</Button><p className="dim s">Videos, or pictures for a static. The hub reads the names and works out which video each one is.</p></div>}
        {goes.length > 0 && <div className={css.whereto}><Seg label="Is it finished?" value={done ? "ready" : "look"} onValue={(x) => setSaid(x === "ready")} options={[{ value: "look", label: "A cut to look at" }, { value: "ready", label: "Finished" }]} /><span className="dim s">{done ? "Goes to Ready to upload" : "Goes to Edits"}</span></div>}
        {open.length > 1 && <div className={css.all}><span>{open.length} files need an answer from you.</span><Button small icon={Plus} onClick={() => setRows((rs) => rs.map((r) => (open.some((x) => x.id === r.id) ? { ...r, fresh: freshOf(r, videos) } : r)))}>Make a new video for each of them</Button></div>}
        {rows.map((r) => <One key={r.id} r={r} v={get(r.to)} n={n.get(r.id) ?? 1} videos={videos} about={about(r)} nag={nag} fixed={!!known && r.to === known} set={(p) => join(r.id, p)} type={(p) => set(r.id, p)} remove={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}
          split={() => setRows((rs) => rs.flatMap((x) => (x.id === r.id ? x.files.map((f) => rowOf([f], { ...x.look, name: f.name, type: typeOf(f), bytes: f.size }, videos, null)) : [x])))} />)}
        {(reading > 0 || !there) && <Wait lines={2} />}
      </div>
    </Dialog>
  );
}

/** One file, or the pictures of one static. */
function One({ r, v, n, videos, about, nag, fixed, set, type, remove, split }: { r: Row; v: VideoCard | null; n: number; videos: readonly VideoCard[]; about: { stop: string | null; lines: string[] }; nag: boolean; /** The window was opened for this very video. */ fixed: boolean; set: (p: Partial<Row>) => void; type: (p: Partial<Row>) => void; remove: () => void; split: () => void }) {
  const [choosing, setChoosing] = useState(false), f = r.files[0]!, size = r.files.reduce((a, x) => a + x.size, 0), fits = videos.filter((x) => (x.kind === "static") === r.pics), maybe = r.read.maybe.flatMap((id) => videos.find((x) => x.id === id) ?? []), ask = !settled(r) && !r.fresh && !about.stop, fresh = r.fresh, mine = v?.id;
  const facts = [r.files.length > 1 ? many(r.files.length, "picture") : f.name, r.look.seconds ? clip(r.look.seconds) : null, bytes(size)].filter(Boolean).join(", ");
  return (
    <section className={cx(css.one, r.files.length > 1 && css.set)} data-open={ask || (about.stop && !useless(r)) || (fresh && !fresh.title.trim()) ? "" : undefined} aria-label={f.name}>
      {r.files.length > 1 ? <Pictures files={r.files} onFiles={(files) => type({ files })} /> : <Peek file={f} look={r.look} />}
      <div className={css.about}>
        {about.stop ? <><h3 className="cut">{f.name}</h3><div className={css.bad}><Err>{about.stop}{v ? ` It can't go on ${v.code} "${v.title}".` : ""}</Err></div>{v && <div className={css.ways}><Button small onClick={() => setChoosing(true)}>Choose another video</Button></div>}</> : ask ? (
          <div role="group" aria-label={`Which video is ${f.name}?`} className={css.ask}>
            <h3>Which video is it?</h3><p className="dim s">{facts}</p><p>{r.read.why}</p>
            <div className={css.ways}>
              {maybe.slice(0, r.read.id ? 1 : 0).map((x) => <Way key={x.id} v={x} onPick={() => set({ to: x.id })} />)}
              {r.read.title && <Button icon={Plus} onClick={() => set({ fresh: freshOf(r, videos) })}>New video: {r.read.title}</Button>}
              {maybe.slice(r.read.id ? 1 : 0).map((x) => <Way key={x.id} v={x} onPick={() => set({ to: x.id })} />)}
              {!r.read.title && <Button icon={Plus} onClick={() => set({ fresh: freshOf(r, videos) })}>New video</Button>}<Button onClick={() => setChoosing(true)}>{maybe.length ? "Another video" : "Choose a video"}</Button>
            </div>
            {nag && <div className={css.bad}><Err>Say which video this is first.</Err></div>}
          </div>
        ) : (
          <>
            <div className={css.goes}>
              <span className="dim">{fresh ? `This makes a new ${fresh.kind === "static" ? "static" : "video"}` : "This goes on"}</span>
              {fresh ? <div className={css.fresh}>{fresh.num && <b className="nums">{three(fresh.num)}</b>}<Input data-first={!fresh.title || undefined} aria-label="Title of the new video" placeholder="Title" value={fresh.title} maxLength={200} bad={nag && !fresh.title.trim()} onValue={(title) => type({ fresh: { ...fresh, title } })} />{!r.pics && <KindPick aria-label="Format" value={fresh.kind} onValue={(k) => k && k !== "static" && type({ fresh: { ...freshOf(r, videos, k), title: fresh.title } })} />}</div> : <b className={css.video}>{v!.code} {v!.title}</b>}
              <Button small onClick={() => setChoosing(true)}>Change</Button>
            </div>
            {!fresh && <p>It will be version {n}.</p>}<p className="dim s">{facts}</p>
            {about.lines.map((x) => <p key={x} className={css.worry}><TriangleAlert aria-hidden />{x}</p>)}
            {(n > 1 || r.note) && <Input className={css.note} data-first={fixed || undefined} aria-label="What changed" placeholder="What changed? (if you like)" value={r.note} maxLength={1000} onValue={(note) => type({ note })} />}
          </>
        )}
        {r.error && <div className={css.bad}><Err>{r.error}</Err></div>}
        {r.files.length > 1 && !v && <Button text small className={css.apart} onClick={split}>These are {r.files.length} different statics</Button>}
      </div>
      <IconButton icon={X} label={`Leave ${r.files.length > 1 ? "these pictures" : f.name} out`} onClick={remove} className={css.out} />
      {choosing && <PickVideo videos={fits} onClose={() => setChoosing(false)} onPick={(id) => { setChoosing(false); if (id !== mine) set({ to: id, fresh: null }); }} onNew={() => { setChoosing(false); set({ to: null, fresh: freshOf(r, videos) }); }} />}
    </section>
  );
}
const Way = ({ v, onPick }: { v: VideoCard; onPick: () => void }) => <Button onClick={onPick}>{v.code} {v.title}</Button>;

/** The file's own picture, straight from this device. */
function Peek({ file, look }: { file: File; look: { width?: number | null; height?: number | null; seconds?: number | null } }) {
  const pic = isPicture({ name: file.name, type: file.type }), [still, setStill] = useState<Blob | null>(null), url = useUrl(pic ? file : still), [bad, setBad] = useState(false), wide = !!look.width && !!look.height && look.width > look.height, I = /^(video|image)\//.test(typeOf(file)) ? Film : FileWarning;
  useEffect(() => { if (pic || !typeOf(file).startsWith("video/")) return; let on = true; void glance(file).then((b) => { if (on) setStill(b); }); return () => { on = false; }; }, [file, pic]);
  return <span className={cx(css.peek, wide && css.flat)}>{!url || bad ? <I aria-hidden /> : <img src={url} alt="" onError={() => setBad(true)} />}</span>;
}
function useUrl(file: Blob | null): string | null { const [u, set] = useState<string | null>(null); useEffect(() => { if (!file) return; const x = URL.createObjectURL(file); set(x); return () => URL.revokeObjectURL(x); }, [file]); return u; }

/** Pictures of one static, in order. Drag one along, or press it and move it with the buttons. */
function Pictures({ files, onFiles }: { files: File[]; onFiles: (f: File[]) => void }) {
  const [on, setOn] = useState<File | null>(null), [held, setHeld] = useState<File | null>(null), box = useRef<HTMLOListElement>(null), from = useRef<{ x: number; y: number; file: File; moved: boolean } | null>(null), i = on ? files.indexOf(on) : -1;
  const put = (f: File, to: number) => { const rest = files.filter((x) => x !== f); rest.splice(Math.max(0, Math.min(rest.length, to)), 0, f); if (rest.some((x, k) => x !== files[k])) onFiles(rest); };
  const move = (e: Point) => { const d = from.current; if (!d) return; if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return; if (!d.moved) { d.moved = true; setHeld(d.file); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } const all = [...(box.current?.children ?? [])], at = all.findIndex((c) => { const r = c.getBoundingClientRect(); return e.clientX >= r.left - 4 && e.clientX <= r.right + 4 && e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4; }); if (at >= 0) put(d.file, at); };
  const end = () => { const d = from.current; from.current = null; setHeld(null); if (d && !d.moved) setOn(on === d.file ? null : d.file); };
  return (
    <div className={css.pics}>
      <ol ref={box}>{files.map((f, k) => <li key={`${f.name}${f.size}${f.lastModified}`} className={cx(held === f && css.held, on === f && css.on)}><button type="button" aria-pressed={on === f} aria-label={`Picture ${k + 1}, ${f.name}`} onPointerDown={(e) => { if (e.button === 0) from.current = { x: e.clientX, y: e.clientY, file: f, moved: false }; }} onPointerMove={move} onPointerUp={end} onPointerCancel={() => { from.current = null; setHeld(null); }} onClick={(e) => { if (e.detail === 0) setOn(on === f ? null : f); }}><Peek file={f} look={{}} /><b>{k + 1}</b></button></li>)}</ol>
      {on && i >= 0 ? <div className="row"><Button small icon={ArrowLeft} disabled={i === 0} onClick={() => put(on, i - 1)}>Earlier</Button><Button small icon={ArrowRight} disabled={i === files.length - 1} onClick={() => put(on, i + 1)}>Later</Button><Button small text danger onClick={() => { onFiles(files.filter((x) => x !== on)); setOn(null); }}>Take it out</Button></div> : <p className="dim s">Drag a picture to change the order.</p>}
    </div>
  );
}
