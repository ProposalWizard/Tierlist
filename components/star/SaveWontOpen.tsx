"use client";
import { useState } from "react";
import { moveUnopenedToBackups, unopenedSave } from "@/lib/star/storage";
import { downloadUnopened, sendReport, TEAM_EMAIL, wontOpenReport } from "@/lib/star/tellUs";
import { PressButton } from "./ui";

/**
 * "THIS SAVE WON'T OPEN" (card D7, 24 Dec 2026). The Saves list used to call
 * a save it could not read "Empty" and offer Start career over it. Now it
 * says so, the save stays exactly where it is, and there are three ways on:
 * tell us, save a copy as a file, or move it to Backups to free the slot.
 */
export default function SaveWontOpen({ slot, accountScope, online, playerName, onMoved }: {
  slot: number;
  accountScope?: string;
  /** The copy that will not open is the online one; there is none on this device. */
  online?: boolean;
  playerName?: string;
  /** It was moved to Backups: the slot is empty now. */
  onMoved: () => void;
}) {
  const [told, setTold] = useState<"no" | "sending" | "yes" | "failed">("no");
  const [sure, setSure] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const read = () => (accountScope && !online ? unopenedSave(accountScope, slot) : null);

  const tell = () => {
    if (told === "sending" || told === "yes") return;
    setTold("sending");
    void sendReport(wontOpenReport(read(), slot, online ? "account" : "device")).then((ok) => setTold(ok ? "yes" : "failed"));
  };
  const copy = () => {
    const b = read();
    setNote(b && downloadUnopened(b) ? "Copy saved as a file." : "This browser would not save the file.");
  };
  const move = () => {
    if (!sure) { setSure(true); return; }
    setSure(false);
    if (accountScope && moveUnopenedToBackups(accountScope, slot)) onMoved();
    else setNote("This device is too full to move it. Nothing was changed.");
  };

  return (
    <div data-save-wont-open={slot} className="rounded-xl p-2" style={{ background: "linear-gradient(180deg, rgba(180,120,10,.42), rgba(120,75,5,.3))", boxShadow: "inset 0 0 0 2px rgba(251,191,36,.8)" }}>
      <div className="flex items-center gap-2">
        <div aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[15px] font-black text-white" style={{ background: "rgba(3,7,18,.6)" }}>!</div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] font-black uppercase tracking-widest text-white">Save {slot}</div>
          <div className="mt-0.5 text-[13px] font-black leading-tight text-white">This save won&apos;t open</div>
          <div className="mt-0.5 text-[10.5px] font-bold leading-snug text-white">
            {playerName ? `${playerName}. ` : ""}{online ? "It is still with your account. Nothing is lost." : "We've kept a copy. Nothing is lost."}
          </div>
        </div>
        <PressButton data-save-tell-us variant="gold" size="none" disabled={told === "sending"} onClick={tell} className="min-h-[44px] shrink-0 rounded-lg px-3 text-[12px] font-black">
          {told === "yes" ? "Sent" : told === "sending" ? "Sending…" : "Tell us"}
        </PressButton>
      </div>
      {told === "yes" && <p role="status" className="mt-1.5 text-[11px] font-bold leading-snug text-amber-50">Thanks, we have been told. We will look into it.</p>}
      {told === "failed" && (
        <p role="alert" className="mt-1.5 text-[11px] font-bold leading-snug text-amber-50">
          Couldn&apos;t send it. Email <a className="underline" href={`mailto:${TEAM_EMAIL}?subject=${encodeURIComponent(`Save ${slot} won't open`)}&body=${encodeURIComponent(wontOpenReport(read(), slot, online ? "account" : "device"))}`}>{TEAM_EMAIL}</a> instead.
        </p>
      )}
      {!online && accountScope && (
        <div className="mt-2 grid grid-cols-2 gap-2">
          <PressButton data-save-wont-open-copy variant="secondary" size="none" onClick={copy} className="min-h-[44px] rounded-lg px-2 text-[11px] font-black">Save a copy</PressButton>
          <PressButton data-save-wont-open-move variant="secondary" size="none" onClick={move} className="min-h-[44px] rounded-lg px-2 text-[11px] font-black">{sure ? "Sure? Tap again" : "Move to Backups"}</PressButton>
        </div>
      )}
      {sure && <p className="mt-1.5 text-[11px] font-bold leading-snug text-amber-50">This frees Save {slot} for a new career. The old save stays in its Backups.</p>}
      {note && <p role="status" className="mt-1.5 text-[11px] font-bold leading-snug text-amber-50">{note}</p>}
    </div>
  );
}
