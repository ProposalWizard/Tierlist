"use client";

import { useEffect, useState } from "react";
import { getOtherDeviceWarning, onOtherDeviceWarningChange } from "@/lib/star/storage";
import type { OtherDeviceWarning } from "@/lib/star/saveClash";
import { otherDeviceWords } from "@/lib/star/saveBarWords";
import SaveBar from "./SaveBar";

/**
 * "Also open on your phone" — Harry, 30 Sep 2026.
 *
 * When a save is opened and the cloud copy was written by a DIFFERENT device
 * in the last ten minutes (RECENT_OTHER_DEVICE_MS, lib/star/saveClash.ts),
 * playing here too is how two different saves get made. This says so, once,
 * and gets out of the way: nothing is blocked, the button just closes it.
 * The warning itself is set by reconcileCareerLoad (lib/star/storage.ts) on
 * every load.
 */
export default function OtherDeviceBanner() {
  const [warn, setWarn] = useState<OtherDeviceWarning | null>(null);
  const [closed, setClosed] = useState<OtherDeviceWarning | null>(null);

  useEffect(() => {
    setWarn(getOtherDeviceWarning());
    return onOtherDeviceWarningChange(setWarn);
  }, []);

  if (!warn || warn === closed) return null;
  return (
    <SaveBar
      words={otherDeviceWords(warn)}
      testid="other-device-banner"
      buttons={[{ label: "Carry on here", main: true, onClick: () => setClosed(warn), testid: "other-device-continue" }]}
    />
  );
}
