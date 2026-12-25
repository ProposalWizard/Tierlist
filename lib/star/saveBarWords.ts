/**
 * lib/star/saveBarWords.ts — the words on the save bars (card D5): a short
 * headline and one plain line. Pure, so every case is tested.
 */
import type { SaveFailure } from "./storage";
import type { DeviceKind, OtherDeviceWarning } from "./saveClash";

export interface BarWords {
  /** "amber": nothing is lost, keep playing. "red": it needs you. */
  tone: "amber" | "red";
  icon: string;
  title: string;
  line: string;
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function failureWords(f: SaveFailure, device: DeviceKind): BarWords {
  if (f.reason === "cloud") {
    return { tone: "amber", icon: "☁️", title: "Not saved online yet", line: `Your save on this ${device} is safe. We keep trying.` };
  }
  if (f.reason === "slot-taken") {
    return { tone: "amber", icon: "☁️", title: "Not saved online", line: cap(f.message.replace(/^Not saved online:\s*/i, "")) };
  }
  if (f.signedIn && !f.onlineToo) {
    return { tone: "amber", icon: "💾", title: `Not saving on this ${device}`, line: "Your online save is safe. Keep playing." };
  }
  // No safe copy anywhere: the strong one.
  if (f.signedIn) {
    return {
      tone: "red", icon: "⚠️", title: "Your career is not being saved",
      line: f.reason === "quota"
        ? `This ${device} is full and we can't reach your online save. Free up some space before you play on.`
        : `This browser is blocking saves and we can't reach your online save. Check your signal before you play on.`,
    };
  }
  return {
    tone: "red", icon: "⚠️", title: "Your career is not being saved",
    line: f.reason === "quota"
      ? `This ${device} is full. Free up some space, or what you play now will be lost.`
      : "This browser is blocking saves, so what you play now will be lost.",
  };
}

export function otherDeviceWords(w: Pick<OtherDeviceWarning, "device" | "minutesAgo">): BarWords {
  const ago = w.minutesAgo <= 0 ? "just now" : w.minutesAgo === 1 ? "1 minute ago" : `${w.minutesAgo} minutes ago`;
  return {
    tone: "amber", icon: w.device === "computer" ? "💻" : "📱",
    title: `Also open on your ${w.device}`,
    line: `Saved there ${ago}. Best to play on one at a time.`,
  };
}

export function twoVersionsWords(inMatch: boolean): BarWords & { later: string } {
  return {
    tone: "red", icon: "🔀", title: "You have two versions of this career",
    line: inMatch ? "Both are safe. Choosing now ends this match." : "Both are safe. Pick the one to carry on with.",
    later: inMatch ? "After this match" : "Later",
  };
}
