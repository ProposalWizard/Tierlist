import type { Metadata } from "next";
import LinkDiscord from "./LinkDiscord";
import "@/components/home/home.css";

/**
 * /beta/link?t=… — finish the Discord /link command (Harry, 28 Nov 2026, step 4).
 * The bot's link carries a signed 15-minute token naming your Discord account;
 * sign in, press "Link my Discord", and the bot gives you your roles.
 */
export const metadata: Metadata = {
  title: "Link your Discord",
  robots: { index: false, follow: false },
};

export default function LinkPage({ searchParams }: { searchParams?: { t?: string } }) {
  return (
    <div className="kh kh-c kh-d" data-page="beta-link">
      <main className="kh-main">
        <section className="kh-beta" aria-labelledby="kh-link-title">
          <h1 id="kh-link-title" className="kh-h2">Link your Discord</h1>
          <p className="kh-sub">This connects the Discord account that typed /link to your Knowitball account, so the bot can give you your Beta role and tell you when you&apos;re in.</p>
          <LinkDiscord token={typeof searchParams?.t === "string" ? searchParams.t : ""} />
        </section>
      </main>
    </div>
  );
}
