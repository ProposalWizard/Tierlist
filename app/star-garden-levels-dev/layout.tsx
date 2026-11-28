import type { Metadata } from "next";
import DevGate from "@/components/admin/DevGate";

export const metadata: Metadata = { title: "Garden Levels" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-garden-levels-dev">{children}</DevGate>;
}
