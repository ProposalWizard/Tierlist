"use client";

/**
 * components/guest/GuestSavePrompt.tsx — "Save your career" with one good reason on it, for a player who is not signed
 * in: a guest on this device (lib/guest/deviceGuest.ts) or on a guest account (lib/guest/config.ts).
 *
 * WHEN (lib/guest/promptSchedule.ts): on Home only, at most once a session: after the first win, after the first
 * season, and now and then after Today's goal. Straight away when Google said the account is already taken
 * (?guest_link=taken from /auth/callback). Later is always there.
 *
 * WHAT IT GIVES: saves on every device; 2 energy cans the first time (lib/guest/bringIn.ts); the Knowitball XP earned
 * so far (lib/guest/xpBank.ts); 150 a day from then on (lib/guest/dailyLogin.ts). One of them on each card.
 *
 * It lives inside the career's home shell (app/star-dev/page.tsx, next to the Player of the Month pop-up), so it never
 * covers a match. GuestSaveSheet is the picture alone, for the test page (/star-guest-dev).
 */

import { useEffect, useState, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { GoogleMark } from "@/components/star/menu/SignInMarks";
import { pitchFont } from "@/components/star/ui/pitchFont";
import KibCanIcon from "@/components/star/KibCanIcon";
import { KIB_CANS } from "@/lib/star/shopData";
import { GoldButton } from "@/components/star/careers/SaveMessage";
import { YouArt } from "@/components/star/careers/pictures";
import "@/components/star/menu/signIn.css";
import "./guestSave.css";
import { XP_AWARDS } from "@/lib/xp";
import type { CareerState } from "@/lib/star/types";
import { utcDate } from "@/lib/star/realGoalDaily";
import { ANON_SCOPE } from "@/lib/star/storage";
import { guestAccountsOn, isGuestUser, noSignUpNeeded } from "@/lib/guest/config";
import { deviceGuestHere } from "@/lib/guest/deviceGuest";
import { SIGN_IN_CANS } from "@/lib/guest/bringIn";
import { xpWaiting } from "@/lib/guest/xpBank";
import { signInFromDevice, signInToExistingAccount, track, upgradeGuestWithGoogle } from "@/lib/guest/start";
import { guestMoments, pickGuestPrompt, type GuestMoment } from "@/lib/guest/promptSchedule";

export type GuestSaveVariant = GuestMoment | "taken";

/** Few words on purpose (Harry, 28 Dec 2026: "could look slightly cleaner"): what to do, one reason, one reward. */
const COPY: Record<GuestSaveVariant, { title: string; body: string; button: string }> = {
  "first-win": { title: "Save your career", body: "Then play it on any device.", button: "Save with Google" },
  "first-season": { title: "Keep this career", body: "Your seasons level up your Knowitball profile.", button: "Save with Google" },
  "daily-goal": { title: "Get more each day", body: "Sign in and every day you play levels up your Knowitball profile.", button: "Sign in with Google" },
  taken: { title: "You have an account", body: "Sign in to it and this career comes too.", button: "Sign in" },
};

/** One reward, drawn: the can, or the gold XP coin. */
export function Reward({ kind, children }: { kind: "cans" | "xp"; children: ReactNode }) {
  return (
    <span className="gs-reward" data-reward={kind}>
      {kind === "cans" ? <KibCanIcon can={KIB_CANS[0]} className="h-9 w-6" /> : <i className="gs-xp" aria-hidden>XP</i>}
      <b>{children}</b>
    </span>
  );
}

/** The one save card (components/star/careers/careers.css YOUR GROUND): him at his ground across the top, or the golden
 *  ball before there is a career. Only the reward is this file's own (guestSave.css). */
export function GoldenCard({ id, small, title, career, children }: { id: string; small?: ReactNode; title: string; career?: CareerState | null; children: ReactNode }) {
  return (
    <div className={`yc-over ${pitchFont.variable}`} data-guest-save={id} role="dialog" aria-modal="true" aria-labelledby="guest-save-title">
      <div className="yc-msg gs-card" data-art="">
        <div className="yc-art" aria-hidden>{career ? <YouArt career={career} /> : <i className="gs-ball" />}</div>
        <h2 id="guest-save-title" className="mm-display">{title}</h2>
        {small && <p className="gs-small">{small}</p>}
        {children}
      </div>
    </div>
  );
}

export function GuestSaveSheet({ variant, career, xp = 0, playerLine, busy, error, onSave, onExisting, onLater }: {
  variant: GuestSaveVariant;
  /** The career on the card. */
  career?: CareerState | null;
  /** Knowitball XP waiting on this device (the season card). */
  xp?: number;
  /** e.g. "Jay Carter · 1 game · 1 goal" */
  playerLine?: string;
  busy?: boolean;
  error?: string | null;
  onSave: () => void;
  onExisting: () => void;
  onLater: () => void;
}) {
  const c = COPY[variant];
  const taken = variant === "taken";
  return (
    <GoldenCard id={variant} career={career} small={taken ? "That Google account is taken" : playerLine} title={c.title}>
      <p className="gs-line">{c.body}</p>
      {!taken && (variant === "first-win" ? <Reward kind="cans">+{SIGN_IN_CANS} energy cans</Reward>
        : variant === "first-season" && xp > 0 ? <Reward kind="xp">{xp} XP waiting for you</Reward>
          : <Reward kind="xp">+{XP_AWARDS.daily_login} XP every day</Reward>)}
      {error && <p className="gs-error" role="alert">{error}</p>}
      <GoldButton id="save" disabled={busy} onClick={taken ? onExisting : onSave}><GoogleMark />{busy ? "Opening Google" : c.button}</GoldButton>
      {taken && <button type="button" className="kst-quiet" disabled={busy} onClick={onSave}>Use another Google account</button>}
      <button type="button" className="kst-quiet" onClick={onLater}>Later</button>
    </GoldenCard>
  );
}

/** Careers whose first match has been counted on this device. */
const FIRST_MATCH_KEY = "kib-first-match-counted-v1";
/**
 * "How many reach a first match", guests against players with an account (card
 * C2's own question): one PostHog event per career.
 */
function countFirstMatch(career: CareerState, userId: string, isGuest: boolean): void {
  if ((career.careerStats?.appearances ?? 0) < 1 || (career.seasonHistory?.length ?? 0) > 0) return;
  const id = `${userId}|${career.player.firstName}|${career.player.lastName}|${career.player.startYear ?? ""}`;
  try {
    const done = readMap<number>(FIRST_MATCH_KEY);
    if (done[id]) return;
    localStorage.setItem(FIRST_MATCH_KEY, JSON.stringify({ ...done, [id]: 1 }));
  } catch { return; }
  track("first_match_played", { is_guest: isGuest });
}

const count = (n: number, what: string) => `${n} ${what}${n === 1 ? "" : "s"}`;

const SEEN_KEY = "kib-guest-prompt-seen-v1";
/** who → when the Today's goal card last showed. */
const GOAL_KEY = "kib-guest-prompt-goal-v1";
const SESSION_KEY = "kib-guest-asked";

function readMap<T>(key: string): Record<string, T> {
  try { return JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, T>; } catch { return {}; }
}
function put<T>(key: string, who: string, v: T): void {
  try { localStorage.setItem(key, JSON.stringify({ ...readMap<T>(key), [who]: v })); } catch { /* shown again another day: harmless */ }
}
let askedNow = false;
function askedThisSession(): boolean {
  try { return askedNow || sessionStorage.getItem(SESSION_KEY) === "1"; } catch { return askedNow; }
}
function noteAsked(): void {
  askedNow = true;
  try { sessionStorage.setItem(SESSION_KEY, "1"); } catch { /* this page load remembers */ }
}

export default function GuestSavePrompt({ career, scope, home }: {
  career: CareerState | null;
  /** Whose saves are open (page.tsx scopeRef). */
  scope: string;
  /** Home is on screen, with nothing else over it. */
  home: boolean;
}) {
  const on = noSignUpNeeded();
  /** Who is asked: "device" (no account), a guest account's id, or nobody. */
  const [guest, setGuest] = useState<string | null>(null);
  const [show, setShow] = useState<GuestSaveVariant | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!on) return;
    if (scope === ANON_SCOPE) { setGuest(deviceGuestHere() ? "device" : null); return; }
    if (!guestAccountsOn()) return;
    let live = true;
    createClient().auth.getUser().then(({ data: { user } }) => {
      if (!live || !isGuestUser(user)) return;
      setGuest(user!.id);
      const params = new URLSearchParams(window.location.search);
      if (params.get("guest_link") !== "taken") return;
      setShow("taken");
      params.delete("guest_link");
      const q = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (q ? `?${q}` : ""));
    }).catch(() => {});
    return () => { live = false; };
  }, [on, scope]);

  useEffect(() => { if (on && career && (guest || scope !== ANON_SCOPE)) countFirstMatch(career, guest ?? scope, !!guest); }, [on, career, guest, scope]);

  // The moment is picked once and then stays up until it is answered; it counts as shown as soon as it shows.
  useEffect(() => {
    if (!guest || !home || show) return;
    const now = Date.now(), seen = readMap<string[]>(SEEN_KEY)[guest] ?? [];
    const pick = pickGuestPrompt({ moments: guestMoments(career, utcDate(now)), seen, lastDailyGoal: readMap<number>(GOAL_KEY)[guest] ?? null, askedThisSession: askedThisSession(), now });
    if (!pick) return;
    noteAsked();
    if (pick === "daily-goal") put(GOAL_KEY, guest, now); else put(SEEN_KEY, guest, [...seen, pick]);
    track("guest_prompt_shown", { variant: pick });
    setShow(pick);
  }, [guest, home, show, career]);

  if (!on || !guest || !show || !home) return null;

  const s = career?.careerStats;
  const name = career ? `${career.player.firstName} ${career.player.lastName}` : "";
  const playerLine = career && s
    ? [name, count(s.appearances, "game"), s.goals > 0 ? count(s.goals, "goal") : s.assists > 0 ? count(s.assists, "assist") : ""].filter(Boolean).join(" · ")
    : undefined;

  const later = () => { track("guest_prompt_later", { variant: show }); setShow(null); setError(null); };
  const save = async () => {
    setBusy(true); setError(null);
    const r = await (guest === "device" ? signInFromDevice : upgradeGuestWithGoogle)(window.location.pathname, show);
    if (r && !r.ok) { setBusy(false); setError(r.message); }
    else window.setTimeout(() => setBusy(false), 4000); // came straight back: the button works again
  };
  const existing = async () => {
    setBusy(true); setError(null);
    await signInToExistingAccount(window.location.pathname);
  };

  return <GuestSaveSheet variant={show} career={career} xp={xpWaiting(scope)} playerLine={playerLine} busy={busy} error={error} onSave={save} onExisting={existing} onLater={later} />;
}
