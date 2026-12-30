import type { Metadata } from "next";
import PageGuide from "@/components/admin/PageGuide";
import HubScreen from "./HubScreen";

export const metadata: Metadata = { title: "Game hub", robots: { index: false, follow: false } };

export default function Page() {
  return (<><HubScreen /><PageGuide page="/admin/hub" /></>);
}
