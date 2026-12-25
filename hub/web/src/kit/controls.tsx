/** Buttons and fields. Every one is at least 44px tall on a phone. Use `go` once per part of a screen: the main thing to do. */
import { ChevronDown, CircleAlert, Search, X, type LucideIcon } from "lucide-react";
import { useId, useLayoutEffect, useRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Link } from "wouter";
import css from "./kit.module.css";

/** Inside a window the browser moves the focus itself, so the window looks for this mark. */
const first = (p: { autoFocus?: boolean }) => (p.autoFocus ? { "data-first": true } : {});
const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
export { cx };

interface Looks { /** The main action. */ go?: boolean; /** Underlined words only. */ text?: boolean; /** No edge until you point at it. */ bare?: boolean; danger?: boolean; small?: boolean; /** Pressed in. */ on?: boolean; busy?: boolean; icon?: LucideIcon }
type BtnProps = Looks & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & { submit?: boolean; ref?: Ref<HTMLButtonElement> };
type LinkProps = Looks & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { /** A page of this profile ("/plan"), or a full web address. */ href: string };
const looks = ({ go, text, bare, danger, small, on, busy }: Looks) => cx(css.btn, go && css.go, text && css.text, bare && css.bare, danger && css.danger, small && css.small, on && css.on, busy && css.busy);

export function Button({ go, text, bare, danger, small, on, busy, icon: Icon, submit, className, children, disabled, ...p }: BtnProps) {
  return <button type={submit ? "submit" : "button"} className={cx(looks({ go, text, bare, danger, small, on, busy }), className)} disabled={disabled || busy} aria-busy={busy || undefined} aria-pressed={on} {...first(p)} {...p}>{Icon && <Icon aria-hidden />}{children != null && <span>{children}</span>}</button>;
}
/** A link that looks like a button. Inside pages open in place; web addresses open in a new tab. */
export function ButtonLink({ go, text, bare, danger, small, on, busy: _b, icon: Icon, className, children, href, ...p }: LinkProps) {
  const inner = <>{Icon && <Icon aria-hidden />}{children != null && <span>{children}</span>}</>, c = cx(looks({ go, text, bare, danger, small, on }), className);
  return /^(https?:|\/m\/|\/api\/)/.test(href) ? <a className={c} href={href} target={p.download != null ? undefined : "_blank"} rel="noreferrer" {...p}>{inner}</a> : <Link href={href} className={c} {...p}>{inner}</Link>;
}
/** A square button with only a picture on it. The label is read out and shows when you point at it. */
export function IconButton({ icon: Icon, label, go, bare = true, danger, small, on, busy, className, disabled, ...p }: Omit<BtnProps, "icon" | "children" | "text"> & { icon: LucideIcon; label: string }) {
  return <button type="button" title={label} aria-label={label} className={cx(looks({ go, bare: bare && !go, danger, small, on, busy }), css.icon, className)} disabled={disabled || busy} aria-pressed={on} {...p}><Icon aria-hidden /></button>;
}

/** A label above any control, with help or a reason under it. */
export function Field({ label, help, error, children, className }: { label: ReactNode; help?: ReactNode; error?: string | null; children: ReactNode; className?: string }) {
  return <label className={cx(css.field, className)}><span className={css.lab}>{label}</span>{children}{error ? <Err>{error}</Err> : help ? <span className={css.help}>{help}</span> : null}</label>;
}
export const Err = ({ children }: { children: ReactNode }) => <span className={css.err} role="alert"><CircleAlert aria-hidden /><span>{children}</span></span>;

type Quiet = { /** No edge until you point at it: for tables. */ quiet?: boolean; bad?: boolean };
export function Input({ onValue, quiet, bad, className, ...p }: Quiet & Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & { onValue?: (v: string) => void; ref?: Ref<HTMLInputElement> }) {
  return <input className={cx(css.input, quiet && css.quiet, className)} aria-invalid={bad || undefined} autoComplete="off" onChange={(e) => onValue?.(e.target.value)} {...first(p)} {...p} />;
}
/** A box for longer words. It grows as you type. */
export function TextBox({ onValue, quiet, bad, className, ...p }: Quiet & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange"> & { onValue?: (v: string) => void; ref?: Ref<HTMLTextAreaElement> }) {
  return <textarea className={cx(css.input, quiet && css.quiet, className)} aria-invalid={bad || undefined} rows={3} onChange={(e) => onValue?.(e.target.value)} {...first(p)} {...p} />;
}
export function SearchBox({ value, onValue, label, className, ...p }: { value: string; onValue: (v: string) => void; /** "Search videos" */ label: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & { ref?: Ref<HTMLInputElement> }) {
  return <div className={cx(css.search, className)}><Search aria-hidden /><input type="search" className={css.input} placeholder={label} aria-label={label} value={value} onChange={(e) => onValue(e.target.value)} autoComplete="off" enterKeyHint="search" {...first(p)} {...p} />{value && <button type="button" aria-label="Clear the search" title="Clear the search" onClick={() => onValue("")}><X aria-hidden /></button>}</div>;
}

export type Option = string | { value: string; label: string; group?: string };
const opt = (o: Option) => (typeof o === "string" ? { value: o, label: o, group: undefined } : o);
/** Pick one from a list. `empty` is the words for "nothing picked"; leave it out when something must be picked. Pass lists A to Z. */
export function Pick({ value, onValue, options, empty, quiet, className, ...p }: Quiet & Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "value"> & { value: string | null | undefined; onValue: (v: string | null) => void; options: readonly Option[]; empty?: string }) {
  const all = options.map(opt), groups = [...new Set(all.map((o) => o.group))], missing = value && !all.some((o) => o.value === value);
  const row = (o: ReturnType<typeof opt>) => <option key={o.value} value={o.value}>{o.label}</option>;
  return (
    <span className={cx(css.pick, className)}>
      <select className={cx(css.input, quiet && css.quiet, !value && css.none)} value={value ?? ""} onChange={(e) => onValue(e.target.value || null)} {...p}>
        {(empty != null || !value) && <option value="">{empty ?? "Pick one"}</option>}{missing && <option value={value}>{value}</option>}
        {groups.map((g) => (g ? <optgroup key={g} label={g}>{all.filter((o) => o.group === g).map(row)}</optgroup> : all.filter((o) => !o.group).map(row)))}
      </select><ChevronDown aria-hidden />
    </span>
  );
}
export const DayInput = ({ value, onValue, ...p }: { value: string | null | undefined; onValue: (v: string | null) => void } & Quiet & Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) => <Input type="date" value={value ?? ""} onValue={(v) => onValue(v || null)} {...p} />;
export const ClockInput = ({ value, onValue, ...p }: { value: string | null | undefined; onValue: (v: string | null) => void } & Quiet & Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value">) => <Input type="time" value={value ?? ""} onValue={(v) => onValue(v || null)} {...p} />;

type Tick = { checked: boolean; onChecked: (v: boolean) => void; children?: ReactNode; disabled?: boolean; className?: string; some?: boolean; label?: string; /** Only one of the list can be on: a round one. */ one?: boolean };
export function Check({ checked, onChecked, children, disabled, className, some, label, one }: Tick) {
  return <label className={cx(css.check, className)}><input type={one ? "radio" : "checkbox"} checked={checked} disabled={disabled} aria-label={label} ref={(el) => { if (el) el.indeterminate = !!some && !checked; }} onChange={(e) => onChecked(e.target.checked)} />{children != null && <span>{children}</span>}</label>;
}
/** On or off, working straight away. */
export function Switch({ checked, onChecked, children, disabled, className, label }: Tick) {
  return <label className={cx(css.check, css.switch, className)}><input type="checkbox" role="switch" checked={checked} disabled={disabled} aria-label={label} onChange={(e) => onChecked(e.target.checked)} />{children != null && <span>{children}</span>}</label>;
}

export interface Way<V extends string> { value: V; label: string; icon?: LucideIcon; count?: number | null }
/** Two to four ways to see the same thing: Table | Board. */
export function Seg<V extends string>({ value, onValue, options, label, className }: { value: V; onValue: (v: V) => void; options: readonly Way<V>[]; label: string; className?: string }) {
  return <div className={cx(css.seg, className)} role="radiogroup" aria-label={label}>{options.map((o) => <button type="button" key={o.value} role="radio" aria-checked={o.value === value} onClick={() => onValue(o.value)}>{o.icon && <o.icon aria-hidden />}{o.label}</button>)}</div>;
}
/** The parts of one page: Script | Whiteboard | Review | Post. */
export function Tabs<V extends string>({ value, onValue, options, label, className }: { value: V; onValue: (v: V) => void; options: readonly Way<V>[]; label: string; className?: string }) {
  const id = useId(), row = useRef<HTMLDivElement>(null);
  // A row too long for the screen slides until the open one shows. Only the row moves, never the page.
  useLayoutEffect(() => { const r = row.current, a = r?.getBoundingClientRect(), t = r?.querySelector("[aria-selected='true']")?.getBoundingClientRect(); if (r && a && t && (t.left < a.left || t.right > a.right)) r.scrollLeft += t.left - a.left - (a.width - t.width) / 2; }, [value]);
  return (
    <div ref={row} className={cx(css.tabs, className)} role="tablist" aria-label={label} onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; const i = options.findIndex((o) => o.value === value), to = options[(i + d + options.length) % options.length]!; onValue(to.value); document.getElementById(`${id}${to.value}`)?.focus(); }}>
      {options.map((o) => <button type="button" key={o.value} id={`${id}${o.value}`} role="tab" aria-selected={o.value === value} tabIndex={o.value === value ? 0 : -1} onClick={() => onValue(o.value)}>{o.icon && <o.icon aria-hidden />}{o.label}{o.count ? <i>{o.count}</i> : null}</button>)}
    </div>
  );
}
