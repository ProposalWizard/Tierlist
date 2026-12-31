import type { Metadata } from "next";
import PageGuide from "@/components/admin/PageGuide";
import OfficeScreen from "./OfficeScreen";

export const metadata: Metadata = { title: "The office", robots: { index: false, follow: false } };

export default function Page() {
  return (<><OfficeScreen /><PageGuide page="/admin/hub/office" corner="top-right" /></>);
}
