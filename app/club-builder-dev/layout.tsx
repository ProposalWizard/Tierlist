import DevGate from "@/components/admin/DevGate";
import PageGuide from "@/components/admin/PageGuide";

export default function Layout({ children }: { children: React.ReactNode }) { return <DevGate url="/club-builder-dev">{children}<PageGuide page="/club-builder-dev" /></DevGate>; }
