import type { Metadata } from "next";
import DevGate from "@/components/admin/DevGate";

export const metadata: Metadata = { title: "Goal celebrations" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-celebrations-dev">{children}</DevGate>;
}
