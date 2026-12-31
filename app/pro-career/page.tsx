import LiveMatch from "@/components/star/live/LiveMatch";

/** PRO CAREER (Mikey, 25 Dec 2026): the whole match, played as one man. Its own game and its own save; it never touches a Golden Ball career. Full screen, with its own title screen (26 Dec 2026). */
export default function ProCareerPage() {
  return <div style={{ minHeight: "100dvh", background: "#0a1220" }}><LiveMatch /></div>;
}
