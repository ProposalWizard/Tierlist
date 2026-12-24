import type { Metadata } from "next";
import DevGate from "@/components/admin/DevGate";

export const metadata: Metadata = { title: "Story talks in 3D" };

export default function Talk3dDevLayout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-talk3d-dev">{children}</DevGate>;
}
