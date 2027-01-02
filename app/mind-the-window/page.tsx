/** /mind-the-window: kick a ball round the back garden, and one day all the way to the stadium. */
import type { Metadata } from "next";
import MindTheWindow from "@/components/toss/MindTheWindow";

export const metadata: Metadata = { title: "Mind the Window", robots: { index: false } };
export default function Page() { return <MindTheWindow links="" />; }
