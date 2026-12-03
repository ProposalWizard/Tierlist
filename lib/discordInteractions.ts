/**
 * lib/discordInteractions.ts — the pure, testable parts of the Discord slash
 * commands (Harry, 28 Nov 2026, the closed beta plan step 4). Node only
 * (node:crypto), no network.
 *
 *  1. verifyDiscordSignature — Discord signs every call to our interactions
 *     endpoint with Ed25519 (headers X-Signature-Ed25519 and
 *     X-Signature-Timestamp, over timestamp + raw body). A call that doesn't
 *     check out gets a 401, which Discord itself requires.
 *  2. The /link token — knowitball.co.uk/beta/link?t=<token>, where the token
 *     is {discord user id, expiry 15 min} signed with HMAC-SHA256 and
 *     DISCORD_LINK_SECRET, so nobody can link someone else's Discord.
 */
import { createHmac, createPublicKey, timingSafeEqual, verify } from "node:crypto";

/** The Knowitball Helper app's public key (not a secret), read from Discord on 28 Nov 2026. DISCORD_PUBLIC_KEY wins. */
export const DISCORD_PUBLIC_KEY_FALLBACK = "3079a03bd3315bd14908ee8689dd7808dea038ee064d425dd3daa3c591a72fdd";

// An Ed25519 public key in SPKI form = this fixed 12-byte header + the 32 raw bytes.
const SPKI_ED25519_PREFIX = Buffer.from("302a300506032b6570032100", "hex");

const isHex = (s: string, len: number) => s.length === len && /^[0-9a-f]+$/i.test(s);

export function verifyDiscordSignature(publicKeyHex: string, signatureHex: string | null, timestamp: string | null, rawBody: string): boolean {
  try {
    if (!signatureHex || timestamp === null || !isHex(publicKeyHex, 64) || !isHex(signatureHex, 128)) return false;
    const key = createPublicKey({ key: Buffer.concat([SPKI_ED25519_PREFIX, Buffer.from(publicKeyHex, "hex")]), format: "der", type: "spki" });
    return verify(null, Buffer.from(timestamp + rawBody, "utf8"), key, Buffer.from(signatureHex, "hex"));
  } catch {
    return false;
  }
}

// ── The /link token ────────────────────────────────────────────────────────

export const LINK_TTL_MS = 15 * 60 * 1000;

const b64url = (b: Buffer) => b.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64url = (s: string) => Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
const mac = (secret: string, payload: string) => createHmac("sha256", secret).update(payload).digest();

export function signLinkToken(discordUserId: string, secret: string, now = Date.now()): string {
  const payload = b64url(Buffer.from(JSON.stringify({ d: discordUserId, exp: now + LINK_TTL_MS })));
  return `${payload}.${b64url(mac(secret, payload))}`;
}

/** The Discord user id inside a good, unexpired token; null otherwise. */
export function verifyLinkToken(token: unknown, secret: string, now = Date.now()): string | null {
  if (typeof token !== "string" || !secret || token.length > 400) return null;
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  try {
    const want = mac(secret, payload);
    const got = fromB64url(sig);
    if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
    const body = JSON.parse(fromB64url(payload).toString("utf8")) as { d?: unknown; exp?: unknown };
    if (typeof body.d !== "string" || !/^\d{5,25}$/.test(body.d)) return null;
    if (typeof body.exp !== "number" || now > body.exp) return null;
    return body.d;
  } catch {
    return null;
  }
}

// ── Answers ────────────────────────────────────────────────────────────────

export const EPHEMERAL = 64;

/** A reply only the person who typed the command sees, with an optional link button. */
export function ephemeral(content: string, button?: { label: string; url: string }) {
  return {
    type: 4,
    data: {
      content,
      flags: EPHEMERAL,
      allowed_mentions: { parse: [] as string[] },
      ...(button ? { components: [{ type: 1, components: [{ type: 2, style: 5, label: button.label, url: button.url }] }] } : {}),
    },
  };
}

/** The slash commands, as registered by scripts/discord/register-commands.mjs. */
export const COMMANDS = [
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
