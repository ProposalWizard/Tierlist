"use client";

/**
 * SIGN IN TO PLAY (card C1): the first thing a signed-out player sees. It was a plain dark page with a ball and a
 * button; now it is the game's own title picture (the opening's last pose, the main menu's look), so "Tap to start"
 * fades onto the same golden ball with one gold button on it.
 *
 * The button goes straight to Google, the way the /auth page's own Google button does (same way back into the game).
 * Accounts made with an email keep their way in: "Sign in with email" opens /auth.
 * `guest`: guest play's own button (components/guest/GuestPlayButton.tsx), only while guest play is switched on.
 * It is then the gold one ("Play now"), and Google is the plain button under it for players who have an account.
 */
import { useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { useIntroGate } from "@/lib/star/loading/introGate";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { IconBackdrop } from "./IconBackdrop";
import "./signIn.css";

export default function SignInScreen({ next, guest }: { next: string; guest?: ReactNode }) {
  const shown = useIntroGate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const google = async () => {
    if (busy) return;
    setBusy(true); setError(false);
    try {
      const { error: e } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
      });
      if (e) throw e;
      // the page is on its way to Google; if the player comes straight back, the button works again
      window.setTimeout(() => setBusy(false), 4000);
    } catch { setBusy(false); setError(true); }
  };
  return (
    <main className={`mm-root mm-signin ${pitchFont.variable}`} data-mm-tier="first" data-mm-in={shown ? "" : undefined} data-sign-in>
      <IconBackdrop />
      <header className="mm-title">
        <div className="mm-caps">Knowitball</div>
        <h1 className="mm-display">Road to the<span>Golden Ball</span></h1>
      </header>
      <div className="mm-menu">
        <div className="mm-headline">Every legend starts here</div>
        {guest && <div className="mm-guest">{guest}</div>}
        {guest ? (
          <button type="button" className="mm-signin-second" onClick={google} disabled={busy} data-sign-in-google>
            <GoogleMark />{busy ? "Opening Google" : "Sign in with Google"}
          </button>
        ) : (
        <button type="button" className="mm-continue mm-rise mm-solo" onClick={google} disabled={busy} data-sign-in-google>
          <span className="mm-gold"><i className="mm-shine" aria-hidden /><GoogleMark />{busy ? "Opening Google" : "Sign in with Google"}</span>
        </button>
        )}
        {error && <p className="mm-signin-error" role="alert">Couldn&apos;t open Google. Try again.</p>}
        {!guest && <p className="mm-signin-free">Free to play. Sign in once.<small>Your career saves as you go, on every device.</small></p>}
        <a className="mm-signin-email" href={`/auth?next=${encodeURIComponent(next)}`}>Sign in with email</a>
      </div>
    </main>
  );
}

/** Google's mark on its white disc. */
function GoogleMark() {
  return (
    <span className="mm-google" aria-hidden>
      <svg width="20" height="20" viewBox="0 0 18 18" fill="none">
        <path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z" fill="#4285F4" />
        <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853" />
        <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" fill="#FBBC05" />
        <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58z" fill="#EA4335" />
      </svg>
    </span>
  );
}
