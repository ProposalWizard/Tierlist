/** The rows, as the server stores them and the screens get them. Times are milliseconds. */
import type { How, Kind, Platform, PostState, Role, Stage, TargetState } from "./lists";
import type { Words } from "./words";
import type { Problem } from "./checks";

/** Where an action came from. "site": a person on the website. */
export type Via = "site" | "claude" | "bot" | "browser" | "system";

export interface Person { id: string; name: string; colour: string; role: Role; canApprove: boolean; goneAt: number | null }
export interface SpaceInfo { id: string; handle: string; name: string; colour: string; tz: string }

export interface Video {
  id: string; kind: Kind; num: number; code: string; title: string; stage: Stage; who: string | null;
  hook: string | null; series: string | null; audience: string | null; note: string | null;
  planDate: string | null; planTime: string | null; planAccounts: string[] | null; words: Words | null;
  approvedVersionId: string | null; latestVersionId: string | null; coverId: string | null; swipeId: string | null; /** The long video this short or static belongs to. */ partOf: string | null;
  by: string; via: Via; /** The chat or bot that put it on the plan. */ label?: string | null; at: number; changedAt: number; stageAt: number; archivedAt: number | null;
}
export interface Version {
  id: string; videoId: string; n: number; files: string[]; posterId: string | null;
  /** A picture of frames through the video, so any Claude can look at it without playing it. */
  sheetId: string | null; note: string | null;
  seconds: number | null; width: number | null; height: number | null; by: string; via: Via; label: string | null; at: number;
  approvedBy: string | null; approvedAt: number | null; approvedVia: string | null;
  /** The secret half of this version's share link, when it has one. */
  share?: string | null;
  /** The same for the link that also takes comments. */
  talk?: string | null;
}
export interface FileRow {
  id: string; key: string; name: string; type: string; bytes: number | null; kind: "video" | "image" | "audio" | "doc" | "other";
  width: number | null; height: number | null; seconds: number | null; state: "uploading" | "ready" | "gone";
  what: FileUse | null; /** Only for a link that a chat gave out: the storage's own name for an upload in parts, and how big a part is. Never shown. */ up?: { u: string; ps: number } | null;
  by: string; via: Via; label: string | null; at: number; readyAt: number | null;
}
/** What a file is for. When the upload finishes the hub puts it there by itself. */
export type FileUse =
  | { to: "version"; videoId: string; note?: string; group?: string; of?: number; index?: number; /** The number in its own name ("v3"). Used when nothing here has it or a higher one. */ n?: number; /** Finished: nobody has to look at it first, so it goes to Ready to upload. Otherwise a new cut goes to Edits. */ ready?: boolean }
  | { to: "poster"; versionId: string } | { to: "sheet"; versionId: string } | { to: "cover"; videoId: string } | { to: "swipe"; swipeId: string }
  | { to: "swipe-thumb"; swipeId: string } | { to: "swipe-sheet"; swipeId: string } | { to: "board"; boardId: string } | /** Something to cut from, not a version: it goes on the video's whiteboard. */ { to: "clip"; videoId: string; /** Words that lie under it on the whiteboard. */ note?: string } | { to: "doc"; docId: string } | { to: "account"; accountId: string } | { to: "loose" };

export interface Doc { id: string; videoId: string | null; kind: "script" | "page"; title: string; body: string; rev: number; by: string; via: Via; label?: string | null; at: number; changedBy: string; changedVia: Via; changedLabel?: string | null; changedAt: number; archivedAt: number | null }
export interface DocRev { id: string; docId: string; rev: number; body: string; by: string; via: Via; label: string | null; at: number }
export interface Board { id: string; videoId: string | null; title: string; by: string; via?: Via; label?: string | null; at: number; changedAt: number; archivedAt: number | null }
export interface BoardItem { id: string; boardId: string; kind: "note" | "text" | "image" | "link" | "video" | "box" | "arrow" | "pen"; x: number; y: number; w: number; h: number; z: number; data: Record<string, unknown>; by: string; changedAt: number; goneAt: number | null }

export interface SwipeRead { hook: string; beats: string[]; why: string; copy: string; sound?: string; words?: string }
export interface Swipe {
  id: string; url: string | null; platform: string; title: string; author: string | null; authorUrl: string | null; externalId: string | null;
  thumbId: string | null; thumbUrl: string | null; fileId: string | null; sheetId: string | null; note: string | null; tags: string[] | null; kind: Kind | null; hook: string | null;
  seconds: number | null; views: number | null; state: "new" | "read" | "failed"; stateNote: string | null; read: SwipeRead | null; readBy: string | null; readAt: number | null;
  by: string; via: Via; label?: string | null; at: number; archivedAt: number | null;
  /** The same post had two cards: this one was folded into that one. */ joinedTo?: string | null; /** Waiting to be looked up since, or again at. */ lookAt?: number | null; lookTries?: number | null; /** When its link was last looked up. */ lookedAt?: number | null; /** While the title is only the hub's guess: the line in the activity log that says it too. */ titleGuess?: number | null;
}
export interface Note {
  id: string; videoId: string; versionId: string; atS: number | null; toS: number | null; x: number | null; y: number | null; drawing: unknown | null;
  text: string; by: string; via: Via; label: string | null; at: number; doneBy: string | null; doneAt: number | null; parentId: string | null;
  /** Which picture of a static it is on, counted from 0. Null: all of them, or a video. */ page: number | null;
  /** Put out of sight: not shown on the comment link. */ hiddenAt?: number | null;
}

export interface Group { id: string; name: string; sort: number; at: number }
export interface Account {
  id: string; groupId: string; platform: Platform; name: string; handle: string | null; url: string | null; pictureId: string | null; pictureUrl: string | null;
  how: How; externalId: string | null; state: "ok" | "off" | "lost"; stateNote: string | null; can: Record<string, unknown> | null;
  target: Partial<Record<Kind, number>> | null; times: string[] | null; words: { hashtags?: string[]; footer?: string } | null;
  sort: number; by: string; at: number; connectedBy: string | null; connectedAt: number | null; syncedAt: number | null; syncNote: string | null; archivedAt: number | null;
}
export interface PostOptions {
  visibility?: "public" | "unlisted" | "private"; ai?: boolean; notify?: boolean; category?: string; playlist?: string;
  shareToFeed?: boolean; coverAt?: number; trial?: boolean; comments?: boolean; duet?: boolean; stitch?: boolean;
}
export interface Post {
  id: string; videoId: string; versionId: string; kind: Kind; state: PostState; at: number | null; note: string | null; /** Somebody ticked "post it again". */ repeatOk: boolean;
  /** What they were asked about then, by account: everything that was there at that moment (`at`), and what these other posts of the video put there. Whatever turns up later nobody was asked about, so it does stop this post. Read it with askedAbout (worker/core/views.ts). */ again: Record<string, { at: number; posts: string[] }> | null;
  /** Somebody chose this version over the one the hub uses by itself. Then it stays, also when a newer one is approved. */ pinned: boolean;
  approvedBy: string | null; approvedAt: number | null; approvedHow: string | null; approvedPrint: string | null;
  by: string; via: Via; label: string | null; madeAt: number; changedAt: number; doneAt: number | null;
}
export interface Target {
  id: string; postId: string; accountId: string; words: Words; options: PostOptions | null; edited: boolean; state: TargetState; step: Record<string, unknown> | null;
  tries: number; error: string | null; externalId: string | null; link: string | null; doneAt: number | null; changedAt: number;
}
export interface Numbers {
  views: number | null; likes: number | null; comments: number | null; shares: number | null; saves: number | null; reach: number | null;
  follows: number | null; avgPct: number | null; avgSeconds: number | null; minutes: number | null; impressions: number | null; clickRate: number | null; skipRate: number | null;
}
export interface Published extends Numbers {
  id: string; accountId: string; videoId: string | null; versionId: string | null; targetId: string | null; source: "hub" | "hand" | "found";
  externalId: string | null; link: string | null; kind: Kind; title: string; caption: string | null; thumb: string | null; seconds: number | null; at: number;
  /** Views when the post was 1, 3, 7 and 28 days old, so posts are compared at the same age. */
  v1: number | null; v3: number | null; v7: number | null; v28: number | null;
  numbersAt: number | null; hitAt: number | null; goneAt: number | null; by: string | null;
  /** 1: someone said it has no video here, so nobody needs to ask again. */ alone?: number | null;
}
export interface Snap { publishedId: string; at: number; views: number | null; likes: number | null; comments: number | null; shares: number | null; saves: number | null; reach: number | null; avgPct: number | null }
export interface DayStat { accountId: string; day: string; followers: number | null; views: number | null; reach: number | null; minutes: number | null }
export interface Detail { publishedId: string; kind: "retention" | "traffic" | "audience" | "countries" | "reach" | "changes"; at: number; data: unknown }
export interface Comment { id: string; publishedId: string; externalId: string; author: string; text: string; likes: number; at: number; replies: number; replied: boolean; hiddenAt: number | null }

/** A saved example with its links ready to show. */
export interface SwipeView extends Swipe { /** Its title and picture are being fetched right now. */ looking: boolean; thumb: string | null; file: { url: string; type: string; name: string; download: string } | null; sheet: string | null; usedIn: { id: string; code: string; title: string }[] }

export interface Partner { id: string; name: string; platform: string | null; link: string | null; /** An email address, a handle or whoever to ask for. */ contact?: string | null; followers: number | null; idea: string | null; state: "idea" | "asked" | "talking" | "yes" | "no"; who: string | null; by: string; via: Via; label?: string | null; at: number; changedAt: number; archivedAt: number | null }
export interface Read { id: string; kind: "week" | "note"; title: string; body: string; data: unknown | null; fromDay: string | null; toDay: string | null; by: string; via: Via; label: string | null; at: number }
/** A job left for whichever Claude looks next. `forId`: for the Claude of this person. `forLabel`: for one chat or bot, by its name. It comes first there. */
export interface Ask { id: string; kind: "script" | "words" | "cover" | "swipe" | "notes" | "read" | "other"; videoId: string | null; swipeId: string | null; forId: string | null; forLabel: string | null; text: string; state: "waiting" | "taken" | "done" | "dropped"; by: string; via: Via; label: string | null; at: number; takenBy: string | null; takenAt: number | null; doneAt: number | null; answer: string | null }
export interface EventRow { id: number; at: number; kind: string; by: string; via: Via; label: string | null; text: string | null; videoId: string | null; postId: string | null; accountId: string | null; data: Record<string, unknown> | null }
/** Who did something: the person, and the chat or bot that did it for them. */
export interface EventBy { personId: string; via: Via; label: string | null }
export interface SavedView { id: string; name: string; screen: string; data: Record<string, unknown>; by: string; at: number }

/* ---- what the screens get: rows with the joined-up parts ---- */
export interface VersionView extends Version { urls: { id: string; url: string; type: string; name: string; bytes: number | null; download: string }[]; poster: string | null; sheet: string | null; approved: boolean; openNotes: number }
export interface VideoCard extends Video {
  poster: string | null; latest: { id: string; n: number; at: number; by: string; approved: boolean; seconds: number | null; /** Open notes on this very version. */ notes: number } | null;
  /** The newest approved version. This is what "the latest video" means. */
  approved: { id: string; n: number } | null;
  versions: number; openNotes: number; hasScript: boolean; /** At least one account has words of its own for it. */ ownWords?: boolean; examples: number; nextPostAt: number | null; postState: PostState | null; /** The post nextPostAt and postState talk about. */ postId: string | null; views: number | null; out: number;
  /** When it last went out somewhere. */ outAt: number | null;
  /** What somebody said they are doing on it right now. Gone after a day, or as soon as a post of it is made or a new version comes in. */ working?: Doing | null;
}
export interface Doing { text: string; by: string; via: Via; label: string | null; at: number }
export interface TargetView extends Target {
  account: Pick<Account, "id" | "name" | "platform" | "how" | "handle" | "state" | "url">; problems: Problem[]; text: { title: string; text: string };
  /** While something is wrong with it (`error`) and the hub goes on by itself: when. Null: the hub does nothing more with it by itself. */ again: number | null;
}
/** `takes`: the post still waits for a yes and moves to this version by itself once somebody approves it. A post that has its yes never swaps by itself: what was approved is what goes out. */
export interface NewerVersion { id: string; n: number; approved: boolean; takes: boolean; by: string; via: Via; label: string | null; at: number; note: string | null }
export interface PostView extends Post {
  /** Changes with everything a yes covers. Give it back as `seen` with the yes, so it only counts for what was on the screen. */ print: string;
  targets: TargetView[]; problems: Problem[]; missed: boolean;
  /** It had its yes, and somebody who can't give one changed it after that. Going on takes a new yes. */ yesGone: boolean;
  video: { id: string; code: string; title: string; kind: Kind; poster: string | null; coverId: string | null; who: string | null };
  version: { id: string; n: number; approved: boolean };
  /** A newer version of the video that this post does not send, while nothing of the post is out. Everything that shows a planned post says so. */ newer: NewerVersion | null;
  /** Everything a person needs to post by hand. */
  files: { name: string; type: string; url: string; download: string }[];
}
