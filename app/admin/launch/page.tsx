/**
 * app/admin/launch/page.tsx — Launch (Harry, 28 Nov 2026: the closed beta plan).
 *
 * The launch switch (live | coming soon | closed beta | open beta) and, below
 * it, the beta queue, waves and codes. Admins only: DevGate in layout.tsx
 * checks the role (lib/adminRegistry.ts says "admin").
 */
import type { Metadata } from "next";
import PageGuide from "@/components/admin/PageGuide";
import LaunchAdmin from "./LaunchAdmin";

export const metadata: Metadata = {
  title: "Launch",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

export default function LaunchPage() {
  return (
    <>
      <LaunchAdmin />
      <PageGuide page="/admin/launch" />
    </>
  );
}
