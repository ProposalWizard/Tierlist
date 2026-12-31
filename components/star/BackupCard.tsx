"use client";

/**
 * BackupCard: "keep these careers safe" on Settings → Account and saves inside the phone app, in that page's look
 * (settings.css .kst-sign). The picture alone; components/app/AppBackupCard.tsx fills it.
 */
import type { ReactNode } from "react";
import { AppleMark, GoogleMark } from "@/components/star/menu/SignInMarks";

export default function BackupCard({ title, note, button, onPress, onApple, busy = false, busyWords = "Opening Google…", error, children }: {
  title: string;
  note: string;
  /** Absent = no button (the careers are already safe). */
  button?: string;
  onPress?: () => void;
  /** Sign in with Apple, above the Google button (lib/auth/signInPlaces.ts says when). Absent = not offered. */
  onApple?: () => void;
  busy?: boolean;
  busyWords?: string;
  error?: string | null;
  children?: ReactNode;
}) {
  return (
    <section data-backup-card className="kst-sign kst-backup">
      <h2 className="mm-display">{title}</h2>
      <p>{note}</p>
      {onApple && <button type="button" className="kst-gold" onClick={onApple} disabled={busy} data-backup-apple><span><AppleMark size={20} />Sign in with Apple</span></button>}
      {button && <button type="button" className="kst-gold" onClick={onPress} disabled={busy}><span><GoogleMark />{busy ? busyWords : button}</span></button>}
      {error && <p role="alert" className="kst-code-bad">{error}</p>}
      {children}
    </section>
  );
}
