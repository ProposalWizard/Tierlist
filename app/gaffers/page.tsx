/** /gaffers — Knowitball's football card battler. Locked to the team until Leo says go (layout.tsx). */
import type { Metadata } from "next";
import GaffersGame from "@/components/gaffers/GaffersGame";

export const metadata: Metadata = { title: "Gaffers", robots: { index: false } };
export default function Page() { return <GaffersGame />; }
