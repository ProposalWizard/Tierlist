"use client";

import { useEffect, useState } from "react";
import { getSaveFailure, onSaveFailureChange, thisDeviceKind, type SaveFailure } from "@/lib/star/storage";
import { failureWords } from "@/lib/star/saveBarWords";
import SaveBar from "./SaveBar";

/**
 * "Not saving on this phone" — the moment a save fails, here or online (see
 * SaveFailure in lib/star/storage.ts). Non-blocking: the game carries on
 * underneath. It clears itself as soon as a save works again, and once
 * closed it stays away until saving recovers and then fails a second time.
 * With no safe copy anywhere it is the red one, and it says so.
 */
export default function SaveFailedBanner() {
  const [failure, setFailure] = useState<SaveFailure | null>(null);
  const [dismissedId, setDismissedId] = useState<number | null>(null);

  useEffect(() => {
    setFailure(getSaveFailure());
    return onSaveFailureChange(setFailure);
  }, []);

  if (!failure || failure.id === dismissedId) return null;
  const words = failureWords(failure, thisDeviceKind());
  return (
    <SaveBar
      words={words}
      testid="save-failed-banner"
      alert={words.tone === "red"}
      buttons={[{ label: "OK", main: true, onClick: () => setDismissedId(failure.id), testid: "save-failed-ok" }]}
    />
  );
}
