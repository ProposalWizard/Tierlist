/** /football-chess, Football Chess: six men each, one ball, first to two goals. Runs wholly in the browser. */
import type { Metadata } from "next";
import { NAME } from "@/lib/footballchess/name";
import Online from "./Online";

export const metadata: Metadata = { title: NAME, robots: { index: false } };
export default function Page() { return <Online />; }
