import type { Metadata } from "next";
import DevGate from "@/components/admin/DevGate";

export const metadata: Metadata = { title: "Stories" };

export default function StoriesDevLayout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-stories-dev">{children}</DevGate>;
}
