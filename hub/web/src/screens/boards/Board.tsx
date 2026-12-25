/** A whiteboard: the stage you work on, its toolbar, and the way to the hub. Used on its own page and inside a video's page. */
import { ArrowLeft, Plus, Scan } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { NOTE_COLOURS, type NoteColour } from "../../../../shared/board";
import { cleanLink } from "../../../../shared/link";
import { Button, cx, Menu, Notice, toast, type MenuItem } from "../../kit";
import { read, saying, useQ } from "../../lib/hub";
import { keep } from "../../lib/look";
import { useMe, usePeople, useSpace } from "../../lib/me";
import { PickExamples } from "../swipe/Example";
import css from "./board.module.css";
import { cardTall, Desk, linkThing, SIZE, type Host } from "./desk";
import { takeFiles } from "./files";
import { Over } from "./over";
import { lay, STARTS } from "./starts";
import type { Store } from "./store";
import { sendKept, storeFor } from "./stores";
import { Offline, Strip, useDeeds, type Ask } from "./strip";
import { DeskProvider, Things, useDesk } from "./things";
import { AskLink, PickVideo, Showing } from "./windows";

export function useWide(q = "(max-width: 860px)") { return useSyncExternalStore((f) => { const m = matchMedia(q); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(q).matches); }
/** Where the page's own part starts, measured, so the whiteboard fills exactly what is left. `whole`: from the very top of the page. */
export function useTop(whole = false) {
  const hole = useRef<HTMLDivElement>(null), [top, setTop] = useState<number | null>(null);
  useLayoutEffect(() => { const h = hole.current!, e = (whole && h.closest("main")) || h, put = () => setTop(Math.round(e.getBoundingClientRect().top + scrollY)), o = new ResizeObserver(put); put(); for (let p = h.parentElement; p && p !== document.body; p = p.parentElement) o.observe(p); addEventListener("resize", put); return () => { o.disconnect(); removeEventListener("resize", put); }; }, [whole]);
  return [hole, top] as const;
}

const tall = (f: () => void) => { addEventListener("resize", f); return () => removeEventListener("resize", f); };
/** Too little height is left on the page, like on a phone lying on its side. Then the whiteboard takes the whole screen. `head`: what stands above it. */
export function useLow(top: number | null, head = 0) { const phone = useWide(), high = useSyncExternalStore(tall, () => innerHeight); return top !== null && high - top - head - (phone ? 120 : 58) < 180; }

/** Everything once, after that only what changed since. The live line says when to ask. */
function useNews(store: Store) {
  const id = useSyncExternalStore(store.onAny, () => store.id), [since, setSince] = useState<number | undefined>(() => (store.loaded && store.at ? store.at : undefined)), q = useQ("board.get", { id: id ?? "none", ...(since === undefined ? {} : { since }) }, { on: !!id });
  useEffect(() => { const n = q.data; if (!n) return; store.hear(n, since === undefined); if (since === undefined || n.items.length + n.gone.length > 40) setSince(n.at); }, [q.data]); // eslint-disable-line
  return q;
}

export interface BoardProps { boardId: string | null; videoId?: string | null; /** Above the toolbar: where you are, the name. */ head?: (store: Store) => ReactNode; full?: boolean; onFull?: (on: boolean) => void; claude?: (short: boolean) => ReactNode; claudeItems?: MenuItem[]; className?: string; top: number | null }
export function Board({ boardId, videoId = null, head, full = false, onFull, claude, claudeItems, top }: BoardProps) {
  const space = useSpace(), me = useMe(), people = usePeople(), [, go] = useLocation(), phone = useWide(), store = useMemo(() => storeFor(space.id, me.person.id, boardId, videoId), [space.id, me.person.id, boardId, videoId]);
  const far = useRef<Host>(null!), desk = useMemo(() => new Desk(store, space.id, new Proxy({} as Host, { get: (_, k) => far.current[k as keyof Host] })), [store, space.id]), stale = useRef(0), files = useRef<HTMLInputElement>(null), [ask, setAsk] = useState<Ask | null>(null);
  const q = useNews(store), away = useSyncExternalStore(store.on("board"), () => !!store.board?.archivedAt), lost = useSyncExternalStore(store.onAny, () => store.lost) || q.error?.code === "gone", loaded = useSyncExternalStore(store.onAny, () => store.loaded);
  far.current = {
    files: (f, at, exact) => void takeFiles(desk, space.id, f, at, exact), says: (t) => toast(t), name: people.name, open: go, escape: () => { if (full) onFull?.(false); },
    link: (url) => ours(url) ?? linkThing(url, cleanLink),
    colour: { get: () => { const c = keep.get("note-colour"); return NOTE_COLOURS.includes(c as NoteColour) ? (c as NoteColour) : "yellow"; }, set: (c) => keep.set("note-colour", c) },
    stale: () => { if (!store.id || Date.now() - stale.current < 60_000) return; stale.current = Date.now(); void read(space.id, "board.get", { id: store.id }).then((n) => store.hear(n, true)).catch(() => {}); },
  };
  useLayoutEffect(() => { desk.edit = space.may.edit && !away && !lost; desk.tell(); }, [desk, space.may.edit, away, lost]);
  useEffect(() => { sendKept(space.id, me.person.id); }, [space.id, me.person.id]);
  if (lost) return <div className={css.place} style={{ top: top ?? 0 }}><div className={css.sorry}><Notice tone="warn" action={<Button onClick={() => go("/plan?view=notebook")}>To the notebook</Button>}>This whiteboard is gone.</Notice></div></div>;
  return (
    <DeskProvider value={desk}>
      <section className={cx(css.board, css.place)} data-full={full || undefined} style={{ top: top ?? 0, visibility: top === null ? "hidden" : undefined }} aria-label="Whiteboard">
        {head?.(store)}
        <Stage key={space.id} phone={phone} trouble={!loaded && q.error ? <Notice tone="bad" action={<Button small busy={q.isFetching} onClick={() => void q.refetch()}>Try again</Button>}>{saying(q.error)}</Notice> : null} />
        <Strip phone={phone} full={full} onFull={onFull && (() => onFull(!full))} onFiles={() => files.current?.click()} onAsk={setAsk} claude={claude} claudeItems={claudeItems} />
      </section>
      <input ref={files} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) void takeFiles(desk, space.id, f, null); }} />
      {ask === "example" && <Examples onClose={() => setAsk(null)} />}
      {ask === "ours" && <PickVideo not={videoId} onClose={() => setAsk(null)} onPick={(v) => { setAsk(null); const w = v.kind === "long" ? SIZE.wide : SIZE.tall; desk.addThing("video", w, cardTall(w, v.kind === "long" ? 16 / 9 : v.kind === "static" ? 1 : 9 / 16), { videoId: v.id }); }} />}
      {ask === "link" && <AskLink onClose={() => setAsk(null)} onAdd={(u) => { setAsk(null); desk.addLinks([u], null); }} />}
      <Showing /><RightClick onAsk={setAsk} />
    </DeskProvider>
  );
}
/** One of our own addresses becomes that video, or that example. */
function ours(url: string): ReturnType<Host["link"]> | null {
  try { const u = new URL(url); if (u.origin !== location.origin) return null; const v = /\/video\/(\w+)/.exec(u.pathname)?.[1], s = /\/swipe\/?$/.test(u.pathname) ? u.searchParams.get("open") : null; return v ? { kind: "video", w: SIZE.tall, data: { videoId: v } } : s ? { kind: "video", w: SIZE.tall, data: { swipeId: s } } : null; } catch { return null; }
}
function Examples({ onClose }: { onClose: () => void }) {
  const desk = useDesk(), { store } = desk; useSyncExternalStore(store.onAny, store.stampAny); const on = new Map([...store.shown.values()].filter((t) => typeof t.data.swipeId === "string").map((t) => [t.data.swipeId as string, t.id]));
  const added = useRef<string[]>([]), close = () => { onClose(); const all = added.current.filter((i) => store.shown.has(i)); if (all.length > 1) desk.arrived(all); };
  return <PickExamples picked={[...on.keys()]} onClose={close} onPick={(id, yes) => { const was = on.get(id); if (yes && !was) added.current.push(desk.addThing("video", SIZE.tall, cardTall(SIZE.tall, 9 / 16), { swipeId: id })); else if (!yes && was) store.act(() => store.drop([was])); }} />;
}
/** The menu of the right mouse button, at the mouse. */
function RightClick({ onAsk }: { onAsk: (w: Ask) => void }) { const desk = useDesk(), at = useSyncExternalStore(desk.on, () => desk.menu); return at ? <Popped key={at.n} at={at} onAsk={onAsk} /> : null; }
function Popped({ at, onAsk }: { at: { x: number; y: number }; onAsk: (w: Ask) => void }) {
  const desk = useDesk(), el = useRef<HTMLElement | null>(null), items = useDeeds(desk, onAsk); useEffect(() => { el.current?.click(); }, []);
  return <Menu items={items} button={({ ref, ...p }) => <button type="button" data-board-tools tabIndex={-1} aria-label="What you can do here" ref={(e) => { el.current = e; ref(e); }} style={{ position: "fixed", left: at.x, top: at.y, width: 0, height: 0 }} {...p} />} />;
}

function Stage({ phone, trouble }: { phone: boolean; trouble: ReactNode }) {
  const desk = useDesk(), { store, view } = desk, stage = useRef<HTMLDivElement>(null), world = useRef<HTMLDivElement>(null), dots = useRef<HTMLDivElement>(null), loaded = useSyncExternalStore(store.onAny, () => store.loaded);
  useSyncExternalStore(desk.on, () => `${desk.space_ ? "hand" : desk.tool}|${desk.busy}|${desk.edit}`);
  useLayoutEffect(() => { view.attach(world.current, dots.current); const off = desk.attach(stage.current!); return () => { off(); view.attach(null, null); }; }, [desk, view]);
  // You come back to where you were. The first time everything is in sight.
  const spot = `at:${desk.space}:`;
  useLayoutEffect(() => {
    if (!loaded) return; const [x, y, k] = (keep.get(spot + (store.id ?? "new")) ?? "").split(",").map(Number); if (x !== undefined && y !== undefined && k && [x, y, k].every(Number.isFinite)) view.set(view.w / 2 - x * k, view.h / 2 - y * k, k);
    const see = view.sight(); if (!store.size) view.fit(null, { now: true }); else if (!k || ![...store.shown.keys()].some((id) => { const r = store.rect(id)!; return r.x < see.x + see.w && r.y < see.y + see.h && r.x + r.w > see.x && r.y + r.h > see.y; })) requestAnimationFrame(() => { const t = view.byHand; if (!t) desk.opening(); });
    let wait = 0; const save = () => { clearTimeout(wait); wait = window.setTimeout(() => { if (store.id && view.byHand) keep.set(spot + store.id, [(view.w / 2 - view.x) / view.k, (view.h / 2 - view.y) / view.k, view.k].map((n) => Math.round(n * 1000) / 1000).join()); }, 400); }; return view.on(save);
  }, [desk, store, view, loaded, spot]);
  // Somebody searched for words and came here from what was found: straight to the thing that says them.
  // It leaves the address again, so Back comes back to where you were, and finding the same words twice works twice.
  const search = useSearch(), [path, nav] = useLocation(); useEffect(() => {
    const sp = new URLSearchParams(search), id = sp.get("thing"); if (!loaded || !id) return; const r = store.rect(id); if (r) { view.hand(); desk.pick([id]); view.fit(r, { now: true }); }
    sp.delete("thing"); const rest = sp.toString(); nav(path + (rest && `?${rest}`), { replace: true });
  }, [desk, store, view, loaded, search, path, nav]);
  return (
    <div ref={stage} className={css.stage} tabIndex={0} role="application" aria-label="Whiteboard" data-tool={desk.space_ ? "hand" : desk.tool} data-busy={desk.busy ?? undefined} data-look={desk.edit ? undefined : true}>
      <div ref={dots} className={css.dots} />
      <div ref={world} className={css.world}><Things /></div>
      <Over />{trouble ? <div className={css.sorry} data-live>{trouble}</div> : !loaded ? <p className={cx(css.quiet, css.opening)} role="status">Opening the whiteboard</p> : <Begin phone={phone} />}<Offline />
    </div>
  );
}
/** On an empty whiteboard: one line and three ways to start. When you have moved away from everything: the way back. */
function Begin({ phone }: { phone: boolean }) {
  const desk = useDesk(), { store, view } = desk, empty = useSyncExternalStore(store.onAny, () => !store.size), [blank, setBlank] = useState(false), busy = useSyncExternalStore(desk.on, () => !!desk.draft || desk.tool !== "pick" || desk.dropping || !desk.edit);
  const lost = useSyncExternalStore(view.on, () => { if (!store.size) return false; const s = view.sight(); for (const id of store.shown.keys()) { const r = store.rect(id)!; if (r.x < s.x + s.w && r.y < s.y + s.h && r.x + r.w > s.x && r.y + r.h > s.y) return false; } return true; });
  if (!empty) return lost ? <div className={css.lost} data-live><Button icon={Scan} onClick={() => desk.everything()}>Show everything</Button></div> : null;
  if (!desk.edit) return <p className={css.quiet}>Nothing on this whiteboard yet.</p>; if (busy) return null;
  if (blank) return <p className={css.quiet}>{phone ? "Tap Note to start, or tap twice anywhere." : "Double-click anywhere to write a note."}</p>;
  return (
    <div className={css.start} data-live>
      <p>Put ideas, pictures and videos anywhere.</p>
      <div className={css.tiles}>
        {STARTS.map((s) => <button type="button" key={s.id} className={css.tile} onClick={() => { const { list, first } = lay(s, view.w < 620); desk.addAll(list, desk.touch ? undefined : first); }}><span className={css.mini} aria-hidden>{s.parts.map((p, i) => <i key={p.title} data-colour={p.colour} style={s.arrows ? { alignSelf: "center" } : undefined}>{Array.from({ length: s.arrows ? p.notes.length : 3 - i }, (_, n) => <b key={n} />)}</i>)}</span>{s.name}</button>)}
        <button type="button" className={css.tile} onClick={() => { setBlank(true); desk.back(); }}><span className={css.mini} aria-hidden><u><Plus /></u></span>Blank</button>
      </div>
    </div>
  );
}

/** The slim head of a whiteboard on its own, and of a full-screen one: Back at the top left, the name, and the rest. */
export function Head({ back, title, onRename, children }: { back: { href?: string; go?: () => void; label: string }; title: string; onRename?: (t: string) => void; children?: ReactNode }) {
  const [naming, setNaming] = useState(false), done = (v: string) => { setNaming(false); const t = v.trim().slice(0, 120); if (t && t !== title) onRename?.(t); }, inner = <><ArrowLeft aria-hidden /><span>{back.label}</span></>;
  return (
    <header className={css.head}>
      {back.href ? <Link href={back.href} className={css.back}>{inner}</Link> : <button type="button" className={css.back} onClick={back.go}>{inner}</button>}
      <h1>{naming ? <input defaultValue={title} aria-label="Name of this whiteboard" maxLength={120} autoFocus onFocus={(e) => e.target.select()} onBlur={(e) => done(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") done(e.currentTarget.value); else if (e.key === "Escape") setNaming(false); }} /> : onRename ? <button type="button" title="Change the name" onClick={() => setNaming(true)}>{title}</button> : title}</h1>
      {children && <div className={css.more}>{children}</div>}
    </header>
  );
}
