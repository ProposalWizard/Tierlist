import { inviteEmail, inviteDm, waveAnnouncement, PLAY_LINK } from "../../lib/beta/messages";

/** The "You're in" words (Harry, 28 Nov 2026): play link, Founding line only when earned, no pings, a service email. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const a = inviteEmail({ founding: false, discordInvite: "https://discord.gg/x" });
const b = inviteEmail({ founding: true });
check(a.subject === "You're in the Knowitball beta", "subject");
check(a.text.includes(PLAY_LINK) && a.html.includes(PLAY_LINK), "play link in both parts");
check(a.text.includes("https://discord.gg/x") && !b.text.includes("discord.gg"), "Discord link only when there is one");
check(!a.text.includes("Founding") && b.text.includes("Founding Player") && b.html.includes("Founding Player"), "Founding line only when earned");
check(/joined the Knowitball beta queue/.test(a.text), "says why they got it (service email)");
check(!/unsubscribe|offer|discount/i.test(a.text), "no marketing words");
check(inviteDm({ founding: true }).includes("Founding Player") && !inviteDm({ founding: false }).includes("Founding"), "DM founding line");
const w = waveAnnouncement(4, 25);
check(w.content.includes("Wave 4") && w.content.includes("25 more"), "wave post words");
check(Array.isArray(w.allowed_mentions.parse) && w.allowed_mentions.parse.length === 0, "the wave post never pings anyone");

if (problems.length) { console.error(`betaMessages: ${problems.length} problem(s)\n - ${problems.join("\n - ")}`); process.exit(1); }
console.log("betaMessages: all checks passed");
