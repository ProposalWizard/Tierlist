/** /cup-run, the cup card game: a football card game: pick up to five cards and your hand becomes the attack. Runs wholly in the browser. */
import type { Metadata } from "next";
import { GAME_NAME } from "@/lib/cuprun/name";
import Play from "./Play";

export const metadata: Metadata = { title: GAME_NAME, robots: { index: false } };
export default function Page() { return <Play />; }
