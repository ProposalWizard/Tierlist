/** /club-builder-dev, Knowitball Stadium Royale: build a football club from a park pitch. Runs wholly in the browser. */
import type { Metadata } from "next";
import ClubBuilder from "@/components/club/ClubBuilder";

export const metadata: Metadata = { title: "Knowitball Stadium Royale", robots: { index: false } };
export default function Page() { return <ClubBuilder />; }
