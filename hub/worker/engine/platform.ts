/**
 * How the hub talks to one platform. Each platform is one file in ./platforms with one Adapter.
 *
 * Posting is a set of small steps. `advance` does the next one and says when to come back. It can be stopped at any moment
 * and started again, so before any request that makes something on the platform it must call `g.save()` with what it is about
 * to do. If it wakes up and finds "I was about to publish" without an answer, it LOOKS on the platform. It never sends twice.
 *
 * A step is the platform file's own business. Nobody else reads it or throws it away, also not when the words, the cover, the time
 * or the version change: `advance` is simply called again, compares what it made with what is wanted now, and puts it right.
 *
 * `g.save()` is the one gate anything goes live through. It refuses (throws `Stopped`) when the post was cancelled, moved or
 * changed a moment ago, and it never lets a step say "about to go live" before its time, more than three hours late or without a
 * yes. So whatever comes after it is safe to do, and whatever it refuses never happens. Let the throw fly out of `advance`.
 */
import type * as T from "../../shared/types";
import type { TargetState } from "../../shared/lists";
import type { Engine } from "./engine";

export type Step = Record<string, unknown>;
export interface Going {
  e: Engine; post: T.Post; target: T.Target; account: T.Account; video: T.Video; version: T.Version; files: T.FileRow[];
  /** Exactly what was approved: the title box and the text box (hashtags and link are already in the text). */
  text: { title: string; text: string }; options: T.PostOptions;
  /** The account's own login. Never log it. */
  login: Record<string, unknown>;
  /** What earlier steps wrote down. Plain values only: it is kept as JSON. */
  step: Step;
  /** When it should be live. */
  at: number; now: number;
  /** More than three hours late. Look whether it went out, but don't send it any more. */
  late: boolean;
  /** A person's yes covers exactly this. False only when it may be out already and the yes is gone: then look, and change nothing. */
  yes: boolean;
  /** Writes down where we are, at once. Always before a request that makes something. */
  save(step: Step, state?: TargetState): void;
  /** What was made is no use any more (another file, say): a job of its own clears it off the platform, and from here on `g.step` is empty. Only for something that is not live and can't go live by itself any more. */
  leave(step: Step): void;
}
export type Next =
  /** Come back at this time. `note`: a sentence to show meanwhile, when it takes longer than people expect. It goes away with the next wait without one.
   *  `hold`: the platform has a time for this that nobody's yes covers, or it went out at one. The engine takes it off, and says so loudly when that fails. */
  | { wait: number; state?: TargetState; note?: string; hold?: boolean }
  /** It is live. `note`: a sentence to go with the news that it is out, for something small that didn't work ("YouTube didn't take the cover."). */
  | { done: { externalId: string | null; link: string | null; at?: number; note?: string } }
  /** A plain sentence for the person. `lost`: the login stopped working. `retry`: worth trying again by itself, `again`: but not before this time. Without either it is final, and it is NOT live. */
  | { fail: string; lost?: boolean; retry?: boolean; again?: number };
export interface Syncing { e: Engine; account: T.Account; login: Record<string, unknown>; /** Live posts we know on this account, newest first. */ posts: T.Published[]; /** Someone pressed "read the numbers now". */ asked: boolean; /** What the last part of this reading wrote down, when it takes more than one. */ place: Step | null }
/** What was found while taking something back. Nothing said: it is gone from the platform, or it never was there. */
export interface Undone {
  /** It is live, and it stays live: it was still wanted when it went out, or it can't be taken back. */ live?: { externalId: string | null; link: string | null; at?: number; note?: string };
  /** It had gone live without anyone wanting it, and it is private again. */ hidden?: boolean;
  /** From `hold`: what there is now, without a timer. */ step?: Step;
  /** The platform doesn't show it, and one such answer proves nothing. Look again then. `step`: what there is to remember until that. */ again?: number;
  /** It has said so for long enough: it must be gone. But there was a time on it, and if it is there after all it goes out then. So the engine keeps an eye on it: `tidy` gets this back now and then, until a day after that time, and people only hear of it when it is found. */ left?: Step;
}
export interface Adapter {
  advance(g: Going): Promise<Next>;
  /** This step may be live already, although nobody knows: it was asked for, and no answer came. Then `advance` looks first, whatever else is wrong (no yes any more, too late, a file gone). */
  maybeLive?(step: Step): boolean;
  /** When the platform will put it out by itself, if it was given a time. The engine takes that timer off as soon as the yes is gone. */
  goesAt?(step: Step): number | null;
  /** What the platform has a time for is not what was approved any more: an older file, older words. Asked after a step that could not put that right. */
  old?(g: Going): boolean;
  /** Takes the platform's own timer off, and keeps the upload for a new yes. Live since before `since`? Then it was still wanted: leave it, and say `live`. Live after that: make it private again.
   *  `save` writes down what is about to be asked, so that after a crash the hub knows its own work from a person's. */
  hold?(e: Engine, account: T.Account, login: Record<string, unknown>, step: Step, since: number, save: (step: Step) => void): Promise<Undone & { step: Step }>;
  /** Clears away what was made for a post nobody wants any more. If it is live by now: private again and `hidden`, or `live` when that can't be done, or with `keepLive`. */
  tidy?(e: Engine, account: T.Account, login: Record<string, unknown>, step: Step, keepLive?: boolean): Promise<Undone | void>;
  /** Where a person can do it themselves, for when the platform doesn't answer us: a link to this very upload. */
  where?(step: Step): string | null;
  /** The account was put away in the hub, so the platform should forget our sign-in as well. Only where that can't cut off another account. Throws when it didn't work. */
  bye?(e: Engine, account: T.Account, login: Record<string, unknown>): Promise<void>;
  /** Reads numbers and saves them with `e.do("sync.save", …)`. At most 8 calls to the platform (see ./engine.ts): give back a `place` to come back for the rest right away. */
  numbers?(s: Syncing): Promise<void | { place: Step }>;
  /** Shorter wait between readings for young posts. Default one hour. */
  every?: number;
}
/** What people read when nobody is waiting for the post any more. */
export const LATE_WORDS = "It was more than 3 hours late, so it was not sent. Pick a new time.";
/** Thrown by a platform file when the login has stopped working. */
export class Lost extends Error { constructor(message = "The sign-in has run out. Connect it again on Accounts.") { super(message); this.name = "Lost"; } }
/** Thrown for anything a person should read as it is. `again`: not before this time. */
export class Plain extends Error { readonly retry: boolean; readonly again?: number; constructor(message: string, retry = false, again?: number) { super(message); this.name = "Plain"; this.retry = retry; this.again = again; } }
/** Thrown by `g.save()`: whatever was about to happen must not happen. Never catch it. */
export class Stopped extends Error { constructor() { super("stopped"); this.name = "Stopped"; } }
/** What the log may say about an error: its name and its own words, but no address (the one of a running upload is as good as a key) and no piece of a broken answer. */
export const forLog = (x: unknown): string => (x instanceof SyntaxError ? x.name : x instanceof Error ? `${x.name}: ${x.message.slice(0, 300).replace(/\S*:\/\/\S*/g, "(address)")}` : "trouble");
