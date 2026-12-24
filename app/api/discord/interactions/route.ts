/**
 * POST /api/discord/interactions — the Knowitball Helper bot's slash commands
 * (Harry, 28 Nov 2026, the closed beta plan step 4). Discord sends each
 * command here (set as the app's "Interactions Endpoint URL" in the Discord
 * Developer Portal, AFTER this is deployed) and we answer within 3 seconds.
 *
 *   PING          → PONG (Discord checks the URL with this)
 *   /link         → a one-time link to knowitball.co.uk/beta/link?t=… (15 min)
 *   /code         → your place / "you're in" / "link your account first"
 *   /code CODE    → use a beta code
 *   /join-squad name position → ask for a shirt in the Fans FC squad (1 Dec 2026;
 *                   lib/fansFc). The name is filtered here, then a person checks it.
 * Every answer is ephemeral (only the person who typed it sees it).
 *
 * Signature: Ed25519 over timestamp + body, with DISCORD_PUBLIC_KEY (or the
 * app's key, built in). A bad signature → 401, as Discord requires.
 * Missing settings never crash: /link without DISCORD_LINK_SECRET says linking
 * isn't on yet; missing tables say "not ready yet".
 */
import { NextResponse } from "next/server";
import { DISCORD_PUBLIC_KEY_FALLBACK, ephemeral, signLinkToken, verifyDiscordSignature } from "@/lib/discordInteractions";
import { statusFor, redeemCode, joinQueue } from "@/lib/beta/server";
import { sendInviteEmails, syncRoles } from "@/lib/beta/notify";
import { emailOf, userForDiscord } from "@/lib/beta/discordLinks";
import { SITE, PLAY_LINK } from "@/lib/beta/messages";
import { checkShirtName, NAME_REASON, parsePosition } from "@/lib/fansFc/names";
import { requestSquadPlace } from "@/lib/fansFc/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Interaction {
  type: number;
  data?: { name?: string; options?: { name: string; value?: unknown }[] };
  member?: { user?: { id?: string } };
  user?: { id?: string };
}

const SAY_CODE: Record<string, string> = {
  already: "You're already in! ▶ " + PLAY_LINK,
  unknown: "That code doesn't exist. Check it and try again.",
  used: "That code has already been used.",
  off: "That code has been switched off.",
  soon: "Codes aren't ready yet. Please try again soon.",
  bad: "That doesn't look like a code. Check it and try again.",
};

const withTimeout = <T,>(p: Promise<T>, ms: number) => Promise.race([p, new Promise<null>((r) => setTimeout(() => r(null), ms))]);

export async function POST(request: Request) {
  const raw = await request.text();
  const key = (process.env.DISCORD_PUBLIC_KEY || DISCORD_PUBLIC_KEY_FALLBACK).trim();
  const ok = verifyDiscordSignature(key, request.headers.get("x-signature-ed25519"), request.headers.get("x-signature-timestamp"), raw);
  if (!ok) return new NextResponse("invalid request signature", { status: 401 });

  let i: Interaction;
  try { i = JSON.parse(raw) as Interaction; } catch { return new NextResponse("bad json", { status: 400 }); }
  if (i.type === 1) return NextResponse.json({ type: 1 });
  if (i.type !== 2) return NextResponse.json(ephemeral("I don't know that one."));

  const discordId = i.member?.user?.id ?? i.user?.id ?? "";
  const name = i.data?.name;

  if (name === "link") {
    const secret = process.env.DISCORD_LINK_SECRET;
    if (!secret) return NextResponse.json(ephemeral("Linking isn't switched on yet. Please try again soon."));
    const url = `${SITE}/beta/link?t=${encodeURIComponent(signLinkToken(discordId, secret))}`;
    return NextResponse.json(ephemeral("Tap the button to link this Discord to your Knowitball account. The link works once, for 15 minutes, and only for you.", { label: "Link my account", url }));
  }

  if (name === "code") {
    const linked = await userForDiscord(discordId);
    if (!linked.ready) return NextResponse.json(ephemeral("The beta isn't set up yet. Please try again soon."));
    if (!linked.userId) return NextResponse.json(ephemeral("Link your account first: type **/link**. Not in the queue yet? " + `${SITE}/beta`));
    const typed = i.data?.options?.find((o) => o.name === "code")?.value;

    if (typeof typed === "string" && typed.trim()) {
      const email = await emailOf(linked.userId);
      const r = await redeemCode({ userId: linked.userId, email, code: typed, source: "discord" });
      if (r.outcome === "in" && r.person) {
        // Roles first (what the player sees here); the email gets what's left of Discord's 3 seconds.
        await withTimeout(syncRoles(discordId, { invited: true, founding: r.person.founding }), 1200);
        await withTimeout(sendInviteEmails([r.person]).catch(() => ""), 900);
        return NextResponse.json(ephemeral(`🎟️ You're in!${r.person.founding ? " You're a Founding Player." : ""} ▶ ${PLAY_LINK}`, { label: "Play now", url: PLAY_LINK }));
      }
      return NextResponse.json(ephemeral(SAY_CODE[r.outcome] ?? SAY_CODE.unknown));
    }

    let s = await statusFor(linked.userId);
    if (s.ready && !s.joined) {
      // Linked but never joined: join now (keeps any early email place).
      await joinQueue({ userId: linked.userId, email: await emailOf(linked.userId), source: "discord" });
      s = await statusFor(linked.userId);
    }
    if (!s.ready) return NextResponse.json(ephemeral("The queue isn't set up yet. Please try again soon."));
    if (s.invited) return NextResponse.json(ephemeral(`You're in!${s.founding ? " 🏅 Founding Player." : ""} ▶ ${PLAY_LINK}`, { label: "Play now", url: PLAY_LINK }));
    const away = s.wavesAway ? (s.wavesAway === 1 ? "You're in the next wave." : `About ${s.wavesAway} waves away.`) : "";
    const invite = s.refCode ? `\nMove up 10 places for each friend who joins with your link: ${SITE}/beta?ref=${s.refCode}` : "";
    return NextResponse.json(ephemeral(`You're number **${s.position ?? "?"}** in the queue. ${away}${invite}`));
  }

  if (name === "join-squad") {
    const opt = (k: string) => i.data?.options?.find((o) => o.name === k)?.value;
    const shirt = checkShirtName(opt("name"));
    if (!shirt.ok) return NextResponse.json(ephemeral(NAME_REASON[shirt.reason]));
    const position = parsePosition(opt("position"));
    if (!position) return NextResponse.json(ephemeral("Pick a position: Goalkeeper, Defender, Midfielder or Forward."));
    if (!/^\d{5,25}$/.test(discordId)) return NextResponse.json(ephemeral("Something went wrong. Please try again."));
    const r = await requestSquadPlace({ discordUserId: discordId, name: shirt.name, position });
    const page = `${SITE}/fans-fc`;
    if (r.outcome === "added") return NextResponse.json(ephemeral(`Thanks! A human checks every name; you'll be in the next intake. (Shirt name: **${r.name}**, ${position}.)`, { label: "See the squad", url: page }));
    if (r.outcome === "already-pending") return NextResponse.json(ephemeral(`You've already asked for a shirt (**${r.name}**). A human checks every name; you'll be in the next intake.`));
    if (r.outcome === "already-in") return NextResponse.json(ephemeral(`You're already in the squad as **${r.name}**! ⚽`, { label: "See the squad", url: page }));
    if (r.outcome === "soon") return NextResponse.json(ephemeral("The squad isn't open yet. Please try again soon."));
    return NextResponse.json(ephemeral("Something went wrong. Please try again."));
  }

  return NextResponse.json(ephemeral("I don't know that one."));
}
