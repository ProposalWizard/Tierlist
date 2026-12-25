/** /mb — Moss & Bramble, a two-player platformer for Leo and a friend. Locked to the team and testers. ?room=ABCDE is a friend's invite. */
import type { Metadata } from "next";
import DevGate from "@/components/admin/DevGate";
import PageGuide from "@/components/admin/PageGuide";
import MossBramble from "@/components/mb/MossBramble";
import { cleanCode } from "@/lib/gaffers/net/room";
export const metadata: Metadata = { title: "Moss & Bramble", robots: { index: false } };
export default function Page({ searchParams }: { searchParams?: { room?: string | string[] } }) {
  const room = cleanCode(typeof searchParams?.room === "string" ? searchParams.room : "");
  return <DevGate url="/mb" back={room ? `/mb?room=${room}` : undefined}><MossBramble /><PageGuide page="/mb" /></DevGate>;
}
