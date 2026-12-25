/** The connector for Claude chats and bots: the sign-in, and the one address where the tools live. This part only opens the doors; the work is done in the address book and in each profile. */
import type { Allowed, ChatTokens, Client, Knock, Swap } from "../core/book";
import { directory, spaceOf, type Env } from "../env";
import type { Reply } from "../lib/reply";
import type { Hub } from "./hub";
import { mcp } from "./protocol";
import { signIn } from "./signin";

function hubOf(env: Env): Hub {
  const dir = directory(env);
  return {
    site: env.SITE, secret: env.HUB_SECRET, now: () => Date.now(),
    me: (t) => dir.me(t), knock: (b) => dir.knock(b) as Promise<Knock | null>, client: (id) => dir.client(id) as Promise<Client | null>, addClient: (o, from) => dir.addClient(o, from) as Promise<Reply<Client>>, allowChat: (t, a: Allowed) => dir.allowChat(t, a) as Promise<Reply<string>>, swap: (a: Swap, from) => dir.swap(a, from) as Promise<ChatTokens | "slow" | null>,
    tool: (space, who, name, args, many) => spaceOf(env, space).tool(who, name, args, many), tools: (entries) => spaceOf(env, entries[0]!.space.id).tools(entries),
  };
}
/** The cookie only counts on the sign-in pages. /mcp never sees it, so no website can use somebody's browser as a chat. */
export async function connector(req: Request, env: Env, url: URL, o: { session: string | null; ours: boolean; ctx: ExecutionContext }): Promise<Response> {
  const hub = hubOf(env); return url.pathname === "/mcp" ? mcp(req, hub) : signIn(req, url, hub, { session: o.session, ours: o.ours, from: req.headers.get("cf-connecting-ip") ?? "here" });
}
