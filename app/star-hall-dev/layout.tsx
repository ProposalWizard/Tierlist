import type { Metadata } from "next";
import DevGate from "@/components/admin/DevGate";

export const metadata: Metadata = { title: "Hall of Fame choices" };

export default function HallDevLayout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-hall-dev">{children}</DevGate>;
}
