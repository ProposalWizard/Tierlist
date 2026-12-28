"use client";

/**
 * components/guest/GuestPlayButton.tsx — "Play now" on the game's signed-out
 * screen (components/star/menu/SignInScreen.tsx): the gold button, with Google
 * under it.
 *
 * `onDevice` (play first, card C1): straight into the game, the career kept in this browser. With guest accounts on
 * (lib/guest/config.ts) a tap makes one first, so it saves online too; if that can't be done they still play. An
 * account is only ever made on the TAP, never on page load, so a visitor who only looks (or a search-engine robot)
 * makes none.
 */

import { useState } from "react";
import { guestAccountsOn } from "@/lib/guest/config";
import { startGuest, track } from "@/lib/guest/start";

export default function GuestPlayButton({ onStarted, onDevice }: { onStarted?: () => void; onDevice?: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const go = async () => {
    if (busy) return;
    if (onDevice && !guestAccountsOn()) { track("guest_started", { on_device: true }); onDevice(); return; }
    setBusy(true); setError(null);
    const params = new URLSearchParams(window.location.search);
    const utm: Record<string, string> = {};
    params.forEach((v, k) => { if (k.startsWith("utm_")) utm[k] = v.slice(0, 200); });
    const r = await startGuest({ landing: window.location.pathname, utm })
      .catch(() => ({ ok: false as const, message: "No signal. Check your connection and try again." }));
    if (!r.ok) {
      if (onDevice) { track("guest_started", { on_device: true }); onDevice(); return; }
      setBusy(false); setError(r.message); return;
    }
    if (onStarted) onStarted(); else window.location.reload();
  };
  return (
    <>
      <button type="button" className="mm-continue mm-rise mm-solo" onClick={go} disabled={busy} data-guest-play>
        <span className="mm-gold"><i className="mm-shine" aria-hidden />{busy ? "Starting" : "Play now"}</span>
      </button>
      {error && <p className="mm-signin-error" role="alert">{error}</p>}
      <p className="mm-signin-free">Free. No sign-up.<small>Save it with Google whenever you like.</small></p>
    </>
  );
}
