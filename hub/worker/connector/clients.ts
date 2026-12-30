/**
 * Which apps may ask to come in, and the only places a person may be sent back to with a code.
 * Claude's and ChatGPT's documents are copied here, so nothing is ever fetched from an address a stranger gives us.
 */
import type { Client } from "../core/book";

export interface App extends Client {
  via: "claude" | "bot";
  /** The name is one we checked. An app that introduces itself can call itself anything. */
  sure: boolean;
}
const CLAUDE = ["https://claude.ai/api/mcp/auth_callback", "https://claude.com/api/mcp/auth_callback"];
const CHATGPT = "https://chatgpt.com/connector_platform_oauth_redirect";
export const KNOWN: App[] = [
  { id: "https://chatgpt.com/oauth/codex/client.json", name: "Codex", redirects: ["http://127.0.0.1/callback", "http://localhost/callback"], via: "claude", sure: true },
  { id: "https://chatgpt.com/oauth/client.json", name: "ChatGPT", redirects: [CHATGPT], via: "claude", sure: true },
  { id: "https://claude.ai/oauth/mcp-oauth-client-metadata", name: "Claude", redirects: [CLAUDE[0]!], via: "claude", sure: true },
  { id: "https://claude.ai/oauth/claude-code-client-metadata", name: "Claude Code", redirects: ["http://localhost/callback", "http://127.0.0.1/callback"], via: "claude", sure: true },
];
/** The web addresses an app that introduces itself may use. Exact, letter for letter. The last is the one Grok's tools document. */
const WEB = [...CLAUDE, CHATGPT, "https://www.cursor.com/agents/mcp/oauth/callback"];

const parse = (s: string) => { try { return new URL(s); } catch { return null; } };
const plain = (u: URL) => !u.username && !u.password && !u.search && !u.hash;
/** A program on the person's own computer. It picks a free port each time, so the port is never compared. */
export const isLocal = (u: URL) => u.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
export const mayRegister = (s: string) => { if (WEB.includes(s)) return true; const u = parse(s); return !!u && isLocal(u) && plain(u) && u.pathname.length <= 200; };
export function mayGoTo(app: Client, s: string): boolean {
  if (app.redirects.includes(s)) return true; const u = parse(s); if (!u || !isLocal(u) || !plain(u)) return false;
  return app.redirects.some((r) => { const k = parse(r); return !!k && isLocal(k) && k.hostname === u.hostname && k.pathname === u.pathname; });
}
/** An app that introduced itself. When the only way back is Claude's own address, it is Claude. */
export const appFrom = (c: Client): App => (c.redirects.every((r) => CLAUDE.includes(r)) ? { ...c, name: "Claude", via: "claude", sure: true } : { ...c, via: "bot", sure: false });
export const cleanName = (s: unknown) => (typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim().slice(0, 40) : "") || "An app";
