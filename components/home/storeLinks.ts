/**
 * WHERE "GET THE GAME" POINTS (the public home, Harry, 12 Nov 2026).
 *
 * The addresses are NOT kept here any more (Harry, 5 Dec 2026): they are typed
 * on Admin → Launch and kept in the site_settings table (lib/beta/launchMode.ts,
 * APP_LINK_KEYS), so a beta app link needs no new build. This file only names
 * the two stores; `href` stays null. Empty on the admin page = "Coming soon".
 * Never put a made-up address anywhere.
 */
export interface StoreLink {
  id: "appStore" | "steam";
  name: string;
  /** null = no store page yet: shown as "Coming soon", not a link. */
  href: string | null;
}

export const STORE_LINKS: StoreLink[] = [
  { id: "appStore", name: "App Store", href: null },
  { id: "steam", name: "Steam", href: null },
];
