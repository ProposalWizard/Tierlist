/** Short messages at the bottom: toast("Saved"), toast.bad("That didn't work"), toast("Moved", { label: "Undo", go: () => … }). */
import { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import css from "./kit.module.css";

interface Shown { id: number; text: string; bad: boolean; act?: { label: string; go: () => void } }
let list: Shown[] = [], n = 0; const ears = new Set<() => void>(), tell = () => ears.forEach((f) => f());
const gone = (id: number) => { list = list.filter((t) => t.id !== id); tell(); };
function show(text: string, bad: boolean, act?: Shown["act"]) {
  const id = ++n; list = [...list.filter((t) => t.text !== text).slice(-2), { id, text, bad, act }]; tell();
  setTimeout(() => gone(id), act ? 8000 : bad ? Math.max(6000, text.length * 75) : Math.max(2800, text.length * 60));
}
export const toast = Object.assign((text: string, act?: Shown["act"]) => show(text, false, act), { bad: (text: string, act?: Shown["act"]) => show(text, true, act) });

/** An open window makes everything outside it impossible to press, so its messages stand inside it: "Undo" works there too. */
const hear = (f: () => void) => (ears.add(f), () => { ears.delete(f); }), place = () => [...document.querySelectorAll<HTMLElement>("dialog[open]")].pop() ?? document.body;
/** Called by every window when it opens and when it closes. */
export const moveToasts = tell;

export function Toaster() {
  const items = useSyncExternalStore(hear, () => list), at = useSyncExternalStore(hear, place), box = useRef<HTMLDivElement>(null);
  // In the browser's top layer, so a message is never hidden behind an open window.
  useEffect(() => { const b = box.current; if (!b) return; try { if (b.matches(":popover-open")) b.hidePopover(); if (items.length) b.showPopover(); } catch { /* old browser: it still shows, under windows */ } }, [items, at]);
  return createPortal(
    <div ref={box} popover="manual" className={css.toasts} role="status" aria-live="polite">
      {items.map((t) => <div key={t.id} className={`${css.toast} ${t.bad ? css.badly : ""}`}><span>{t.text}</span>{t.act && <button type="button" onClick={() => { t.act!.go(); gone(t.id); }}>{t.act.label}</button>}</div>)}
    </div>, at);
}
