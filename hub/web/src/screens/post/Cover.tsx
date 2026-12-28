/** The cover: a frame of the video or a picture, shown in the shapes the platforms cut it to. */
import { ImageUp } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { PLATFORM, type Kind, type Platform } from "../../../../shared/lists";
import { clip } from "../../../../shared/time";
import { Button, Dialog, Err, toast } from "../../kit";
import { frameAt } from "../../lib/frames";
import { useAct } from "../../lib/hub";
import { useSpace } from "../../lib/me";
import { uploadFile } from "../../lib/upload";
import css from "./post.module.css";
import { andList } from "./say";

/** The shapes a cover is cut to, with where. Instagram shows the middle square in the feed and the full picture on the Reel. */
export function shapesFor(kind: Kind, platforms: readonly Platform[]): { ratio: number; says: string }[] {
  const has = (p: Platform) => platforms.includes(p), names = (list: Platform[]) => andList(list.filter(has).map((p) => (p === "facebook_page" || p === "facebook_profile" ? "Facebook" : PLATFORM[p].name)).filter((x, i, a) => a.indexOf(x) === i));
  if (kind === "long") return [{ ratio: 16 / 9, says: names(["youtube", "facebook_page", "facebook_profile"]) || "YouTube" }];
  const tall = names(["youtube", "tiktok", "instagram", "facebook_page", "facebook_profile"]) || "Everywhere"; return [{ ratio: 9 / 16, says: tall }, ...(has("instagram") ? [{ ratio: 1, says: "Instagram feed" }] : [])];
}
/** Any picture as a JPG that every platform takes, with its long side at most `most`. */
export async function asJpeg(f: Blob, most = 1920, good = 0.9): Promise<Blob> {
  const url = URL.createObjectURL(f);
  try { const i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, most / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k); const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no picture"))), "image/jpeg", good)); }
  finally { URL.revokeObjectURL(url); }
}
/** Draws the middle of a picture into a shape, the way a platform cuts it. */
function fill(c: HTMLCanvasElement, src: CanvasImageSource, w: number, h: number) {
  if (!w || !h) return; const r = c.width / c.height, sw = Math.min(w, h * r), sh = sw / r; c.getContext("2d")!.drawImage(src, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, c.width, c.height);
}

interface Props {
  video: { id: string; kind: Kind; coverId: string | null }; /** The film itself, or null when there is none yet. */ src: string | null; platforms: readonly Platform[];
  onClose: () => void; /** Only picks a moment, no picture. */ onMoment?: (seconds: number) => void; at?: number | null; /** One line above the buttons. */ warn?: string | null;
}
export function Cover({ video, src, platforms, onClose, onMoment, at, warn }: Props) {
  const { id: space } = useSpace(), film = useRef<HTMLVideoElement>(null), pick = useRef<HTMLInputElement>(null), cuts = useRef<(HTMLCanvasElement | null)[]>([]), [len, setLen] = useState(0), [now, setNow] = useState(at ?? 0), [own, setOwn] = useState<{ blob: Blob; url: string; img: HTMLImageElement } | null>(null), [busy, setBusy] = useState(false), [why, setWhy] = useState<string | null>(null), [filmed, setFilmed] = useState(0);
  const clear = useAct("cover.clear", { says: "The video's own picture is the cover again.", done: onClose }), from = own ? own.img.naturalWidth / own.img.naturalHeight : filmed, /* Only the shapes that cut something off: the rest looks just like the big picture. */ shapes = from ? shapesFor(video.kind, platforms).filter((s) => Math.abs(s.ratio / from - 1) > 0.03) : [];
  const draw = useCallback(() => { const v = film.current; for (const c of cuts.current) if (c) { if (own) fill(c, own.img, own.img.naturalWidth, own.img.naturalHeight); else if (v && v.readyState >= 2) fill(c, v, v.videoWidth, v.videoHeight); } }, [own]);
  useEffect(draw, [draw, from]); useEffect(() => () => { if (own) URL.revokeObjectURL(own.url); }, [own]);
  const go = (s: number) => { setNow(s); if (film.current) film.current.currentTime = s; };
  const take = async (f: File | undefined) => {
    if (!f) return; setWhy(null); if (!f.type.startsWith("image/")) { setWhy("That isn't a picture. Pick a JPG or PNG."); return; }
    try { const blob = await asJpeg(f), url = URL.createObjectURL(blob), img = new Image(); img.src = url; await img.decode(); setOwn({ blob, url, img }); } catch { setWhy("This picture can't be opened here. Try a JPG or PNG."); }
  };
  const save = async () => {
    if (onMoment) { onMoment(Math.round(now * 100) / 100); onClose(); return; }
    setBusy(true); setWhy(null);
    try { const blob = own ? own.blob : await frameAt(src!, now), r = await uploadFile(space, blob, { to: "cover", videoId: video.id }, { name: "cover.jpg", quiet: true }); if (!r) throw new Error("upload"); toast("Cover changed"); onClose(); }
    catch { setWhy("The cover didn't save. Check your connection and try again."); setBusy(false); }
  };
  return (
    <Dialog wide={video.kind === "long"} className={css.fullphone} title={onMoment ? "Pick the cover moment" : "Cover"} onClose={onClose} foot={<>
      {!onMoment && video.coverId && !own && <Button busy={clear.busy} onClick={() => void clear.run({ videoId: video.id })}>Remove cover</Button>}
      {!onMoment && <Button icon={ImageUp} onClick={() => pick.current?.click()}>{own ? "Pick another picture" : "Pick a picture"}</Button>}
      {(src || own) && <Button go busy={busy} disabled={!own && !len} onClick={() => void save()}>{onMoment ? `Use ${clip(now, true)}` : own ? "Use this picture" : "Use this frame"}</Button>}
    </>}>
      <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => { void take(e.target.files?.[0]); e.target.value = ""; }} />
      {why && <Err>{why}</Err>}{warn && <p className="dim">{warn}</p>}
      <div className={css.cover} data-long={video.kind === "long" || undefined} data-alone={!shapes.length || undefined}>
        {own ? <img src={own.url} alt="The picture you picked" className={css.film} /> : src ? (
          <div className={css.scrub}>
            <video ref={film} src={src} className={css.film} muted playsInline preload="auto" crossOrigin="anonymous" onLoadedMetadata={(e) => { const v = e.currentTarget; setLen(Number.isFinite(v.duration) ? v.duration : 0); setFilmed(v.videoWidth / v.videoHeight || 0); v.currentTime = at ?? Math.min(1, v.duration / 3); setNow(v.currentTime); }} onSeeked={draw} onLoadedData={draw} onError={() => setWhy("This browser can't play the video, so a frame can't be picked here. A picture still works.")} />
            <label className={css.slide}><span className="sr">Moment in the video</span><input type="range" min={0} max={Math.max(0.1, len - 0.05)} step={0.05} value={now} disabled={!len} data-first onChange={(e) => go(Number(e.target.value))} /><span className="nums">{clip(now, true)}</span></label>
          </div>
        ) : <p className="dim">Upload the video to pick a frame from it. A picture works now.</p>}
        {shapes.length > 0 && <div className={css.cuts}>{shapes.map((s, i) => <figure key={s.says}><canvas ref={(c) => { cuts.current[i] = c; }} width={s.ratio >= 1 ? 320 : 216} height={s.ratio >= 1 ? Math.round(320 / s.ratio) : 384} style={{ aspectRatio: String(s.ratio) }} data-tall={s.ratio < 1 || undefined} /><figcaption>{s.says}</figcaption></figure>)}</div>}
      </div>
    </Dialog>
  );
}
