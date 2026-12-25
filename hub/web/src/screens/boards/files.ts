/** Pictures and clips dropped, pasted or picked: on the whiteboard at once, saved as soon as they have landed in the hub. */
import { noteHeight, noteWidth } from "../../../../shared/board";
import { toast } from "../../kit";
import { factsOf } from "../../lib/frames";
import { typeOf, uploadFile } from "../../lib/upload";
import { cardTall, SIZE, type Desk } from "./desk";
import type { Pt } from "./geo";
import type { Data, Store } from "./store";

const SHOWN = /^image\/(jpeg|png|webp|gif|avif)$/, MOST = 2400, HEAVY = 4e6;
async function draw(file: Blob): Promise<{ src: CanvasImageSource; w: number; h: number; free: () => void }> {
  try { const b = await createImageBitmap(file); return { src: b, w: b.width, h: b.height, free: () => b.close() }; } catch { /* a kind this way can't read, like SVG */ }
  const url = URL.createObjectURL(file), i = new Image(); i.src = url; await i.decode(); return { src: i, w: i.naturalWidth || 800, h: i.naturalHeight || 600, free: () => URL.revokeObjectURL(url) };
}
/** The picture small enough to load fast on a phone, in a kind every browser shows. Most stay as they are. */
async function fit(file: File, type: string): Promise<{ blob: Blob; name: string; w: number; h: number }> {
  const p = await draw(file), k = Math.min(1, MOST / Math.max(p.w, p.h)), name = file.name || "picture";
  try {
    if (type === "image/gif" || (SHOWN.test(type) && k === 1 && file.size <= HEAVY)) return { blob: file, name, w: p.w, h: p.h };
    const c = document.createElement("canvas"), kind = type === "image/jpeg" ? "image/jpeg" : "image/webp"; c.width = Math.round(p.w * k); c.height = Math.round(p.h * k); c.getContext("2d")!.drawImage(p.src, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("empty"))), kind, 0.88)); return { blob, name: `${name.replace(/\.\w+$/, "")}.${blob.type.split("/")[1]!.replace("jpeg", "jpg")}`, w: c.width, h: c.height };
  } finally { p.free(); }
}

/** `exact`: dropped just there. Else a free place close by, or in the middle of what you see. */
export async function takeFiles(desk: Desk, space: string, files: readonly File[], at: Pt | null, exact = false) {
  const good: { blob: Blob; name: string; kind: "image" | "video"; w: number; h: number; data: Data }[] = [], words: string[] = []; let odd = 0, broken = 0;
  await Promise.all(files.slice(0, 40).map(async (f, i) => {
    const type = typeOf(f);
    if (type.startsWith("image/")) { try { const p = await fit(f, type), k = Math.min(1, 320 / p.w, 420 / p.h); good[i] = { blob: p.blob, name: p.name, kind: "image", w: Math.max(80, Math.round(p.w * k)), h: Math.max(40, Math.round(p.h * k)), data: { name: p.name, ratio: Math.round((p.w / p.h) * 1000) / 1000 } }; } catch { broken++; } }
    else if (type.startsWith("video/")) { const v = await factsOf(f, type), ratio = v.width && v.height ? Math.round((v.width / v.height) * 1000) / 1000 : 16 / 9, w = ratio > 1 ? SIZE.wide : SIZE.tall; good[i] = { blob: f, name: f.name, kind: "video", w, h: cardTall(w, ratio), data: { title: f.name.replace(/\.\w+$/, ""), ratio } }; }
    else if (/^text\//.test(type) && f.size < 60_000) words[i] = await f.text(); else odd++;
  }));
  const { store } = desk, made: [string, (typeof good)[number]][] = [], put = desk.places(at, exact, good.filter(Boolean).length + words.filter(Boolean).length > 1);
  if (good.length || words.length) store.act(() => {
    for (const g of good) if (g) { const p = put(g.w, g.h), id = store.add({ kind: g.kind, x: Math.round(p.x), y: Math.round(p.y), w: g.w, h: g.h, data: g.data }); store.early(id, { src: URL.createObjectURL(g.blob) }); made.push([id, g]); }
    for (const t of words) if (t) { const text = t.slice(0, 20_000), w = noteWidth(text), h = noteHeight(text, w), p = put(w, h); made.push([store.add({ kind: "note", x: Math.round(p.x), y: Math.round(p.y), w, h, data: { text, colour: desk.host.colour.get() } }), null as never]); }
  });
  if (made.length) desk.arrived(made.map(([id]) => id));
  if (broken) toast.bad(`${broken === 1 ? "One picture" : `${broken} pictures`} could not be opened here. Save ${broken === 1 ? "it" : "them"} as a JPG or PNG first.`); if (odd) toast.bad("Pictures, videos and plain words can go on a whiteboard. Other files can't.");
  const todo = made.filter(([, g]) => g); await Promise.all([0, 1, 2].map(async () => { for (let n = todo.shift(); n; n = todo.shift()) await send(store, space, n[0], n[1]); }));
}
async function send(store: Store, space: string, id: string, g: { blob: Blob; name: string; kind: "image" | "video" }) {
  const src = store.local.get(id)?.src ?? URL.createObjectURL(g.blob); store.setLocal(id, { src });
  try { const boardId = await store.ensure(), r = await uploadFile(space, g.blob, { to: "board", boardId }, { name: g.name, quiet: g.kind === "image" }); if (r) { store.land(id, { fileId: r.fileId }); return; } } catch { /* said on the picture itself */ }
  store.setLocal(id, { src, bad: "It could not be saved.", again: () => void send(store, space, id, g) });
}
