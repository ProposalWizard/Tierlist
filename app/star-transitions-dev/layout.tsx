import type { Metadata } from "next";
import DevGate from "@/components/admin/DevGate";

export const metadata: Metadata = { title: "Transition Clips" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-transitions-dev">{children}</DevGate>;
}
