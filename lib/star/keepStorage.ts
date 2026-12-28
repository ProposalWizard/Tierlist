/**
 * lib/star/keepStorage.ts — asks the browser once to protect the careers on
 * this device (card D1, 24 Dec 2026).
 *
 * A full phone may clear any website's saved data, oldest first. A browser
 * that says yes here clears other sites before this one. Chrome and Safari
 * decide on their own, Firefox shows a small box, and some say no: then
 * everything carries on exactly as before, and the online save is still the
 * real safety net. Asked after a match, never on the way in, and once per
 * device whatever the answer.
 */
const ASKED_KEY = "star-storage-asked-v1";

export type KeepAnswer = "kept" | "already" | "no" | "asked-before" | "cannot";

export async function askToKeepSaves(now = Date.now()): Promise<KeepAnswer> {
  try {
    const st = typeof navigator !== "undefined" ? navigator.storage : undefined;
    if (!st || typeof st.persist !== "function") return "cannot";
    if (localStorage.getItem(ASKED_KEY) !== null) return "asked-before";
    if (typeof st.persisted === "function" && await st.persisted()) {
      localStorage.setItem(ASKED_KEY, JSON.stringify({ at: now, answer: "already" }));
      return "already";
    }
    // Written before asking, so a page closed on the box is never asked twice.
    localStorage.setItem(ASKED_KEY, JSON.stringify({ at: now, answer: "asked" }));
    const answer = (await st.persist()) ? "kept" : "no";
    localStorage.setItem(ASKED_KEY, JSON.stringify({ at: now, answer }));
    return answer;
  } catch {
    return "cannot";
  }
}
