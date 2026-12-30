/** The one thing a video needs next, worked out from where it really is. The video page shows it on top; a card of the plan can ask it too. */
import type { Problem } from "../../../../shared/checks";
import { stageIndex, type PostState, type TargetState } from "../../../../shared/lists";
import type { NewerVersion, VideoCard } from "../../../../shared/types";
import { low, toAccounts } from "../post/say";

export interface Next {
  /** "Review version 3", or plain news: "Goes out Mon 28 Dec, 18:00 to 4 accounts". */ say: string;
  /** The part of the video page it belongs to. */ part: "script" | "review" | "post";
  /** Something to do, so it is a button. Otherwise it is only news. */ todo: boolean;
  /** The button lets you pick the file at once. */ file?: true;
  /** Beside the button: what happens when nobody does anything. "Version 2 goes out tomorrow, 18:00" */ news?: string;
}
export interface NextPost {
  state: PostState; at: number | null; missed: boolean; targets: readonly { state: TargetState; account: { name: string }; problems?: readonly Pick<Problem, "level">[] }[];
  /** What stands in its way. With a "stop" nobody can say yes to it. */ problems?: readonly Pick<Problem, "level">[];
  version?: { n: number }; /** Somebody chose this version on purpose. */ pinned?: boolean; /** One that came in after the version this post sends. */ newer?: Pick<NewerVersion, "n" | "approved" | "takes"> | null;
}
export interface Reader { /** May change things. */ edit: boolean; /** May say yes to a post. */ approve: boolean; /** Who may: "Harry or Mikey". */ yes: string; /** "Mon 28 Dec, 18:00" */ at: (ms: number) => string; now: number }
type Of = Pick<VideoCard, "kind" | "stage" | "archivedAt" | "latest" | "hasScript" | "postState" | "nextPostAt" | "out">;

const stuck = (p: NextPost) => [...(p.problems ?? []), ...p.targets.flatMap((t) => t.problems ?? [])].some((x) => x.level === "stop");
/**
 * Never offers what this person can't do: somebody who may only look gets the news. Nothing at all for a video that was put away.
 * A card alone is enough. With its posts it also knows how many accounts there are, and tells a job to do by hand from one that is being sent.
 */
export function nextStep(v: Of, me: Reader, posts?: readonly NextPost[]): Next | null {
  if (v.archivedAt) return null;
  const card: NextPost[] = v.postState ? [{ state: v.postState, at: v.nextPostAt, missed: v.postState === "draft" && v.nextPostAt != null && v.nextPostAt < me.now, targets: [] }] : [];
  const all = [...(posts ?? card)].sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity)), going = all.filter((p) => !["draft", "done", "cancelled"].includes(p.state)), any = (s: TargetState) => going.some((p) => p.targets.some((t) => t.state === s));
  const news = (say: string): Next => ({ say, part: "post", todo: false }), todo = (say: string, part: Next["part"] = "post", file?: true): Next | null => (me.edit ? { say, part, todo: true, ...(file && { file }) } : null);

  // What went wrong comes first, then what waits for a person, then what goes by itself.
  if (going.some((p) => p.state === "failed" || p.state === "part") || any("failed")) return todo("See what went wrong") ?? news(going.some((p) => p.state === "failed") ? "It did not go out" : "It did not go out everywhere");
  if (any("hand")) return todo("Post it by hand") ?? news("Waiting to be posted by hand");
  if (going.some((p) => p.state === "sending")) return news("Going out now");
  const set = going[0]; if (set) {
    const to = set.targets.filter((t) => t.state !== "cancelled").map((t) => t.account), due = set.at == null || set.at <= me.now, goes = `goes out ${due ? "now" : low(me.at(set.at!))}`, { newer } = set;
    if (!newer || !set.version) return news(`G${goes.slice(1)}${to.length ? ` to ${toAccounts(to)}` : ""}`);
    // What got its yes is what goes out, also when a newer version came in. So it says which one that is, and offers what helps while there is time: watch the newer one, or send that one.
    const says = `Version ${set.version.n} ${goes}`, help = due ? null : !newer.approved ? todo(`Review version ${newer.n}`, "review") : set.pinned ? null : todo(`Use version ${newer.n}`); return help ? { ...help, news: says } : news(says);
  }
  const draft = all.find((p) => p.state === "draft");
  // A post without a yes takes a newer version by itself as soon as that one is approved. So that comes before the yes to the post.
  if (draft?.newer?.takes && !draft.newer.approved && !draft.missed && me.edit) return todo(`Review version ${draft.newer.n}`, "review");
  if (draft) return draft.missed ? (todo("Pick a new time") ?? news("Missed its time")) : draft.at == null ? (todo("Pick a time") ?? news("Has no time yet")) : stuck(draft) ? (todo("Fix the post") ?? news("Can't go out yet")) : me.approve ? todo("Say yes to the post") : news(`Waiting for ${me.yes}`);

  if (v.out > 0) return { say: "See the numbers", part: "post", todo: true };
  // Somebody called it posted, but the hub never heard where.
  if (v.stage === "posted") return todo("Add its link");
  if (v.latest) return v.latest.approved || v.stage === "ready" ? todo("Post it") : todo(`Review version ${v.latest.n}`, "review");
  if (v.kind === "static") return todo("Upload the picture", "review", true);
  // Being made without a script here: then it doesn't need one.
  return v.hasScript || stageIndex(v.stage) >= stageIndex("making") ? todo("Upload the video", "review", true) : todo("Write the script", "script");
}
