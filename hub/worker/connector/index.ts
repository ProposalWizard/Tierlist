/** The connector for Claude chats and bots. */
import type { Env } from "../env";
import { refuse } from "../lib/reply";
export async function connector(_req: Request, _env: Env, _url: URL, _o: { session: string | null; ours: boolean; ctx: ExecutionContext }): Promise<Response> { return refuse("gone", "There is nothing at that address yet."); }
