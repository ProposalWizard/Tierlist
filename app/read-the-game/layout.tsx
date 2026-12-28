import DevGate from "@/components/admin/DevGate";
import PageGuide from "@/components/admin/PageGuide";

export default function Layout({ children }: { children: React.ReactNode }) { return <DevGate url="/read-the-game">{children}<PageGuide page="/read-the-game" /></DevGate>; }
