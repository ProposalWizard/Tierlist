import DevGate from "@/components/admin/DevGate";

export default function Layout({ children }: { children: React.ReactNode }) { return <DevGate url="/gaffers">{children}</DevGate>; }
