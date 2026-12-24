/**
 * lib/beta/launchModeServer.ts — read the launch switch, cheaply (Harry, 28 Nov 2026).
 *
 * SERVER ONLY (server components, route handlers and middleware — no Node-only
 * imports, so it runs on the edge too). One small read of the public
 * site_settings row with the public key, kept for 60 seconds:
 *   - in this server copy's memory (the middleware's gate), and
 *   - in Next's data cache, tag "launch-mode" (the home page stays a static
 *     page rebuilt at most once a minute: it never becomes a per-visit page,
 *     see the GlobalNav note about Vercel server time).
 * Admin → Launch clears both when the switch moves (revalidateTag).
 *
 * Never throws. No table, no keys, a slow database → NEXT_PUBLIC_LAUNCH_MODE,
 * then "live".
 */
import { resolveMode, type LaunchMode } from "./launchMode";

export const LAUNCH_MODE_TAG = "launch-mode";
const TTL_MS = 60_000;
let memo: { mode: LaunchMode; at: number } | null = null;

/** Forget the cached mode in this server copy (after an admin changes it). */
export function forgetLaunchMode(): void { memo = null; }

export async function getLaunchMode(): Promise<LaunchMode> {
  const now = Date.now();
  if (memo && now - memo.at < TTL_MS) return memo.mode;
  const env = process.env.NEXT_PUBLIC_LAUNCH_MODE;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let db: unknown = null;
  if (url && key) {
    try {
      const r = await fetch(`${url}/rest/v1/site_settings?key=eq.launch_mode&select=value`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(2500),
        next: { revalidate: 60, tags: [LAUNCH_MODE_TAG] },
      } as RequestInit);
      if (r.ok) {
        const rows = (await r.json()) as { value?: string }[];
        db = Array.isArray(rows) && rows[0] ? rows[0].value : null;
      }
    } catch {
      // Table missing, no network, too slow: fall through to the env var.
    }
  }
  const mode = resolveMode(db, env);
  memo = { mode, at: now };
  return mode;
}
