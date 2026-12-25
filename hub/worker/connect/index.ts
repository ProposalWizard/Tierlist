/** Joining accounts: the platform's own sign-in pages, and the messages platforms send back. */
import type { Env } from "../env";
import { refuse } from "../lib/reply";
export async function connect(_req: Request, _env: Env, _url: URL, _o: { session: string | null; ours: boolean }): Promise<Response> { return refuse("gone", "There is nothing at that address yet."); }
