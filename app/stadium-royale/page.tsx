/** /stadium-royale: lay out a football ground, raid a rival's, and play their team inside. Runs wholly in the browser. The name on screen is in components/royale/name.ts. */
import type { Metadata } from "next";
import { NAME } from "@/components/royale/name";
import Game from "./Game";

export const metadata: Metadata = { title: `Knowitball ${NAME}`, robots: { index: false } };
export default function Page() { return <Game />; }
