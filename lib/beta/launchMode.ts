/**
 * lib/beta/launchMode.ts — THE LAUNCH SWITCH, the pure part (Harry, 28 Nov 2026,
 * the closed beta plan, step 1). No imports, no network: the tests load it as is.
 *
 * One site setting, four positions:
 *   live         today's site. Home says Play now; everyone plays.
 *   coming_soon  home says Coming soon + Join the beta; Road to the Golden Ball
 *                is locked for everyone but admins and testers.
 *   closed_beta  home says Get your beta code; only invited players (and
 *                admins and testers) can play Road to the Golden Ball.
 *   open_beta    everyone plays again; the home still says Beta.
 *
 * Only Road to the Golden Ball is ever locked (Harry's call 2: "the small games
 * keep bringing people in"). Admins and testers always pass.
 *
 * Where the mode comes from, first match wins: the site_settings row
 * (supabase/migrations/site_settings.sql) → NEXT_PUBLIC_LAUNCH_MODE → "live".
 */

export const LAUNCH_MODES = ["live", "coming_soon", "closed_beta", "open_beta"] as const;
export type LaunchMode = (typeof LAUNCH_MODES)[number];
export const DEFAULT_MODE: LaunchMode = "live";

/** Anything → a mode, or null if it isn't one. Forgives case, spaces and hyphens. */
export function parseMode(v: unknown): LaunchMode | null {
  if (typeof v !== "string") return null;
  const s = v.trim().toLowerCase().replace(/[\s-]+/g, "_");
  return (LAUNCH_MODES as readonly string[]).includes(s) ? (s as LaunchMode) : null;
}

/** The database row wins, then the env var, then "live". */
export function resolveMode(dbValue: unknown, envValue: unknown): LaunchMode {
  return parseMode(dbValue) ?? parseMode(envValue) ?? DEFAULT_MODE;
}

/** Who is asking to play. */
export interface Player {
  /** Signed in with a real (not guest) account. */
  signedIn: boolean;
  role: "admin" | "tester" | "player";
  /** In the beta queue and let in (by a wave or a code). */
  invited: boolean;
}

/** May this person play Road to the Golden Ball in this mode? */
export function canPlayGame(mode: LaunchMode, p: Player): boolean {
  if (mode === "live" || mode === "open_beta") return true;
  if (p.role === "admin" || p.role === "tester") return true;
  if (mode === "coming_soon") return false;
  return p.signedIn && p.invited; // closed_beta
}

/** Does this mode lock the game for someone (so the gate must look them up)? */
export const modeLocksGame = (mode: LaunchMode): boolean => mode === "coming_soon" || mode === "closed_beta";

/** The home page's big button in each mode. */
export function heroButton(mode: LaunchMode, gameHref: string): { label: string; href: string; kind: "play" | "beta" } {
  if (mode === "coming_soon") return { label: "Coming soon", href: "/beta", kind: "beta" };
  if (mode === "closed_beta") return { label: "Get your beta code", href: "/beta", kind: "beta" };
  return { label: "Play now", href: gameHref, kind: "play" };
}

/** Plain-English words for each position, for Admin → Launch. */
export const MODE_WORDS: Record<LaunchMode, { name: string; line: string; detail: string[] }> = {
  live: {
    name: "Live",
    line: "Today's site. Everyone plays.",
    detail: ["Home page: the big button says Play now.", "Road to the Golden Ball: open to everyone.", "Other games: open."],
  },
  coming_soon: {
    name: "Coming soon",
    line: "The game is locked. People join the queue.",
    detail: ["Home page: the big button says Coming soon and goes to /beta. The beta sign-up shows on phones too.", "Road to the Golden Ball: locked for everyone except admins and testers.", "Other games: open."],
  },
  closed_beta: {
    name: "Closed beta",
    line: "Only beta players can play.",
    detail: ["Home page: the big button says Get your beta code and goes to /beta. The beta sign-up shows on phones too.", "Road to the Golden Ball: only players let in by a wave or a code, plus admins and testers. Everyone else sees a friendly lock screen with a link to /beta.", "Other games: open."],
  },
  open_beta: {
    name: "Open beta",
    line: "Everyone plays again.",
    detail: ["Home page: Play now, as in Live.", "Road to the Golden Ball: open to everyone.", "Other games: open."],
  },
};
