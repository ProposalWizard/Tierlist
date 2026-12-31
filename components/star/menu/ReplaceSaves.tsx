"use client";

/**
 * "PICK A CAREER TO PUT AWAY" (card E3): a guest signed in and every place is taken (components/guest/AfterSignIn.tsx).
 * Each career has one button; it asks "Sure?", keeps a copy, then the new one takes the place. If no copy can be kept it
 * says so and nothing has changed (lib/star/menu/replaceSave.ts). New career with every place taken is Load career's own.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { SaveSlotSummary } from "@/lib/star/storage";
import { REPLACE_REFUSED } from "@/lib/star/menu/replaceSave";
import "./replaceSaves.css";

export default function ReplaceSaves({ saves, activeSlot, onReplace, note, button }: {
  saves: SaveSlotSummary[];
  activeSlot: number;
  /** Keep a copy, clear the slot, open the new career. False: no copy, nothing changed. `wanted` turns false if this
   *  list is closed while the copy is being kept: then nothing is cleared. */
  onReplace: (slot: number, wanted: () => boolean) => Promise<boolean>;
  note: ReactNode;
  button: string;
}) {
  const [armed, setArmed] = useState<number | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [refused, setRefused] = useState<number | null>(null);
  const open = useRef(true);
  useEffect(() => { open.current = true; return () => { open.current = false; }; }, []);
  const tap = (slot: number) => {
    if (busy !== null) return;
    setRefused(null);
    if (armed !== slot) { setArmed(slot); return; }
    setArmed(null);
    setBusy(slot);
    void onReplace(slot, () => open.current).catch(() => false).then((ok) => { if (!ok) setRefused(slot); }).finally(() => setBusy(null));
  };
  return (
    <>
      <p className="rs-note">{note}</p>
      {saves.map((s) => (
        <div key={s.slot} className="rs-save" data-replace-save={s.slot} data-on={s.slot === activeSlot ? "" : undefined}>
          <span className="rs-who">
            <b className="mm-display">{s.wontOpen ? "Won't open" : s.playerName}</b>
            <span>{s.wontOpen ? "It is kept safe" : s.signed ? `${s.club}, season ${s.season}` : "No club yet"}</span>
            {(s.slot === activeSlot || s.retired) && <small>{s.slot === activeSlot ? "Playing now" : "Retired"}</small>}
          </span>
          <button type="button" className={armed === s.slot ? "kst-gold kst-gold-s" : "kst-quiet"} data-rs-go="" data-armed={armed === s.slot ? "" : undefined} disabled={busy !== null} onClick={() => tap(s.slot)}>
            <span>{busy === s.slot ? "Copying…" : armed === s.slot ? "Sure?" : button}</span>
          </button>
          {refused === s.slot && <p className="rs-refused" role="alert">{REPLACE_REFUSED}</p>}
        </div>
      ))}
    </>
  );
}
