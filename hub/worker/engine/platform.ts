/**
 * How the hub talks to one platform. Each platform is one file in ./platforms with one Adapter.
 *
 * Posting is a set of small steps. `advance` does the next one and says when to come back. It can be stopped at any moment
 * and started again, so before any request that makes something on the platform it must call `g.save()` with what it is about
 * to do. If it wakes up and finds "I was about to publish" without an answer, it LOOKS on the platform. It never sends twice.
 */
import type * as T from "../../shared/types";
import type { TargetState } from "../../shared/lists";
import type { Engine } from "./engine";

export interface Going {
  e: Engine; post: T.Post; target: T.Target; account: T.Account; video: T.Video; version: T.Version; files: T.FileRow[];
  /** Exactly what was approved: the title box and the text box (hashtags and link are already in the text). */
  text: { title: string; text: string }; options: T.PostOptions;
  /** The account's own login. Never log it. */
  login: Record<string, unknown>;
  /** What earlier steps wrote down. */
  step: Record<string, unknown>;
  /** When it should be live. */
  at: number; now: number;
  /** Writes down where we are, at once. Always before a request that makes something. */
  save(step: Record<string, unknown>, state?: TargetState): void;
}
export type Next =
  /** Come back at this time. */
  | { wait: number; state?: TargetState }
  | { done: { externalId: string | null; link: string | null; at?: number } }
  /** A plain sentence for the person. `lost`: the login stopped working. `retry`: worth trying again by itself. */
  | { fail: string; lost?: boolean; retry?: boolean };
export interface Syncing { e: Engine; account: T.Account; login: Record<string, unknown>; /** Live posts we know on this account, newest first. */ posts: T.Published[]; /** Someone pressed "read the numbers now". */ asked: boolean }
export interface Adapter {
  advance(g: Going): Promise<Next>;
  /** Takes back a half-made upload after a post was cancelled or changed. */
  tidy?(e: Engine, account: T.Account, login: Record<string, unknown>, step: Record<string, unknown>): Promise<void>;
  /** Reads numbers and saves them with `e.do("sync.save", …)`. */
  numbers?(s: Syncing): Promise<void>;
  /** Shorter wait between readings for young posts. Default one hour. */
  every?: number;
}
/** Thrown by a platform file when the login has stopped working. */
export class Lost extends Error { constructor(message = "The sign-in has run out. Connect it again on Accounts.") { super(message); this.name = "Lost"; } }
/** Thrown for anything a person should read as it is. */
export class Plain extends Error { readonly retry: boolean; constructor(message: string, retry = false) { super(message); this.name = "Plain"; this.retry = retry; } }
