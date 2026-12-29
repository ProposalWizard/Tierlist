"use client";

/**
 * DELETE MY ACCOUNT: its place and its steps (card C4). NOTHING IS DELETED: no account, save or database is touched here.
 * The app stores ask for it inside the app, so it is drawn and waiting; the game does not show the row until something is
 * built behind it (lib/star/settings/look.ts DELETE_ACCOUNT_READY). `onDelete` is where that goes.
 */
import { useState } from "react";
import SaveMessage from "../careers/SaveMessage";
import { MessageIcon } from "../careers/SaveMessage";

const DAYS = 30;
export default function DeleteAccount({ careers, onKeep, onDelete }: { careers: string | null; onKeep: () => void; onDelete?: () => Promise<boolean> }) {
  const [at, setAt] = useState<"page" | "sure" | "done">("page");
  if (at === "done") return (
    <div className="kst-delete" data-delete="done"><span className="yc-msg-icon"><MessageIcon icon="bin" /></span><h2 className="mm-display">Your account is closed</h2>
      <p>Changed your mind? Sign in within {DAYS} days and everything comes back. After that it is gone for good.</p>
      <button type="button" className="kst-gold" onClick={onKeep}><span>OK</span></button></div>
  );
  return (
    <div className="kst-delete" data-delete="page">
      <h2 className="mm-display">This deletes</h2>
      <ul>
        <li>{careers ? `All your careers, ${careers} too` : "All your careers"}</li>
        <li>Your Hall of Fame</li>
        <li>Your Knowitball name, XP and tierlists</li>
        <li>Any gems you have left</li>
      </ul>
      <button type="button" className="kst-gold" onClick={onKeep}><span>Keep my account</span></button>
      <button type="button" className="kst-quiet kst-quiet-bad" onClick={() => setAt("sure")}>Delete my account</button>
      {at === "sure" && <SaveMessage m={{ id: "delete", icon: "bin", title: "Delete it all?", safe: `You have ${DAYS} days to change your mind. Then it is gone for good.`, main: "Delete my account", quiet: "Keep my account" }}
        onMain={() => { void (onDelete?.() ?? Promise.resolve(true)).then((ok) => setAt(ok ? "done" : "page")); }} onQuiet={() => setAt("page")} />}
    </div>
  );
}
