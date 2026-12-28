/**
 * lib/beta/gate.ts — the beta lock on Road to the Golden Ball (Harry, 28 Nov 2026).
 *
 * Called by middleware.ts for the game's page ONLY (/road-to-the-golden-ball,
 * and /star-dev which forwards there). Every other page and route skips it,
 * so the rest of the site pays nothing.
 *
 * Cheap on purpose:
 *  - the mode is read at most once a minute (launchModeServer.ts);
 *  - in Live and Open beta it stops there (no lookups at all);
 *  - in Coming soon / Closed beta it asks for the signed-in person's role and
 *    queue row (two small reads), and remembers a "yes" for a minute.
 *
 * A local build that allows offline dev play (lib/star/devMode.ts) is never
 * locked, so the sandbox playtests (scripts/star-sandbox) keep working.
 * Edge-safe: no Node-only imports.
 */
import { createClient } from "@supabase/supabase-js";
import { canPlayGame, modeLocksGame, type LaunchMode } from "./launchMode";
import { getLaunchMode } from "./launchModeServer";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";

export const GAME_PATHS = ["/road-to-the-golden-ball", "/star-dev"];
export const LOCK_PATH = "/beta/locked";

export function isGamePage(pathname: string): boolean {
  const p = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  return GAME_PATHS.includes(p);
}

const YES_MS = 60_000;
const yes = new Map<string, number>();

async function lookUp(userId: string): Promise<{ role: "admin" | "tester" | "player"; invited: boolean }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { role: "player", invited: false };
  const svc = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const [roles, queue] = await Promise.all([
    svc.from("user_roles").select("is_admin, is_tester").eq("user_id", userId).maybeSingle()
      .then((r) => (r.error ? svc.from("user_roles").select("is_admin").eq("user_id", userId).maybeSingle() : r)),
    svc.from("beta_queue").select("status").eq("user_id", userId).maybeSingle(),
  ]);
  const row = (roles.data ?? null) as { is_admin?: boolean; is_tester?: boolean } | null;
  const role = row?.is_admin ? "admin" : row?.is_tester ? "tester" : "player";
  const invited = !queue.error && (queue.data as { status?: string } | null)?.status === "invited";
  return { role, invited };
}

/**
 * An ad's landing page (/play/<campaign>, guest play) while the game is locked:
 * its one button would start a career nobody may play, so it shows the same
 * lock page as the game. null = the game is open. Never throws.
 */
export async function adPageLock(): Promise<LaunchMode | null> {
  if (offlineDevPlayEnabled()) return null;
  try {
    const mode = await getLaunchMode();
    return modeLocksGame(mode) ? mode : null;
  } catch { return null; }
}

/** null = let them play; otherwise the mode that locks them out. Never throws (a fault lets them play). */
export async function gameLockFor(pathname: string, userId: string | null, isGuest: boolean): Promise<LaunchMode | null> {
  if (!isGamePage(pathname) || offlineDevPlayEnabled()) return null;
  try {
    const mode = await getLaunchMode();
    if (!modeLocksGame(mode)) return null;
    const signedIn = !!userId && !isGuest;
    if (!signedIn) return canPlayGame(mode, { signedIn: false, role: "player", invited: false }) ? null : mode;
    const k = `${mode}:${userId}`;
    const at = yes.get(k);
    if (at && Date.now() - at < YES_MS) return null;
    const who = await lookUp(userId!);
    if (canPlayGame(mode, { signedIn: true, ...who })) {
      if (yes.size > 5000) yes.clear();
      yes.set(k, Date.now());
      return null;
    }
    return mode;
  } catch {
    return null;
  }
}
