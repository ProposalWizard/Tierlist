#!/usr/bin/env node
/**
 * scripts/discord/register-commands.mjs — make the Knowitball Helper bot's
 * slash commands exist (Harry, 28 Nov 2026, the closed beta plan step 4).
 *
 *   DISCORD_BOT_TOKEN=… node scripts/discord/register-commands.mjs           # global (every server, can take up to an hour to show)
 *   DISCORD_BOT_TOKEN=… node scripts/discord/register-commands.mjs --guild   # only the Knowitball server (shows at once)
 *
 * In a cloud Claude session the network proxy adds the real token for
 * discord.com, so the script sends "proxy-injected" when no token is set; run
 * it there as NODE_USE_ENV_PROXY=1 node scripts/discord/register-commands.mjs
 * (Node's fetch only uses the proxy with that flag). Registered globally on
 * 28 Nov 2026: /link and /code. /join-squad (Fans FC) added 1 Dec 2026.
 * Never print or save the token.
 *
 * Safe to run again: PUT replaces the whole list with exactly these commands.
 * Registering does NOT point Discord at our website: that is the
 * "Interactions Endpoint URL" in the Developer Portal, set by hand AFTER the
 * site with /api/discord/interactions is deployed (Discord pings it).
 *
 * Keep COMMANDS the same as lib/discordInteractions.ts.
 */
const APP_ID = process.env.DISCORD_APP_ID || "1576080733460635708";
const GUILD_ID = process.env.DISCORD_GUILD_ID || "1397205422133477538";
const TOKEN = process.env.DISCORD_BOT_TOKEN || "proxy-injected";

const COMMANDS = [
  { name: "link", type: 1, description: "Link your Discord to your Knowitball account (for your Beta role)" },
  {
    name: "code", type: 1, description: "Your place in the Knowitball beta, or use a beta code",
    options: [{ type: 3, name: "code", description: "A beta code to use (optional)", required: false, max_length: 20 }],
  },
  {
    name: "join-squad", type: 1, description: "Ask for a shirt in the Fans FC squad (a person checks every name)",
    options: [
      { type: 3, name: "name", description: "The name on your shirt (16 characters at most)", required: true, max_length: 16 },
      {
        type: 3, name: "position", description: "Where you play", required: true,
        choices: [{ name: "Goalkeeper", value: "GK" }, { name: "Defender", value: "DEF" }, { name: "Midfielder", value: "MID" }, { name: "Forward", value: "FWD" }],
      },
    ],
  },
];

const guild = process.argv.includes("--guild");
const url = guild
  ? `https://discord.com/api/v10/applications/${APP_ID}/guilds/${GUILD_ID}/commands`
  : `https://discord.com/api/v10/applications/${APP_ID}/commands`;

const r = await fetch(url, {
  method: "PUT",
  headers: { Authorization: `Bot ${TOKEN}`, "Content-Type": "application/json", "User-Agent": "KnowitballHelper (https://knowitball.co.uk, 1.0)" },
  body: JSON.stringify(COMMANDS),
});
const text = await r.text();
if (!r.ok) {
  console.error(`Failed: HTTP ${r.status} ${text.slice(0, 400)}`);
  process.exit(1);
}
const list = JSON.parse(text);
console.log(`Registered ${list.length} ${guild ? "server" : "global"} command(s): ${list.map((c) => `/${c.name} (${c.id})`).join(", ")}`);
