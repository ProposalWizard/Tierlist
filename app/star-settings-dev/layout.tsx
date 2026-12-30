import DevGate from "@/components/admin/DevGate";

/** The one lock (components/admin/DevGate.tsx). Who may open it: lib/adminRegistry.ts. Local builds let everyone in, so filming still works. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-settings-dev">{children}</DevGate>;
}
