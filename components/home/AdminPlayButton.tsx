"use client";
import Link from "next/link";
import { useIsAdmin } from "@/lib/useIsAdmin";

/**
 * A small "Play (admin)" button under the home's hero while the game is not open
 * to the public (Coming soon / Closed beta). Admins only (Harry, 1 Dec 2026:
 * "make sure admins can play the game even while the game is not available
 * publicly"). The game's own lock already lets admins and testers through.
 */
export default function AdminPlayButton({ href }: { href: string }) {
  const admin = useIsAdmin();
  if (!admin) return null;
  return (
    <Link href={href} prefetch={false} data-admin-play
      style={{ display: "inline-flex", alignItems: "center", gap: 6, marginTop: 10, padding: "6px 12px", borderRadius: 999, background: "#111827", color: "#fde047", fontSize: 13, fontWeight: 800, textDecoration: "none" }}>
      ▶ Play (admin)
    </Link>
  );
}
