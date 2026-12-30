"use client";

/**
 * SIGN IN TO PLAY (card C1): the first thing a signed-out player sees: the game's own title picture (the opening's
 * last pose, the main menu's look), so "Tap to start" fades onto the same golden ball with one gold button on it.
 *
 * What it shows depends on the place (lib/auth/signInPlaces.ts, the one table): the website, the iPhone app, the
 * Android app. A computer gets the same choices laid out wide, title and buttons on the left, the cup on the right
 * (signIn.css). In the apps the gold button is always Play now: nobody needs an account there.
 *
 * Google (and Apple, once switched on) go straight to their own page, the way /auth does. Accounts made with an email
 * keep their way in: "Sign in with email" opens /auth.
 * `guest`: Play now (components/guest/GuestPlayButton.tsx). Nobody has to sign in first (Harry, 28 Dec 2026).
 */
import { useEffect, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { useIntroGate } from "@/lib/star/loading/introGate";
import { PROVIDER_NAME, appleSignInOn, signInPlan, type Provider, type SignInPlace } from "@/lib/auth/signInPlaces";
import { pitchFont } from "@/components/star/ui/pitchFont";
import { IconBackdrop } from "./IconBackdrop";
import { ProviderMark } from "./SignInMarks";
import "./signIn.css";

export default function SignInScreen({ next, guest, place = "web", onPlay, back, preview }: {
  next: string;
  guest?: ReactNode;
  place?: SignInPlace;
  /** The phone apps' Play now, and the quiet way past with `back`. */
  onPlay?: () => void;
  /** An account has careers in this browser, or a guest opened this from the game (lib/auth/signInPlaces.ts). */
  back?: "account-here" | "from-game";
  /** The test page only: draw it with a switch on or off, whatever this build says. */
  preview?: { apple?: boolean };
}) {
  const shown = useIntroGate();
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inApp = place !== "web";
  // In an app this screen is only drawn while the app's own sign-in is built in (app/star-dev/page.tsx).
  const plan = signInPlan(place, { guest: !!guest, apple: preview?.apple ?? appleSignInOn(), appSignIn: true, back });

  useEffect(() => {
    if (!inApp) return;
    let off = () => {};
    void import("@/lib/app/backup").then((m) => { off = m.onAppSignIn((e) => { setBusy(null); setError(e.error ?? null); }); });
    return () => off();
  }, [inApp]);

  const signIn = async (provider: Provider) => {
    if (busy) return;
    setBusy(provider); setError(null);
    const failed = `Couldn't open ${PROVIDER_NAME[provider]}. Try again.`;
    try {
      if (inApp) {
        const why = await (await import("@/lib/app/backup")).startAppSignIn(provider);
        if (why) { setBusy(null); setError(why); return; }
      } else {
        const { error: e } = await createClient().auth.signInWithOAuth({
          provider,
          options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
        });
        if (e) throw e;
      }
      // the page is on its way; if the player comes straight back, the button works again
      window.setTimeout(() => setBusy(null), inApp ? 8000 : 4000);
    } catch { setBusy(null); setError(failed); }
  };
  const words = (p: Provider) => (busy === p ? `Opening ${PROVIDER_NAME[p]}` : `Sign in with ${PROVIDER_NAME[p]}`);
  const free = <p className="mm-signin-free">{plan.line}<small className={plan.smallWide ? "mm-narrow" : undefined}>{plan.small}</small>{plan.smallWide && <small className="mm-wide">{plan.smallWide}</small>}</p>;

  return (
    <main className={`mm-root mm-signin ${pitchFont.variable}`} data-mm-tier="first" data-mm-in={shown ? "" : undefined} data-sign-in={place}>
      <IconBackdrop />
      <header className="mm-title">
        <div className="mm-caps">Knowitball</div>
        <h1 className="mm-display">Road to the<span>Golden Ball</span></h1>
      </header>
      <div className="mm-menu">
        <div className="mm-headline">Every legend starts here</div>
        {plan.gold !== "play" ? (
          <button type="button" className="mm-continue mm-rise mm-solo" onClick={() => signIn(plan.gold as Provider)} disabled={!!busy} data-sign-in-google>
            <span className="mm-gold"><i className="mm-shine" aria-hidden /><ProviderMark id={plan.gold} />{words(plan.gold)}</span>
          </button>
        ) : guest && !inApp ? <div className="mm-guest">{guest}</div> : (
          <button type="button" className="mm-continue mm-rise mm-solo" onClick={onPlay} data-app-play>
            <span className="mm-gold"><i className="mm-shine" aria-hidden />Play now</span>
          </button>
        )}
        {error && <p className="mm-signin-error" role="alert">{error}</p>}
        {(plan.gold !== "play" || inApp) && free}
        {plan.others.length > 0 && (
          <div className="mm-signin-others">
            {plan.others.map((p) => (
              <button key={p} type="button" className="mm-signin-second" onClick={() => signIn(p)} disabled={!!busy} data-sign-in-google={p === "google" ? "" : undefined} data-sign-in-apple={p === "apple" ? "" : undefined}>
                <ProviderMark id={p} />{words(p)}
              </button>
            ))}
          </div>
        )}
        {plan.past && onPlay && <button type="button" className="mm-signin-past" onClick={onPlay} data-play-without>{plan.past}</button>}
        {plan.email && <a className="mm-signin-email" href={`/auth?next=${encodeURIComponent(next)}`}>Sign in with email</a>}
      </div>
    </main>
  );
}
