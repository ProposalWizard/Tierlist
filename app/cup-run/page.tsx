/** /cup-run, Cup Run: a football card game: pick up to five cards and your hand becomes the attack. Runs wholly in the browser. */
import type { Metadata } from "next";
import CupRun from "@/components/cuprun/CupRun";

export const metadata: Metadata = { title: "Cup Run", robots: { index: false } };
export default function Page() { return <CupRun />; }
