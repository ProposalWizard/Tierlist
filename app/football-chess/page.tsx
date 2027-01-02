/** /football-chess, Football Chess: six men each, one ball, first to two goals. Runs wholly in the browser. */
import type { Metadata } from "next";
import Online from "./Online";

export const metadata: Metadata = { title: "Football Chess", robots: { index: false } };
export default function Page() { return <Online />; }
