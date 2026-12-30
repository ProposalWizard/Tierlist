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
import { APP_LINK_KEYS, LOCK_PAGE_KEYS, PICKED_PAGES, cleanLockPage, DEFAULT_NEXT_WAVE, NO_APP_LINKS, WAVE_SIZE_KEY, cleanLink, cleanWaveSize, resolveMode, type AppLinks, type LaunchMode, type LockPageChoice } from "./launchMode";

export const LAUNCH_MODE_TAG = "launch-mode";
const TTL_MS = 60_000;
export interface SiteSettings { mode: LaunchMode; links: AppLinks; waveSize: number; pages: LockPageChoice }
let memo: { v: SiteSettings; at: number } | null = null;

/** Forget the cached settings in this server copy (after an admin changes them). */
export function forgetLaunchMode(): void { memo = null; }

/** The switch and the app links (Admin → Launch), in ONE small read, kept a minute. */
export async function getSiteSettings(): Promise<SiteSettings> {
  const now = Date.now();
  if (memo && now - memo.at < TTL_MS) return memo.v;
  const env = process.env.NEXT_PUBLIC_LAUNCH_MODE;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let db: unknown = null;
  const links: AppLinks = { ...NO_APP_LINKS };
  let waveSize = DEFAULT_NEXT_WAVE;
  const pages: LockPageChoice = { ...PICKED_PAGES };
  if (url && key) {
    try {
      const keys = ["launch_mode", WAVE_SIZE_KEY, ...Object.values(APP_LINK_KEYS), ...Object.values(LOCK_PAGE_KEYS)].join(",");
      const r = await fetch(`${url}/rest/v1/site_settings?key=in.(${keys})&select=key,value`, {
        headers: { apikey: key, Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(2500),
        next: { revalidate: 60, tags: [LAUNCH_MODE_TAG] },
      } as RequestInit);
      if (r.ok) {
        const rows = (await r.json()) as { key?: string; value?: string }[];
        if (Array.isArray(rows)) {
          for (const row of rows) {
            if (row.key === "launch_mode") db = row.value;
            else if (row.key === APP_LINK_KEYS.appStore) links.appStore = cleanLink(row.value);
            else if (row.key === APP_LINK_KEYS.steam) links.steam = cleanLink(row.value);
            else if (row.key === LOCK_PAGE_KEYS.coming_soon) pages.coming_soon = cleanLockPage(row.value);
            else if (row.key === LOCK_PAGE_KEYS.closed_beta) pages.closed_beta = cleanLockPage(row.value);
            else if (row.key === WAVE_SIZE_KEY) waveSize = cleanWaveSize(row.value);
          }
        }
      }
    } catch {
      // Table missing, no network, too slow: fall through to the env var.
    }
  }
  const v = { mode: resolveMode(db, env), links, waveSize, pages };
  memo = { v, at: now };
  return v;
}

export async function getLaunchMode(): Promise<LaunchMode> {
  return (await getSiteSettings()).mode;
}
