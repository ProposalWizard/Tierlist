import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Football Tic Tac Toe",
  description: "Test your football knowledge in this 3x3 grid challenge. Name players that match two conditions per square!",
  alternates: { canonical: "/tic-tac-toe" },
  openGraph: { siteName: "Knowitball", images: [{ url: "/home/thumbs/ttt-wide.webp", width: 1280, height: 720, alt: "Tic Tac Toe" }] },
};

export default function TicTacToeLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
