/**
 * /admin/videos/live/<code> — watch a live share (Admin home → Live share) in
 * a browser: the newest picture and what was said, every 2 s.
 * A Claude chat doesn't use this page; it runs scripts/live-watch.mts <code>.
 * Admins only (layout.tsx). The key in the line to copy lets a chat talk into
 * the share, so for that this page checks who you are itself as well.
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AdminShell from "@/components/admin/shell/AdminShell";
import PageGuide from "@/components/admin/PageGuide";
import { parseLiveCode } from "@/lib/liveShare";
import { liveStore } from "@/lib/liveShareStore";
import { shareKey } from "@/lib/livePass";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";
import LiveViewer from "./LiveViewer";
import "../../videos.css";

export const metadata: Metadata = { title: "Live share", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

async function admin(): Promise<boolean> {
  if (offlineDevPlayEnabled()) return true;
  try {
    const { data: { user } } = await (await createClient()).auth.getUser();
    return !!user && (await isAdmin(user.id));
  } catch { return false; }
}

export default async function LivePage({ params }: { params: { code: string } }) {
  const code = parseLiveCode(params.code);
  if (!code) notFound();
  const base = liveStore()?.readBase("") ?? null;
  return (
    <AdminShell tab="videos" role="admin">
      <LiveViewer code={code} base={base} shareKey={(await admin()) ? shareKey(code) : null} />
      <PageGuide page="/admin/videos/live" />
    </AdminShell>
  );
}
