import type { Metadata } from "next";
import AdminShell from "@/components/admin/shell/AdminShell";
import { BroadcastPage } from "@/components/admin/broadcast/BroadcastPage";
import MarketingTabs from "@/components/admin/marketing/MarketingTabs";
import PageGuide from "@/components/admin/PageGuide";
import HubScreen from "./HubScreen";

export const metadata: Metadata = { title: "Game dev", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <>
      <AdminShell tab="home" role="admin" game="marketing">
        <BroadcastPage title="Game dev" sub="Screens, who is on what, and the office" back={null} width={1600}>
          <MarketingTabs view="gamedev" />
          <HubScreen />
        </BroadcastPage>
      </AdminShell>
      <PageGuide page="/admin/hub" />
    </>
  );
}
