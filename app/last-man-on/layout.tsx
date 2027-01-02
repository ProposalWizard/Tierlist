import DevGate from "@/components/admin/DevGate";
import PageGuide from "@/components/admin/PageGuide";

export default function Layout({ children }: { children: React.ReactNode }) { return <DevGate url="/last-man-on">{children}<PageGuide page="/last-man-on" /></DevGate>; }
