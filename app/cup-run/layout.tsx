import DevGate from "@/components/admin/DevGate";
import PageGuide from "@/components/admin/PageGuide";

export default function Layout({ children }: { children: React.ReactNode }) { return <DevGate url="/cup-run">{children}<PageGuide page="/cup-run" /></DevGate>; }
