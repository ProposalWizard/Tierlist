import type { Metadata } from "next";
import OnionBag from "@/components/onionBag/OnionBag";

export const metadata: Metadata = { title: "Onion Bag", description: "Name a footballer who fits both labels. The keeper knows the obvious ones, so go rarer.", robots: { index: false } };

export default function Page() { return <OnionBag />; }
