/** /last-man-on, the game called NAME: run, dribble and outlast hundreds of defenders until the whistle. On your own, or two to four together. */
import type { Metadata } from "next";
import { NAME } from "@/lib/survivors/data";
import Online from "./Online";

export const metadata: Metadata = { title: NAME, robots: { index: false } };
export default function Page() { return <Online />; }
