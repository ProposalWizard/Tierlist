/**
 * middleware.ts  (Next.js root middleware)
 *
 * Runs on every request BEFORE the page/route handler.
 *
 * Responsibilities:
 *  1. Refresh the Supabase session cookie so users stay logged in
 *     across requests without needing a page reload.
 *  2. Protect /tierlist/* routes – redirect unauthenticated visitors
 *     to /auth.
 *
 * The actual session-refresh logic lives in lib/supabase/middleware.ts
 * to keep this file clean.
 */

import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { guestAccountsOn } from "@/lib/guest/config";
import { campaignFor } from "@/lib/campaigns";
import { RANKINGS_PAUSED, isRankingsPath } from "@/lib/rankingsPaused";
import { adPageLock, gameLockFor, LOCK_PATH } from "@/lib/beta/gate";

const SKIP_USERNAME_PREFIXES = [
  "/setup-username",
  "/auth",
  "/api",
  "/legal",
];

function shouldSkipUsernameCheck(pathname: string): boolean {
  for (let i = 0; i < SKIP_USERNAME_PREFIXES.length; i++) {
    const prefix = SKIP_USERNAME_PREFIXES[i];
    if (pathname === prefix || pathname.startsWith(prefix + "/")) return true;
  }
  return false;
}

export async function middleware(request: NextRequest) {
  // One login check per request (was two: updateSession asked Supabase, then
  // this file built a second client and asked again). updateSession refreshes
  // the cookie and says who is signed in.
  const { response, userId, isAnonymous } = await updateSession(request);
  const user = userId ? { id: userId } : null;

  const { pathname } = request.nextUrl;

  // Guest accounts (lib/guest/config.ts): a guest is a real Supabase user with
  // is_anonymous set. Everywhere outside Road to Ballon d'Or it counts as
  // signed out: no tierlist making, no username screen. With the switch off
  // no guest can exist, so this changes nothing today.
  const guest = isAnonymous;

  // Ad landing pages: /play/<campaign> shows app/campaign/[campaign] (the
  // address stays /play/...). Only for a slug in lib/campaigns.ts, so a
  // tierlist at /play/<id> is untouched; switch off = a 404 as before.
  if (guestAccountsOn()) {
    const m = /^\/play\/([a-z0-9-]+)\/?$/.exec(pathname);
    if (m && campaignFor(m[1])) {
      const url = request.nextUrl.clone();
      url.pathname = `/campaign/${m[1]}`;
      const shut = await adPageLock(); // coming soon / closed beta: the lock page, not a career nobody may play
      if (shut) { url.pathname = LOCK_PATH; url.search = `?mode=${shut}`; }
      const rewritten = NextResponse.rewrite(url);
      response.cookies.getAll().forEach((c) => rewritten.cookies.set(c));
      return rewritten;
    }
  }

  // The closed beta lock (Harry, 28 Nov 2026; lib/beta/gate.ts): in Coming
  // soon / Closed beta, Road to the Golden Ball's page shows the lock screen
  // unless you're let in (or an admin or tester). Only the game's page asks;
  // in Live and Open beta it costs nothing. The address stays the same.
  const locked = await gameLockFor(pathname, userId, guest);
  if (locked) {
    const url = request.nextUrl.clone();
    url.pathname = LOCK_PATH;
    url.search = `?mode=${locked}`;
    const rewritten = NextResponse.rewrite(url);
    response.cookies.getAll().forEach((c) => rewritten.cookies.set(c));
    return rewritten;
  }

  // Rankings pause (lib/rankingsPaused.ts): every Rankings page shows the
  // "not running right now" page instead; its data route answers 503.
  // Nothing is deleted. Runs after the /play/<campaign> ad pages above.
  // Leo, 27 Nov 2026: with the New look preview on (an admin's own device,
  // lib/siteLook/look.ts) Rankings runs, so it can be tested in the new look.
  // Everyone else still sees the pause until Mikey and Leo bring it back.
  const previewOn = request.cookies.get("kib_look")?.value === "v2";
  if (RANKINGS_PAUSED && isRankingsPath(pathname) && !previewOn) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Rankings is not running right now" }, { status: 503 });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/paused";
    url.search = "";
    const rewritten = NextResponse.rewrite(url);
    response.cookies.getAll().forEach((c) => rewritten.cookies.set(c));
    return rewritten;
  }

  if (pathname.startsWith("/tierlist") || pathname.startsWith("/create")) {
    if (!user || guest) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/auth";
      redirectUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(redirectUrl);
    }
  }

  if (user && !guest && !shouldSkipUsernameCheck(pathname)) {
    const hasUsernameCookie = request.cookies.get("has-username")?.value === "1";
    if (!hasUsernameCookie) {
      const { createClient: createServiceClient } = await import("@supabase/supabase-js");
      const svc = createServiceClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
      );
      const { data: profile } = await svc
        .from("user_profiles")
        .select("username")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profile?.username) {
        response.cookies.set("has-username", "1", {
          httpOnly: false,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 60 * 60 * 24 * 365,
          path: "/",
        });
      } else {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = "/setup-username";
        redirectUrl.searchParams.set("next", pathname);
        return NextResponse.redirect(redirectUrl);
      }
    }
  }

  return response;
}

// Tell Next.js which paths this middleware should run on.
// Skip static files and Next internals to avoid unnecessary overhead.
export const config = {
  matcher: [
    // Also skips the game's own files in public/star, public/sfx and public/models
    // (3D models, sounds, music, JSON): plain files that need no login check.
    // No page lives under those three paths (/star-dev is "star-", not "star/").
    // Also skips the two squad routes (6 Nov 2026): they never ask who you
    // are, and a login cookie refreshed on their answer would stop Vercel's
    // CDN keeping it (they are the same for every player). The club list and
    // the season rewards joined them on 26 Nov 2026, for the same reason.
    // Also skips the daily games' own files (25 Dec 2026): player lists, fonts
    // and moments under /unsaveable/, /read-the-game/, /mind-the-window/ and /club/. Their pages have no
    // slash after the name, so they are still checked.
    "/((?!_next/static|_next/image|favicon.ico|star/|sfx/|models/|unsaveable/|read-the-game/|mind-the-window/|club/|api/star/league-squads|api/draft/roster|api/draft/clubs|api/season-rewards|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
