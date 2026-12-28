/** Small pieces the Accounts and Settings pages share: fields that save themselves, a quiet "Saved", pick one, and lists you can drag. */
import { Check, GripVertical } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Breaks, Button, CopyButton, cx, Field, Input, Notice, TextBox, toast } from "../../kit";
import css from "./bits.module.css";

/* ------------------------------------------------ "Saved" */
type Keep = <T>(p: Promise<T>, ok?: (v: T) => boolean) => Promise<T>;
const KeepC = createContext<Keep>((p) => p);
/** Wrap a change in this and the part it sits in says "Saved" by itself. Answers of null mean it failed (useAct and changeBook do that). */
export const useKeep = () => useContext(KeepC);
export function useSaved() {
  const [state, set] = useState<"" | "busy" | "saved">(""), n = useRef(0), t = useRef(0);
  const keep = useCallback<Keep>(async (p, ok = (v) => v !== null) => { n.current++; clearTimeout(t.current); set("busy"); let good = false; try { const v = await p; good = ok(v); return v; } finally { n.current--; if (!n.current) { set(good ? "saved" : ""); t.current = window.setTimeout(() => set(""), 2600); } } }, []);
  useEffect(() => () => clearTimeout(t.current), []);
  return { keep, mark: <span className={css.saved} role="status">{state === "saved" && <><Check aria-hidden />Saved</>}</span> };
}
/** Everything inside says "Saved" through this one mark. */
export const Keeping = ({ keep, children }: { keep: Keep; children: ReactNode }) => <KeepC value={keep}>{children}</KeepC>;

/** One part of a page: a heading, what it holds, and its own "Saved". */
export function Part({ title, sub, action, children, small }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; children?: ReactNode; /** A part inside a part. */ small?: boolean }) {
  const { keep, mark } = useSaved(), H = small ? "h3" : "h2";
  return <section className={cx(css.part, small && css.inner)}><header data-act={action ? "" : undefined}><div><H>{title}{mark}</H>{sub && <p>{sub}</p>}</div>{action}</header><Keeping keep={keep}>{children}</Keeping></section>;
}

/** A Notice whose button goes under the words when there is no room beside them. */
export const News = ({ tone, action, children }: { tone?: "good" | "warn" | "bad"; action?: ReactNode; children: ReactNode }) => <Notice tone={tone}><div className={css.news}><div>{children}</div>{action}</div></Notice>;

/** Words to paste somewhere else: all of them in view, with a Copy button. */
export const CopyLine = ({ label, text, says, go }: { label?: ReactNode; text: string; says: string; go?: boolean }) => <div className={css.copy}>{label && <p>{label}</p>}<div><code><Breaks text={text} /></code><CopyButton go={go} text={text} says={says} /></div></div>;

/* ------------------------------------------------ a field that saves itself */
interface Auto { label: ReactNode; help?: ReactNode; value: string; /** Saves it. Gives back why it didn't work, or null. */ onSave: (v: string) => Promise<string | null>; /** Wrong before it is even sent? Say why. */ check?: (v: string) => string | null; /** A box for longer words. */ area?: boolean; maxLength?: number; placeholder?: string; inputMode?: ComponentProps<"input">["inputMode"]; disabled?: boolean; className?: string; autoFocus?: boolean }
/** Words typed without a connection whose page was closed since. They are saved when it is back, and leaving the site before that asks first. */
const owed = new Set<() => void>();
addEventListener("online", () => { for (const go of [...owed]) go(); }); addEventListener("beforeunload", (e) => { if (owed.size) e.preventDefault(); });
function later(words: string, save: Auto["onSave"]) {
  const go = () => { owed.delete(go); void save(words).then((why) => { if (!why) toast("Saved what you typed without a connection"); else if (navigator.onLine) toast.bad(why); else later(words, save); }); };
  if (!owed.size) toast("You're offline. What you typed is saved when you're back."); owed.add(go);
}
/** Saves a moment after you stop typing, on Enter, and when you leave it. What you typed is never thrown away when saving fails. */
export function AutoText({ label, help, value, onSave, check, area, className, ...p }: Auto) {
  const [draft, setDraft] = useState<string | null>(null), [why, setWhy] = useState<string | null>(null), t = useRef(0), here = useRef(false), closed = useRef(false), keep = useKeep(), now = useRef({ draft, value, onSave, check, why }); now.current = { draft, value, onSave, check, why };
  /** What was saved last, and what the page showed then: once the page shows something newer, that is what counts. */
  const sent = useRef<{ words: string; from: string; at: number } | null>(null), drop = useCallback(() => { sent.current = null; now.current.draft = null; setDraft(null); }, []);
  const settle = useCallback(() => { const s = sent.current; if (!s || here.current) return; if (now.current.value !== s.from || Date.now() - s.at > 2400) drop(); else setTimeout(settle, 2500); }, [drop]);
  const save = useCallback(async () => {
    clearTimeout(t.current); t.current = 0; const { draft: d, value: v, onSave: go, check: look } = now.current; if (d === null) return; const words = d.trim();
    if (sent.current?.words === words) { settle(); return; } if (words === v.trim()) { setWhy(null); if (!here.current) drop(); return; }
    const bad = look?.(words) ?? null; if (bad) { setWhy(bad); return; } sent.current = { words, from: v, at: Date.now() }; const w = await keep(go(words), (x) => x === null); if (w) sent.current = null; if (w && closed.current) { if (navigator.onLine) toast.bad(w); else later(words, go); return; } setWhy(w); if (!w) settle();
  }, [keep, drop, settle]);
  // A newer value from someone else shows, unless you are in the middle of typing or your own words could not be saved yet.
  useEffect(() => { if (!here.current && !t.current && !now.current.why) drop(); }, [value, drop]);
  useEffect(() => {
    const back = () => void save(); closed.current = false; addEventListener("online", back);
    return () => { const { draft: d, why: w, onSave: go } = now.current; closed.current = true; removeEventListener("online", back); if (t.current) void save(); else if (d !== null && w && !sent.current && !navigator.onLine) later(d.trim(), go); };
  }, [save]);
  const type = (v: string) => { now.current.draft = v; setDraft(v); setWhy(null); if (sent.current?.words !== v.trim()) sent.current = null; clearTimeout(t.current); t.current = window.setTimeout(() => void save(), 800); };
  const all = { value: draft ?? value, onValue: type, onFocus: () => { here.current = true; }, onBlur: () => { here.current = false; void save(); }, bad: !!why, ...p };
  return <Field label={label} help={help} error={why} className={className}>{area ? <TextBox {...all} rows={2} /> : <Input {...all} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } }} />}</Field>;
}
/** "Harry", "Harry and Leo", "Harry, Leo and Mikey". */
export const and = (xs: readonly string[], word = "and") => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} ${word} ${xs.at(-1)}`);
/** Runs a change and gives back why it failed: onSave={(v) => reason((failed) => change(…, { failed }))}. */
export async function reason(go: (failed: (why: string) => void) => Promise<unknown>): Promise<string | null> { let why: string | null = null; await go((w) => { why = w; }); return why; }

/* ------------------------------------------------ pick one */
export interface One<V extends string> { value: V; name: ReactNode; /** Faint words beside the name. */ beside?: ReactNode; /** Shown under the one that is picked. */ says?: ReactNode; mark?: ReactNode; off?: boolean }
/** A short list where one is picked, with a line that says what the picked one means. */
export function PickOne<V extends string>({ label, value, onValue, options, hideLabel }: { label: string; value: V; onValue: (v: V) => void; options: readonly One<V>[]; hideLabel?: boolean }) {
  const id = useId();
  return <fieldset className={css.one}><legend className={hideLabel ? "sr" : undefined}>{label}</legend>{options.map((o) => <label key={o.value} aria-disabled={o.off || undefined}><input type="radio" name={id} checked={o.value === value} disabled={o.off} onChange={() => onValue(o.value)} />{o.mark}<span><b>{o.name}</b>{o.beside && <i>{o.beside}</i>}{o.says && (o.value === value || o.off) && <small>{o.says}</small>}</span></label>)}</fieldset>;
}

/* ------------------------------------------------ a number with less and more */
export function Step({ label, value, onValue, max = 70, none = "None" }: { label: string; value: number; onValue: (n: number) => void; max?: number; none?: string }) {
  return <div className={css.step} role="group" aria-label={label}><span>{label}</span><button type="button" aria-label={`Fewer: ${label}`} disabled={value <= 0} onClick={() => onValue(value - 1)}>−</button><output className="nums" aria-live="polite">{value || <i>{none}</i>}</output><button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onValue(value + 1)}>+</button></div>;
}

/* ------------------------------------------------ a list in your own order */
const scroller = (el: HTMLElement): HTMLElement => { for (let p = el.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) return p; return document.documentElement; };
/** Drag by the handle, or put the focus on the handle and use the arrow keys. `onOrder` gets the new order once you let go. */
export function SortList<T>({ items, id, name, onOrder, children, className }: { items: readonly T[]; id: (t: T) => string; name: (t: T) => string; onOrder: (ids: string[]) => void; children: (t: T, handle: ReactNode) => ReactNode; className?: string }) {
  const box = useRef<HTMLUListElement>(null), [mine, setMine] = useState<string[] | null>(null), [says, setSays] = useState(""), refocus = useRef<string | null>(null), given = items.map(id).join("\n");
  useEffect(() => setMine(null), [given]);
  const ids = mine ?? items.map(id), by = new Map(items.map((t) => [id(t), t])), order = ids.filter((k) => by.has(k)).concat(items.map(id).filter((k) => !ids.includes(k)));
  const put = (next: string[], moved: string) => { setMine(next); setSays(`${name(by.get(moved)!)}, ${next.indexOf(moved) + 1} of ${next.length}`); onOrder(next); };
  useLayoutEffect(() => { if (refocus.current === null) return; box.current?.querySelector<HTMLElement>(`[data-grip="${CSS.escape(refocus.current)}"]`)?.focus(); refocus.current = null; });
  const grab = (e: React.PointerEvent<HTMLButtonElement>, key: string) => {
    if (e.button) return; e.preventDefault(); e.currentTarget.focus({ preventScroll: true }); const ul = box.current!, kids = [...ul.children] as HTMLElement[], from = order.indexOf(key), me = kids[from]!, hold = scroller(ul), top0 = hold.scrollTop, rects = kids.map((k) => { const r = k.getBoundingClientRect(); return { top: r.top, h: r.height }; }), mineH = rects[from]!.h, y0 = e.clientY, pid = e.pointerId; let y = y0, to = from, frame = 0;
    ul.dataset.moving = ""; me.dataset.held = "";
    const draw = () => {
      const by = hold.scrollTop - top0, dy = y - y0 + by, mid = rects[from]!.top + mineH / 2 + dy; to = kids.reduce((n, _k, i) => (i !== from && mid > rects[i]!.top + rects[i]!.h / 2 ? n + 1 : n), 0);
      kids.forEach((k, i) => { k.style.transform = i === from ? `translateY(${dy}px)` : i > from && i <= to ? `translateY(${-mineH}px)` : i < from && i >= to ? `translateY(${mineH}px)` : ""; });
    };
    const edge = () => { const r = hold === document.documentElement ? { top: 0, bottom: innerHeight } : hold.getBoundingClientRect(), up = y - r.top, low = r.bottom - y, by = up < 70 ? -(70 - up) / 5 : low < 110 ? (110 - low) / 8 : 0; if (by) { hold.scrollTop += by; draw(); } frame = requestAnimationFrame(edge); };
    const move = (v: PointerEvent) => { if (v.pointerId !== pid) return; y = v.clientY; draw(); };
    const end = (v: PointerEvent) => { if (v.pointerId !== pid) return; stop(); if (v.type === "pointerup" && to !== from) { const next = order.filter((k) => k !== key); next.splice(to, 0, key); flushSync(() => put(next, key)); } };
    const quit = (v: KeyboardEvent) => { if (v.key === "Escape") { v.preventDefault(); v.stopPropagation(); stop(); } };
    const stop = () => { cancelAnimationFrame(frame); removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end); removeEventListener("keydown", quit, true); delete ul.dataset.moving; delete me.dataset.held; for (const k of kids) k.style.transform = ""; };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end); addEventListener("keydown", quit, true); frame = requestAnimationFrame(edge);
  };
  const keys = (e: React.KeyboardEvent, key: string) => { const d = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0; if (!d) return; e.preventDefault(); const i = order.indexOf(key), j = i + d; if (j < 0 || j >= order.length) return; const next = [...order]; next.splice(i, 1); next.splice(j, 0, key); refocus.current = key; put(next, key); };
  return (
    <>
      <ul ref={box} className={cx(css.sort, className)}>{order.map((k) => { const t = by.get(k)!; return <li key={k}>{children(t, <button type="button" data-grip={k} className={css.grip} aria-label={`Move ${name(t)}. Drag it, or use the up and down arrow keys`} title="Drag to move" onPointerDown={(e) => grab(e, k)} onKeyDown={(e) => keys(e, k)}><GripVertical aria-hidden /></button>)}</li>; })}</ul>
      <span className="sr" role="status">{says}</span>
    </>
  );
}

/** Words with a button that adds them: used for lists and usual times. */
export function AddLine({ label, busy, error, onAdd, placeholder, maxLength = 60 }: { label: string; busy?: boolean; error?: string | null; onAdd: (v: string) => Promise<boolean>; placeholder?: string; maxLength?: number }) {
  const [v, setV] = useState(""), [why, setWhy] = useState<string | null>(null), box = useRef<HTMLInputElement>(null), go = async () => { if (!v.trim()) { setWhy("Write a word first."); box.current?.focus(); return; } if (await onAdd(v.trim())) { setV(""); setWhy(null); } box.current?.focus(); };
  return <form className={css.add} onSubmit={(e) => { e.preventDefault(); void go(); }} noValidate><Field label={label} error={error ?? why}><Input ref={box} value={v} onValue={(x) => { setV(x); setWhy(null); }} maxLength={maxLength} placeholder={placeholder} enterKeyHint="done" /></Field><Button submit busy={busy}>Add</Button></form>;
}
