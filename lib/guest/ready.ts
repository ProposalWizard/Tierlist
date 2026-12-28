/**
 * lib/guest/ready.ts: IS GUEST PLAY READY TO SWITCH ON? (card C2: with the open
 * beta, day 31). The list on /star-guest-dev, in the order to do it.
 *
 * Pure: the facts come from GET /api/admin/guest-ready (read only), so
 * tests/star/guestReady.mts can check the list without a server.
 */
import { modeLocksGame, type LaunchMode } from "@/lib/beta/launchMode";

export interface GuestFacts {
  /** NEXT_PUBLIC_GUEST_ACCOUNTS is "on" in this build. */
  switchOn: boolean;
  /** NEXT_PUBLIC_TURNSTILE_SITE_KEY is set in this build. */
  siteKey: boolean;
  /** Supabase "Allow anonymous sign-ins". null = couldn't ask. */
  anonymousOn: boolean | null;
  /** guest_accounts.sql has run (its account_campaigns table is there). null = couldn't ask. */
  sqlRun: boolean | null;
  mode: LaunchMode;
}

export type StepState = "done" | "todo" | "unknown" | "by hand";
export interface GuestStep { id: string; name: string; how: string; state: StepState }

const seen = (v: boolean | null): StepState => (v === null ? "unknown" : v ? "done" : "todo");

export function guestSteps(f: GuestFacts): GuestStep[] {
  return [
    { id: "cron", name: "Nightly tidy tool", state: f.sqlRun ? "done" : "by hand", how: "Supabase, Database, Extensions: switch on pg_cron. Do it before the next step." },
    { id: "sql", name: "Database step", state: seen(f.sqlRun), how: "Run supabase/migrations/guest_accounts.sql in the Supabase SQL Editor." },
    { id: "key", name: "Bot check on the site", state: seen(f.siteKey), how: "Cloudflare, Turnstile, Add widget. Put its site key in Vercel as NEXT_PUBLIC_TURNSTILE_SITE_KEY, then redeploy." },
    { id: "secret", name: "Bot check in Supabase", state: "by hand", how: "Only after that redeploy: Supabase, Authentication, Bot and abuse protection, Turnstile, paste the secret key." },
    { id: "anonymous", name: "Guests allowed", state: seen(f.anonymousOn), how: "Supabase, Authentication, Sign In / Providers: Allow anonymous sign-ins." },
    { id: "linking", name: "Save with Google allowed", state: "by hand", how: "Supabase, Authentication, Sign In / Providers: Allow manual linking. Without it guests can't save with Google." },
    { id: "limit", name: "Room for launch day", state: "by hand", how: "Supabase, Authentication, Rate Limits: anonymous sign-ins start at 30 an hour for one internet address. A school or a phone network shares one, so raise it." },
    { id: "switch", name: "The switch", state: seen(f.switchOn), how: "Vercel: NEXT_PUBLIC_GUEST_ACCOUNTS=on, then redeploy. Safe to do early: nothing shows until the open beta." },
    { id: "beta", name: "Open beta", state: modeLocksGame(f.mode) ? "todo" : "done", how: "Admin, Launch: Open beta. While the game is locked, guests and the ad pages see the lock page." },
    { id: "phone", name: "One real test on a phone", state: "by hand", how: "Open the game signed out, Play now, one match, Save with Google. The same career must still be there." },
  ];
}

/** What a player meets right now, in one line. */
export function guestNow(f: GuestFacts): string {
  if (!f.switchOn) return "Off. Nobody can play as a guest.";
  if (modeLocksGame(f.mode)) return "Switched on, and waiting: it opens by itself with the open beta.";
  if (f.anonymousOn === false) return "Switched on, but Supabase refuses guests: Play now asks them to sign in.";
  return "On. Anyone can play with one tap.";
}
