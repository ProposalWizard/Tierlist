"use client";

/**
 * AppBackupCard: "Back up your careers" in the phone app's Settings → Saves (card
 * C4). Only drawn while APP_SIGN_IN (lib/app/signInState.ts), which is OFF.
 */
import { useEffect, useState } from "react";
import BackupCard from "@/components/star/BackupCard";
import { readAppAccount, type AppAccount } from "@/lib/app/signInState";
import { appPlace, appProviders, type Provider } from "@/lib/auth/signInPlaces";
import { leaveAccount, onAppSignIn, startAppSignIn } from "@/lib/app/backup";

export function AppBackupView({ account, busy, error, providers = ["google"], onSignIn, onSignOut }: {
  account: AppAccount | null;
  busy?: boolean;
  error?: string | null;
  /** What this phone may offer: an iPhone only ever shows Google with Apple above it. None = no card. */
  providers?: Provider[];
  onSignIn: (p: Provider) => void;
  onSignOut: () => void;
}) {
  const [sure, setSure] = useState(false);
  if (!account || account.expired) {
    if (!providers.length) return null;
    return (
      <BackupCard
        title={account ? "Sign in again" : "Back up your careers"}
        note={account ? "Your careers are safe on this phone, but new progress is not being backed up." : "New phone? Sign in and carry on. Optional."}
        button="Sign in with Google" onPress={() => onSignIn("google")} onApple={providers.includes("apple") ? () => onSignIn("apple") : undefined} busyWords="Opening…" busy={busy} error={error} />
    );
  }
  return (
    <BackupCard title="Your careers are backed up" note={`${account.email ?? "Signed in"}. The same careers show on the website. No signal? Keep playing, they go up later.`}>
      <button
        type="button"
        onClick={() => { if (sure) onSignOut(); else setSure(true); }}
        className="kib-press mt-2 min-h-[44px] w-full rounded-lg px-3 text-[13px] font-black text-white"
        style={{ background: "rgba(3,7,18,.4)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.25)" }}
      >
        {sure ? "Tap again to stop backing up" : "Sign out"}
      </button>
      {sure && <p className="mt-1.5 text-[12px] font-semibold leading-snug text-white">Your careers stay on this phone and in your account.</p>}
    </BackupCard>
  );
}

export default function AppBackupCard() {
  const [account, setAccount] = useState<AppAccount | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    setAccount(readAppAccount());
    const off = onAppSignIn((e) => { setBusy(false); setError(e.error ?? null); setAccount(readAppAccount()); });
    // Closed Google without signing in: the button must work again.
    const back = () => { if (document.visibilityState === "visible") window.setTimeout(() => setBusy(false), 4000); };
    document.addEventListener("visibilitychange", back);
    return () => { off(); document.removeEventListener("visibilitychange", back); };
  }, []);
  const signIn = async (p: Provider) => {
    setBusy(true); setError(null);
    const why = await startAppSignIn(p);
    if (why) { setBusy(false); setError(why); return; }
    window.setTimeout(() => setBusy(false), 8000); // an iPhone's sheet never hides the page
  };
  const signOut = async () => { await leaveAccount(); window.location.reload(); };
  return <AppBackupView account={account} providers={appProviders(appPlace())} busy={busy} error={error} onSignIn={signIn} onSignOut={signOut} />;
}
