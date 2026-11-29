import type { Metadata } from "next";
import BetaQueue from "@/components/home/BetaQueue";
import { DISCORD_INVITE } from "@/lib/discord";
import { GAME_PATH } from "@/lib/star/gamePath";
import { normaliseCode } from "@/lib/beta/queue";
import "@/components/home/home.css";

/**
 * /beta — "Get your beta code" (Harry, 28 Nov 2026: "make sure the get your
 * code links to the right thing to actually get your codes").
 *
 * The Discord's #get-your-code channel links here. The closed beta build
 * (Harry, 28 Nov 2026): sign in with Google and your ACCOUNT joins the queue
 * (components/home/BetaQueue.tsx); ?ref=CODE is a friend's invite link; the
 * email box stays as the fallback (beta_signups, source from ?from=…).
 */
export const metadata: Metadata = {
  title: "Get your beta code",
  description: "Join the Knowitball closed beta: get in the queue, join the Discord, and get your code when your wave opens.",
  alternates: { canonical: "/beta" },
};

const SOURCES = ["discord", "tiktok", "instagram", "youtube"];

export default function BetaPage({ searchParams }: { searchParams?: { from?: string; ref?: string } }) {
  const from = SOURCES.includes(String(searchParams?.from)) ? String(searchParams?.from) : "beta";
  const ref = normaliseCode(searchParams?.ref) ?? undefined;
  return (
    <div className="kh kh-c kh-d" data-page="beta">
      <main className="kh-main">
        <section className="kh-beta" aria-labelledby="kh-beta-title">
          <p style={{ margin: "8px 0 10px" }}><span className="kh-beta-tag">Closed beta · opening soon</span></p>
          <h1 id="kh-beta-title" className="kh-h2">Get your beta code</h1>
          <ol className="kh-sub" style={{ paddingLeft: 22, display: "grid", gap: 8, textAlign: "left", listStyle: "decimal" }}>
            <li><b>Sign in to get in the queue.</b> Your place is kept on your account.</li>
            <li><b>Invite friends to move up.</b> Each friend who joins through your link moves you up 10 places.</li>
            <li><b>Get in by wave.</b> Waves of about 25 open every few days, in queue order. We email you the moment you&apos;re in.</li>
          </ol>
          <BetaQueue source={from} refCode={ref} gameHref={GAME_PATH} />
          {DISCORD_INVITE && (
            <p className="kh-sub" style={{ marginTop: 16 }}>
              <a className="kh-beta-tag" style={{ display: "inline-block", padding: "10px 16px", textDecoration: "none" }} href={DISCORD_INVITE} target="_blank" rel="noopener noreferrer">
                Join the Discord →
              </a>
            </p>
          )}
          <p className="kh-sub" style={{ marginTop: 12 }}>The first 100 players get the <b>Founding Player</b> role, for good.</p>
        </section>
      </main>
    </div>
  );
}
