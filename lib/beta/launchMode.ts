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

/**
 * The home page's big button in each mode (Harry, 5 Dec 2026: "instead of play
 * now, it says coming soon, closed beta or open beta play now").
 * `tag` is the small chip above the game's name. `guests`: guest play is on, so nobody has to sign in first.
 */
export function heroButton(mode: LaunchMode, gameHref: string, guests = false): { label: string; href: string; kind: "play" | "beta"; tag: string; line: string } {
  if (mode === "coming_soon") return { label: "Coming soon: join the queue", href: "/beta", kind: "beta", tag: "Coming soon", line: "Not open yet. Join the queue to be first in." };
  if (mode === "closed_beta") return { label: "Closed beta: get your code", href: "/beta", kind: "beta", tag: "Closed beta", line: "Players get in by wave, in queue order." };
  if (mode === "open_beta") return { label: "Open beta: play now", href: gameHref, kind: "play", tag: "Open beta", line: guests ? "Free to play. One tap and you're in." : "Free to play. Sign in and you're in." };
  // Live = the beta is over (Harry, 5 Dec 2026: "this should go once beta is done"): no Beta chip, no beta box.
  return { label: "Play now", href: gameHref, kind: "play", tag: "", line: "Play it now in your browser" };
}

/**
 * THE APP LINKS (Harry, 5 Dec 2026: "closed beta and open beta need certain
 * app links"). Two more rows in site_settings, set on Admin → Launch, no code
 * change: the iPhone app (a TestFlight link in beta, the App Store page after)
 * and Steam. Empty = the home shows "Coming soon", not a link.
 */
export const APP_LINK_KEYS = { appStore: "app_link_app_store", steam: "app_link_steam" } as const;
export type AppLinkId = keyof typeof APP_LINK_KEYS;
export type AppLinks = Record<AppLinkId, string | null>;
export const NO_APP_LINKS: AppLinks = { appStore: null, steam: null };

/** A link someone typed → a safe https address, or null. Never anything but https. */
export function cleanLink(v: unknown): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  if (!s || s.length > 300 || /\s/.test(s)) return null;
  try {
    const u = new URL(s);
    return u.protocol === "https:" && u.hostname.includes(".") ? u.toString() : null;
  } catch {
    return null;
  }
}

/**
 * HOW MANY PLACES THE NEXT WAVE HAS (Harry, 5 Dec 2026: "make it clear how many
 * spaces are in this batch"). One more site_settings row, set on Admin → Launch;
 * the home's first screen shows it in Coming soon and Closed beta.
 */
export const WAVE_SIZE_KEY = "next_wave_size";
export const DEFAULT_NEXT_WAVE = 25;
export function cleanWaveSize(v: unknown): number {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n >= 1 ? Math.min(500, n) : DEFAULT_NEXT_WAVE;
}
/** "25 places in the first wave" / "25 places in the next wave". */
export function placesLine(mode: LaunchMode, size: number): string {
  const n = cleanWaveSize(size);
  return `${n} ${n === 1 ? "place" : "places"} in the ${mode === "coming_soon" ? "first" : "next"} wave`;
}

/**
 * WHICH PAGE THE HOME SHOWS while the game is locked (card A1, 28 Dec 2026:
 * "all in A1 are good"). One row in site_settings for Coming soon and one for
 * Closed beta, set on Admin → Launch. No row = Harry's pick (30 Dec 2026: "remove
 * trial letter - have either trailer or one kick randomly pop up"): the mix, in both.
 * "0" = the plain home page.
 * `slug` is the page's own address (/beta/tunnel, for one TikTok each) and
 * `source` is what a join from it is filed under in beta_queue.
 */
export const LOCK_PAGES = [
  { id: "1", name: "The tunnel", slug: "tunnel", source: "page-tunnel" },
  { id: "3", name: "The trailer", slug: "trailer", source: "page-trailer" },
  { id: "4", name: "One kick", slug: "kick", source: "page-kick" },
] as const;
export type LockPageId = (typeof LOCK_PAGES)[number]["id"];
export type LockedMode = "coming_soon" | "closed_beta";
export const LOCKED_MODES: LockedMode[] = ["coming_soon", "closed_beta"];
export const LOCK_PAGE_KEYS: Record<LockedMode, string> = { coming_soon: "home_page_coming_soon", closed_beta: "home_page_closed_beta" };
/** "The trailer or One kick": one of the two, at random. */
export const LOCK_MIX = "mix";
export const LOCK_MIX_PAGES: LockPageId[] = ["3", "4"];
export type LockPick = LockPageId | typeof LOCK_MIX;
export type LockPageChoice = Record<LockedMode, LockPick | null>;
export const PICKED_PAGES: LockPageChoice = { coming_soon: LOCK_MIX, closed_beta: LOCK_MIX };
/** The page to show now. The home is remade about once a minute, so it rolls again that often; the game's own address rolls on every visit. */
export function rollLockPage(pick: LockPick | null, roll: number = Math.random()): LockPageId | null {
  if (pick !== LOCK_MIX) return pick;
  return LOCK_MIX_PAGES[Math.min(LOCK_MIX_PAGES.length - 1, Math.floor(roll * LOCK_MIX_PAGES.length))];
}
/** Anything → a page, or null for today's. */
export function cleanLockPage(v: unknown): LockPick | null {
  if (v === LOCK_MIX) return LOCK_MIX;
  return LOCK_PAGES.find((p) => p.id === v)?.id ?? null;
}

/** The words under a store's name on the home. */
export function storeWords(mode: LaunchMode, hasLink: boolean): string {
  if (!hasLink) return "Coming soon";
  return mode === "live" ? "Get it here" : "Get the beta app";
}

/** Plain-English words for each position, for Admin → Launch. */
export const MODE_WORDS: Record<LaunchMode, { name: string; line: string; detail: string[] }> = {
  live: {
    name: "Live",
    line: "Today's site. Everyone plays.",
    detail: ["Home page: the big button says Play now. No Beta chip and no beta box: the beta is over.", "Road to the Golden Ball: open to everyone.", "Other games: open."],
  },
  coming_soon: {
    name: "Coming soon",
    line: "The game is locked. People join the queue.",
    detail: ["Home page: the first screen says Coming soon, how many places the first wave has, and has the Sign in with Google to join the queue button on it.", "Road to the Golden Ball: locked for everyone except admins and testers. A locked player sees the home page in its Coming soon words.", "Other games: open."],
  },
  closed_beta: {
    name: "Closed beta",
    line: "Only beta players can play.",
    detail: ["Home page: the first screen says Closed beta, how many places the next wave has, and has the Sign in with Google to join the queue button on it.", "Road to the Golden Ball: only players let in by a wave or a code, plus admins and testers. Everyone else sees the home page in its Closed beta words.", "Other games: open."],
  },
  open_beta: {
    name: "Open beta",
    line: "Everyone plays. Nobody has to sign in first (play first).",
    detail: ["Home page: the big button says Open beta: play now. The beta box says Play now, no sign-up, on phones too (play first; team page: Guest accounts).", "Road to the Golden Ball: open to everyone.", "Other games: open."],
  },
};
