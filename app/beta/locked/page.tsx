import type { Metadata } from "next";
import PublicHome from "@/components/home/PublicHome";
import { parseMode, type LockedMode } from "@/lib/beta/launchMode";
import { getSiteSettings } from "@/lib/beta/launchModeServer";
import LockPage from "@/components/home/lock/LockPage";
import { pickLockLook } from "@/components/home/lock/looks";

/**
 * The game's lock screen. middleware.ts shows this page, at the game's own
 * address, when the launch switch (Admin → Launch) is on Coming soon or Closed
 * beta and you aren't let in yet (lib/beta/gate.ts).
 *
 * Harry, 5 Dec 2026: the bare card "sucks, it doesn't have any sort of info.
 * It should basically just be the current page, but instead of play now it
 * says coming soon, closed beta". So it IS the home page, in the locked mode's
 * words: the game, the app links, the queue, the other games.
 * ?mode=coming_soon | closed_beta picks the words (the middleware sets it).
 * ?look=1, 3 or 4 shows one of the pages of card A1 (components/home/lock/looks.ts).
 * Without it: the page picked on Admin → Launch, or today's when none is.
 */
export const metadata: Metadata = {
  title: "Road to the Golden Ball: closed beta",
  robots: { index: false, follow: false },
};

export default async function BetaLocked({ searchParams }: { searchParams?: { mode?: string; look?: string } }) {
  const asked = parseMode(searchParams?.mode);
  const { links, waveSize, pages } = await getSiteSettings();
  const mode: LockedMode = asked === "coming_soon" ? asked : "closed_beta";
  const look = pickLockLook(searchParams?.look, pages[mode]);
  if (look) return <LockPage look={look} mode={mode} links={links} waveSize={waveSize} test={!!searchParams?.look} />;
  return <PublicHome look="d" v="2" mode={mode} links={links} waveSize={waveSize} />;
}
