"use client";

/**
 * EVERY RARE WORD ABOUT A SAVE, ON ONE CARD (card D1): what happened, what is safe, one gold button, and at most one
 * quiet way out. One look with Settings' Account and saves page (careers.css, YOUR GROUND). The words are lib/star/myCareers/messages.ts.
 */
import type { ReactNode } from "react";
import { pitchFont } from "@/components/star/ui/pitchFont";
import type { Message } from "@/lib/star/myCareers/messages";
import "../menu/mainMenu.css";
import "./careers.css";

export function GoldButton({ children, onClick, disabled, small, id }: { children: ReactNode; onClick: () => void; disabled?: boolean; small?: boolean; id?: string }) {
  return (
    <button type="button" className={`kst-gold${small ? " kst-gold-s" : ""}`} onClick={onClick} disabled={disabled} data-yc-do={id}><span>{children}</span></button>
  );
}

const SVG = { width: 30, height: 30, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
export function MessageIcon({ icon }: { icon: Message["icon"] }) {
  if (icon === "two") return <svg {...SVG}><rect x="3.5" y="4" width="9" height="13" rx="2" /><path d="M15.5 7h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-6" /></svg>;
  if (icon === "shield") return <svg {...SVG}><path d="M12 3l7.5 3v5.4c0 4.6-3.1 7.9-7.5 9.6-4.4-1.700-7.500-5-7.500-9.600V6z" /><path d="M8.800 12l2.300 2.300 4.200-4.500" /></svg>;
  if (icon === "full") return <svg {...SVG}><rect x="6" y="2.800" width="12" height="18.400" rx="2.600" /><path d="M9 17.500h6M9 14.200h6M9 10.900h6M9 7.600h6" /></svg>;
  if (icon === "back") return <svg {...SVG}><path d="M4 9.500h10a5.500 5.500 0 0 1 0 11H9" /><path d="M8 5L3.500 9.500 8 14" /></svg>;
  if (icon === "bin") return <svg {...SVG}><path d="M4.500 6.500h15M9.500 6.500V4h5v2.500M6.500 6.500l.9 13.500h9.200l.9-13.500M10.200 10.500v6M13.800 10.500v6" /></svg>;
  if (icon === "phone") return <svg {...SVG}><rect x="7" y="2.800" width="10" height="18.400" rx="2.400" /><path d="M10.800 18.300h2.400" /></svg>;
  return <svg {...SVG}><circle cx="12" cy="12" r="9" /><path d="M12 7.600l4.200 3-1.600 4.900H9.400l-1.600-4.900zM12 3v4.600M16.200 10.600l4.500-1.300M14.600 15.500l2.700 3.800M9.400 15.500l-2.700 3.800M7.800 10.600L3.300 9.300" /></svg>;
}

export default function SaveMessage({ m, onMain, onQuiet, onClose, busy, note, children, wide, bare, art }: {
  m: Message;
  onMain: () => void;
  onQuiet?: () => void;
  /** A cross in the corner, for a card whose quiet button does something else. */
  onClose?: () => void;
  /** The button is working: its words while it does. */
  busy?: string | null;
  /** One more line, said after a tap. */
  note?: string | null;
  /** In place of the one button (two versions: each side has its own). */
  children?: ReactNode;
  wide?: boolean;
  /** A message about one career: him at his ground across the top (pictures.tsx YouArt). */
  art?: ReactNode;
  /** Only the card, for a page that shows several side by side. */
  bare?: boolean;
}) {
  const card = (
    <div className="yc-msg" data-wide={wide ? "" : undefined} data-art={art ? "" : undefined} data-yc-message={m.id}>
      {art && <div className="yc-art" aria-hidden>{art}</div>}
      {onClose && <button type="button" className="yc-x" aria-label="Close" data-yc-do="close" onClick={onClose}>✕</button>}
      <span className="yc-msg-icon"><MessageIcon icon={m.icon} /></span>
      <h2 className="mm-display">{m.title}</h2>
      <p>{m.safe}</p>
      {children ?? <GoldButton id="main" onClick={onMain} disabled={!!busy}>{busy ?? m.main}</GoldButton>}
      {note && <p className="yc-msg-note" role="status">{note}</p>}
      {m.quiet && onQuiet && <button type="button" className="kst-quiet" data-yc-do="quiet" onClick={onQuiet}>{m.quiet}</button>}
    </div>
  );
  if (bare) return card;
  return <div className={`yc-over ${pitchFont.variable}`} role="alertdialog" aria-modal="true" aria-label={m.title}>{card}</div>;
}
