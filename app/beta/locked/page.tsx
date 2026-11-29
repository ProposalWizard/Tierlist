import type { Metadata } from "next";
import Link from "next/link";
import { DISCORD_INVITE } from "@/lib/discord";
import "@/components/home/home.css";

/**
 * The game's lock screen (Harry, 28 Nov 2026). middleware.ts shows this page,
 * at the game's own address, when the launch switch (Admin → Launch) is on
 * Coming soon or Closed beta and you aren't let in yet (lib/beta/gate.ts).
 */
export const metadata: Metadata = {
  title: "Road to the Golden Ball: closed beta",
  robots: { index: false, follow: false },
};

export default function BetaLocked({ searchParams }: { searchParams?: { mode?: string } }) {
  const soon = searchParams?.mode === "coming_soon";
  return (
    <div className="kh kh-c kh-d" data-page="beta-locked">
      <main className="kh-main">
        <section className="kh-beta" style={{ textAlign: "center" }} aria-labelledby="kh-lock-title">
          <p style={{ margin: "8px 0 10px" }}><span className="kh-beta-tag">{soon ? "Coming soon" : "Closed beta"}</span></p>
          <h1 id="kh-lock-title" className="kh-h2">{soon ? "Road to the Golden Ball is coming soon" : "Road to the Golden Ball is in closed beta"}</h1>
          <p className="kh-sub">
            {soon
              ? "It isn't open yet. Get in the queue now and you'll be one of the first in."
              : "Players get in by wave, in the order they joined. Get your place in the queue, and we'll email you the moment you're in."}
          </p>
          <p style={{ margin: "16px 0" }}>
            <Link href="/beta" className="kh-beta-btn" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} prefetch={false}>
              Get your beta code →
            </Link>
          </p>
          <p className="kh-sub">The other games are open: <Link href="/games" style={{ textDecoration: "underline" }}>play them here</Link>.</p>
          {DISCORD_INVITE && (
            <p className="kh-sub"><a href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>Join the Discord</a> for news and the first test days.</p>
          )}
        </section>
      </main>
    </div>
  );
}
