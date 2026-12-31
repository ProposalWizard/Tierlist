import type { Metadata } from "next";
import LegendView from "./LegendView";
import { readShare } from "./readShare";

/**
 * A SHARED CAREER — knowitball.co.uk/legend/K7Q2XM (Leo, 6 Oct 2026: "Online:
 * share a career, compare with a friend"). Read only, no sign-in: the career
 * overview, the share picture, and "Compare with yours".
 */
const PLAIN = { title: "A Knowitball legend", description: "One player's whole football career, season by season. Compare it with yours." };

/** The link says whose career it is; its picture is opengraph-image.tsx (X30, 30 Dec 2026). */
export async function generateMetadata({ params }: { params: { code: string } }): Promise<Metadata> {
  const got = await readShare(params.code);
  const t = got ? { title: `${got.facts.name}'s career`, description: got.facts.words } : PLAIN;
  return { ...t, openGraph: { type: "website", siteName: "Knowitball", ...t }, twitter: { card: "summary_large_image", ...t } };
}

export default function LegendPage({ params }: { params: { code: string } }) {
  return <LegendView code={params.code} />;
}
