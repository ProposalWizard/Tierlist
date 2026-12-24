/**
 * app/admin/marketing/post/page.tsx — the guided way to post a video: Video, Words, Where, When, Send, Live
 * (Mikey, 29 Nov 2026; built like Mikey's Brain page). Admins only (the Marketing layout's DevGate).
 * Same queue and timer as Publish (lib/publish/*); the words come from the Library (table marketing_videos).
 */
import type { Metadata } from "next";
import AdminShell from "@/components/admin/shell/AdminShell";
import { BroadcastPage } from "@/components/admin/broadcast/BroadcastPage";
import PageGuide from "@/components/admin/PageGuide";
import MarketingTabs from "@/components/admin/marketing/MarketingTabs";
import PostFlow from "@/components/admin/marketing/PostFlow";

export const metadata: Metadata = { title: "Marketing · Post", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function MarketingPostPage() {
  return (
    <>
      <AdminShell tab="home" role="admin" game="marketing" group="marketing">
        <BroadcastPage title="Post" sub="Pick a video, check the words, send it, and watch every account go live" back={null} width={1100}>
          <MarketingTabs view="post" />
          <PostFlow />
        </BroadcastPage>
      </AdminShell>
      <PageGuide page="/admin/marketing/post" />
    </>
  );
}
