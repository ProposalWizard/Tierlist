/**
 * THE RARE MESSAGES ABOUT A SAVE, in one shape: what happened, what is safe, one button. Pure (tests/star/myCareers.mts);
 * drawn by components/star/careers/SaveMessage.tsx, always after a match and never over one.
 */
import type { DeviceKind, OtherDeviceWarning } from "../saveClash";
import type { SaveFailure } from "../storage";
import { correctedWords } from "../saveBarWords";
import { leftWords } from "../matchMark";

export type MessageId = "two" | "wont-open" | "full" | "put-back" | "match" | "phone-only" | "other-device" | "not-kept" | "delete" | "go-back" | "replace" | "replace-code";
export interface Message {
  id: MessageId;
  icon: "two" | "shield" | "full" | "back" | "ball" | "phone" | "bin";
  /** What happened. */
  title: string;
  /** What is safe. */
  safe: string;
  main: string;
  quiet?: string;
}

export const twoVersions = (name: string, sameCareer: boolean, canKeepBoth: boolean): Message => ({
  id: "two", icon: "two",
  title: sameCareer ? `Two versions of ${name}` : "Two careers, one place",
  safe: sameCareer ? "You played on two devices. Both are safe." : "Both are safe. Pick the one that stays here.",
  main: "Keep this one", quiet: canKeepBoth ? "Keep both" : "Not now",
});

export const wontOpen = (name: string): Message => ({
  id: "wont-open", icon: "shield", title: name ? `${name} won't open` : "This career won't open",
  safe: "Nothing is lost. We have kept it.", main: "Tell us", quiet: "Start a new career here",
});

/** Two copies want one place, found while you played: the choice itself is the two side by side. */
export const mustChoose = (sameCareer: boolean): Message => ({
  id: "two", icon: "two", title: sameCareer ? "Two versions of this career" : "Two careers, one place",
  safe: sameCareer ? "You played on two devices. Both are safe." : "Both are safe. Pick the one that stays here.", main: "Choose", quiet: "Not now",
});

/** Saving stopped working. */
export function notSaving(f: SaveFailure, device: DeviceKind, name: string): Message {
  if (f.reason === "slot-taken") return mustChoose(false);
  if (f.reason === "cloud") return {
    id: "phone-only", icon: "phone", title: `${name} is only on this ${device}`,
    safe: "Nothing is lost. It saves by itself when the signal is back.", main: "OK",
  };
  const why = f.reason === "quota" ? `This ${device} is full` : "This browser won't save";
  if (f.signedIn && !f.onlineToo) return { id: "full", icon: "full", title: why, safe: `${name} is still being saved to your account.`, main: "OK" };
  return {
    id: "full", icon: "full", title: why,
    safe: `${name} is safe up to the last save. ${f.reason === "quota" ? "Free some space before you play on." : "What you play now would be lost."}`,
    main: "OK",
  };
}

export function putBack(corrected: string[], money: number): Message {
  const w = correctedWords(corrected, money);
  return { id: "put-back", icon: "back", title: w.title, safe: w.line, main: "OK", quiet: "That's wrong" };
}

export const matchLeft = (minute: number, opponent: string): Message => ({
  id: "match", icon: "ball", title: `${opponent} match not finished`,
  safe: `${leftWords(minute)} Everything before it is saved.`, main: "Kick off again", quiet: "Not now",
});

export const otherDevice = (w: Pick<OtherDeviceWarning, "device">): Message => ({
  id: "other-device", icon: "phone", title: `Also open on your ${w.device}`,
  safe: "Nothing is lost. Play on one at a time.", main: "Play here",
});

// ── the three questions ───────────────────────────────────────────────────

export const askDelete = (name: string): Message => ({
  id: "delete", icon: "bin", title: `Delete ${name}?`, safe: "You can bring this career back for 30 days.", main: "Delete", quiet: "Keep it",
});
export const askReplace = (name: string): Message => ({
  id: "replace", icon: "bin", title: `Replace ${name}?`, safe: "You can bring this career back for 30 days.", main: "Start new career", quiet: "Keep it",
});
export const askGoBack = (point: string): Message => ({
  id: "go-back", icon: "back", title: `Go back to ${point.replace(/^[^,]*/, (day) => day.replace(/ /g, "\u00a0"))}?`, safe: "Where you are now is kept, so you can change your mind.", main: "Go back", quiet: "Stay here",
});

/** Said when no copy could be kept: nothing was changed. */
export const NOT_CHANGED = "There was no room to keep this career safe, so nothing was changed.";

/** A save code would go over careers that are here (components/star/MoveSavesPanel.tsx). */
export const askCode = (which: string, many: boolean): Message => ({
  id: "replace-code", icon: "two", title: `Replace ${which}?`, safe: `The ${many ? "careers" : "career"} in the code will take ${many ? "their places" : "its place"} on this device.`, main: "Replace", quiet: "Not now",
});
