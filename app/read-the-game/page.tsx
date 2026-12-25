import type { Metadata } from "next";
import ReadTheGame from "@/components/readTheGame/ReadTheGame";

export const metadata: Metadata = { title: "Read the Game", description: "What's your football IQ? Five real match moments a day: find the ball, pick the pass, move the defender, place the keeper, remember the reds.", robots: { index: false } };

export default function Page() { return <ReadTheGame />; }
