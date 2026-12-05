import type { Metadata } from "next";
import PublicHome from "@/components/home/PublicHome";
import { HOME_METADATA } from "@/components/home/meta";
import { getSiteSettings } from "@/lib/beta/launchModeServer";

/**
 * The public home (Harry, 12 Nov 2026): look D, "Cream phone", tiles three a
 * row on a phone. The page itself is components/home/PublicHome.tsx; other
 * looks stay on the test page /home-new-dev.
 */
export const metadata: Metadata = HOME_METADATA;

// The launch switch (Admin → Launch) is read at most once a minute: the home
// stays a static page, rebuilt in the background, never one per visit.
export const revalidate = 60;

export default async function HomePage() {
  const { mode, links, waveSize } = await getSiteSettings();
  return <PublicHome look="d" v="2" mode={mode} links={links} waveSize={waveSize} />;
}
