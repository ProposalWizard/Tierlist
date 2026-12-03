import DevGate from "@/components/admin/DevGate";

/** Admins and testers. Its switches live on this page only; nothing is saved. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-mss-dev">{children}</DevGate>;
}
