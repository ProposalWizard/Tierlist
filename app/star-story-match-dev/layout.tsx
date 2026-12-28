import DevGate from "@/components/admin/DevGate";

/** Admins and testers. Nothing is saved. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-story-match-dev">{children}</DevGate>;
}
