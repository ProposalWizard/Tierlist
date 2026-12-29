"use client";

/** The new Settings' few parts: one switch, one choice, one slider, one row that opens something. Styles: settings.css. */
import { useEffect, useState, type ReactNode } from "react";
import { DEVICE, type DeviceId, type DeviceSetting } from "@/lib/star/settings/device";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export type IconId = "sound" | "music" | "vibration" | "fullScreen" | "account" | "match" | "graphics" | "you" | "help" | "team" | "phone" | "devices";
const PATH: Record<IconId, ReactNode> = {
  sound: <><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z" /><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" /></>,
  music: <><path d="M9 18V6l11-2.200V16" /><circle cx="6.400" cy="18" r="2.600" /><circle cx="17.400" cy="16" r="2.600" /></>,
  vibration: <><rect x="8" y="4" width="8" height="16" rx="2" /><path d="M4.800 8.500v7M19.200 8.500v7M2 10.500v3M22 10.500v3" /></>,
  fullScreen: <path d="M4 9V4.500h4.500M20 9V4.500h-4.500M4 15v4.500h4.500M20 15v4.500h-4.500" />,
  account: <><circle cx="12" cy="8" r="4" /><path d="M4.500 20.500c.6-4.200 3.600-6.300 7.500-6.300s6.900 2.100 7.500 6.300" /></>,
  match: <><circle cx="12" cy="12" r="9" /><path d="M12 7.600l4.200 3-1.600 4.900H9.400l-1.600-4.900zM12 3v4.600M16.200 10.600l4.500-1.300M14.600 15.500l2.700 3.800M9.400 15.500l-2.700 3.800M7.800 10.600L3.300 9.300" /></>,
  graphics: <><rect x="3" y="5" width="18" height="12.500" rx="2" /><path d="M8.500 21h7M3.500 14.500l4.700-4.300 3.600 3.300 2.700-2.400 6 4.600" /></>,
  you: <path d="M8.500 3.500L3 6.500l1.800 4.700 2.200-.8v10h10v-10l2.200.8L21 6.500l-5.500-3c-.7 1.700-1.900 2.500-3.500 2.500s-2.800-.8-3.500-2.500z" />,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.200 9.400c.2-1.600 1.300-2.500 2.900-2.500s2.800 1 2.800 2.400c0 2-2.900 2.200-2.900 4.300M12 17v.1" /></>,
  team: <path d="M14.500 6.500a4.500 4.500 0 0 1 5.800-2.800l-3 3 .9 2.600 2.600.9 3-3a4.500 4.500 0 0 1-6 5.600L9 21.500 5.500 18l8.700-8.800a4.500 4.500 0 0 1 .3-2.700z" transform="translate(-2)" />,
  phone: <><rect x="7" y="2.800" width="10" height="18.400" rx="2.400" /><path d="M10.800 18.300h2.400" /></>,
  devices: <><rect x="2.500" y="4.500" width="14" height="10" rx="1.800" /><path d="M6 18.500h6M9.500 14.500v4" /><rect x="15.500" y="9.500" width="6" height="11" rx="1.600" fill="#1c1108" /></>,
};
export const Icon = ({ id, size = 24 }: { id: IconId; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" {...S}>{PATH[id]}</svg>;
export const Chevron = () => <svg className="kst-chev" width="20" height="20" viewBox="0 0 24 24" {...S} strokeWidth={2.6}><path d="M9 4.500l7.500 7.500L9 19.500" /></svg>;
export const BackArrow = () => <svg width="22" height="22" viewBox="0 0 24 24" {...S} strokeWidth={2.6}><path d="M15 4.500L7.500 12l7.500 7.500" /></svg>;
export const Tick = () => <svg width="16" height="16" viewBox="0 0 24 24" {...S} strokeWidth={3.4}><path d="M4.500 12.500l5 5 10-11" /></svg>;

/** The one switch. The row (or the quick button) around it is what you tap. */
export const Switch = ({ on }: { on: boolean }) => <i className="kst-sw" data-on={on ? "" : undefined} aria-hidden><i /></i>;

/** A device setting, live: what is stored now, and the way to change it. */
const CHANGED = "kst-changed";
export function useDevice<T extends DeviceId>(id: T): [ReturnType<(typeof DEVICE)[T]["get"]>, (v: never) => void] {
  const d = DEVICE[id];
  const [v, setV] = useState(() => d.get());
  useEffect(() => {
    const read = () => setV(d.get());
    read();
    window.addEventListener(CHANGED, read);
    window.addEventListener("storage", read);
    return () => { window.removeEventListener(CHANGED, read); window.removeEventListener("storage", read); };
  }, [d]);
  return [v as ReturnType<(typeof DEVICE)[T]["get"]>, (next: never) => { (d.set as (x: unknown) => void)(next); saidChanged(); }];
}
/** Something wrote settings by itself (Reset camera): every row reads again. */
export const saidChanged = () => window.dispatchEvent(new Event(CHANGED));

export function SwitchRow({ id, label, note, on, onFlip }: { id: string; label: string; note?: string; on: boolean; onFlip: () => void }) {
  return (
    <button type="button" className="kst-row" role="switch" aria-checked={on} data-set={id} onClick={onFlip}>
      <span className="kst-words"><b>{label}</b>{note && <small>{note}</small>}</span><Switch on={on} />
    </button>
  );
}

export function Choice({ options, value, onPick, label }: { options: readonly (readonly [string, string])[]; value: string; onPick: (v: string) => void; label: string }) {
  return (
    <span className="kst-pick" role="radiogroup" aria-label={label}>
      {options.map(([v, words]) => <button key={v} type="button" role="radio" aria-checked={v === value} data-pick={v} onClick={() => onPick(v)}>{words}</button>)}
    </span>
  );
}

/** One switch, choice or slider from lib/star/settings/device.ts. */
export function DeviceRow({ id }: { id: DeviceId }) {
  const d: DeviceSetting = DEVICE[id];
  const [v, set] = useDevice(id) as unknown as [never, (v: unknown) => void];
  if (d.when && !d.when()) return null;
  if (d.kind === "switch") return <SwitchRow id={id} label={d.label} note={d.note} on={!!v} onFlip={() => set(!v)} />;
  if (d.kind === "pick") return (
    <div className="kst-row" data-set={id} data-tall={d.options.length > 2 ? "" : undefined}>
      <span className="kst-words"><b>{d.label}</b>{d.note && <small>{d.note}</small>}</span>
      <Choice options={d.options} value={v} onPick={set} label={d.label} />
    </div>
  );
  return (
    <div className="kst-row" data-set={id} data-tall="">
      <span className="kst-words"><b>{d.label}</b></span>
      <span className="kst-slide"><small>{d.ends[0]}</small><input type="range" min={d.min} max={d.max} step={d.step} value={v} aria-label={d.label} onChange={(e) => set(Number(e.target.value))} /><small>{d.ends[1]}</small></span>
    </div>
  );
}

/** A row that opens a page, a card or a place. */
export function GoRow({ id, label, note, value, art, onClick, href, bad }: { id: string; label: string; note?: string; value?: string; art?: ReactNode; onClick?: () => void; href?: string; bad?: boolean }) {
  const inside = <>{art}<span className="kst-words"><b>{label}</b>{note && <small>{note}</small>}</span>{value && <em>{value}</em>}<Chevron /></>;
  const p = { className: "kst-row", "data-set": id, "data-bad": bad ? "" : undefined } as const;
  return href ? <a {...p} href={href} target="_blank" rel="noopener noreferrer" onClick={onClick}>{inside}</a> : <button type="button" {...p} onClick={onClick}>{inside}</button>;
}

export const Panel = ({ children, title }: { children: ReactNode; title?: string }) => <section className="kst-panel">{title && <h2 className="mm-display">{title}</h2>}{children}</section>;
