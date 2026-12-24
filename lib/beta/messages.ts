/**
 * lib/beta/messages.ts — the words sent when someone is let into the beta
 * (Harry, 28 Nov 2026, step 3). Pure: no network, so the tests can read them.
 *
 * UK PECR: the "You're in" email is a SERVICE email about the beta the person
 * asked to join (fine without a marketing opt-in). Anything that is news or
 * promotion goes only to people who ticked "Also send me Knowitball news"
 * (beta_queue.marketing_opt_in) — and nothing here sends that.
 */

export const SITE = "https://knowitball.co.uk";
export const PLAY_LINK = `${SITE}/road-to-the-golden-ball`;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function inviteEmail(o: { founding: boolean; discordInvite?: string }): { subject: string; text: string; html: string } {
  const subject = "You're in the Knowitball beta";
  const lines = [
    "Hi,",
    "",
    "Good news: you're in the Knowitball closed beta. Road to the Golden Ball is ready for you.",
    "",
    `Play now: ${PLAY_LINK}`,
    "Sign in with the same Google account you used to join the queue.",
    ...(o.founding ? ["", "You're one of the first 100 players in, so you're a Founding Player, for good."] : []),
    ...(o.discordInvite ? ["", `Join the Discord to report bugs, share ideas and meet the other testers: ${o.discordInvite}`, "Type /link there to get your Beta role."] : []),
    "",
    "Thanks for helping us build it.",
    "Harry, Mikey and Leo at Knowitball",
    "",
    "You're getting this because you joined the Knowitball beta queue. It's a one-off email about your place.",
  ];
  const text = lines.join("\n");
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-size:16px;line-height:1.5;color:#12151a;max-width:520px">
<p>Hi,</p>
<p><b>Good news: you're in the Knowitball closed beta.</b> Road to the Golden Ball is ready for you.</p>
<p><a href="${PLAY_LINK}" style="display:inline-block;background:#0a6a34;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:800">▶ Play now</a></p>
<p>Sign in with the same Google account you used to join the queue.</p>
${o.founding ? "<p>You're one of the first 100 players in, so you're a <b>Founding Player</b>, for good.</p>" : ""}
${o.discordInvite ? `<p><a href="${esc(o.discordInvite)}">Join the Discord</a> to report bugs, share ideas and meet the other testers. Type <b>/link</b> there to get your Beta role.</p>` : ""}
<p>Thanks for helping us build it.<br>Harry, Mikey and Leo at Knowitball</p>
<p style="font-size:12px;color:#666">You're getting this because you joined the Knowitball beta queue. It's a one-off email about your place.</p>
</div>`;
  return { subject, text, html };
}

/** The Discord DM to a linked player who has just been let in. */
export function inviteDm(o: { founding: boolean }): string {
  return `🎟️ **You're in the Knowitball beta!** Road to the Golden Ball is ready for you: ${PLAY_LINK}${o.founding ? "\n🏅 You're one of the first 100 in, so you're a **Founding Player**, for good." : ""}`;
}

/** The #announcements post when an admin opens a wave. */
export function waveAnnouncement(wave: number, invited: number): { content: string; allowed_mentions: { parse: string[] } } {
  return {
    content: `🌊 **Wave ${wave} is open — ${invited} more of you are in!** Check your email, or type \`/code\` here to see your place.\nNot in the queue yet? ${SITE}/beta`,
    // Never ping @everyone from a bot.
    allowed_mentions: { parse: [] },
  };
}
