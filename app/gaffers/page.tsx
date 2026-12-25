/** /gaffers — Knowitball's football card battler. Locked to the team and testers until Leo says go. ?room=ABCDE is a friend's invite. */
import type { Metadata } from "next";
import DevGate from "@/components/admin/DevGate";
import PageGuide from "@/components/admin/PageGuide";
import GaffersGame from "@/components/gaffers/GaffersGame";
import { cleanCode } from "@/lib/gaffers/net/room";

export const metadata: Metadata = { title: "Gaffers", robots: { index: false } };
// The lock is here, not in a layout.tsx: it needs the room code, so a friend who has to sign in first comes back to the right room.
export default function Page({ searchParams }: { searchParams?: { room?: string | string[] } }) {
  const room = cleanCode(typeof searchParams?.room === "string" ? searchParams.room : "");
  return <DevGate url="/gaffers" back={room ? `/gaffers?room=${room}` : undefined}><GaffersGame /><PageGuide page="/gaffers" /></DevGate>;
}
