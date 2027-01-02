/** /football-chess, Football Chess: six men each, one ball, first to two goals. Runs wholly in the browser. */
import type { Metadata } from "next";
import FootballChess from "@/components/footballchess/FootballChess";

export const metadata: Metadata = { title: "Football Chess", robots: { index: false } };
export default function Page() { return <FootballChess />; }
