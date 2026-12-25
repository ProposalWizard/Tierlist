import type { Metadata } from "next";
import DevGate from "@/components/admin/DevGate";

export const metadata: Metadata = { title: "Story mode" };

export default function StoryModeDevLayout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-story-mode-dev">{children}</DevGate>;
}
