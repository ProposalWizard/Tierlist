import { generateKeyPairSync, sign } from "node:crypto";
import {
  verifyDiscordSignature, signLinkToken, verifyLinkToken, ephemeral, COMMANDS, LINK_TTL_MS, DISCORD_PUBLIC_KEY_FALLBACK,
} from "../../lib/discordInteractions";

/** Discord slash commands (Harry, 28 Nov 2026): Ed25519 check on known vectors, the /link token, the answers. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

// RFC 8032 §7.1 test 1 (empty message) and test 2 (one byte 0x72 = "r").
const T1_PUB = "d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a";
const T1_SIG = "e5564300c360ac729086e2cc806e828a84877f1eb8e5d974d873e065224901555fb8821590a33bacc61e39701cf9b46bd25bf5f0595bbe24655141438e7a100b";
const T2_PUB = "3d4017c3e843895a92b70aa74d1b7ebc9c982ccf2ec4968cc0cd55f12af4660c";
const T2_SIG = "92a009a9f0d4cab8720e820b5f642540a2b27b5416503f8fb3762223ebdb69da085ac1e43e15996e458f3613d0f11d8c387b2eaeb4302aeeb00d291612bb0c00";
check(verifyDiscordSignature(T1_PUB, T1_SIG, "", ""), "RFC 8032 test 1 verifies");
check(verifyDiscordSignature(T2_PUB, T2_SIG, "r", ""), "RFC 8032 test 2 verifies (timestamp + body = 'r')");
check(verifyDiscordSignature(T2_PUB, T2_SIG, "", "r"), "the message is timestamp + body joined");
check(!verifyDiscordSignature(T2_PUB, T2_SIG, "s", ""), "a changed message fails");
check(!verifyDiscordSignature(T1_PUB, T2_SIG, "r", ""), "the wrong key fails");
check(!verifyDiscordSignature(T1_PUB, null, "", "") && !verifyDiscordSignature(T1_PUB, T1_SIG, null, ""), "missing headers fail");
check(!verifyDiscordSignature(T1_PUB, "zz", "", "") && !verifyDiscordSignature("nothex", T1_SIG, "", ""), "junk fails, never throws");
check(/^[0-9a-f]{64}$/.test(DISCORD_PUBLIC_KEY_FALLBACK), "the built-in app key is 32 bytes of hex");

// A real-shaped interaction signed with a fresh key.
{
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const pubHex = (publicKey.export({ format: "der", type: "spki" }) as Buffer).subarray(12).toString("hex");
  const ts = "1764300000";
  const body = JSON.stringify({ type: 1 });
  const sig = sign(null, Buffer.from(ts + body), privateKey).toString("hex");
  check(verifyDiscordSignature(pubHex, sig, ts, body), "fresh key: PING verifies");
  check(!verifyDiscordSignature(pubHex, sig, ts, body + " "), "fresh key: one extra byte fails");
}

// The /link token.
{
  const secret = "test-secret";
  const now = 1_764_300_000_000;
  const t = signLinkToken("123456789012345678", secret, now);
  check(verifyLinkToken(t, secret, now) === "123456789012345678", "a fresh token gives the Discord id");
  check(verifyLinkToken(t, secret, now + LINK_TTL_MS - 1) === "123456789012345678", "still good just before 15 minutes");
  check(verifyLinkToken(t, secret, now + LINK_TTL_MS + 1) === null, "expired after 15 minutes");
  check(verifyLinkToken(t, "other-secret", now) === null, "another secret fails");
  const [p, s] = t.split(".");
  const forged = Buffer.from(JSON.stringify({ d: "999999999999999999", exp: now + LINK_TTL_MS })).toString("base64url");
  check(verifyLinkToken(`${forged}.${s}`, secret, now) === null, "a swapped Discord id fails");
  check(verifyLinkToken(`${p}.${s}x`, secret, now) === null, "a changed signature fails");
  check(verifyLinkToken(`${p}`, secret, now) === null && verifyLinkToken(5, secret, now) === null && verifyLinkToken(t, "", now) === null, "junk / no secret fails");
}

// Answers and commands.
{
  const e = ephemeral("hi", { label: "Go", url: "https://knowitball.co.uk" });
  check(e.type === 4 && e.data.flags === 64, "replies are ephemeral (only you see them)");
  check(e.data.allowed_mentions.parse.length === 0, "replies never ping");
  check(JSON.stringify(e).includes('"style":5'), "a link button");
  check(COMMANDS.map((c) => c.name).join() === "link,code,join-squad", "three commands: /link, /code and /join-squad (Fans FC)");
  check(COMMANDS[1].options?.[0]?.required === false, "/code's code is optional");
}

if (problems.length) { console.error(`discordInteractions: ${problems.length} problem(s)\n - ${problems.join("\n - ")}`); process.exit(1); }
console.log("discordInteractions: all checks passed");
