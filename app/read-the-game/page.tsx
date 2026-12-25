import type { Metadata } from "next";
import ReadTheGame from "@/components/readTheGame/ReadTheGame";

export const metadata: Metadata = { title: "Read the Game", description: "What's your football IQ? Five new rounds a day: real goals, real penalties, free kicks, trick shots and skills. Never the same mix two days running.", robots: { index: false } };

export default function Page() { return <ReadTheGame />; }
