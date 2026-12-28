"use client";

/**
 * GuestSaveCard: "Save with Google" that is always there, in Settings → Saves,
 * for a player on a guest account (card C2). The pop-up (GuestSavePrompt.tsx)
 * comes only at its own moments; the ad pages promise "save it with Google any
 * time", and this is that. Nothing at all for anyone who is not a guest, or
 * while guest play is off.
 */
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { guestAccountsOn, isGuestUser } from "@/lib/guest/config";
import { upgradeGuestWithGoogle } from "@/lib/guest/start";
import BackupCard from "@/components/star/BackupCard";

export default function GuestSaveCard() {
  const [guest, setGuest] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!guestAccountsOn()) return;
    let live = true;
    // This browser's own login, no question to the server.
    createClient().auth.getSession().then(({ data }) => { if (live) setGuest(isGuestUser(data.session?.user)); }).catch(() => {});
    return () => { live = false; };
  }, []);
  if (!guest) return null;
  const save = async () => {
    setBusy(true); setError(null);
    const r = await upgradeGuestWithGoogle(window.location.pathname, "settings");
    if (r && !r.ok) { setBusy(false); setError(r.message); }
  };
  return (
    <BackupCard title="Save your careers" note="You're playing as a guest. Clear this browser and they're gone. Free, one tap."
      button="Save with Google" onPress={save} busy={busy} error={error} />
  );
}
