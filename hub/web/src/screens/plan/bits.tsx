/** Small pieces every view of the plan shares: changing a video, picking its day, the sign of its state, and the window with all its details. */
import { Archive, ArchiveRestore, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointer, type ReactNode } from "react";
import { useLocation } from "wouter";
import { KIND_NAMES, type Kind, type Stage } from "../../../../shared/lists";
import { addDays, monthStart, weekStart } from "../../../../shared/time";
import type { VideoCard } from "../../../../shared/types";
import { Button, ChoicePick, ClockInput, cx, Dialog, Field, IconButton, Input, KindMark, KindPick, PersonPick, StageMark, StagePick, STAGE_COLOUR, sure, toast, Who } from "../../kit";
import { cache, read, useAct, useQ, type Act, type See } from "../../lib/hub";
import { useSpace, useWhen } from "../../lib/me";
import { cutText, many } from "../../lib/words";
import { low, toAccounts } from "../post/say";
import { rowOf, signOf, type Row } from "./order";
import css from "./plan.module.css";

const PHONE = "(max-width: 860px)";
/** True on a phone: the same width the rest of the site changes at. */
export const useNarrow = () => useSyncExternalStore((f) => { const m = matchMedia(PHONE); m.addEventListener("change", f); return () => m.removeEventListener("change", f); }, () => matchMedia(PHONE).matches);

/* ------------------------------------------------ changing videos */
export type Change = Partial<Pick<VideoCard, "title" | "kind" | "stage" | "who" | "hook" | "series" | "audience" | "planDate" | "planTime">>;
type Named = Pick<VideoCard, "id" | "code" | "title">;
export interface Edits {
  /** Changes one video. It shows at once, and goes back if the hub says no. */
  set: (v: VideoCard, p: Change) => void;
  /** Changes many the same way, with Undo. */
  all: (vs: readonly VideoCard[], p: Omit<Change, "title" | "kind">) => void;
  /** Puts videos away, or brings them back, with Undo. A single one whose post is on its way is a question first. True when something changed. */
  away: (vs: readonly Named[], on: boolean) => Promise<boolean>;
}
const put = (ids: ReadonlySet<string>, p: Change) => (see: See) => {
  const now = <V extends VideoCard>(v: V): V => (ids.has(v.id) ? { ...v, ...p, ...(p.stage && p.stage !== v.stage ? { stageAt: Date.now() } : {}) } : v);
  see("videos.list", (l) => l.map(now)); see("video.get", (d) => (ids.has(d.video.id) ? { ...d, video: now(d.video) } : d));
};
/** The hub takes 200 at a time. */
const by200 = <T,>(l: readonly T[]) => Array.from({ length: Math.ceil(l.length / 200) }, (_, i) => l.slice(i * 200, i * 200 + 200));
/** Numbers run per format, so there can be three videos called 001: messages say the title too. */
export const nameOf = (v: Named) => `${v.code} ${cutText(v.title, 30)}`;
const names = (l: readonly Named[]) => l.slice(0, 2).map(nameOf).join(" and ") + (l.length > 2 ? ` and ${l.length - 2} more` : "");

/** One of these per page, so every button on it stays the same between redraws. `on` hears about each single change first. */
export function useEdits(on?: (v: VideoCard, p: Change) => void): Edits {
  const [, go] = useLocation(), heard = useRef(on); heard.current = on;
  const { run: one } = useAct("video.update", { first: (see, { id, ...p }) => put(new Set([id]), p as Change)(see) });
  const { run: lot } = useAct("video.many", { first: (see, { ids, set }) => put(new Set(ids), set as Change)(see) });
  const { run: shelf } = useAct("video.archiveMany", { first: (see, { ids, on: gone }) => { const s = new Set(ids); see("videos.list", (l, q) => (!!q.archived === (gone ?? true) ? l : l.filter((v) => !s.has(v.id)))); } });
  const { run: cancel } = useAct("post.cancel"), { id: space } = useSpace(), clock = useWhen(), at = useRef(clock.at); at.current = clock.at;
  const goto = useRef(go); goto.current = go;
  return useMemo(() => {
    const shelve = async (ids: readonly string[], gone: boolean) => { const all = { changed: [] as string[], kept: [] as Named[] }; for (const part of by200(ids)) { const r = await shelf({ ids: part, on: gone }); if (!r) return all.changed.length ? all : null; all.changed.push(...r.changed); all.kept.push(...r.kept); } return all; };
    const change = async (ids: readonly string[], set: Omit<Change, "title" | "kind">) => { const all = { changed: 0, kept: [] as Named[] }; for (const part of by200(ids)) { const r = await lot({ ids: part, set }); if (!r) return all.changed ? all : null; all.changed += r.changed; all.kept.push(...r.kept); } return all; };
    /** Its post is on the way. Without the video that post can't go out, so somebody says so first. */
    const letGo = async (v: Named) => {
      const d = await read(space, "video.get", { id: v.id }).catch(() => null), going = d?.posts.filter((p) => p.state === "approved" || p.state === "sending").sort((a, b) => (a.at ?? 0) - (b.at ?? 0)) ?? [], p = going[0]; if (!d || !p) return !!d;
      const to = p.targets.filter((t) => t.state !== "cancelled").map((t) => t.account);
      if (!(await sure({ title: "Its post is on the way", text: `${nameOf(v)} goes out ${p.at && p.at > Date.now() ? low(at.current(p.at)) : "now"} to ${toAccounts(to)}. If you put the video away, ${going.length > 1 ? `its ${going.length} posts are` : "that post is"} cancelled.`, yes: "Cancel it and put away", no: "Keep it", danger: true }))) return false;
      for (const x of going) if (!(await cancel({ id: x.id }))) return false; return true;
    };
    const away: Edits["away"] = (vs, gone) => shelve(vs.map((v) => v.id), gone).then(async (r) => {
      if (!r) return false; const one = gone && vs.length === 1 && !r.changed.length ? r.kept[0] : undefined;
      if (one) { if (!(await letGo(one)) || !(await shelve([one.id], true))?.changed.length) return false; toast(`${nameOf(one)} is put away. Its post is cancelled.`, { label: "Bring it back", go: () => void shelve([one.id], false) }); return true; }
      const n = r.changed.length, stay = r.kept.length ? ` ${names(r.kept)} stayed: ${r.kept.length > 1 ? "their posts are" : "its post is"} on the way.` : "";
      if (!n) { toast.bad(stay.trim() || "Nothing changed."); return false; }
      const only = vs.find((v) => v.id === r.changed[0]), did = n === 1 ? `${only ? nameOf(only) : "It"} is ${gone ? "put away" : "back in the plan"}.` : `${n} are ${gone ? "put away" : "back in the plan"}.`;
      toast(did + stay, { label: "Undo", go: () => void shelve(r.changed, !gone) }); return true;
    });
    return {
      set: (v, p) => {
        heard.current?.(v, p); void one({ id: v.id, ...p }).then((r) => {
          // The same number was taken in the new format, so the video has another one now. Nobody asked for that, so it is said.
          if (r && p.kind && r.code !== v.code) toast(`It is ${KIND_NAMES[r.kind]} ${r.code} now. There already is a ${KIND_NAMES[r.kind]} ${v.code}.`, { label: "Undo", go: () => void one({ id: v.id, kind: v.kind, num: v.num }) });
          if (r && p.stage === "scheduled" && r.postState !== "approved" && r.postState !== "sending") toast(`${nameOf(r)} says Scheduled, but no post is booked.`, { label: "Book it", go: () => goto.current(`/video/${r.id}?tab=post`) });
        });
      },
      all: (vs, p) => {
        const keys = Object.keys(p) as (keyof typeof p)[], was = new Map<string, { ids: string[]; set: Omit<Change, "title" | "kind"> }>();
        for (const v of vs) { const set = Object.fromEntries(keys.map((k) => [k, v[k]])), k = JSON.stringify(set), at = was.get(k); if (at) at.ids.push(v.id); else was.set(k, { ids: [v.id], set }); }
        void change(vs.map((v) => v.id), p).then((r) => {
          if (!r) return; const kept = r.kept.length ? ` ${names(r.kept)} kept ${r.kept.length > 1 ? "their days: posts are" : "its day: a post is"} booked.` : "";
          if (!r.changed) { toast.bad(kept.trim() || "Nothing changed."); return; }
          toast(`${many(r.changed, "video")} changed.${kept}`, { label: "Undo", go: () => { for (const x of was.values()) void change(x.ids, x.set); } });
        });
      },
      away,
    };
  }, [one, lot, shelf, cancel, space]);
}

/** Makes a video. It is in the list the moment the hub has given it a number. */
export function useNew(failed?: (why: string) => void): Act<"video.create"> {
  const { id } = useSpace(); return useAct("video.create", { failed, done: (v) => cache.setQueryData<VideoCard[]>([id, "videos.list", {}], (l) => (l && !l.some((x) => x.id === v.id) ? [v, ...l] : l)) });
}

/** A long press with a finger. The tap that would follow it is swallowed. */
export function usePress(go: (() => void) | null) {
  const s = useRef<{ t: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null), touch = useRef(false), run = useRef(go); run.current = go;
  return useMemo(() => {
    const stop = () => { if (s.current) clearTimeout(s.current.t); s.current = null; };
    return {
      onPointerDown: (e: ReactPointer) => {
        touch.current = e.pointerType === "touch"; stop(); if (!run.current || !touch.current || (e.target as Element).closest("button")) return;
        s.current = { x: e.clientX, y: e.clientY, t: setTimeout(() => { s.current = null; document.addEventListener("touchend", (x) => { if (x.cancelable) x.preventDefault(); }, { once: true, passive: false, capture: true }); navigator.vibrate?.(8); run.current?.(); }, 500) };
      },
      onPointerMove: (e: ReactPointer) => { if (s.current && Math.hypot(e.clientX - s.current.x, e.clientY - s.current.y) > 10) stop(); },
      onPointerUp: stop, onPointerCancel: stop, onContextMenu: (e: { preventDefault: () => void }) => { if (touch.current && run.current) e.preventDefault(); },
    };
  }, []);
}

/* ------------------------------------------------ a small window beside the button that opens it */
export interface PopButton { ref: (el: HTMLElement | null) => void; onPointerDown: () => void; onClick: () => void; "aria-haspopup": "dialog"; "aria-expanded": boolean }
export function Pop({ button, label, children, onOpen }: { button: (p: PopButton) => ReactNode; label: string; children: (close: () => void) => ReactNode; onOpen?: (on: boolean) => void }) {
  const [open, setOpen] = useState(false), at = useRef<HTMLElement | null>(null), box = useRef<HTMLDivElement>(null), was = useRef(false), told = useRef(onOpen); told.current = onOpen;
  const close = useCallback(() => setOpen(false), []);
  useLayoutEffect(() => {
    const b = box.current, a = at.current; if (!open || !b || !a) return; b.showPopover(); told.current?.(true);
    const place = () => { const r = a.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, below = r.bottom + 6 + h < innerHeight - 8 || r.top < h + 14; b.style.left = `${Math.max(8, Math.min(document.body.getBoundingClientRect().right - w - 8, r.left))}px`; b.style.top = `${below ? Math.max(8, Math.min(r.bottom + 6, innerHeight - h - 8)) : r.top - h - 6}px`; };
    place(); b.querySelector<HTMLElement>("[data-first]")?.focus({ preventScroll: true });
    addEventListener("resize", place); document.addEventListener("scroll", place, { capture: true, passive: true });
    return () => { removeEventListener("resize", place); document.removeEventListener("scroll", place, { capture: true }); if (b.contains(document.activeElement) || document.activeElement === document.body) a.focus({ preventScroll: true }); told.current?.(false); };
  }, [open]);
  return (
    <>
      {button({ ref: (el) => { at.current = el; }, onPointerDown: () => { was.current = open; }, onClick: () => { setOpen(!was.current && !open); was.current = false; }, "aria-haspopup": "dialog", "aria-expanded": open })}
      {open && <div ref={box} popover="auto" role="dialog" aria-label={label} className={css.pop} onToggle={(e) => { if (e.newState === "closed") setOpen(false); }}>{children(close)}</div>}
    </>
  );
}

/* ------------------------------------------------ a day and a time */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], LETTERS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const nextMonth = (first: string, n: number) => { const [y, m] = first.split("-").map(Number) as [number, number], i = y * 12 + m - 1 + n; return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}-01`; };
/** A month to pick a day from. A dot marks the days that already have something on them. */
export function Month({ value, onPick }: { value: string | null; onPick: (d: string) => void }) {
  const when = useWhen(), list = useQ("videos.list", {}).data, [month, setMonth] = useState(() => monthStart(value ?? when.today)), [on, setOn] = useState(value ?? when.today), box = useRef<HTMLDivElement>(null), move = useRef(false);
  const busy = useMemo(() => { const m = new Map<string, number>(); for (const v of list ?? []) { const d = rowOf(v, when.tz, when.today).day; if (d) m.set(d, (m.get(d) ?? 0) + 1); } return m; }, [list, when]);
  const first = weekStart(month), days = Array.from({ length: weekStart(addDays(nextMonth(month, 1), -1)) >= addDays(first, 35) ? 42 : 35 }, (_, i) => addDays(first, i)), focus = days.includes(on) ? on : month;
  useEffect(() => { if (move.current) { move.current = false; box.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus({ preventScroll: true }); } });
  const keys = (e: KeyboardEvent) => {
    const n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key], m = { PageUp: -1, PageDown: 1 }[e.key]; if (!n && !m) return; e.preventDefault();
    const to = n ? addDays(focus, n) : nextMonth(month, m!); move.current = true; setOn(to); setMonth(monthStart(to));
  };
  return (
    <div>
      <div className={css.mhead}><IconButton small icon={ChevronLeft} label="The month before" onClick={() => setMonth(nextMonth(month, -1))} /><b aria-live="polite">{MONTHS[Number(month.slice(5, 7)) - 1]} {month.slice(0, 4)}</b><IconButton small icon={ChevronRight} label="The month after" onClick={() => setMonth(nextMonth(month, 1))} /></div>
      <div className={css.days} ref={box} onKeyDown={keys} role="group" aria-label="Days">
        {LETTERS.map((l) => <span key={l} aria-hidden>{l}</span>)}
        {days.map((d) => { const n = busy.get(d) ?? 0; return <button type="button" key={d} data-first={d === focus || undefined} tabIndex={d === focus ? 0 : -1} aria-pressed={d === value} aria-current={d === when.today ? "date" : undefined} aria-label={`${when.date(d)}${n ? `, ${n} planned` : ""}`} title={n ? `${n} planned` : undefined} className={cx(d.slice(0, 7) !== month.slice(0, 7) && css.other, n > 0 && css.busy)} onClick={() => { setOn(d); onPick(d); }}>{Number(d.slice(8))}</button>; })}
      </div>
    </div>
  );
}
export interface Moment { day: string | null; time: string | null }
/** The inside of the day window. With `yes` nothing changes until that button is pressed: used when a booked post moves too. */
function WhenBox({ value, onValue, yes, note, close, clear = "No date" }: { value: Moment; onValue: (m: Moment) => void; yes?: string; note?: ReactNode; close: () => void; clear?: string | false }) {
  const [day, setDay] = useState(value.day), [time, setTime] = useState(value.time), now = useRef({ day, time }), sent = useRef(value), out = useRef(onValue); out.current = onValue;
  now.current = { day, time };
  const send = () => { const m = now.current; if (m.day === sent.current.day && m.time === sent.current.time) return; sent.current = m; out.current(m); };
  // A time is saved when you leave the box, not at every key: half a time is not a time.
  useEffect(() => () => { if (!yes) send(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (d: string) => { setDay(d); now.current = { ...now.current, day: d }; if (!yes) send(); };
  return (
    <>
      {note && <p className={css.popnote}>{note}</p>}
      <Month value={day} onPick={pick} />
      <div className={css.clock}>
        <label><span>Time</span><ClockInput value={time} onValue={setTime} onBlur={() => { if (!yes && now.current.day) send(); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (!yes) close(); } }} disabled={!day} /></label>
        {yes ? <Button go small onClick={() => { send(); close(); }} disabled={!day || !time || (day === value.day && time === value.time)}>{yes}</Button>
          : <><span />{clear && (value.day || day) && <Button text small onClick={() => { now.current = { day: null, time: null }; send(); close(); }}>{clear}</Button>}<Button small onClick={close}>Done</Button></>}
      </div>
    </>
  );
}
/** A day (and time) as a field: shows "Mon 28 Dec, 18:00" and opens a month. */
export function WhenField({ value, onValue, empty = "No date yet", label = "Date", id }: { value: Moment; onValue: (m: Moment) => void; empty?: string; label?: string; id?: string }) {
  const when = useWhen();
  return <Pop label={label} button={(p) => <button type="button" id={id} className={cx(css.wfield, !value.day && css.unset)} aria-label={`${label}: ${value.day ? when.date(value.day) : empty}${value.time ? `, ${value.time}` : ""}`} {...p}><CalendarDays aria-hidden /><span>{value.day ? `${when.date(value.day)}${value.time ? `, ${value.time}` : ""}` : empty}</span></button>}>{(close) => <WhenBox value={value} onValue={onValue} close={close} />}</Pop>;
}
/** The day of one video, ready to change. A day that belongs to a booked post moves that post, after one more tap. */
export function WhenOf({ r, edits, onOpen, field }: { r: Row; edits: Edits; onOpen?: (on: boolean) => void; /** Drawn as a field, not as a cell of the table. */ field?: boolean }) {
  const { may } = useSpace(), when = useWhen(), { v } = r, move = useAct("post.move", { says: (_, a) => (a.day && a.time ? `Moved to ${when.at(when.moment(a.day, a.time))}.` : null) });
  const words = <DayWords r={r} line={field && !!r.day} />;
  if (!may.edit || r.from === "out" || v.postState === "sending" || (r.from === "post" && v.postState !== "draft" && v.postState !== "approved")) return <span className={field ? cx(css.fixed, may.edit && css.level) : css.when}>{words}</span>;
  const says = `Date of ${v.code}: ${r.day ? when.date(r.day) : "none"}${r.time ? `, ${r.time}` : ""}. Change it`;
  return (
    <Pop label={`Date of ${v.code}`} onOpen={onOpen} button={(p) => <button type="button" className={cx(field ? css.wfield : css.when, !field && css.can)} aria-label={says} {...p}>{words}</button>}>
      {(close) => (r.from === "post"
        ? <WhenBox value={{ day: r.day, time: r.time }} close={close} yes={v.postState === "draft" ? "Move the post" : "Move the booked post"} note={v.postState === "draft" ? "A post is waiting for a yes. Its time moves too." : may.approve ? "This is booked. The post moves with it, and your yes still counts." : "This is booked. If it moves, it needs a new yes."} onValue={({ day, time }) => { if (day && time && v.postId) void move.run({ id: v.postId, day, time }); }} />
        : <WhenBox value={{ day: v.planDate, time: v.planTime }} close={close} onValue={({ day, time }) => edits.set(v, { planDate: day, planTime: day ? time : null })} />)}
    </Pop>
  );
}
/** "Mon 28 Dec" with the time under it. */
export function DayWords({ r, line }: { r: Row; /** On one line, for cards. */ line?: boolean }) {
  const when = useWhen(); if (!r.day) return line ? null : <span className="dim">No date</span>;
  return <span className={cx(css.dw, line && css.dline, r.late && css.late)}><span>{when.day(r.day)}</span>{(r.time || r.late) && <small>{r.late ? "Late" : ""}{r.late && r.time ? ", " : ""}{r.time}</small>}</span>;
}

/* ------------------------------------------------ what state it is in */
export const Dot = ({ stage }: { stage: Stage }) => <i className={css.dot} style={{ "--c": STAGE_COLOUR[stage] } as CSSProperties} aria-hidden />;
/** "075  v3 to review  2 notes". On a phone the stage stands here too, and the notes go to the last line. In the wide table there is room for what it is about: the series and the hook. */
export function CodeLine({ v, stage, about }: { v: VideoCard; stage?: boolean; about?: boolean }) {
  const s = signOf(v);
  return <span className={css.code}><b>{v.code}</b>{stage && <StageMark stage={v.stage} />}{about && v.series && <span>{v.series}</span>}{about && v.hook && <span>{v.hook}</span>}{s && <span className={s.tone && css[s.tone]}>{s.text}</span>}{!stage && v.openNotes > 0 && v.stage !== "posted" && <span>{many(v.openNotes, "note")}</span>}</span>;
}

/* ------------------------------------------------ everything about one video, to change in one place */
/** Every fact of a video, each in a field of its own. Somebody who may only look reads the words, and nothing about what isn't set. */
export function Fields({ v, edits, row }: { v: VideoCard; edits: Edits; /** Beside each other, with the date last. */ row?: boolean }) {
  const when = useWhen(), { may } = useSpace(), one = (label: string, field: ReactNode, words: ReactNode, fixed = !may.edit) => (!fixed ? <Field key={label} label={label}>{field}</Field> : words ? <div key={label}><span className={css.lab}>{label}</span><span className={cx(css.fixed, may.edit && css.level)}>{words}</span></div> : null);
  const date = <div key="Date"><span className={css.lab}>Date</span><WhenOf r={rowOf(v, when.tz, when.today)} edits={edits} field /></div>;
  return (
    <>
      {one("Stage", <StagePick value={v.stage} onValue={(x) => x && edits.set(v, { stage: x })} />, <StageMark stage={v.stage} />)}
      {one("Responsible", <PersonPick value={v.who} onValue={(who) => edits.set(v, { who })} />, <Who id={v.who} />)}
      {!row && date}
      {/* Once it is out, its format is what it is. */}
      {one("Format", <KindPick value={v.kind} onValue={(x: Kind | null) => x && edits.set(v, { kind: x })} />, <KindMark kind={v.kind} />, !may.edit || v.out > 0)}
      {one("Hook", <ChoicePick list="hook" value={v.hook} onValue={(hook) => edits.set(v, { hook })} />, v.hook)}
      {one("Series", <ChoicePick list="series" value={v.series} onValue={(series) => edits.set(v, { series })} />, v.series)}
      {one("Audience", <ChoicePick list="audience" value={v.audience} onValue={(audience) => edits.set(v, { audience })} />, v.audience)}
      {row && date}
    </>
  );
}
export function Details({ v, edits, onClose }: { v: VideoCard; edits: Edits; onClose: () => void }) {
  const [, go] = useLocation(), [title, setTitle] = useState(v.title), name = useRef(title); name.current = title;
  const keep = () => { const t = name.current.trim(); if (!t) setTitle(v.title); else if (t !== v.title) edits.set(v, { title: t }); };
  const done = () => { keep(); onClose(); };
  return (
    <Dialog title={v.code} onClose={done} onSubmit={done} foot={<><Button icon={v.archivedAt ? ArchiveRestore : Archive} onClick={() => { done(); void edits.away([v], !v.archivedAt); }}>{v.archivedAt ? "Bring back" : "Put away"}</Button><Button onClick={() => { done(); go(`/video/${v.id}`); }}>Open</Button><Button go submit>Done</Button></>}>
      <Field label="Title"><Input value={title} onValue={setTitle} onBlur={keep} maxLength={200} /></Field>
      <div className={css.two}><Fields v={v} edits={edits} /></div>
    </Dialog>
  );
}
