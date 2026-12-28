"use client";

/**
 * BackupCard: the blue "keep these careers safe" card at the top of Settings → Saves.
 * The picture alone. Who fills it: components/guest/GuestSaveCard.tsx (a guest on the
 * website, card C2) and components/app/AppBackupCard.tsx (the phone app, card C4).
 */
import type { ReactNode } from "react";
import { AppleMark } from "@/components/star/menu/SignInMarks";

/** Google's mark, on a white button. */
export function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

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
    <section data-backup-card className="mt-2 rounded-xl p-3" style={{ background: "linear-gradient(180deg, rgba(37,99,235,.34), rgba(30,58,138,.34))", boxShadow: "inset 0 0 0 1px rgba(96,165,250,.55), inset 0 1px 0 rgba(255,255,255,.1)" }}>
      <h3 className="text-[14px] font-black leading-tight text-white">{title}</h3>
      <p className="mt-1 text-[12px] font-semibold leading-snug text-white">{note}</p>
      {onApple && (
        <button type="button" onClick={onApple} disabled={busy} data-backup-apple
          className="kib-press mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-white px-3 text-[13px] font-black text-gray-900 disabled:opacity-60">
          <AppleMark size={18} />
          Sign in with Apple
        </button>
      )}
      {button && (
        <button
          type="button"
          onClick={onPress}
          disabled={busy}
          className="kib-press mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-white px-3 text-[13px] font-black text-gray-900 disabled:opacity-60"
        >
          <GoogleG />
          {busy ? busyWords : button}
        </button>
      )}
      {error && <p role="alert" className="mt-2 text-[12px] font-black leading-snug text-amber-200">{error}</p>}
      {children}
    </section>
  );
}
