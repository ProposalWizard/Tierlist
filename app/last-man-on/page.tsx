/** /last-man-on, Last Man On: run, dribble and outlast hundreds of defenders until the whistle. On your own, or two to four together. */
import type { Metadata } from "next";
import Online from "./Online";

export const metadata: Metadata = { title: "Last Man On", robots: { index: false } };
export default function Page() { return <Online />; }
