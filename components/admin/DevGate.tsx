/**
 * DevGate — the one lock on every admin and test page (Harry, 15–18 Oct 2026,
 * admin plan §8 "DevGate"). Each page's folder has a layout.tsx that renders
 * <DevGate url="/the-page">; who may open it comes from lib/adminRegistry.ts:
 *   access "admin" → admins only
 *   access "team"  → admins and testers
 *   access "open"  → everyone
 * Signed out → sign in, then straight back. Signed in but not allowed → "Team
 * only". A local build that allows offline dev play (lib/star/devMode.ts) lets
 * everyone in, as AdminOnly/TesterOnly did. Server-side: a page that is not
 * allowed never reaches the browser.
 */
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdmin, isTester } from "@/lib/admin";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";
import { pageFor } from "@/lib/adminRegistry";
import AdminTopBar from "./AdminTopBar";
import SpeedTestHost from "@/components/star/SpeedTestHost";

export default async function DevGate({ url, children: inner, testerTo, back }: {
  url: string;
  children: React.ReactNode;
  /** An admins-only page a tester may still be sent to (the Team area, the
   *  admin's home): send a tester here instead of showing "Team only". */
  testerTo?: string;
  /** Where to come back to after signing in, if not `url` (Gaffers: the friend's room). */
  back?: string;
}) {
  const entry = pageFor(url);
  // the one-tap speed test goes from test page to test page (lib/star/speedTest.ts SPEED_GOALS); it loads nothing until started
  const page = <>{inner}<SpeedTestHost /></>;
  const access = entry?.access ?? "admin"; // a page missing from the list is admins only
  // Road to Ballon d'Or admin pages fill the screen like the Play Area: the
  // site's top menu and footer hide (globals.css, data-rbd-admin). UI lookover, 19 Oct 2026.
  // Every other listed page gets the slim admin top bar with THE back arrow,
  // top left (Harry, 20 Oct 2026). Framed pages hide it (they carry their own).
  const children = entry?.section === "rbd" ? <><span data-rbd-admin hidden />{page}</>
    : entry ? <><AdminTopBar title={entry.name} />{page}</> : page;
  // A Vercel test link (a preview build) is already private to the Knowitball
  // team through Vercel's own sign-in (Deployment Protection, on for every
  // build except the real domains). Google sign-in can't return to a test
  // link's address, so this second lock only sent Harry to a login screen and
  // lost the page. Harry chose to drop it on test links only (3 Dec 2026).
  // The live site still asks as before.
  if (process.env.VERCEL_ENV === "preview") return <>{children}</>;
  if (access === "open" || offlineDevPlayEnabled()) return <>{children}</>;
  let userId: string | null = null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  } catch { userId = null; }
  if (!userId) redirect(`/auth?next=${encodeURIComponent(back ?? url)}`);
  let ok = false;
  try { ok = access === "admin" ? await isAdmin(userId) : await isTester(userId); } catch { ok = false; }
  if (ok) return <>{children}</>;
  let tester = false;
  if (testerTo) { try { tester = await isTester(userId); } catch { tester = false; } }
  if (tester && testerTo) redirect(testerTo);
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-xl font-black">Team only</h1>
      <p className="text-sm opacity-70">This page is for the Knowitball team{access === "team" ? " and our testers" : ""}.</p>
      <Link href="/" className="rounded-lg bg-white/10 px-4 py-2 text-sm font-bold">Back to Knowitball</Link>
    </main>
  );
}
