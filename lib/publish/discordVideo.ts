/**
 * lib/publish/discordVideo.ts — SERVER ONLY. Harry, 28 Nov 2026 (the closed beta
 * plan step 5, in Mikey's Publish lane, kept small on purpose).
 *
 * When the Publish tool's YouTube upload goes live AND public, post the link
 * in the Knowitball Discord's 📽️・youtube channel. Only the Knowitball space
 * ("kib"): Mikey's own football and content accounts are never posted.
 * DISCORD_VIDEO_WEBHOOK (a webhook in #youtube) wins; else the bot
 * (DISCORD_BOT_TOKEN). Neither set → nothing happens. Never throws.
 */
import { postToChannel, postToWebhook } from "@/lib/discordBot";
import type { Space } from "./types";

export function videoPost(title: string, link: string): { content: string; allowed_mentions: { parse: string[] } } {
  const t = (title || "New video").replace(/\s+/g, " ").trim().slice(0, 200);
  return { content: `📽️ **New video: ${t}**\n${link}`, allowed_mentions: { parse: [] } };
}

export async function postVideoToDiscord(title: string, link: string, space: Space = "football"): Promise<"ok" | "skipped" | "failed"> {
  if (space !== "kib" || !link) return "skipped";
  const body = videoPost(title, link);
  const hook = process.env.DISCORD_VIDEO_WEBHOOK;
  const r = hook ? await postToWebhook(hook, body) : await postToChannel("youtube", body);
  return r === "ok" ? "ok" : r === "no-token" ? "skipped" : "failed";
}
