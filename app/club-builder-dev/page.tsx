/** /club-builder-dev: build a football club from a park pitch. Runs wholly in the browser. */
import type { Metadata } from "next";
import ClubBuilder from "@/components/club/ClubBuilder";

export const metadata: Metadata = { title: "Club builder", robots: { index: false } };
export default function Page() { return <ClubBuilder />; }
