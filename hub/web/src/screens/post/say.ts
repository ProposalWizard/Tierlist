/** How posts are talked about: one short word for where a post is, who may say yes, which accounts. Used by the Post part and the calendar. */
import type { Platform, TargetState } from "../../../../shared/lists";
import { linkIn } from "../../../../shared/link";
import type { Account, Person, PostView, TargetView } from "../../../../shared/types";

export type Tone = "" | "good" | "warn" | "bad" | "go";
export interface Said { word: string; tone: Tone }
const live = (p: Pick<PostView, "targets">) => p.targets.filter((t) => t.state !== "cancelled");
/** It failed, but nobody said a clear no: the sentence under it says where to look before anything else. Then "did not post" would be saying too much. */
export const maybeOut = (t: Pick<TargetView, "state" | "error">) => t.state === "failed" && /look on /i.test(t.error ?? "");
const failedWord = (ts: Pick<TargetView, "state" | "error">[]) => (ts.some(maybeOut) ? "Not sure it posted" : "Did not post");
export function sayPost(p: PostView): Said {
  const ts = live(p), n = (...s: TargetState[]) => ts.filter((t) => s.includes(t.state)).length, out = n("done"), bad = n("failed"), hand = n("hand");
  if (p.state === "cancelled") return { word: "Cancelled", tone: "" };
  if (p.state === "draft") return p.missed ? { word: "Missed its time", tone: "bad" } : { word: "Needs a yes", tone: "warn" };
  if (bad && !out && bad === ts.length) return { word: failedWord(ts), tone: "bad" };
  if (bad) return { word: out ? `${out} of ${ts.length} posted` : `${bad} did not post`, tone: "bad" };
  if (p.state === "done") return { word: "Posted", tone: "good" };
  if (hand) return { word: "Post by hand", tone: "bad" };
  if (n("sending", "checking") || p.state === "sending") return { word: out ? `${out} of ${ts.length} posted` : "Going out", tone: "go" };
  return { word: "Scheduled", tone: "go" };
}
/** A post can change its time until part of it is out, and never in the moment it is being sent. */
export function canMove(p: PostView, now: number): boolean {
  const ts = live(p), busy = ts.some((t) => t.state === "sending" || t.state === "checking"), begun = p.state !== "draft" && p.at != null && p.at <= now && ts.some((t) => t.state === "done");
  return !["done", "cancelled"].includes(p.state) && !busy && !begun;
}
/** One account of a post, in a few words. */
export function sayTarget(t: TargetView, p: Pick<PostView, "at" | "state">, clock: (ms: number) => string): Said {
  if (t.state === "done") return { word: t.doneAt ? `Posted ${clock(t.doneAt)}` : "Posted", tone: "good" };
  if (t.state === "failed") return { word: failedWord([t]), tone: "bad" };
  if (t.state === "hand") return { word: "Post by hand now", tone: "bad" };
  if (t.state === "sending" || t.state === "checking") return { word: "Going out", tone: "go" };
  if (t.account.how === "hand") return { word: "By hand", tone: "" };
  if (t.state === "preparing") return { word: "Getting ready", tone: "" };
  if (t.state === "ready") return { word: "Ready", tone: "" };
  return { word: p.state === "draft" ? "" : "Waiting", tone: "" };
}
/** "Tomorrow, 18:00" in the middle of a sentence. */
export const low = (s: string) => s.replace(/^(To|Yes)/, (x) => x.toLowerCase());
/** "Harry or Mikey" */
export const orList = (names: string[]) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`);
export const andList = (names: string[]) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
export const canSayYes = (people: readonly Person[]) => orList(people.filter((p) => p.canApprove && !p.goneAt).map((p) => p.name)) || "someone who can approve";
/** "4 accounts", or the name when there is only one. */
export const toAccounts = (list: readonly { name: string }[]) => (list.length === 1 ? list[0]!.name : `${list.length} accounts`);
export const howSaid = (a: Pick<Account, "how" | "state">): Said => (a.how === "hand" ? { word: "By hand", tone: "" } : a.how === "practice" ? { word: "Pretend", tone: "" } : a.state === "lost" ? { word: "Needs reconnecting", tone: "bad" } : a.state === "off" ? { word: "Not connected", tone: "warn" } : { word: "Posts itself", tone: "" });
export const ready = (a: Pick<Account, "how" | "state">) => a.state === "ok" || a.how === "hand" || a.how === "practice";
/** What the box for the longer words is called there. */
export const captionName = (p: Platform) => (p === "youtube" ? "Description" : p === "x" ? "Post" : "Caption");
/** A link somebody pasted, with or without the https and with words around it. Null when it isn't one. */
export function linkOf(typed: string): string | null { const t = linkIn(typed) ?? typed.trim(); if (!t || /\s/.test(t)) return null; try { const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); return u.hostname.includes(".") ? u.href : null; } catch { return null; } }
