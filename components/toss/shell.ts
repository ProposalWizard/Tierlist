/**
 * What a phone app can do that a web page cannot: a real buzz, a save that is never cleared, and a till.
 * The app (mobile-toss/) puts one on globalThis before the game starts. On the website there is none, and nothing here does anything.
 */
export type Bought = "yes" | "no" | "none" | "waiting" | "failed";
export interface Shell {
  buzz(kind: "knock" | "win"): void;
  /** Keep a second copy of the save where the phone will not tidy it away. */
  keep(save: string): void;
  shop: { /** the price in the player's own money, as the store writes it */ price(): string | null; owned(): boolean; buy(): Promise<Bought>; restore(): Promise<Bought>; /** told when the price or the ownership changes */ on(f: () => void): () => void };
  /** The page that says what we keep (nothing). */ privacy: string;
}
export const shell = (): Shell | undefined => (globalThis as { __MTW_SHELL?: Shell }).__MTW_SHELL;
export const buzz = (kind: "knock" | "win") => { const s = shell(); if (s) s.buzz(kind); else if (typeof navigator !== "undefined") navigator.vibrate?.(kind === "knock" ? 22 : [10, 40, 18]); };
/** Worlds that come with the download. The rest are one payment, once. Only in the app: the website has no till. */
export const FREE = 2;
export const paidFor = (world: number) => world < FREE || (shell()?.shop.owned() ?? true);
