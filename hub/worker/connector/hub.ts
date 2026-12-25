/** What the connector needs from the rest of the hub. index.ts fills it in for real; the tests fill it in with everything in memory. */
import type { Allowed, ChatTokens, Client, Knock, Me, Swap } from "../core/book";
import type { Actor } from "../core/kit";
import type { Reply } from "../lib/reply";
import type { FileRow } from "../../shared/types";

export interface Plan { fileId: string; url: string; partSize: number; parts: number; ends: number }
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

  /* one profile: the same rules as every screen */
  run(space: string, who: Actor, name: string, args: unknown): Promise<Reply<unknown>>;
  many(space: string, who: Actor, asks: { do: string; with: unknown }[]): Promise<Reply<unknown>[]>;
  /** Opens a one-use place to send a file to. `one` keeps it to a single link. */
  upload(space: string, file: FileRow, one: boolean): Promise<Plan>;
  /** The bytes behind one of our own signed links, for a picture a chat asked to see. null: too big, or gone. */
  picture(link: string, most: number): Promise<{ bytes: Uint8Array; type: string } | null>;
}
