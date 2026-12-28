"use client";

/**
 * GuestSaveCard: "Save with Google" that is always there, in the saves list (Settings and the main menu's Load), for a
 * player who is not signed in: a guest on this device or on a guest account (cards C1, C2). The pop-up
 * (GuestSavePrompt.tsx) comes only at its own moments; this one never goes away and never comes up by itself.
 */
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { guestAccountsOn, isGuestUser } from "@/lib/guest/config";
import { deviceGuestHere } from "@/lib/guest/deviceGuest";
import { SIGN_IN_CANS } from "@/lib/guest/bringIn";
import { xpWaiting } from "@/lib/guest/xpBank";
import { signInFromDevice, upgradeGuestWithGoogle } from "@/lib/guest/start";
import { ANON_SCOPE } from "@/lib/star/storage";
import { XP_AWARDS } from "@/lib/xp";
import BackupCard from "@/components/star/BackupCard";

/** Every reason, in one short line. */
export function guestSaveNote(xp: number): string {
  return `Free. Play them on any device, and get ${SIGN_IN_CANS} energy cans and ${xp > 0 ? `the ${xp} Knowitball XP you've earned` : `${XP_AWARDS.daily_login} Knowitball XP every day you play`}.`;
}

export default function GuestSaveCard({ scope }: { scope?: string }) {
  const [guest, setGuest] = useState<null | "device" | "account">(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (scope === ANON_SCOPE || !guestAccountsOn()) { setGuest(scope === ANON_SCOPE && deviceGuestHere() ? "device" : null); return; }
    let live = true;
    // This browser's own login, no question to the server.
    createClient().auth.getSession().then(({ data }) => { if (live) setGuest(isGuestUser(data.session?.user) ? "account" : null); }).catch(() => {});
    return () => { live = false; };
  }, [scope]);
  if (!guest) return null;
  const save = async () => {
    setBusy(true); setError(null);
    const r = await (guest === "device" ? signInFromDevice : upgradeGuestWithGoogle)(window.location.pathname, "settings");
    if (r && !r.ok) { setBusy(false); setError(r.message); }
    else window.setTimeout(() => setBusy(false), 4000);
  };
  return (
    <BackupCard title="Save your careers" note={guestSaveNote(xpWaiting(scope ?? ANON_SCOPE))}
      button="Save with Google" onPress={save} busy={busy} error={error} />
  );
}
