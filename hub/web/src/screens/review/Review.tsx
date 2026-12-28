/** The Review part of a video: watch a version, leave notes on moments, approve it. */
import { RotateCw, Upload as UploadIcon } from "lucide-react";
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useLocation, useSearchParams } from "wouter";
import type { Ink } from "../../../../shared/notes";
import type { VersionView } from "../../../../shared/types";
import { Button, cx, Dialog, Empty, Meter, Notice, toast } from "../../kit";
import { change, useQ } from "../../lib/hub";
import { useMe, useSpace } from "../../lib/me";
import { useMissing, useUploads } from "../../lib/upload";
import { pickFiles, useDrop } from "../library/files";
import { Over } from "../library/Over";
import type { VideoPart } from "../video/part";
import { soon } from "../video/soon";
import { Deck, useDeck } from "./deck";
import { Notes } from "./Notes";
import { Player, shapeOf, WriteBar, type Screen } from "./Player";
import css from "./review.module.css";
import { draftOf, RoomProvider, setDraft, type NoteRow, type Room, type Tool } from "./room";
import { Stills } from "./Stills";
import { Versions, Yes } from "./Versions";
import { Write } from "./Write";
const Upload = soon(() => import("../library/Upload").then((m) => ({ default: m.Upload })));

const PHONE = matchMedia("(max-width: 860px)");
const usePhone = () => { const [p, setP] = useState(PHONE.matches); useEffect(() => { const f = () => setP(PHONE.matches); PHONE.addEventListener("change", f); return () => PHONE.removeEventListener("change", f); }, []); return p; };

export default function Review({ data }: VideoPart) {
  const { video, versions } = data, { may } = useSpace(), [files, setFiles] = useState<File[] | null>(null), over = useDrop(may.edit && !files ? setFiles : null);
  const pick = () => { void Upload.get().catch(() => {}); void pickFiles().then((f) => { if (f.length) setFiles(f); }); };
  return (
    <>
      {versions.length ? <Screening key={video.id} data={data} onUpload={pick} /> : <Nothing videoId={video.id}><Empty action={may.edit && <><Button go icon={UploadIcon} onClick={pick}>{video.kind === "static" ? "Upload the picture" : "Upload the video"}</Button><p className={css.dropit}>Or drop it anywhere on this page.</p></>}>Nothing has been uploaded yet.</Empty></Nothing>}
      {over && <Over n={versions.length ? versions[0]!.n + 1 : 1} />}
      {files && <Suspense><Upload files={files} video={{ id: video.id, code: video.code, title: video.title }} onClose={() => setFiles(null)} /></Suspense>}
    </>
  );
}

/** No file yet. While the first one is on its way, that. */
function Nothing({ videoId, children }: { videoId: string; children: ReactNode }) {
  const u = useUploads().find((x) => x.videoId === videoId); if (!u) return <div className={css.empty}>{children}</div>;
  if (u.state === "failed") return <div className={css.empty}><Empty action={<Button go icon={u.cut ? UploadIcon : RotateCw} onClick={u.again}>{u.cut ? "Choose the file" : "Try again"}</Button>}>{u.why}</Empty></div>;
  return <div className={css.empty}><p>{`Uploading ${u.name}. You can leave this page.`}</p><Meter at={u.bytes ? u.sent / u.bytes : 0} label="Upload" /></div>;
}

function Screening({ data, onUpload }: { data: VideoPart["data"]; onUpload: () => void }) {
  const { video, versions } = data, space = useSpace(), me = useMe(), phone = usePhone(), still = video.kind === "static", [search, setSearch] = useSearchParams(), [deck] = useState(() => new Deck()), s = useDeck(deck);
  /* ---------------------------------------- which version */
  const newest = versions[0]!, asked = versions.find((v) => v.id === search.get("v")), [shown, setShown] = useState(newest.id), version = asked ?? versions.find((v) => v.id === shown) ?? newest, start = useRef(Number(search.get("t")) || 0), [ratio, setRatio] = useState(shapeOf(version, video.kind)), [page, setPage] = useState(0);
  useEffect(() => () => deck.close(), [deck]);
  useEffect(() => { setRatio(shapeOf(version, video.kind)); setPage(0); }, [version.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [came, setCame] = useState<string | null>(null), open = useCallback((id: string) => { start.current = deck.time; setCame(null); setShown(id); setSearch((q) => { const n = new URLSearchParams(q); if (id === newest.id) n.delete("v"); else n.set("v", id); return n; }, { replace: true }); }, [deck, setSearch, newest.id]);
  // Your own new version opens by itself, unless you are in the middle of a note on this one. Somebody else's waits for you to press it. On a phone the line that says so is below the picture, so a message says it too.
  const seen = useRef(newest.n), here = useRef(true), [, walk] = useLocation(); useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  useEffect(() => {
    const { id, n } = newest, was = seen.current, d = draftOf(video.id); seen.current = n; if (n <= was) return;
    if (newest.by === me.person.id && newest.via === "site" && !d.text.trim() && !d.shapes.length && d.x === null && !room.current?.querySelector(`.${css.small}`)) return open(id); setCame(id);
    if (PHONE.matches) toast(`Version ${n} is here.`, { label: "Watch it", go: () => (here.current ? open(id) : walk(`/video/${video.id}?tab=review&v=${id}`)) });
  }, [newest, me.person.id, open, video.id, walk]);
  // Length, size and pictures are filled in by the first browser that opens the file, if the one that sent it couldn't.
  useEffect(() => { if (still) return; return deck.listen(() => { const v = document.querySelector<HTMLVideoElement>(`.${css.room} video`); if (!v || deck.state.broken || !deck.state.ready || !deck.state.seconds || version.seconds || !v.videoWidth) return; void change(space.id, "version.facts", { id: version.id, seconds: Math.round(deck.state.seconds * 100) / 100, width: v.videoWidth, height: v.videoHeight }, { failed: () => {} }); version.seconds = deck.state.seconds; }); }, [deck, still, space.id, version]);
  useMissing(space.id, [version], { on: space.may.edit && (still || s.ready) });

  /* ---------------------------------------- notes */
  const q = useQ("notes.list", { videoId: video.id }), notes = q.data, [pickedId, setPicked] = useState<string | null>(null), picked = notes?.find((n) => n.id === pickedId) ?? null;
  const pick = useCallback((n: NoteRow | null) => { setPicked(n?.id ?? null); if (!n) return; setTool(null); if (still) { if (n.page !== null) setPage(n.page); return; } deck.pause(); if (n.atS !== null) deck.to(n.atS); }, [deck, still]);
  // Moving on lets go of the note, so its drawing never lies on another picture.
  useEffect(() => { if (!picked || still || picked.atS === null) return; const a = picked.atS - 0.5, b = (picked.toS ?? picked.atS) + 0.5; return deck.onTime((t) => { if (t < a || t > b || deck.state.playing) setPicked(null); }); }, [deck, picked, still]);
  const wantN = search.get("n"), wantT = search.get("t"); useEffect(() => {
    if (wantN && !notes) return; const n = wantN ? notes?.find((x) => x.id === wantN || x.answers.some((a) => a.id === wantN)) : null; if (!wantN && wantT === null) return;
    if (n) { if (n.versionId !== version.id && !search.get("v")) open(n.versionId); start.current = n.atS ?? 0; pick(n); } else if (wantT !== null) { start.current = Number(wantT) || 0; deck.to(start.current); }
    setSearch((o) => { const x = new URLSearchParams(o); x.delete("n"); x.delete("t"); return x; }, { replace: true });
  }, [wantN, wantT, !notes]); // eslint-disable-line react-hooks/exhaustive-deps
  const link = useCallback((o: { t?: number; n?: string }) => { const x = new URLSearchParams({ tab: "review", v: version.id }); if (o.n) x.set("n", o.n); if (o.t !== undefined) x.set("t", String(o.t)); return `${location.origin}${location.pathname}?${x}`; }, [version.id]);

  /* ---------------------------------------- writing */
  const box = useRef<HTMLTextAreaElement>(null), room = useRef<HTMLDivElement>(null), [tool, setTool] = useState<Tool | null>(null), [ink, setInk] = useState<Ink>("red"), [writing, setWriting] = useState(false), [held, setHeld] = useState(0), [full, setFull] = useState<false | "real" | "pretend">(false);
  const begin = useCallback(() => { deck.pause(); if (PHONE.matches) { if (document.fullscreenElement) void document.exitFullscreen(); setFull(false); setHeld(room.current?.offsetHeight ?? 0); flushSync(() => setWriting(true)); } box.current?.focus({ preventScroll: true }); }, [deck]);
  const stop = useCallback(() => { setWriting(false); if (PHONE.matches) { setTool(null); box.current?.blur(); } }, []);
  useEffect(() => { if (!phone) setWriting(false); }, [phone]);

  /* ---------------------------------------- two versions, full screen, keys */
  const [otherId, setOther] = useState<string | null>(null), other = !phone && !still && otherId && otherId !== version.id ? (versions.find((v) => v.id === otherId) ?? null) : null, [side, setSide] = useState(false), [keysOpen, setKeysOpen] = useState(false);
  const compare = !phone && !still && versions.length > 1 ? () => setOther((versions.find((v) => v.n < version.n) ?? versions.find((v) => v.id !== version.id))!.id) : undefined;
  const fullNow = useRef(full); fullNow.current = full; const onFull = useCallback(() => { const el = room.current; if (!el) return; if (document.fullscreenElement) void document.exitFullscreen(); else if (fullNow.current) setFull(false); else if (!el.requestFullscreen) setFull("pretend"); else el.requestFullscreen().catch(() => setFull("pretend")); }, []);
  // Turn the phone on its side and the picture fills it. Turn it back and the notes are there again.
  useEffect(() => { const side = matchMedia("(pointer: coarse) and (orientation: landscape) and (max-height: 500px)"), f = () => { if (document.activeElement?.closest("input, textarea") || document.fullscreenElement) return; setFull(side.matches ? "pretend" : false); }; if (side.matches) f(); side.addEventListener("change", f); return () => side.removeEventListener("change", f); }, []);
  useEffect(() => { const f = () => setFull(document.fullscreenElement && document.fullscreenElement === room.current ? "real" : false); document.addEventListener("fullscreenchange", f); return () => document.removeEventListener("fullscreenchange", f); }, []);
  const act = { deck, begin, stop, tool, setTool, onFull, full, other, setOther, still, page, turn: setPage, pages: version.urls.length, pickedId, setPicked, openKeys: () => setKeysOpen(true), startPart: () => setDraft(video.id, { whole: false }) }, keys = useRef(act); keys.current = act;
  useEffect(() => { let tabbed = false; const f = (e: KeyboardEvent) => { if (e.key === "Tab") tabbed = true; press(e, { ...keys.current, tabbed }); }, m = () => { tabbed = false; }; addEventListener("keydown", f); addEventListener("pointerdown", m, true); return () => { removeEventListener("keydown", f); removeEventListener("pointerdown", m, true); }; }, []);
  useSizes(room, { phone, writing, full: !!full, ratio });
  useIdle(room, !!full && !side && !tool);

  const value = useMemo<Room>(() => ({ video, versions, version, still, deck, notes, picked, pick, open, page, turn: setPage, tool, setTool, ink, setInk, start: begin, stop, writing, phone, link }), [video, versions, version, still, deck, notes, picked, pick, open, page, tool, ink, begin, stop, writing, phone, link]);
  const screen: Screen = { full: !!full, onFull, side, onSide: () => setSide((x) => !x) }, bar = phone && !writing && !full && <div className={css.answer}><WriteBar onStart={begin} /><Yes /></div>, behind = came === newest.id && version.id !== newest.id;
  return (
    <RoomProvider value={value}>
      <div style={writing ? { minHeight: held } : undefined}>
        <div ref={room} data-dark={full ? "" : undefined} className={cx(css.room, ratio > 1 ? css.wideone : css.tallone, writing && css.writing, full && css.full, full === "pretend" && css.pretend, full && !side && css.alone)} style={{ "--ratio": ratio } as CSSProperties}>
          {still ? <Stills screen={screen}>{bar}</Stills> : <Player start={start.current} screen={screen} ratio={ratio} onShape={setRatio} other={other} onOther={setOther} onKeys={() => setKeysOpen(true)}>{bar}</Player>}
          <Versions data={data} news={behind} onUpload={onUpload} onCompare={compare} />
          {behind && <div className={css.news}><Notice action={<Button go small onClick={() => open(newest.id)}>Watch it</Button>}>Version {newest.n} is here.</Notice></div>}
          <Notes />
          <Write box={box} />
        </div>
      </div>
      {keysOpen && <Keys onClose={() => setKeysOpen(false)} />}
    </RoomProvider>
  );
}

/* ------------------------------------------------ keys */
interface Acts { deck: Deck; begin: () => void; stop: () => void; tool: Tool | null; setTool: (t: null) => void; onFull: () => void; full: false | string; other: VersionView | null; setOther: (id: null) => void; still: boolean; page: number; pages: number; turn: (p: number) => void; pickedId: string | null; setPicked: (id: null) => void; openKeys: () => void; startPart: () => void; tabbed: boolean }
function press(e: KeyboardEvent, a: Acts) {
  const el = e.target as HTMLElement, { deck } = a, s = deck.state, t = deck.time; if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open], [popover]:popover-open[role=menu]")) return;
  if (el.closest?.("input, textarea, select, [contenteditable=true]")) return; const button = el.closest?.<HTMLElement>("button, a, [role=radio], [role=tab]"), k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === "Escape") { if (a.tool) a.setTool(null); else if (s.part) deck.part(null); else if (a.pickedId) a.setPicked(null); else if (a.other) a.setOther(null); else if (a.full === "pretend") a.onFull(); else return; e.preventDefault(); return; }
  // A button you reached with Tab is pressed by space. One you clicked a moment ago is not: space plays.
  if (button && (k === "Enter" || (k === " " && a.tabbed))) return; if (button && k === " ") button.blur(); if (k.startsWith("Arrow") && el.closest?.("[role=radiogroup], [role=tablist]")) return;
  const film: Record<string, () => void> = {
    " ": () => deck.toggle(), j: () => deck.backwards(), k: () => deck.pause(), l: () => deck.forwards(), ",": () => deck.step(-1), ".": () => deck.step(1), "<": () => deck.step(-1), ">": () => deck.step(1),
    ArrowLeft: () => deck.jump(e.shiftKey ? -5 : -1), ArrowRight: () => deck.jump(e.shiftKey ? 5 : 1), Home: () => deck.to(0), End: () => deck.to(s.seconds),
    i: () => { a.startPart(); deck.part([t, s.part && s.part[1] > t + 0.1 ? s.part[1] : s.seconds]); }, o: () => { if (t < 0.1) return; a.startPart(); deck.part([s.part && s.part[0] < t - 0.1 ? s.part[0] : 0, t]); }, r: () => deck.loop(),
  }, picture: Record<string, () => void> = { ArrowLeft: () => a.turn(Math.max(0, a.page - 1)), ArrowRight: () => a.turn(Math.min(a.pages - 1, a.page + 1)) };
  const go = { ...(a.still ? picture : film), m: a.begin, f: a.onFull, ...(a.still ? {} : { "?": a.openKeys }) }[k]; if (!go || (e.repeat && !/^(Arrow|[,.<>])/.test(k))) return; e.preventDefault(); go();
}
const KEYS: [string, string][] = [["Space", "Play and stop"], ["J  K  L", "Backwards, stop, forwards. Again: faster"], ["←  →", "One second. With Shift: five"], [",  .", "One picture"], ["M", "Write a note here"], ["I  O", "Start and end of a part"], ["R", "Repeat"], ["F", "Full screen"], ["Esc", "Let go"]];
const Keys = ({ onClose }: { onClose: () => void }) => <Dialog title="Keys" onClose={onClose}><dl className={css.keylist}>{KEYS.map(([k, what]) => <div key={k}><dt>{k.split("  ").map((x) => <kbd key={x}>{x}</kbd>)}</dt><dd>{what}</dd></div>)}</dl></Dialog>;

/* ------------------------------------------------ how big everything may be */
function useSizes(room: React.RefObject<HTMLDivElement | null>, o: { phone: boolean; writing: boolean; full: boolean; ratio: number }) {
  useLayoutEffect(() => {
    const el = room.current; if (!el) return; const set = (k: string, v: number) => { const t = `${Math.round(v)}px`; if (el.style.getPropertyValue(k) !== t) el.style.setProperty(k, t); }, foot = () => document.querySelector<HTMLElement>("nav[class*=foot]")?.offsetHeight ?? 0;
    if (o.full) return; const head = o.phone ? document.querySelector<HTMLElement>("header[class*=topbar]") : null, view = window.visualViewport;
    if (o.writing) { const f = () => { set("--vh", view?.height ?? innerHeight); set("--vt", view?.offsetTop ?? 0); el.classList.toggle(css.tight!, (view?.height ?? innerHeight) < 600); }; f(); view?.addEventListener("resize", f); view?.addEventListener("scroll", f); return () => { view?.removeEventListener("resize", f); view?.removeEventListener("scroll", f); el.classList.remove(css.tight!); }; }
    const top = () => el.getBoundingClientRect().top + scrollY; let high = 0, least = 0, bar = 0;
    const fit = () => {
      if (!o.phone) { set("--room", Math.max(440, innerHeight - top() - 18)); return; }
      const face = el.querySelector<HTMLElement>(`.${css.face}`), stage = el.querySelector<HTMLElement>(`.${css.stage}`); if (!face || !stage) return; bar = head?.offsetHeight ?? 0; set("--bar", bar); const rest = face.offsetHeight - stage.offsetHeight;
      // Everything fits under the head of the page when there is room for it. On a small phone the picture still gets a fair size.
      high = Math.min(innerWidth / o.ratio, Math.max(innerHeight * 0.4, innerHeight - top() - foot() - rest - 8)); least = Math.min(high, Math.max(150, innerHeight * 0.27)); set("--high", high); set("--least", least); set("--rest", rest); move();
    };
    const move = () => { if (o.phone) set("--gone", Math.max(0, Math.min(high - least, bar - el.getBoundingClientRect().top))); };
    fit(); const r = new ResizeObserver(fit); if (el.parentElement?.parentElement) r.observe(el.parentElement.parentElement); addEventListener("resize", fit); if (o.phone) addEventListener("scroll", move, { passive: true });
    return () => { r.disconnect(); removeEventListener("resize", fit); removeEventListener("scroll", move); };
  }, [room, o.phone, o.writing, o.full, o.ratio]);
}
/** In full screen the buttons go away while it plays and nobody moves. */
function useIdle(room: React.RefObject<HTMLDivElement | null>, on: boolean) {
  useEffect(() => { const el = room.current; if (!on || !el) return; let t = 0; const wake = () => { el.classList.remove(css.idle!); clearTimeout(t); t = window.setTimeout(() => el.classList.add(css.idle!), 2500); }; wake(); el.addEventListener("pointermove", wake); el.addEventListener("pointerdown", wake); addEventListener("keydown", wake); return () => { clearTimeout(t); el.classList.remove(css.idle!); el.removeEventListener("pointermove", wake); el.removeEventListener("pointerdown", wake); removeEventListener("keydown", wake); }; }, [room, on]);
}
