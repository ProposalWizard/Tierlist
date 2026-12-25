/**
 * app/admin/marketing/youtube/page.tsx — how the connected YouTube channel and each of its videos is doing, and where people
 * stop watching (Harry, 25 Dec 2026). Admins only (the Marketing layout's DevGate). It only reads: /api/admin/publish/analytics.
 */
import type { Metadata } from "next";
import AdminShell from "@/components/admin/shell/AdminShell";
import { BroadcastPage } from "@/components/admin/broadcast/BroadcastPage";
import PageGuide from "@/components/admin/PageGuide";
import MarketingTabs from "@/components/admin/marketing/MarketingTabs";
import YouTubePanel from "@/components/admin/marketing/YouTubePanel";

export const metadata: Metadata = { title: "Marketing · YouTube numbers", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function MarketingYouTubePage() {
  return (
    <>
      <AdminShell tab="home" role="admin" game="marketing" group="marketing">
        <BroadcastPage title="YouTube numbers" sub="How each video is doing, and where people stop watching" back={null} width={1100}>
          <MarketingTabs view="youtube" />
          <YouTubePanel />
        </BroadcastPage>
      </AdminShell>
      <PageGuide page="/admin/marketing/youtube" />
    </>
  );
}
