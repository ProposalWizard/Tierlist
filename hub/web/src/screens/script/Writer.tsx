/** The editor for scripts and pages. It saves by itself, keeps unsaved words on this device, and shows other people's changes as they come in. */
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { Fragment, Slice, type Node } from "@tiptap/pm/model";
import type { EditorView } from "@tiptap/pm/view";
import { RotateCw } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { addressesIn, read, type Block } from "../../../../shared/markdown";
import { readAddress, type Ref } from "../../../../shared/page";
import type { Doc } from "../../../../shared/types";
import { Button, copy, cx, Dialog, Notice, toast } from "../../kit";
import { pageLook } from "../../kit/md";
import { call, HubError, saying } from "../../lib/api";
import { cache, change, read as ask, refresh } from "../../lib/hub";
import { keep } from "../../lib/look";
import { useMe, usePeople, useSpace, useWhen } from "../../lib/me";
import { many } from "../../lib/words";
import { typeOf, uploadFile } from "../../lib/upload";
import { pickFiles, useDrop } from "../library/files";
import { PickExamples } from "../swipe/Example";
import { extras, heldAt, hold, letGo, type Desk } from "./extras";
import { Keeper, turnInto } from "./keeper";
import { placedIn, placedNode, put, takeOut } from "./moves";
import { blocksFrom, plainText, withEnds } from "./paste";
import { PickOne, type Picked } from "./PickOne";
import { PlacedLive } from "./Placed";
import { Saver, type Draft, type Saved, type SaveArgs, type SaveState } from "./saving";
import { blocks } from "./schema";
import { AddPage, LinkBar, LinkBox, SlashList, Tools, type Thing } from "./Tools";
import css from "./script.module.css";
const Theirs = lazy(() => import("./Versions").then((m) => ({ default: m.Theirs })));

const PHONE = matchMedia("(max-width: 860px)");
export const usePhone = () => { const [p, set] = useState(PHONE.matches); useEffect(() => { const f = () => set(PHONE.matches); PHONE.addEventListener("change", f); return () => PHONE.removeEventListener("change", f); }, []); return p; };

/** What an empty page starts with, and what to say on the empty line under each of its headings. */
export interface Start { text: string; under: Record<string, string> }
/** What the parts around the text can use. */
export interface Pen { editor: Editor; /** The page as it would be saved. */ text: (quick?: boolean) => string; /** Saves now, and gives the page's id. Null: it could not be made. */ save: () => Promise<string | null>; /** Nothing has been written yet. */ blank: boolean; /** Takes the starting headings away. Null: they aren't there. */ clear: (() => void) | null }
export interface WriterProps {
  /** What the hub has now. It may change while somebody writes. */ has: Doc | null;
  of: { videoId: string } | { id: string }; /** For a screen reader. */ label: string; /** Used only when nothing has been written yet. */ shape?: Start;
  /** At the right end, above the text. `status`: "Saved", "Saving". */ side?: (p: Pen, status: ReactNode) => ReactNode; /** Takes the films dropped on the text of a video's script. */ onVideoFile?: (films: File[]) => void;
}

/** Pages closed with words still on their way to the hub. Opened again, the new editor goes on where the old one was. */
const left = new Map<string, Saver>();
const headings = (text: string): Block[] => read(text).content!.flatMap((b) => (b.type === "heading" ? [b, { type: "paragraph" }] : [b]));
export function Writer({ has, of, label, shape, side, onVideoFile }: WriterProps) {
  const space = useSpace(), me = useMe(), when = useWhen(), phone = usePhone(), box = useRef<HTMLDivElement>(null), saver = useRef<Saver | null>(null), last = useRef<Node | null>(null), dropped = useRef<number | null>(null), touched = useRef(false);
  const [first] = useState(() => ({ has, body: has?.body.trim() ? has.body : "" })), [start] = useState(() => (first.body ? null : shape ?? null)), [state, tell] = useState<SaveState>({ is: "saved" }), [clean, setClean] = useState(true), [adding, setAdding] = useState(false), [linking, setLinking] = useState(false), [picking, setPicking] = useState<Thing["pick"] | null>(null), [seeing, setSeeing] = useState(false);
  const [desk] = useState<Desk>(() => ({ empty: "Write, or press / to add something", under: shape?.under ?? {}, save: () => void saver.current?.save(), link: () => setLinking(true), list: null })); if (phone) desk.empty = "Write here";

  /* ---------------------------------------- the editor */
  const hands = useRef<{ paste: (v: EditorView, e: ClipboardEvent) => boolean }>({ paste: () => false });
  const props = useMemo(() => ({
    attributes: { class: `${pageLook.md} ${pageLook.page} ${css.text}`, role: "textbox", "aria-multiline": "true", "aria-label": label, spellcheck: "true" },
    // The line being typed stays clear of the tools: above the text on a computer, on top of the keyboard on a phone.
    scrollThreshold: { top: 76, bottom: phone ? 76 : 40, left: 0, right: 0 }, scrollMargin: { top: 90, bottom: phone ? 90 : 60, left: 0, right: 0 },
    handlePaste: (v: EditorView, e: ClipboardEvent) => hands.current.paste(v, e), handleDrop: (v: EditorView, e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) dropped.current = v.posAtCoords({ left: e.clientX, top: e.clientY })?.pos ?? null; return false; },
    clipboardTextSerializer: (s: Slice) => plainText(s.content.toJSON() as Block[]), // lists stay lists, without the signs for bold and headings
  }), [label, phone]);
  const editor = useEditor({
    extensions: useMemo(() => [...blocks(), PlacedLive, extras(desk)], [desk]), content: useMemo(() => ({ type: "doc", content: first.body ? read(first.body).content : start ? headings(start.text) : [{ type: "paragraph" }] }), [first, start]), editorProps: props, enableCoreExtensions: { clipboardTextSerializer: false },
    onUpdate: ({ transaction: t }) => { if (t.docChanged && !t.getMeta("outside")) saver.current?.typed(); }, // a click can make the editor add an empty line after a list by itself: that is nobody typing
    onTransaction: ({ editor: e }) => { last.current = e.state.doc; }, onFocus: () => { touched.current = true; }, onBlur: () => void saver.current?.save(),
  }, []);
  const keeper = useMemo(() => { const k = new Keeper(editor.schema); if (first.body) k.remember(editor.state.doc, first.body); last.current = editor.state.doc; return k; }, [editor, first]);
  /** The starting headings with nothing under them are not writing. */
  const text = useMemo(() => { const theirs = new Set(start?.text.split("\n")); return (quick = false) => { const t = keeper.text(last.current!, quick), was = saver.current?.base.body ?? ""; return start && !was.trim() && t.split("\n").every((l) => theirs.has(l)) ? was : t; }; }, [keeper, start]);
  const show = useMemo(() => (body: string) => { const next = keeper.open(body), tr = turnInto(editor.state.tr, next); if (tr.docChanged) editor.view.dispatch(tr.setMeta("outside", true).setMeta("addToHistory", false)); keeper.remember(editor.state.doc, body); last.current = editor.state.doc; }, [keeper, editor]);

  /* ---------------------------------------- saving */
  const draftKey = `draft:${me.person.id}:${space.id}:${"videoId" in of ? `v:${of.videoId}` : `d:${of.id}`}`, about = useRef(of); about.current = of;
  useEffect(() => {
    const at = `/api/s/${space.id}/run`;
    const send = async (a: SaveArgs, closing: boolean): Promise<Saved> => {
      const body = { do: "doc.save", with: { ...about.current, ...a } };
      if (closing) { const words = JSON.stringify(body), r = await fetch(at, { method: "POST", headers: { "content-type": "application/json" }, body: words, keepalive: new Blob([words]).size < 60_000 }).catch(() => null), j = (await r?.json().catch(() => null)) as { value?: Doc; code?: HubError["code"]; message?: string } | null; if (r?.ok && j?.value) { cache.setQueryData([space.id, "doc.get", about.current], j.value); return j.value; } throw new HubError(j?.code ?? "net", j?.message ?? "The hub did not answer."); }
      const { value, changed } = await call<Doc>(at, body); cache.setQueryData([space.id, "doc.get", about.current], value); if (!a.rev) refresh(space.id, changed); return value;
    };
    const s = new Saver({
      has: first.has, text, show, send, look: () => ask(space.id, "doc.get", about.current), aside: async (id, body) => { const { value } = await call<Doc>(at, { do: "doc.aside", with: { id, body } }); cache.setQueryData([space.id, "doc.get", about.current], value); return value; }, tell: (x) => { tell(x); setClean(false); },
      draft: { get: () => { try { return JSON.parse(keep.get(draftKey) ?? "null") as Draft | null; } catch { return null; } }, set: (d) => keep.set(draftKey, d && JSON.stringify(d)) },
    });
    const before = left.get(draftKey)?.hand(); left.delete(draftKey);
    saver.current = s; const kept = s.open(before); if (kept === "back" && !before) toast("What you wrote last time wasn't saved. It is back.", { label: "Take it out", go: () => { show(first.body); saver.current?.typed(); } });
    const away = () => { if (document.visibilityState === "hidden") void s.save({ closing: true }); }, bye = () => void s.save({ closing: true }), back = () => s.online();
    document.addEventListener("visibilitychange", away); addEventListener("pagehide", bye); addEventListener("online", back);
    return () => { document.removeEventListener("visibilitychange", away); removeEventListener("pagehide", bye); removeEventListener("online", back); left.set(draftKey, s); void s.leave().then(() => { if (!s.dirty && left.get(draftKey) === s) left.delete(draftKey); }); };
  }, [space.id, draftKey, first, text, show]);
  useEffect(() => { if (has) saver.current?.arrived(has); }, [has]);

  /* ---------------------------------------- putting things in */
  const place = (r: Omit<Ref, "picture">, at?: number) => { const tr = editor.state.tr; put(tr, [placedNode(editor.schema, r)], at, !phone); editor.view.dispatch(tr); };
  /** A tool pressed before anybody has clicked in the text: it works at the end, or on the first empty line of a new script. */
  const begin = () => { if (touched.current) return; touched.current = true; const { doc } = editor.state; let at = doc.content.size; if (blank === "shape") doc.descendants((n, p) => { if (n.type.name === "paragraph" && p < at) at = p + 1; }); editor.commands.setTextSelection(at); };
  const nameOf = async (what: Ref["what"], id: string): Promise<string | null> => { try { return what === "swipe" ? (await ask(space.id, "swipe.get", { id })).title : what === "video" ? (await ask(space.id, "video.get", { id })).video.title : what === "board" ? (await ask(space.id, "board.get", { id })).board.title : what === "page" ? (await ask(space.id, "doc.get", { id }))?.title ?? null : null; } catch { return null; } };
  const examples = useEditorState({ editor, selector: ({ editor: e }) => (picking === "swipe" ? placedIn(e.state.doc).flatMap((x) => (x.ref.what === "swipe" ? [x.ref.id] : [])) : null), equalityFn: (a, b) => a?.join() === b?.join() });
  const example = async (id: string, on: boolean) => { if (on) { const name = await nameOf("swipe", id); if (name) place({ what: "swipe", id, name }); return; } const x = placedIn(editor.state.doc).findLast((p) => p.ref.what === "swipe" && p.ref.id === id); if (x) editor.view.dispatch(takeOut(editor.state, x.pos)); };
  const thing = (t: Thing) => { if (t.go) t.go(editor); else { editor.view.focus(); if (t.pick === "picture") void pickFiles({ accept: "image/*" }).then((f) => pictures(f)); else setPicking(t.pick!); } }; // a window gives the focus back to where it was
  /** Files dropped, pasted or picked. Each keeps its place in the text while it is on its way. */
  const pictures = async (all: File[], at = editor.state.selection.to) => {
    const films = all.filter((f) => typeOf(f).startsWith("video/")), files = all.filter((f) => !films.includes(f)); if (films.length) { if (onVideoFile) onVideoFile(films); else toast.bad(`${films.length > 1 ? "Videos go" : "A video goes"} in a video's Review tab.`); }
    if (!files.length) return; if (films.length === 0 && all.length > 20) { toast.bad("That is a lot at once. Pick 20 or fewer."); return; }
    const $at = editor.state.doc.resolve(Math.min(at, editor.state.doc.content.size)), pos = !$at.depth ? $at.pos : $at.node(1).content.size ? $at.after(1) : $at.before(1);
    const waiting = files.map((file) => { const id = crypto.randomUUID(), image = typeOf(file).startsWith("image/"), dom = document.createElement("div"), url = image ? URL.createObjectURL(file) : null; dom.className = css.sending!; if (url) { const i = document.createElement("img"); i.src = url; i.alt = ""; dom.append(i); } const p = document.createElement("span"); p.textContent = `Sending ${image ? "the picture" : file.name}`; dom.append(p); hold(editor.view, id, pos, dom); return { file, id, image, url }; });
    const doc = await saver.current?.ready(); if (!doc) { for (const w of waiting) if (!editor.isDestroyed) letGo(editor.view, w.id); toast.bad("The page could not be saved, so the picture has nowhere to go. Try again in a moment."); return; }
    for (const w of waiting) {
      const name = w.file.name.replace(/\.[^.]+$/, "").trim(), called = w.image ? (/^(image|screenshot|img[_ -]?\d*|clipboard.*)$/i.test(name) || !name ? "Picture" : name) : w.file.name, up = await uploadFile(space.id, w.file, { to: "doc", docId: doc }, { name: w.file.name || "picture.png" }), r = up && { what: "file" as const, id: up.fileId, name: called, picture: w.image };
      if (editor.isDestroyed) { if (r) await append(space.id, doc, r); continue; }
      const spot = heldAt(editor.state, w.id); letGo(editor.view, w.id); if (w.url) setTimeout(() => URL.revokeObjectURL(w.url!), 5000);
      if (r) { const tr = editor.state.tr, was = editor.state.selection; put(tr, [placedNode(editor.schema, r)], spot ?? undefined); if (spot !== null && was.$from.depth) tr.setSelection(was.map(tr.doc, tr.mapping)); editor.view.dispatch(tr); }
    }
  };
  const over = useDrop((f) => { const at = dropped.current; dropped.current = null; void pictures(f, at ?? editor.state.doc.content.size); });

  /* ---------------------------------------- pasting */
  hands.current.paste = (view, e) => {
    const d = e.clipboardData, { state } = view, { selection: sel } = state; if (!d) return false; const html = d.getData("text/html"), words = d.getData("text/plain"), said = words.trim(); if (sel.$from.parent.type.spec.code) return false;
    if (d.files.length && !said) { void pictures([...d.files]); return true; }
    const add = (tr = state.tr) => view.dispatch(tr.scrollIntoView().setMeta("paste", true)), one = addressesIn(said), whole = one.length === 1 && one[0]!.from === 0 && one[0]!.to === said.length ? one[0]!.href : null;
    if (whole && !sel.empty && sel.$from.sameParent(sel.$to)) { add(state.tr.addMark(sel.from, sel.to, state.schema.marks.link!.create({ href: whole }))); return true; }
    const ours = whole && fromHere(whole, space.handle); if (ours && sel.empty && !sel.$from.parent.content.size) { void nameOf(ours.what, ours.id).then((name) => { if (name) place({ ...ours, name }); else view.dispatch(view.state.tr.insertText(said)); }); return true; }
    if (html.includes("data-pm-slice")) return false; // from a page of ours: the editor knows its own shapes
    const list = (html ? blocksFrom(new DOMParser().parseFromString(html, "text/html").body as never) : []), got = withEnds(list.length ? list : said ? read(words).content! : [], words); if (!got.length) return !!html;
    const nodes = got.map((b) => state.schema.nodeFromJSON(b) as Node), open = (n: Node) => (n.type.name === "paragraph" ? 1 : 0); add(state.tr.replaceSelection(new Slice(Fragment.from(nodes), open(nodes[0]!), open(nodes.at(-1)!)))); return true;
  };

  /* ---------------------------------------- on the screen */
  const focus = useEditorState({ editor, selector: ({ editor: e }) => e.isFocused }), blank = useEditorState({ editor, selector: ({ editor: e }) => (start && !text(true).trim() ? (e.state.doc.childCount > 1 ? "shape" : "nothing") : null) }); useKeyboard(phone && focus, editor);
  const pen: Pen = { editor, text, blank: !!blank, save: async () => { await saver.current?.save(); return saver.current?.id ?? null; }, clear: blank === "shape" ? () => { editor.commands.setContent([{ type: "paragraph" }], { emitUpdate: false }); editor.commands.focus("start"); } : null };
  const theirs = state.is === "clash" ? state.theirs : null, status = <Status s={state} none={(clean && !first.has) || blank === "shape"} />;
  const bar = theirs ? <div className={css.bar}><Notice tone="warn" action={<span className={css.acts}><Button small onClick={() => setSeeing(true)}>See theirs</Button><Button small go onClick={() => void saver.current?.keepMine()}>Keep mine</Button></span>}><By d={theirs} /> changed the same words {when.ago(theirs.changedAt)}.</Notice></div>
    : state.is === "stopped" ? <div className={css.bar}><Notice tone="bad" action={<span className={css.acts}><Button small onClick={() => void copy(text(), "Copied")}>Copy it all</Button><Button small icon={RotateCw} onClick={() => void saver.current?.save()}>Try again</Button></span>}>This isn't saved. {state.why}</Notice></div> : null;
  return (
    <section className={css.writer} aria-label={label}>
      <div className={css.head}>
        {!phone && <Tools editor={editor} phone={false} onStart={begin} onLink={() => setLinking(true)} onThing={thing} onAdd={() => setAdding(true)} />}
        <div className={css.side}>{side ? side(pen, status) : status}</div>
        {!phone && bar}
      </div>
      {phone && bar}
      <div className={cx(css.box, over && css.over)} ref={box}>
        <EditorContent editor={editor} className={css.paper} />
        <LinkBar editor={editor} box={box} onChange={() => setLinking(true)} /><SlashList editor={editor} desk={desk} box={box} phone={phone} onThing={thing} />
      </div>
      {phone && focus && <div className={css.dock} onMouseDown={(e) => e.preventDefault()}>{state.is === "offline" && status}<Tools editor={editor} phone onLink={() => setLinking(true)} onThing={thing} onAdd={() => setAdding(true)} /></div>}
      {adding && <AddPage onThing={thing} onClose={() => setAdding(false)} />}{linking && <LinkBox editor={editor} onClose={() => setLinking(false)} />}
      {picking === "swipe" && <PickExamples picked={examples ?? []} onPick={(id, on) => void example(id, on)} onClose={() => setPicking(null)} />}
      {(picking === "video" || picking === "board" || picking === "page") && <PickOne what={picking} not={"id" in of ? of.id : of.videoId} videoId={"videoId" in of ? of.videoId : has?.videoId} onClose={() => setPicking(null)} onPick={(p: Picked | null) => { if (p) place({ what: picking, ...p }); }} />}
      {seeing && theirs && <Suspense><Theirs who={<By d={theirs} />} mine={text()} theirs={theirs.body} onUse={() => { setSeeing(false); void saver.current?.useTheirs().then((done) => { if (!done) toast.bad("That didn't get through, so nothing was changed. Try again in a moment."); }); }} onKeep={() => { setSeeing(false); void saver.current?.keepMine(); }} onClose={() => setSeeing(false)} /></Suspense>}
    </section>
  );
}
/** "Mikey's Claude", "Mikey", or "You, on another device". */
function By({ d }: { d: Pick<Saved, "changedBy" | "changedVia" | "changedLabel"> }) { const me = useMe(), p = usePeople(); return <>{d.changedLabel || (d.changedVia === "claude" ? `${p.name(d.changedBy)}'s Claude` : d.changedBy === me.person.id ? "You, on another screen," : p.name(d.changedBy))}</>; }
function Status({ s, none }: { s: SaveState; none: boolean }) {
  if (none && s.is === "saved") return null; const off = s.is === "offline", bad = off || s.is === "stopped" || s.is === "clash";
  return <span className={cx(css.status, bad && css.unsaved)} aria-live={bad ? "polite" : "off"}>{s.is === "saved" ? "Saved" : off ? "Not saved yet, no connection" : bad ? "Not saved yet" : "Saving"}</span>;
}
/** How much of the screen the phone's keyboard covers, for what has to stand on top of it. When it comes up, the line being written is brought back into sight. */
function useKeyboard(on: boolean, editor: Editor) {
  useEffect(() => {
    const v = window.visualViewport, r = document.documentElement; if (!on || !v) return; let was = 0;
    const f = () => { const h = Math.max(0, Math.round(innerHeight - v.height - v.offsetTop)); r.style.setProperty("--kb", `${h}px`); if (h > was + 40) requestAnimationFrame(() => { if (!editor.isDestroyed) editor.view.dispatch(editor.state.tr.scrollIntoView()); }); was = h; };
    f(); v.addEventListener("resize", f); v.addEventListener("scroll", f); return () => { v.removeEventListener("resize", f); v.removeEventListener("scroll", f); r.style.removeProperty("--kb"); };
  }, [on, editor]);
}
/** A link to something in this same profile: pasted on an empty line it becomes the thing itself. */
export function fromHere(href: string, handle: string): Omit<Ref, "name" | "picture"> | null {
  try { const u = new URL(href); if (u.origin !== location.origin) return null; const m = new RegExp(`^/${handle}/(?:(video|page|board)/([\\w-]+)|swipe)/?$`).exec(u.pathname), id = m?.[2] ?? u.searchParams.get("open"); return m && id ? readAddress(`hub:${m[1] ?? "swipe"}/${id}`) : null; } catch { return null; }
}
/** The page was closed while a picture was on its way: it goes at the end of what is saved. */
async function append(space: string, id: string, r: Ref) {
  const { refLine } = await import("../../../../shared/page");
  for (let i = 0; i < 3; i++) { const d = await ask(space, "doc.get", { id }).catch(() => null); if (!d) return; if (await change(space, "doc.save", { id, body: `${d.body.trimEnd()}${d.body.trim() ? "\n\n" : ""}${refLine(r)}`, rev: d.rev }, { failed: () => {} })) { toast(`${many(1, "picture")} went at the end of the page.`); return; } }
}
