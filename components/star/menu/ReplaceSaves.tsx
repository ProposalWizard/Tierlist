"use client";

/**
 * "CHOOSE A SAVE TO REPLACE" (card E3, 28 Dec 2026): New career with every save in use. Each save has one Replace
 * button; it asks "Sure?", keeps a copy in Backups, then goes straight to the new career. If no copy can be kept it
 * says so and nothing has changed (lib/star/menu/replaceSave.ts).
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { SaveSlotSummary } from "@/lib/star/storage";
import { REPLACE_REFUSED } from "@/lib/star/menu/replaceSave";
import "./replaceSaves.css";

export default function ReplaceSaves({ saves, activeSlot, onReplace, note, button = "Replace" }: {
  saves: SaveSlotSummary[];
  activeSlot: number;
  /** Keep a copy, clear the slot, open the new career. False: no copy, nothing changed. `wanted` turns false if this
   *  list is closed while the copy is being kept: then nothing is cleared. */
  onReplace: (slot: number, wanted: () => boolean) => Promise<boolean>;
  /** A guest who signed in to full saves (components/guest/AfterSignIn.tsx): its own words. */
  note?: ReactNode;
  button?: string;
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
    <div className="rs-root">
      <div className="mm-note rs-note">
        {note ?? <>You have {saves.length} careers, the most you can keep.<br />
        The one you replace stays in Backups on this device. A retired one is in the Hall of Fame.</>}
      </div>
      <div className="rs-list">
        {saves.map((s) => (
          <div key={s.slot} className="rs-save" data-replace-save={s.slot} data-on={s.slot === activeSlot ? "" : undefined}>
            <span className="rs-no">{s.slot}</span>
            <span className="rs-who">
              <span className="rs-top">Save {s.slot}{s.slot === activeSlot && <i>Playing</i>}{s.retired && <i>Retired</i>}</span>
              <span className="rs-name">{s.wontOpen ? "Won't open" : s.playerName}</span>
              <span className="rs-sub">
                {s.wontOpen ? "Kept in Backups" : <>{s.signed ? `${s.club} · Season ${s.season}` : "No club yet"}{s.starRating !== undefined && <> · <b>★{s.starRating}</b></>}</>}
              </span>
            </span>
            <button type="button" className="rs-go" data-armed={armed === s.slot ? "" : undefined} disabled={busy !== null} onClick={() => tap(s.slot)}>
              {busy === s.slot ? "Copying…" : armed === s.slot ? "Sure?" : button}
            </button>
            {refused === s.slot && <p className="rs-refused" role="alert">{REPLACE_REFUSED}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
