import type { Metadata } from "next";
import Unsaveable from "@/components/unsaveable/Unsaveable";

export const metadata: Metadata = { title: "Unsaveable", description: "Name a footballer who fits both labels. The keeper knows the obvious ones, so go rarer.", robots: { index: false } };

export default function Page() { return <Unsaveable />; }
