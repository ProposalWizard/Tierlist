/** Small pieces the swipe file, its windows and the save window share. */
import { FileVideo, X } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { mostlyTall } from "./find";
import { nameFor, SITE_NAMES } from "../../../../shared/link";
import type { Kind } from "../../../../shared/lists";
import { clip } from "../../../../shared/time";
import type { SwipeView } from "../../../../shared/types";
import { tidyTags } from "../../../../shared/words";
import { cx, PlatformMark } from "../../kit";
import { change } from "../../lib/hub";
import { factsOf, shotsOf, type Facts } from "../../lib/frames";
import { typeOf, uploadFile } from "../../lib/upload";
import css from "./swipe.module.css";

/** An example's picture. With none (or a broken one) it is the site's own mark on a plain tile. */
const TILE: Record<string, string> = { youtube: "#8c2a2a", instagram: "#7b3373", facebook_page: "#24499a", facebook_profile: "#24499a", tiktok: "#2b3038", x: "#2b3038" };
export function Picture({ of: s, className, seconds = true }: { of: Pick<SwipeView, "thumb" | "thumbUrl" | "platform" | "seconds"> & Partial<Pick<SwipeView, "url">>; className?: string; /** false: without its length in the corner. */ seconds?: boolean }) {
  const [bad, setBad] = useState<string | null>(null), src = s.thumb ?? (s.thumbUrl?.startsWith("https://") ? s.thumbUrl : null), c = TILE[s.platform] ?? "#1d6b43";
  return (
    <span className={cx(css.pic, className)} style={src && bad !== src ? undefined : { background: `linear-gradient(150deg, ${c}, color-mix(in oklab, ${c} 66%, #000))` }}>
      {src && bad !== src ? <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBad(src)} /> : <span aria-hidden>{s.url === null ? <FileVideo size={46} strokeWidth={1.6} /> : <PlatformMark platform={s.platform} mono size={46} />}</span>}
      {seconds && s.seconds != null && <u>{clip(s.seconds)}</u>}
    </span>
  );
}

/** Where it is from: its site, a website's own name, or a file we put in ourselves. `maker` is shown instead when there isn't room for both. */
export function From({ of: s, maker, size = 16 }: { of: Pick<SwipeView, "url" | "platform">; maker?: string | null; size?: number }) {
  const file = !s.url, where = file ? "From a file" : s.platform === "web" ? nameFor(s.url!) : SITE_NAMES[s.platform] ?? "Web";
  // The mark is only read out when the words beside it say something else.
  return <><span className={css.mark} aria-hidden={!maker || undefined}>{file ? <FileVideo size={size} role="img" aria-label={where} /> : <PlatformMark platform={s.platform} size={size} />}</span><span className="cut">{maker ?? where}</span></>;
}

/** A name above a row of buttons. The kit's Field is one big label, and pressing a label presses the first button inside it. */
export const Named = ({ label, children }: { label: string; children: ReactNode }) => <div className={css.named}><span aria-hidden>{label}</span>{children}</div>;
/**
 * Words that sort things: type one and press Enter or a comma. A tag we already have keeps its own spelling.
 * It has its own label. Inside a Field, pressing the word "Tags" would take the first tag off.
 */
export function Tags({ value, onValue, known }: { value: string[]; onValue: (v: string[]) => void; /** Tags used before, offered as you type. */ known: string[] }) {
  const [t, setT] = useState(""), list = useId(), id = useId(), box = useRef<HTMLInputElement>(null), same = (a: string) => (b: string) => a.toLowerCase() === b.toLowerCase(), at = (v: string) => known.find(same(v));
  const add = (s: string) => { const more = tidyTags(s.split(",").map((x) => x.trim().slice(0, 40))).map((x) => at(x) ?? x); setT(""); if (more.some((x) => !value.some(same(x)))) onValue(tidyTags([...value, ...more]).slice(0, 20)); };
  return (
    <div className={css.named}><label htmlFor={id}>Tags</label><div className={css.tags} onClick={(e) => { if (!(e.target as Element).closest("button,input")) box.current?.focus(); }}>
      {value.map((v) => <span key={v}><span className="cut">{v}</span><button type="button" aria-label={`Take off ${v}`} title={`Take off ${v}`} onClick={() => onValue(value.filter((x) => x !== v))}><X aria-hidden /></button></span>)}
      <input ref={box} id={id} value={t} list={list} maxLength={200} autoComplete="off" enterKeyHint="done" placeholder={value.length ? undefined : "Funny, Quiz"} onBlur={() => t.trim() && add(t)}
        onChange={(e) => { const v = e.target.value, how = (e.nativeEvent as InputEvent).inputType; /* Picked from the list, not typed. */ if (v.includes(",") || (at(v) && how !== "insertText" && how !== "insertCompositionText" && !how?.startsWith("delete"))) add(v); else setT(v); }}
        onKeyDown={(e) => { if (e.key === "Enter" && t.trim()) { e.preventDefault(); add(t); } else if (e.key === "Backspace" && !t && value.length) onValue(value.slice(0, -1)); }} />
      <datalist id={list}>{known.filter((k) => !value.some(same(k))).map((k) => <option key={k} value={k} />)}</datalist>
    </div></div>
  );
}

export const FILES = "video/*,image/*,.mov,.mkv,.m4v";
export const canTake = (f: File) => /^(video|image)\//.test(typeOf(f));
/** Opens the device's own file chooser. */
export const choose = (many = false) => new Promise<File[]>((ok) => { const i = document.createElement("input"); i.type = "file"; i.accept = FILES; i.multiple = many; i.onchange = () => ok([...(i.files ?? [])].filter(canTake)); i.oncancel = () => ok([]); i.click(); });
/** What a file says about itself: its length, and whether it is a short, a long video or a picture. */
export async function readFile(f: File): Promise<Facts & { kind: Kind | null; name: string }> { const type = typeOf(f), x = await factsOf(f, type); return { ...x, kind: type.startsWith("image/") ? "static" : mostlyTall(x), name: f.name.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_]+/g, " ").trim() || "Saved file" }; }
/** A small copy of a saved picture: quick to show on the wall, and light enough for a chat, which pays for every bit of a picture it looks at. */
async function smallCopy(src: Blob | string): Promise<Blob> {
  const p = await createImageBitmap(typeof src === "string" ? await (await fetch(src)).blob() : src), k = Math.min(1, 1000 / p.width, 2000 / p.height), c = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.round(p.width * k)), height: Math.max(1, Math.round(p.height * k)) }), g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(p, 0, 0, c.width, c.height); p.close(); return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("No picture came out."))), "image/jpeg", 0.84));
}
/** What Claude looks at: the frames of a video, or a small copy of a picture. `after`: only once this is safely in the hub. */
async function eyes(space: string, swipeId: string, src: Blob | string, video: boolean, poster: boolean, after?: Promise<unknown>) {
  try {
    const s = video ? await shotsOf(src) : { poster: null, sheet: await smallCopy(src) }; if (after && !(await after)) return;
    if (s.poster && poster) await uploadFile(space, s.poster, { to: "swipe-thumb", swipeId }, { name: "picture.jpg", quiet: true });
    await uploadFile(space, s.sheet, { to: "swipe-sheet", swipeId }, { name: video ? "frames.jpg" : "small.jpg", quiet: true });
  } catch (e) { console.warn("frames", swipeId, e); }
}
const made = new Set<string>();
/**
 * Sends a video or picture for an example, and what Claude looks at. Carries on while people move around the site.
 * `again`: it takes the place of another file. The hub drops the old frames when the new file lands, so the new ones wait for that.
 */
export async function sendFile(space: string, swipeId: string, f: File, again = false) {
  const sent = uploadFile(space, f, { to: "swipe", swipeId }); made.add(swipeId); await eyes(space, swipeId, f, typeOf(f).startsWith("video/"), true, again ? sent : undefined); return sent;
}
/** The same for a file we already have but nobody has made it for. Once per visit, quietly. */
export async function framesOf(space: string, s: SwipeView) {
  if (made.has(s.id) || s.sheet || !s.file || !/^(video|image)\//.test(s.file.type)) return; made.add(s.id);
  await eyes(space, s.id, s.file.url, s.file.type.startsWith("video/"), !s.thumb);
}
/** Words that could not be saved, by box. They wait here, are back in the box when it opens again, and go by themselves when the connection returns. */
const held = new Map<string, { words: string; go: () => Promise<unknown> }>();
if (typeof window !== "undefined") window.addEventListener("online", () => { for (const [k, h] of [...held]) void h.go().then((ok) => { if (ok && held.get(k) === h) held.delete(k); }); });
/**
 * A box that saves itself when you leave it, or when its window closes. Someone else's change shows, unless you are typing.
 * `both`: they wrote something else while you were typing, so both are kept, theirs first.
 */
export function useDraft(box: string, saved: string, save: (v: string) => Promise<unknown>, both?: () => void) {
  const [v, setV] = useState<string | null>(() => held.get(box)?.words ?? null), typed = useRef(v), from = useRef(saved), now = useRef({ saved, save, both }); now.current = { saved, save, both };
  const put = useCallback(() => {
    const t = typed.current, n = now.current, theirs = n.saved.trim(); typed.current = null; if (t === null || t.trim() === theirs) { held.delete(box); setV(null); return; }
    const mix = !!n.both && !!theirs && theirs !== from.current.trim() && !t.includes(theirs), words = mix ? `${theirs}\n\n${t.trim()}`.trim() : t.trim(), go = () => n.save(words), h = { words, go };
    void go().then((ok) => { if (!ok) held.set(box, h); else if (held.get(box)?.words === words) held.delete(box); if (ok && mix) n.both!(); if (typed.current !== null) return; if (ok) setV(null); else { typed.current = words; setV(words); } });
  }, [box]);
  useEffect(() => put, [put]); return { value: v ?? saved, onValue: (x: string) => { if (typed.current === null) from.current = now.current.saved; typed.current = x; setV(x); }, onBlur: put };
}
export const saveSwipe = (space: string, a: Parameters<typeof change<"swipe.save">>[2], failed: (why: string) => void) => change(space, "swipe.save", a, { failed });
