/** What the connector needs from the rest of the hub. index.ts fills it in for real; the tests fill it in with everything in memory. */
import type { Allowed, ChatTokens, Client, Entry, Knock, Me, Swap } from "../core/book";
import type { Actor } from "../core/kit";
import type { Reply } from "../lib/reply";

export interface Hub {
  /** The site's own address, no slash at the end. */
  site: string;
  /** Signs the note in the allow page's form. */
  secret: string;
  now(): number;

  /* the address book */
  me(session: string): Promise<Me | null>;
  knock(bearer: string): Promise<Knock | null>;
  client(id: string): Promise<Client | null>;
  addClient(o: { name: string; redirects: string[] }, from: string): Promise<Reply<Client>>;
  allowChat(session: string, a: Allowed): Promise<Reply<string>>;
  swap(a: Swap, from: string): Promise<ChatTokens | "slow" | null>;

  /* one profile. The front door has very little time for each request, so all the work is done there and comes back as finished JSON. */
  /** Uses a tool: the result, ready to send. `many`: this chat has several profiles, so the answer says which one it used. */
  tool(space: string, who: Actor, name: string, args: Record<string, unknown>, many: boolean): Promise<string>;
  /** The tools this chat sees: {"tools":[...]}. */
  tools(entries: Entry[]): Promise<string>;
}
