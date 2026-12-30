/** The fixed lists every part of the hub uses. Pure: no imports, safe in the browser and on the server. */

export const KINDS = ["short", "long", "static"] as const;
export type Kind = (typeof KINDS)[number];
export const KIND_NAMES: Record<Kind, string> = { short: "Short", long: "Long", static: "Static" };
/** The three as groups on a page, YouTube films first. */
export const FORMATS = [{ kind: "long", name: "YouTube" }, { kind: "short", name: "Short form" }, { kind: "static", name: "Statics" }] as const satisfies readonly { kind: Kind; name: string }[];
/** "2 shorts", "1 long video", "3 statics" */
export const kindCount = (k: Kind, n: number) => `${n} ${k === "long" ? `long video${n === 1 ? "" : "s"}` : `${k}${n === 1 ? "" : "s"}`}`;

/**
 * Where a video stands. Each stretch has a page of its own, and a video moves from one page to the next: what is being made (Plan), a cut somebody looks at (Edits),
 * a finished one (Ready to upload), one with a time (Calendar), one that is out (Results).
 */
export const STAGES = ["idea", "script", "making", "review", "ready", "scheduled", "posted"] as const;
export type Stage = (typeof STAGES)[number];
export const STAGE_NAMES: Record<Stage, string> = { idea: "Idea", script: "Script", making: "Making", review: "Review", ready: "Ready", scheduled: "Scheduled", posted: "Posted" };
/** What is on the plan when nobody asks for more: what is still being made. */
export const MAKING: readonly Stage[] = ["idea", "script", "making"];
export const stageIndex = (s: Stage) => STAGES.indexOf(s);

/** Starting choices. Each profile can change its own (settings, Lists). */
export const FIRST_CHOICES = {
  hook: ["Hot take", "Number", "Question", "Story", "Versus"],
  audience: ["Casual fans", "Game players", "Hardcore fans", "Kids and Roblox"],
  series: [] as string[],
};
export type ChoiceList = keyof typeof FIRST_CHOICES;
export const CHOICE_NAMES: Record<ChoiceList, string> = { hook: "Hook", audience: "Audience", series: "Series" };

export const PLATFORMS = ["youtube", "instagram", "tiktok", "facebook_page", "facebook_profile", "x", "practice", "other"] as const;
export type Platform = (typeof PLATFORMS)[number];

/** How a post gets out: straight from the hub, through the posting service, by a person, or pretend. */
export type How = "own" | "service" | "hand" | "practice";

export interface PlatformInfo {
  id: Platform; name: string;
  /** The usual way this platform is posted to. Any account can be switched to "hand". */
  how: How;
  /** What the hub can post there by itself. Anything else is a by-hand job. */
  auto: Kind[];
  /** The word for a post there. */
  says: Record<Kind, string>;
  /** Which numbers we can read. */
  stats: string;
  home: string;
}
export const PLATFORM: Record<Platform, PlatformInfo> = {
  youtube: { id: "youtube", name: "YouTube", how: "own", auto: ["short", "long"], says: { short: "Short", long: "Video", static: "Community post" }, stats: "Full numbers", home: "https://www.youtube.com/" },
  instagram: { id: "instagram", name: "Instagram", how: "own", auto: ["short", "static"], says: { short: "Reel", long: "Video", static: "Post" }, stats: "Good numbers", home: "https://www.instagram.com/" },
  tiktok: { id: "tiktok", name: "TikTok", how: "service", auto: ["short", "long", "static"], says: { short: "TikTok", long: "TikTok", static: "Photo post" }, stats: "Main numbers", home: "https://www.tiktok.com/" },
  facebook_page: { id: "facebook_page", name: "Facebook Page", how: "own", auto: ["short", "long", "static"], says: { short: "Reel", long: "Video", static: "Post" }, stats: "Good numbers", home: "https://www.facebook.com/" },
  facebook_profile: { id: "facebook_profile", name: "Facebook profile", how: "hand", auto: [], says: { short: "Reel", long: "Video", static: "Post" }, stats: "Typed in by you", home: "https://www.facebook.com/" },
  x: { id: "x", name: "X", how: "service", auto: ["short", "long", "static"], says: { short: "Post", long: "Post", static: "Post" }, stats: "Main numbers", home: "https://x.com/" },
  practice: { id: "practice", name: "Practice", how: "practice", auto: ["short", "long", "static"], says: { short: "Pretend post", long: "Pretend post", static: "Pretend post" }, stats: "Made-up numbers", home: "" },
  other: { id: "other", name: "Other", how: "hand", auto: [], says: { short: "Post", long: "Post", static: "Post" }, stats: "Typed in by you", home: "" },
};
export const HOW_NAMES: Record<How, string> = { own: "Posts itself", service: "Posts itself", hand: "By hand", practice: "Pretend" };

export type PostState = "draft" | "approved" | "sending" | "done" | "part" | "failed" | "cancelled";
export const POST_STATE_NAMES: Record<PostState, string> = {
  draft: "Needs a yes", approved: "Scheduled", sending: "Going out", done: "Posted", part: "Partly posted", failed: "Did not post", cancelled: "Cancelled",
};
export type TargetState = "waiting" | "preparing" | "ready" | "sending" | "checking" | "done" | "failed" | "hand" | "cancelled";
export const TARGET_STATE_NAMES: Record<TargetState, string> = {
  waiting: "Waiting", preparing: "Getting ready", ready: "Ready", sending: "Going out", checking: "Checking", done: "Posted", failed: "Did not post", hand: "Post by hand", cancelled: "Cancelled",
};

export const COLOURS = ["#14432a", "#2a2f8f", "#7a2438", "#7a4a12", "#4b2a7a", "#125560"] as const;
export const PERSON_COLOURS = ["#1f7a4a", "#2f5fd0", "#8a4bd6", "#b5562a", "#a3345f", "#1f7f8c"] as const;

export const ROLES = ["owner", "member", "viewer"] as const;
export type Role = (typeof ROLES)[number];
export const ROLE_NAMES: Record<Role, string> = { owner: "Runs it", member: "Works on it", viewer: "Can look and leave notes" };

/**
 * Who did something, in words: "Mikey", "Mikey's Claude", "Grok". The person always comes first, so one person with two chats never looks like two people:
 * "Harry (through Harry-phone)". A yes is a person's own, whoever passed it on: "Mikey (through Grok)". A bot that did something itself is just the bot.
 */
export function whoDid(e: { by: string; via: string; label?: string | null; kind?: string }, person: (id: string) => string): string {
  const name = person(e.by), yes = e.kind === "post_approved" || e.kind === "version_approved"; if (!e.label) return e.via === "claude" ? `${name}'s Claude` : name;
  if (yes) return `${name} (through ${e.label})`; return e.via !== "claude" || e.label.toLowerCase().startsWith(`${name.toLowerCase()}'s `) ? e.label : `${name} (through ${e.label})`;
}
/** Things that happen, for the activity log, the phone and later Slack. */
export const EVENTS: Record<string, string> = {
  video_made: "New video on the plan", stage: "Stage changed", changed: "Title, date or person changed", working: "Someone is working on a video", version_added: "New version uploaded", version_approved: "Version approved",
  version_unapproved: "Approval taken back", script_saved: "Script changed", note_added: "New note on a video", notes_done: "Notes ticked off",
  swipe_saved: "Saved to the swipe file", swipe_read: "Example written up", post_draft: "Post waiting for a yes", post_approved: "Post approved",
  post_moved: "Post moved", post_cancelled: "Post cancelled", post_back: "Post needs a new yes", post_out: "Post is out", post_failed: "Post failed", post_unsure: "Not sure if a post went out",
  post_missed: "Post missed its time", hand_due: "Post by hand now", hand_done: "Posted by hand", hand_undone: "Not posted by hand after all", nothing_today: "Nothing going out today",
  hit: "Post doing far better than normal", account_lost: "Account needs reconnecting", account_added: "Account added", partner_added: "New partner idea",
  put_away: "Put away or brought back", read_written: "Results written up", ask: "Waiting for Claude", ask_done: "Claude finished a job", person_joined: "Someone joined",
};
/** About something that has to come off a platform again (`tell` in worker/engine/post.ts: it says where to look). That is no post that failed. */
export const isTakingBack = (e: { kind: string; data?: Record<string, unknown> | null }): boolean => e.kind === "post_failed" && !!e.data && "link" in e.data;
/** What to call one thing that happened. */
export const eventName = (e: { kind: string; data?: Record<string, unknown> | null }): string | undefined => (isTakingBack(e) ? "Look at a post" : EVENTS[e.kind]);
