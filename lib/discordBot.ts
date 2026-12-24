/**
 * lib/discordBot.ts — SERVER ONLY. The Knowitball Helper bot over Discord's REST
 * API (Harry, 28 Nov 2026, the closed beta plan steps 3-5).
 *
 * Every call needs DISCORD_BOT_TOKEN (Vercel only, a secret). Without it each
 * function does nothing and says "no-token". Nothing here throws.
 *
 * The server's ids were read from Discord on 28 Nov 2026 (GET /guilds/{id}/roles
 * and /channels). If a role or channel is ever re-made, its id changes: the
 * code then looks it up by name (and remembers it for this server copy).
 */

export const DISCORD_API = "https://discord.com/api/v10";
export const GUILD_ID = process.env.DISCORD_GUILD_ID || "1397205422133477538";
export const APP_ID = process.env.DISCORD_APP_ID || "1576080733460635708";

/** Name → id, as on 28 Nov 2026. Looked up again by name if an id stops working. */
export const ROLE_IDS: Record<string, string> = {
  "Beta": "1576085050573979829",
  "Founding Player": "1576085048996790447",
};
export const CHANNEL_IDS: Record<string, string> = {
  announcements: "1397207355636318350", // 📢・announcements
  youtube: "1397226253869781064",       // 📽️・youtube
  tiktok: "1397207708955967638",        // 📱・tiktok
  "patch-notes": "1576085077236916296", // 📝・patch-notes
};

export type BotResult = "ok" | "no-token" | "failed";

function token(): string | null {
  const t = process.env.DISCORD_BOT_TOKEN;
  return t && t.trim() ? t.trim() : null;
}

export const botOn = (): boolean => !!token();

async function call(path: string, init: { method?: string; body?: unknown } = {}): Promise<Response | null> {
  const t = token();
  if (!t) return null;
  try {
    return await fetch(`${DISCORD_API}${path}`, {
      method: init.method ?? "GET",
      headers: {
        Authorization: `Bot ${t}`,
        "User-Agent": "KnowitballHelper (https://knowitball.co.uk, 1.0)",
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    return null;
  }
}

const found = { roles: new Map<string, string>(), channels: new Map<string, string>() };

async function roleId(name: string, fresh = false): Promise<string | null> {
  if (!fresh) return found.roles.get(name) ?? ROLE_IDS[name] ?? null;
  const r = await call(`/guilds/${GUILD_ID}/roles`);
  if (!r?.ok) return null;
  const list = (await r.json()) as { id: string; name: string }[];
  const hit = list.find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (hit) found.roles.set(name, hit.id);
  return hit?.id ?? null;
}

/** Give a member a role by its name ("Beta", "Founding Player"). */
export async function addRole(discordUserId: string, name: string): Promise<BotResult> {
  if (!token()) return "no-token";
  for (const fresh of [false, true]) {
    const id = await roleId(name, fresh);
    if (!id) continue;
    const r = await call(`/guilds/${GUILD_ID}/members/${discordUserId}/roles/${id}`, { method: "PUT" });
    if (r && (r.status === 204 || r.ok)) return "ok";
    if (r && r.status !== 404) return "failed"; // 404 = unknown role (re-made?) or member not in the server
  }
  return "failed";
}

/** A direct message from the bot. */
export async function dm(discordUserId: string, content: string): Promise<BotResult> {
  if (!token()) return "no-token";
  const ch = await call(`/users/@me/channels`, { method: "POST", body: { recipient_id: discordUserId } });
  if (!ch?.ok) return "failed";
  const { id } = (await ch.json()) as { id: string };
  const r = await call(`/channels/${id}/messages`, { method: "POST", body: { content, allowed_mentions: { parse: [] } } });
  return r?.ok ? "ok" : "failed";
}

async function channelId(key: string, fresh = false): Promise<string | null> {
  if (!fresh) return found.channels.get(key) ?? CHANNEL_IDS[key] ?? null;
  const r = await call(`/guilds/${GUILD_ID}/channels`);
  if (!r?.ok) return null;
  const list = (await r.json()) as { id: string; name: string; type: number }[];
  // Channel names carry an emoji and "・" in front ("📢・announcements"): match the end.
  const hit = list.find((c) => (c.type === 0 || c.type === 5) && c.name.toLowerCase().replace(/^.*・/, "") === key);
  if (hit) found.channels.set(key, hit.id);
  return hit?.id ?? null;
}

/** Post a message in a channel by its short name ("announcements", "youtube"). */
export async function postToChannel(key: string, body: Record<string, unknown>): Promise<BotResult> {
  if (!token()) return "no-token";
  for (const fresh of [false, true]) {
    const id = await channelId(key, fresh);
    if (!id) continue;
    const r = await call(`/channels/${id}/messages`, { method: "POST", body });
    if (r?.ok) return "ok";
    if (r && r.status !== 404) return "failed";
  }
  return "failed";
}

/** Post to a webhook URL (its own password). Never throws. */
export async function postToWebhook(url: string | undefined, body: Record<string, unknown>): Promise<BotResult> {
  if (!url) return "no-token";
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) });
    return r.ok ? "ok" : "failed";
  } catch { return "failed"; }
}
