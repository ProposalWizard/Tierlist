import type { Metadata } from "next";
import DevGate from "@/components/admin/DevGate";

export const metadata: Metadata = { title: "Main menu choices" };

export default function MenuDevLayout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-menu-dev">{children}</DevGate>;
}
