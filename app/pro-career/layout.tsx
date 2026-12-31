import type { Metadata } from "next";
import DevGate from "@/components/admin/DevGate";
import PageGuide from "@/components/admin/PageGuide";

export const metadata: Metadata = {
  title: "Pro Career",
  description: "Pro Career: play the whole football match as one player. Run, pass, beat your man and score, with a controller, a mouse or your thumbs.",
  robots: { index: false, follow: false },
  // Add to Home Screen opens it with no browser bars: the only full screen there is on an iPhone.
  manifest: "/pro-career.webmanifest",
  appleWebApp: { capable: true, title: "Pro Career", statusBarStyle: "black-translucent" },
  icons: { apple: "/star/kib-trophy-180.png" },
  other: { "mobile-web-app-capable": "yes" },
};

/** The one lock (components/admin/DevGate.tsx): the team and testers, from lib/adminRegistry.ts. */
export default function Layout({ children }: { children: React.ReactNode }) { return <DevGate url="/pro-career">{children}<PageGuide page="/pro-career" /></DevGate>; }
