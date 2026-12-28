import DevGate from "@/components/admin/DevGate";

/** The one lock (components/admin/DevGate.tsx). Not on the admin list, so admins only (card D12). Local builds let everyone in, so filming still works. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-troll-dev">{children}</DevGate>;
}
