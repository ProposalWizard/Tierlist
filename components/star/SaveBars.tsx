"use client";
import SaveFailedBanner from "./SaveFailedBanner";
import OtherDeviceBanner from "./OtherDeviceBanner";
import StaleSaveBanner from "./StaleSaveBanner";
import SaveCorrectedBanner from "./SaveCorrectedBanner";
import { useEffect, useState } from "react";
import { MY_CAREERS_LOOK, careersLook } from "@/lib/star/myCareers/look";
import { lazyScreen } from "@/lib/star/lazyScreen";

const SaveMessages = lazyScreen(() => import("./careers/SaveMessages"));

/**
 * Where the save bars sit: the top of the screen, over every Star Career
 * screen, the most serious first. Mounted once from app/star-dev/layout.tsx,
 * so nothing here is in the shared page file. If two are up they stack;
 * before, one covered the other.
 */
export default function SaveBars() {
  // My careers (card D1): the same news on the one save card, after the match
  const [mine, setMine] = useState(!!MY_CAREERS_LOOK);
  useEffect(() => setMine(!!careersLook()), []);
  if (mine) return <SaveMessages />;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[100] mx-auto flex w-full max-w-md flex-col gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <StaleSaveBanner />
      <SaveFailedBanner />
      <SaveCorrectedBanner />
      <OtherDeviceBanner />
    </div>
  );
}
