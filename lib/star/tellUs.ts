/**
 * lib/star/tellUs.ts — "Tell us" on a save that will not open (card D7).
 *
 * One short report into the same `feedback` table the site's own feedback box
 * uses (components/FeedbackForm.tsx), so it lands in the team's bugs list. It
 * says what is wrong with the save, never the save itself: 500 characters is
 * the most that table takes, and a save is hundreds of kilobytes. The save
 * goes with it as a file the player keeps ("Save a copy").
 */
import { createClient } from "@/lib/supabase/client";
import { PACKED_APP } from "@/lib/app/packed";
import type { UnopenedSave } from "./storage";

export const TEAM_EMAIL = "knowitballcontact@gmail.com";
const MAX_REPORT = 500;

/** The report's words. Pure, so it can be tested. */
export function wontOpenReport(b: Pick<UnopenedSave, "slot" | "playerName" | "season" | "version" | "size"> | null, slot: number, where: "device" | "account"): string {
  const bits = [
    `Road to the Golden Ball: Save ${slot} won't open (${where === "account" ? "the online copy" : "the copy on this device"}).`,
    b?.playerName ? `Player: ${b.playerName}.` : "",
    b?.season ? `Season ${b.season}.` : "",
    b ? `Save type ${b.version ?? "unreadable"}, ${Math.max(1, Math.round(b.size / 1024))} KB.` : "",
  ];
  return bits.filter(Boolean).join(" ").slice(0, MAX_REPORT);
}

/** Send it. False: no signal, or the phone app (which never goes online). */
export async function sendReport(message: string): Promise<boolean> {
  if (PACKED_APP) return false;
  try {
    const supabase = createClient();
    const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
    const { error } = await supabase.from("feedback").insert([{
      message, page_url: window.location.href, ...(data.user ? { user_id: data.user.id } : {}),
    }]);
    if (error) return false;
    fetch("/api/team/bug-ring", { method: "POST", keepalive: true }).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

/** Give the save as a file. False when this browser will not. */
export function downloadUnopened(b: UnopenedSave, now = Date.now()): boolean {
  try {
    const url = URL.createObjectURL(new Blob([b.raw], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `knowitball-save${b.slot}-wont-open-${new Date(now).toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return true;
  } catch {
    return false;
  }
}
