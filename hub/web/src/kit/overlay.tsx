/** Windows and menus. Show a window by rendering it: {open && <Dialog title="…" onClose={…}>…</Dialog>}. */
import { Check, X, type LucideIcon } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { Link } from "wouter";
import { Button, cx, IconButton } from "./controls";
import { moveToasts } from "./toast";
import css from "./kit.module.css";

export interface DialogProps {
  title: ReactNode; onClose: () => void; children: ReactNode;
  /** The buttons at the bottom. They stay in view while the middle scrolls. */
  foot?: ReactNode;
  /** 880px on a computer, the whole screen on a phone. For anything with a list or many fields. */
  wide?: boolean;
  /** Makes the window a form: Enter sends it. */
  onSubmit?: () => void; className?: string;
}
export function Dialog({ title, onClose, children, foot, wide, onSubmit, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null), id = useId(), down = useRef(false), Tag = onSubmit ? "form" : "div";
  useEffect(() => { const d = ref.current!, was = document.activeElement as HTMLElement | null; if (!d.open) d.showModal(); (d.querySelector<HTMLElement>("[data-first]") ?? d).focus({ preventScroll: true }); moveToasts(); return () => { d.close(); was?.focus?.({ preventScroll: true }); moveToasts(); }; }, []);
  return (
    <dialog ref={ref} tabIndex={-1} className={cx(css.dialog, wide && css.wide, className)} aria-labelledby={id} onCancel={(e) => { if (e.target !== ref.current) return; e.preventDefault(); onClose(); }} onMouseDown={(e) => { down.current = e.target === ref.current; }} onClick={(e) => { if (e.target === ref.current && down.current) onClose(); }}>
      <div className={css.dhead}><h2 id={id}>{title}</h2><IconButton icon={X} label="Close" onClick={onClose} /></div>
      <Tag style={{ display: "contents" }} {...(onSubmit ? { onSubmit: (e: FormEvent) => { e.preventDefault(); e.stopPropagation(); onSubmit(); }, noValidate: true } : {})}>
        <div className={css.dbody}>{children}</div>{foot && <div className={css.dfoot}>{foot}</div>}
      </Tag>
    </dialog>
  );
}

/* ------------------------------------------------ "are you sure?" */
interface Sure { title: string; text?: ReactNode; /** The words on the button: "Delete it" */ yes: string; no?: string; danger?: boolean }
let asked: (Sure & { answer: (v: boolean) => void }) | null = null; const ears = new Set<() => void>(), tell = () => ears.forEach((f) => f());
/** if (await sure({ title: "Cancel this post?", yes: "Cancel the post", danger: true })) … */
export const sure = (s: Sure) => new Promise<boolean>((ok) => { asked?.answer(false); asked = { ...s, answer: (v) => { asked = null; tell(); ok(v); } }; tell(); });
export function SureHost() {
  const a = useSyncExternalStore((f) => (ears.add(f), () => ears.delete(f)), () => asked); if (!a) return null;
  return <Dialog key={a.title} title={a.title} onClose={() => a.answer(false)} foot={<><Button onClick={() => a.answer(false)}>{a.no ?? "No, go back"}</Button><Button go danger={a.danger} onClick={() => a.answer(true)} autoFocus>{a.yes}</Button></>}>{a.text && <p>{a.text}</p>}</Dialog>;
}

/* ------------------------------------------------ menus */
export type MenuItem = { label: string; icon?: LucideIcon; /** Your own small picture in place of the icon. */ mark?: ReactNode; /** This is the current one. */ on?: boolean; note?: string; danger?: boolean; off?: boolean; onPick?: () => void; href?: string } | "line" | { heading: string } | null | false;
export interface MenuProps {
  items: readonly MenuItem[];
  /** Draws the button that opens it. Spread the props onto your button. */
  button: (p: { ref: (el: HTMLElement | null) => void; onPointerDown: () => void; onClick: () => void; "aria-haspopup": "menu"; "aria-expanded": boolean }) => ReactNode;
  /** Which side to line up with. */ end?: boolean;
}
export function Menu({ items, button, end }: MenuProps) {
  const [open, setOpen] = useState(false), at = useRef<HTMLElement | null>(null), box = useRef<HTMLDivElement>(null), was = useRef(false);
  useEffect(() => {
    const b = box.current, a = at.current; if (!open || !b || !a) return; b.showPopover();
    const place = () => { const r = a.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight, left = Math.max(8, Math.min(innerWidth - w - 8, end ? r.right - w : r.left)), below = r.bottom + 6 + h < innerHeight - 8 || r.top < h + 14; b.style.left = `${left}px`; b.style.top = `${below ? Math.max(8, Math.min(r.bottom + 6, innerHeight - h - 8)) : r.top - h - 6}px`; };
    place(); (b.querySelector("[role=menuitem]:not(:disabled)") as HTMLElement | null)?.focus({ preventScroll: true });
    const away = () => setOpen(false); addEventListener("resize", away); document.addEventListener("scroll", away, { capture: true, passive: true }); return () => { removeEventListener("resize", away); document.removeEventListener("scroll", away, { capture: true }); };
  }, [open, end]);
  const pick = (go?: () => void) => { setOpen(false); at.current?.focus({ preventScroll: true }); go?.(); };
  return (
    <>
      {button({ ref: (el) => { at.current = el; }, /* The browser has already closed an open menu by the time the tap on its button counts. */ onPointerDown: () => { was.current = open; }, onClick: () => { setOpen(!was.current && !open); was.current = false; }, "aria-haspopup": "menu", "aria-expanded": open })}
      {open && (
        <div ref={box} popover="auto" role="menu" className={css.menu} onToggle={(e) => { if (e.newState === "closed") setOpen(false); }} onScrollCapture={(e) => e.stopPropagation()}
          onKeyDown={(e) => { const all = [...box.current!.querySelectorAll<HTMLElement>("[role=menuitem]:not(:disabled)")], i = all.indexOf(document.activeElement as HTMLElement), to = e.key === "ArrowDown" ? i + 1 : e.key === "ArrowUp" ? i - 1 : e.key === "Home" ? 0 : e.key === "End" ? all.length - 1 : null; if (to !== null) { e.preventDefault(); all[(to + all.length) % all.length]?.focus(); } else if (e.key === "Tab") setOpen(false); }}>
          {items.map((it, i) => {
            if (!it) return null; if (it === "line") return <hr key={i} />; if ("heading" in it) return <p key={i}>{it.heading}</p>;
            const c = cx(css.item, it.danger && css.danger), inner = <>{it.mark ?? (it.icon && <it.icon aria-hidden />)}<span>{it.label}{it.note && <small>{it.note}</small>}</span>{it.on && <Check aria-label="Current" />}</>;
            return it.href ? (/^(https?:|\/m\/)/.test(it.href) ? <a key={i} role="menuitem" className={c} href={it.href} target="_blank" rel="noreferrer" onClick={() => pick()}>{inner}</a> : <Link key={i} role="menuitem" className={c} href={it.href} onClick={() => pick(it.onPick)}>{inner}</Link>)
              : <button key={i} type="button" role="menuitem" className={c} disabled={it.off} onClick={() => pick(it.onPick)}>{inner}</button>;
          })}
        </div>
      )}
    </>
  );
}
