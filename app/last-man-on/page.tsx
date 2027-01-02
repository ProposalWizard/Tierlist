/** /last-man-on, Last Man On: run, dribble and outlast hundreds of defenders until the whistle. Runs wholly in the browser. */
import type { Metadata } from "next";
import Survivors from "@/components/survivors/Survivors";

export const metadata: Metadata = { title: "Last Man On", robots: { index: false } };
export default function Page() { return <Survivors />; }
