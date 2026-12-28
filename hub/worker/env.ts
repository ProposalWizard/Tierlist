import type { Directory } from "./directory";
import type { Space } from "./space";
export interface Env {
  ASSETS: Fetcher; /** Which files each page of the site needs (scripts/carry.mjs). */ PAGES?: Record<string, string[]>; /** The name of the site's main file in this version (scripts/carry.mjs). */ VERSION?: string; MEDIA: R2Bucket; DIRECTORY: DurableObjectNamespace<Directory>; SPACE: DurableObjectNamespace<Space>;
  /** The site's own address, no slash at the end. */
  SITE: string;
  /** The master secret. Everything sealed or signed comes from it. */
  HUB_SECRET: string;
  /** "paid" once the account is on Cloudflare's $5 plan, which has no daily stop. */
  PLAN?: string;
  /** Only there while the deploy script sets the hub up. */
  HUB_SETUP_KEY?: string;
  /** Only on a developer's machine: where the pretend platforms answer. */
  PRETEND?: string;
}
export const directory = (env: Env) => env.DIRECTORY.get(env.DIRECTORY.idFromName("directory"), { locationHint: "weur" });
export const spaceOf = (env: Env, id: string) => env.SPACE.get(env.SPACE.idFromName(id), { locationHint: "weur" });
/** The real address, or the pretend one on a developer's machine. The query is left off: add your own. */
export const hostOf = (env: Env, real: string) => (env.PRETEND ? `${env.PRETEND}/${new URL(real).hostname}${new URL(real).pathname.replace(/\/$/, "")}` : real.replace(/\/$/, ""));
