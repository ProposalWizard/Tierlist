/**
 * lib/previewBuild.ts — the admin locks are off on a Vercel test link.
 *
 * Harry chose this on 3 Dec 2026 (option 1): a test link (a Vercel preview
 * build) is already private to the Knowitball team through Vercel's own
 * sign-in, and Google sign-in can't return to a test link's address. So on a
 * test link the admin home and the test pages open without the Knowitball
 * login. The live site (knowitball.co.uk) still asks as before.
 *
 * adminLocksOff() is also true wherever offline dev play is on
 * (lib/star/devMode.ts: a local build), as before.
 */
import { offlineDevPlayEnabled } from "@/lib/star/devMode";

export function isPreviewBuild(): boolean {
  return process.env.VERCEL_ENV === "preview";
}

export function adminLocksOff(): boolean {
  return isPreviewBuild() || offlineDevPlayEnabled();
}
