"use client";

import { useEffect, useState } from "react";
import { onSaveCorrected } from "@/lib/star/storage";
import { correctedWords, type BarWords } from "@/lib/star/saveBarWords";
import { sendReport } from "@/lib/star/tellUs";
import SaveBar from "./SaveBar";

/**
 * "We put your money back to £50k" (card D3, 24 Dec 2026). Only ever shown
 * when the server corrects an edited save, which it does only once its check
 * is set to block (STAR_SAVE_GUARD=enforce). Today it only keeps a note, so
 * nobody sees this. "That's wrong" sends a short note to the team, so an
 * honest player caught by a limit can say so.
 */
export default function SaveCorrectedBanner() {
  const [words, setWords] = useState<BarWords | null>(null);
  const [told, setTold] = useState<"no" | "yes" | "failed">("no");
  useEffect(() => onSaveCorrected((_slot, career, corrected) => {
    setTold("no");
    setWords(correctedWords(corrected, career.money));
  }), []);
  if (!words) return null;
  return (
    <SaveBar
      words={words}
      testid="save-corrected-banner"
      buttons={[
        { label: "OK", main: true, onClick: () => setWords(null), testid: "save-corrected-ok" },
        ...(told === "no" ? [{
          label: "That's wrong", testid: "save-corrected-wrong",
          onClick: () => { void sendReport(`Road to the Golden Ball: a player says a save correction was wrong. "${words.title}. ${words.line}"`).then((ok) => setTold(ok ? "yes" : "failed")); },
        }] : []),
      ]}
    >
      {told !== "no" && <p className="mt-1 text-[12px] font-bold leading-snug text-amber-100">{told === "yes" ? "Thanks, we have been told." : "Couldn't send that. Try again later."}</p>}
    </SaveBar>
  );
}
