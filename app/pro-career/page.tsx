import { BroadcastPage } from "@/components/admin/broadcast/BroadcastPage";
import LiveMatch from "@/components/star/live/LiveMatch";

/** PRO CAREER (Mikey, 25 Dec 2026): the whole match, played as one man. Its own game and its own save; it never touches a Golden Ball career. */
export default function ProCareerPage() {
  return <BroadcastPage title="Pro Career" sub="Play the whole match as one player. Beat eight clubs to win the Golden Ball." back="/"><LiveMatch /></BroadcastPage>;
}
