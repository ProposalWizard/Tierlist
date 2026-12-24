/**
 * lib/beta/notify.ts — SERVER ONLY. Telling people they're in (Harry, 28 Nov 2026, step 3).
 *
 * When someone is let in (a wave or a code):
 *   (a) an email through Resend (RESEND_API_KEY; from BETA_EMAIL_FROM, default
 *       "Knowitball <beta@knowitball.co.uk>"). Missing key → nothing sent, logged.
 *   (b) the on-site "You're in!" notice — nothing to send: it shows by itself
 *       the next time they visit (components/BetaWelcome.tsx, beta_queue.notice_seen_at).
 *   (c) if they linked Discord (/link, table discord_links): a DM from the bot
 *       and the Beta role (+ Founding Player). Needs DISCORD_BOT_TOKEN.
 * And when a wave opens: one post in #announcements (DISCORD_ANNOUNCE_WEBHOOK,
 * else the bot). Every part is a no-op when its setting is missing. Never throws.
 */
import { createServiceClient } from "@/lib/supabase/service";
import { DISCORD_INVITE } from "@/lib/discord";
import { addRole, dm, postToChannel, postToWebhook } from "@/lib/discordBot";
import { inviteDm, inviteEmail, waveAnnouncement } from "./messages";
import type { InvitedPerson } from "./server";

export const DEFAULT_FROM = "Knowitball <beta@knowitball.co.uk>";

/** Send the "You're in" email to each person (Resend's batch call, 100 at a time). */
export async function sendInviteEmails(people: InvitedPerson[]): Promise<string> {
  const key = process.env.RESEND_API_KEY;
  const to = people.filter((p) => p.email);
  if (to.length === 0) return "no emails";
  if (!key) { console.warn(`[beta/notify] RESEND_API_KEY not set: ${to.length} invite email(s) not sent`); return "email off (no RESEND_API_KEY)"; }
  const from = process.env.BETA_EMAIL_FROM || DEFAULT_FROM;
  let sent = 0;
  for (let i = 0; i < to.length; i += 100) {
    const batch = to.slice(i, i + 100).map((p) => {
      const m = inviteEmail({ founding: p.founding, discordInvite: DISCORD_INVITE || undefined });
      return { from, to: [p.email!], subject: m.subject, text: m.text, html: m.html };
    });
    try {
      const r = await fetch("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(batch),
        signal: AbortSignal.timeout(15000),
      });
      if (r.ok) sent += batch.length;
      else console.error("[beta/notify] Resend", r.status, (await r.text().catch(() => "")).slice(0, 300));
    } catch (e) {
      console.error("[beta/notify] Resend", e);
    }
  }
  return `${sent} of ${to.length} emails sent`;
}

/** Linked Discord accounts for these people (empty if discord_links isn't there yet). */
export async function discordIdsFor(userIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (userIds.length === 0) return out;
  try {
    const { data, error } = await createServiceClient().from("discord_links").select("user_id, discord_user_id").in("user_id", userIds);
    if (error) return out;
    for (const r of (data ?? []) as { user_id: string; discord_user_id: string }[]) out.set(r.user_id, r.discord_user_id);
  } catch { /* table missing: nobody linked */ }
  return out;
}

/** Beta (+ Founding Player) roles for one linked person. */
export async function syncRoles(discordUserId: string, o: { invited: boolean; founding: boolean }): Promise<string> {
  if (!o.invited) return "not in yet";
  const a = await addRole(discordUserId, "Beta");
  const b = o.founding ? await addRole(discordUserId, "Founding Player") : "ok";
  return a === "ok" && b === "ok" ? "ok" : a === "no-token" ? "no-token" : "failed";
}

/** Everything that happens when people are let in. Returns a short line for the admin. */
export async function notifyInvited(people: InvitedPerson[]): Promise<string> {
  if (people.length === 0) return "";
  const email = await sendInviteEmails(people);
  const links = await discordIdsFor(people.map((p) => p.user_id));
  let dms = 0, roles = 0;
  for (const p of people) {
    const d = links.get(p.user_id);
    if (!d) continue;
    if ((await dm(d, inviteDm({ founding: p.founding }))) === "ok") dms++;
    if ((await syncRoles(d, { invited: true, founding: p.founding })) === "ok") roles++;
  }
  return `${email}; Discord: ${links.size} linked, ${dms} DMs, ${roles} given roles.`;
}

/** "Wave N is open" in #announcements. */
export async function announceWave(wave: number, invited: number): Promise<string> {
  if (invited <= 0) return "";
  const body = waveAnnouncement(wave, invited);
  const hook = process.env.DISCORD_ANNOUNCE_WEBHOOK;
  const r = hook ? await postToWebhook(hook, body) : await postToChannel("announcements", body);
  return r === "ok" ? "Posted in #announcements." : r === "no-token" ? "Not posted on Discord (no bot token or webhook)." : "The Discord post failed.";
}
