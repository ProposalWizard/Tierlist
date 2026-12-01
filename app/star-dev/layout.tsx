import type { Metadata } from "next";
import SaveFailedBanner from "@/components/star/SaveFailedBanner";
import OtherDeviceBanner from "@/components/star/OtherDeviceBanner";
import StaleSaveBanner from "@/components/star/StaleSaveBanner";
import ThreeDNotice from "@/components/star/ThreeDNotice";
import GameFullScreen from "@/components/star/GameFullScreen";
import ConfirmHost from "@/components/star/ConfirmHost";
import LagTestHost from "@/components/star/LagTest";
import SpeedTestHost from "@/components/star/SpeedTestHost";

export const metadata: Metadata = {
  title: "Road to the Golden Ball",
  description: "Road to the Golden Ball: a football career game. Start at a trial, play the big moments of every match, and chase the Ballon d'Or.",
  robots: { index: false, follow: false },
  // Add to Home Screen opens the game with no browser bars (v0.25, point 3).
  // iPhone has no Fullscreen API for pages; this is the only way there.
  manifest: "/star-app.webmanifest?v=3",
  appleWebApp: { capable: true, title: "Knowitball", statusBarStyle: "black" },
  icons: { apple: "/star/kib-trophy-180.png" },
  other: { "mobile-web-app-capable": "yes" },
};

export default function StarDevLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* The game fills the phone: hides the site menu and footer here only. */}
      <GameFullScreen />
      {children}
      {/* "Couldn't save on this device" — see components/star/SaveFailedBanner.tsx. */}
      <SaveFailedBanner />
      {/* "Open on your phone right now" — see components/star/OtherDeviceBanner.tsx. */}
      <OtherDeviceBanner />
      {/* "Saved on another device since you opened it" — see components/star/StaleSaveBanner.tsx. */}
      <StaleSaveBanner />
      {/* "3D isn't running in this browser" — see components/star/ThreeDNotice.tsx. */}
      <ThreeDNotice />
      {/* The game's own "Are you sure?" — never the browser's (lib/star/askConfirm.ts). */}
      <ConfirmHost />
      {/* The Lag test's pill (Settings → 🛠 Dev → Lag test, or ?lagtest=1): nothing until opened. */}
      <LagTestHost />
      {/* The speed test (Settings → 🛠 Dev, the admin tab, ?speedtest=free): loads nothing until started. */}
      <SpeedTestHost />
    </>
  );
}
