/**
 * app/layout.tsx
 * Root layout – wraps every page.
 * Sets global font, meta tags, and imports Tailwind CSS.
 */

import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "./site-look.css";
// The game kit's styles (components/star/ui/kit.css), loaded once for the whole site. Imported here, not in
// motion.tsx, so the star tests (plain node) can load motion.tsx without a CSS loader.
import "@/components/star/ui/kit.css";
import GlobalNav from "@/components/GlobalNav";
import SiteFooter from "@/components/SiteFooter";
import { PostHogProvider } from "@/components/PostHogProvider";
import CookieConsent from "@/components/CookieConsent";
import SiteLook from "@/components/SiteLook";
import { BOOT_SCRIPT } from "@/lib/siteLook/look";
// The admin screen recorder sits above every page, so moving page never stops
// a recording (Harry, 12 Nov 2026). Shows nothing until a recording starts.
import RecorderProvider from "@/components/admin/recorder/RecorderProvider";
// The same for a live share (Harry, 25 Dec 2026). Shows nothing until one starts; its working parts load then.
import LiveShareProvider from "@/components/admin/live/LiveShareProvider";
// The closed beta's "You're in!" notice (Harry, 28 Nov 2026). Shows nothing for almost everyone.
import BetaWelcome from "@/components/BetaWelcome";


/**
 * CINZEL, SELF-HOSTED.
 *
 * It used to come from `next/font/google`, which downloads the font FROM
 * GOOGLE DURING THE BUILD. That makes every production deploy depend on
 * fonts.googleapis.com being reachable and answering in a shape Next can
 * parse — and on 21 Sep it wasn't, so the build died with
 *
 *     app/layout.tsx — An error occurred in `next/font`
 *     TypeError: Cannot read properties of null (reading '1')
 *
 * which is Next's Google-font loader failing to parse an empty response. No
 * code had changed; the deploy just happened to land while the fetch failed.
 *
 * The file now lives in the repo, so a build needs no network and cannot
 * fail this way again. It is the same font, the same variable file Google
 * itself serves for the `latin` subset — which is exactly what
 * `subsets: ["latin"]` asked for before, so nothing on screen changes.
 * Cinzel is SIL Open Font License, which permits exactly this.
 *
 * One variable file covers 600/700/900 — Google serves all three weights
 * from this one file, so the three separate weights are a range here.
 */
const cinzel = localFont({
  src: "./fonts/cinzel-latin-var.woff2",
  weight: "400 900",
  style: "normal",
  variable: "--font-cinzel",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Pinch-zoom stays enabled. Blocking it fails WCAG 1.4.4, and this UI is full
  // of deliberately tiny type — 6-10px in the tic-tac-toe archive grid, the
  // scoreboards and the star dashboard — so a reader who cannot make it out has
  // no other way to, since there is no in-app text-size control.
  maximumScale: 5,
  userScalable: true,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://knowitball.co.uk"),
  title: {
    default: "Knowitball",
    template: "%s | Knowitball",
  },
  // The site's default words for search results and link previews. They still
  // described Tierlists (paused since 17 Nov 2026) until 26 Nov 2026.
  description: "Free football games: Road to the Golden Ball (a football career game), Premier League Draft, Tic Tac Toe and Ten-A-Ball.",
  openGraph: {
    type: "website",
    siteName: "Knowitball",
    title: "Knowitball",
    description: "Free football games: Road to the Golden Ball (a football career game), Premier League Draft, Tic Tac Toe and Ten-A-Ball.",
  },
  twitter: {
    card: "summary",
    title: "Knowitball",
    description: "Free football games: Road to the Golden Ball (a football career game), Premier League Draft, Tic Tac Toe and Ten-A-Ball.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={cinzel.variable} suppressHydrationWarning>
      <head>
        <link rel="dns-prefetch" href="https://cagkgfketucousksgtbk.supabase.co" />
        <link rel="preconnect" href="https://cagkgfketucousksgtbk.supabase.co" crossOrigin="anonymous" />
        {/* Google Analytics loads only after a yes to cookies (components/CookieConsent.tsx). */}
        {/* The New look preview (an admin's own device only), set before the page paints: lib/siteLook/look.ts. */}
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body className={`font-sans bg-gray-950 text-gray-100 min-h-screen flex flex-col overflow-x-hidden`}>
        <PostHogProvider>
          <RecorderProvider>
            <LiveShareProvider>
              <GlobalNav />
              <div className="flex-1">{children}</div>
              <SiteFooter />
              <CookieConsent />
              <SiteLook />
              <BetaWelcome />
            </LiveShareProvider>
          </RecorderProvider>
        </PostHogProvider>
      </body>
    </html>
  );
}
