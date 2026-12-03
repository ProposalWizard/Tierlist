/**
 * app/admin/fans-fc/page.tsx — Fans FC (Harry, 1 Dec 2026): run the club our
 * followers vote for. Admins only: DevGate in layout.tsx checks the role
 * (lib/adminRegistry.ts says "admin"). Plan: docs/plans/2026-12-01-fans-fc.md.
 */
import type { Metadata } from "next";
import PageGuide from "@/components/admin/PageGuide";
import FansFcAdmin from "./FansFcAdmin";

export const metadata: Metadata = {
  title: "Fans FC (admin)",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default function FansFcAdminPage() {
  return (
    <>
      <FansFcAdmin />
      <PageGuide page="/admin/fans-fc" />
    </>
  );
}
