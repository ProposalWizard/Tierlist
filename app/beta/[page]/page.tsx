import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import LockPage from "@/components/home/lock/LockPage";
import { LOCK_PAGES, LOCKED_MODES } from "@/lib/beta/launchMode";
import { getSiteSettings } from "@/lib/beta/launchModeServer";

/**
 * Each closed beta page at its own address (/beta/tunnel, /beta/letter,
 * /beta/trailer, /beta/kick), so one TikTok can point at one page. The words
 * follow the launch switch; once the game is open to everyone the address goes
 * to the home page, so an old video never says "closed".
 */
export const metadata: Metadata = { title: "Road to the Golden Ball: join the queue", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic"; // the launch switch decides every time (its own answer is cached for a minute)

export default async function OneLockPage({ params }: { params: { page: string } }) {
  const page = LOCK_PAGES.find((p) => p.slug === params.page);
  if (!page) notFound();
  const { mode, links, waveSize } = await getSiteSettings();
  if (!LOCKED_MODES.some((m) => m === mode)) redirect("/");
  return <LockPage look={page.id} mode={mode} links={links} waveSize={waveSize} />;
}
