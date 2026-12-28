import DevGate from "@/components/admin/DevGate";

/** The one lock (components/admin/DevGate.tsx). Who may open it: lib/adminRegistry.ts (card D12). Local builds let everyone in, so filming still works. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <DevGate url="/star-careers-dev">{children}</DevGate>;
}
