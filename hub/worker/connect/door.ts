/**
 * What one platform's sign-in page looks like to the hub. The safety checks (who is asking, is it the same browser that
 * started, which profile) are all in ./index.ts, once. A door only knows its own platform.
 */
import type { Platform } from "../../shared/lists";
import type * as T from "../../shared/types";
import { hostOf, type Env } from "../env";

export type AppName = "google" | "meta" | "service";
/** An account the person could add, found after they signed in. */
export interface Found {
  platform: Platform; externalId: string; name: string; handle?: string | null; url?: string | null; pictureUrl?: string | null; followers?: number | null;
  /** What the login allows, for the screen and the engine: { comments: true, community: false }. No secrets here. */ can?: Record<string, unknown>;
  /** Everything the engine needs later. Sealed at once, never shown, never logged. */ login: Record<string, unknown>;
  /** When the login stops by itself, if it does. */ endsAt?: number | null;
  /** Why this one can't be added, as a sentence for the person. */ stop?: string | null;
}
export interface Joining {
  env: Env; /** The app keys typed in on the settings page. */ app: Record<string, string>;
  /** Our own address the platform must send the person back to. */ back: string;
  /** Must come back untouched in ?state=. */ state: string;
  space: { id: string; handle: string; name: string }; person: { id: string; name: string };
  /** What they asked for, when they said. */ platform: Platform | null; account: T.Account | null;
}
export interface Door {
  /** The app keys it needs. */ app: AppName; /** For sentences: "Google". */ name: string; how: "own" | "service"; platforms: Platform[];
  /** The address to send the person to. */ start(j: Joining): Promise<string>;
  /** They are back: which accounts can be added? Throw Plain with a sentence when something is missing. */ back(j: Joining, q: URLSearchParams): Promise<Found[]>;
  /** A sentence for the platform's own error code, or null for the usual one. */ sorry?(code: string, q: URLSearchParams): string | null;
  /** A message the platform sends us by itself. Check its signature before believing it. */ hook?(req: Request, env: Env, url: URL): Promise<Response>;
}
/** The real address, or the pretend one on a developer's machine. Add the query yourself. */
export const at = (env: Env, real: string) => hostOf(env, real);
/** fetch that gives up after a while. */
export const ask = (url: string, init: RequestInit = {}, seconds = 30) => fetch(url, { ...init, signal: AbortSignal.timeout(seconds * 1000) } as RequestInit);
