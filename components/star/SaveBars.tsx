"use client";
import { lazyScreen } from "@/lib/star/lazyScreen";

const SaveMessages = lazyScreen(() => import("./careers/SaveMessages"));

/**
 * News about a save (card D1): one card at a time, the most serious first, never during a match. Mounted once from
 * app/star-dev/layout.tsx, over every Star Career screen, so nothing here is in the shared page file.
 */
export default function SaveBars() {
  return <SaveMessages />;
}
