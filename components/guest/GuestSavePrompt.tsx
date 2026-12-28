"use client";

/**
 * components/guest/GuestSavePrompt.tsx — "Save your career — sign in with
 * Google", for a player on a guest account (lib/guest/config.ts).
 *
 * WHEN (lib/guest/promptSchedule.ts):
 *   - days 0 to 6 of the guest account: two moments, each shown once (Later
 *     remembers it): after the first match, after the first season;
 *   - day 7 onwards (Harry, 25 Oct 2026: "prompted every day, maybe 7 days"):
 *     once a day, the first time the game opens that day, with a small
 *     "Guest · day N" note. Later closes it until tomorrow. No lock-out;
 *   - straight away when Google said the account is already taken
 *     (?guest_link=taken from /auth/callback).
 *
 * It lives inside the career's home shell (app/star-dev/page.tsx, next to the
 * Player of the Month pop-up), so it never covers a match.
 *
 * GuestSaveSheet is the picture alone, so the test page (/star-guest-dev) can
 * show every version without an account.
 */

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { GoogleMark } from "@/components/star/menu/SignInMarks";
import { pitchFont } from "@/components/star/ui/pitchFont";
import "@/components/star/menu/mainMenu.css";
import "@/components/star/menu/signIn.css";
import "./guestSave.css";
import type { CareerState } from "@/lib/star/types";
import { guestAccountsOn, isGuestUser } from "@/lib/guest/config";
import { signInToExistingAccount, track, upgradeGuestWithGoogle } from "@/lib/guest/start";
import { DAILY_FROM_DAY, guestAgeDays, localDayKey, pickGuestPrompt, type GuestMilestone } from "@/lib/guest/promptSchedule";

export type GuestSaveVariant = GuestMilestone | "daily" | "taken";

/** Few words on purpose (Harry, 28 Dec 2026: "could look slightly cleaner"): what to do, and the one reason. */
const COPY: Record<GuestSaveVariant, { title: string; body: string; button: string }> = {
  "first-match": { title: "Save your career", body: "Right now it's only on this device.", button: "Save with Google" },
  "first-season": { title: "Keep this career", body: "A whole season, only on this device.", button: "Save with Google" },
  daily: { title: "Save your career", body: "Clear your browser and it's gone.", button: "Save with Google" },
  taken: { title: "You have an account", body: "Sign in to it and this career comes too.", button: "Sign in" },
};

/** The card, in the golden sign-in screen's look: the ball rising out of it, one gold button, Later. Styles: guestSave.css. */
export function GuestSaveSheet({ variant, day, playerLine, busy, error, onSave, onExisting, onLater }: {
  variant: GuestSaveVariant;
  /** The daily card's "Guest · day N". */
  day?: number;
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
  const small = taken ? "That Google account is taken" : variant === "daily" && day !== undefined ? `Guest · day ${day}` : playerLine;
  return (
    <div className={`mm-root gs-root ${pitchFont.variable}`} data-mm-in="" data-guest-save={variant} role="dialog" aria-modal="true" aria-labelledby="guest-save-title">
      <div className="gs-card">
        <div className="gs-art" aria-hidden><i className="gs-scene" /><i className="gs-ball" /><i className="gs-fade" /></div>
        <div className="gs-body">
          {small && <div className="mm-caps gs-small">{small}</div>}
          <h2 id="guest-save-title" className="mm-display gs-title">{c.title}</h2>
          <p className="gs-line">{c.body}</p>
          {error && <p className="mm-signin-error gs-error" role="alert">{error}</p>}
          <button type="button" className="mm-continue mm-solo" disabled={busy} onClick={taken ? onExisting : onSave}>
            <span className="mm-gold"><i className="mm-shine" aria-hidden /><GoogleMark />{busy ? "Opening Google" : c.button}</span>
          </button>
          {taken && <button type="button" className="gs-link" disabled={busy} onClick={onSave}>Use another Google account</button>}
          <button type="button" className="gs-link" onClick={onLater}>{variant === "daily" ? "Tomorrow" : "Later"}</button>
        </div>
      </div>
    </div>
  );
}

/** Careers whose first match has been counted on this device. */
const FIRST_MATCH_KEY = "kib-first-match-counted-v1";
/**
 * "How many reach a first match", guests against players with an account (card
 * C2's own question): one PostHog event per career, only while guest play is on.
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

const DISMISS_KEY = "kib-guest-prompt-seen-v1";
/** userId → the local day the daily card last showed. */
const DAILY_KEY = "kib-guest-prompt-daily-v1";

function readMap<T>(key: string): Record<string, T> {
  try { return JSON.parse(localStorage.getItem(key) ?? "{}") as Record<string, T>; } catch { return {}; }
}
function seenFor(userId: string): GuestMilestone[] {
  const v = readMap<GuestMilestone[]>(DISMISS_KEY)[userId];
  return Array.isArray(v) ? v : [];
}
function markSeen(userId: string, v: GuestMilestone): void {
  try {
    const all = readMap<GuestMilestone[]>(DISMISS_KEY);
    all[userId] = Array.from(new Set([...(all[userId] ?? []), v]));
    localStorage.setItem(DISMISS_KEY, JSON.stringify(all));
  } catch { /* shown again next time: harmless */ }
}
function lastDailyFor(userId: string): string | null {
  const v = readMap<string>(DAILY_KEY)[userId];
  return typeof v === "string" ? v : null;
}
function markDaily(userId: string, day: string): void {
  try {
    const all = readMap<string>(DAILY_KEY);
    all[userId] = day;
    localStorage.setItem(DAILY_KEY, JSON.stringify(all));
  } catch { /* shown again on the next open: harmless */ }
}

/** Which moment this career has reached, newest first. */
export function guestMilestone(career: Pick<CareerState, "careerStats" | "seasonHistory"> | null): GuestMilestone | null {
  if (!career) return null;
  if ((career.seasonHistory?.length ?? 0) >= 1) return "first-season";
  if ((career.careerStats?.appearances ?? 0) >= 1) return "first-match";
  return null;
}

export default function GuestSavePrompt({ career }: { career: CareerState | null }) {
  const on = guestAccountsOn();
  const [guestId, setGuestId] = useState<string | null>(null);
  const [ageDays, setAgeDays] = useState<number | null>(null);
  const [taken, setTaken] = useState(false);
  const [closed, setClosed] = useState<GuestMilestone | null>(null);
  /** The daily card, decided once when the game opens (and recorded at once, so it is once a day). */
  const [daily, setDaily] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Whoever is signed in, guest or not: only for counting first matches. */
  const [who, setWho] = useState<{ id: string; guest: boolean } | null>(null);
  useEffect(() => { if (on && who && career) countFirstMatch(career, who.id, who.guest); }, [on, who, career]);

  useEffect(() => {
    if (!on) return;
    let live = true;
    createClient().auth.getUser().then(({ data: { user } }) => {
      if (!live || !user) return;
      setWho({ id: user.id, guest: isGuestUser(user) });
      if (!isGuestUser(user)) return;
      setGuestId(user.id);
      const now = Date.now();
      const age = guestAgeDays(user.created_at, now);
      setAgeDays(age);
      const today = localDayKey(now);
      const pick = pickGuestPrompt({ milestone: null, seen: [], ageDays: age, lastDaily: lastDailyFor(user.id), today });
      if (pick?.kind === "daily") { markDaily(user.id, today); setDaily(pick.day); }
      const params = new URLSearchParams(window.location.search);
      if (params.get("guest_link") === "taken") {
        setTaken(true);
        params.delete("guest_link");
        const q = params.toString();
        window.history.replaceState(null, "", window.location.pathname + (q ? `?${q}` : ""));
      }
    }).catch(() => {});
    return () => { live = false; };
  }, [on]);

  if (!on || !guestId) return null;
  let variant: GuestSaveVariant | null = null;
  if (taken) variant = "taken";
  else if (daily !== null) variant = "daily";
  else if (ageDays === null || ageDays < DAILY_FROM_DAY) {
    // Days 0 to 6: the two moments. (Day 7+ is daily only, decided above.)
    const m = guestMilestone(career);
    const pick = pickGuestPrompt({ milestone: m, seen: seenFor(guestId), ageDays, lastDaily: null, today: "" });
    if (pick?.kind === "milestone" && closed !== pick.milestone) variant = pick.milestone;
  }
  if (!variant) return null;

  const s = career?.careerStats;
  const name = career ? `${career.player.firstName} ${career.player.lastName}` : "";
  const playerLine = career && s
    ? `${name} · ${s.appearances} game${s.appearances === 1 ? "" : "s"} · ${s.goals} goal${s.goals === 1 ? "" : "s"}`
    : undefined;

  const later = () => {
    track("guest_prompt_later", { variant, day: ageDays });
    if (variant === "taken") setTaken(false);
    else if (variant === "daily") setDaily(null);
    else if (variant) { markSeen(guestId, variant); setClosed(variant); }
  };
  const save = async () => {
    setBusy(true); setError(null);
    const r = await upgradeGuestWithGoogle(window.location.pathname, variant ?? "prompt");
    if (r && !r.ok) { setBusy(false); setError(r.message); }
  };
  const existing = async () => {
    setBusy(true); setError(null);
    await signInToExistingAccount(window.location.pathname);
  };

  return <GuestSaveSheet variant={variant} day={daily ?? undefined} playerLine={playerLine} busy={busy} error={error} onSave={save} onExisting={existing} onLater={later} />;
}
