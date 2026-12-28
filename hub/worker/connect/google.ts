/**
 * The door to YouTube: Google's own sign-in page. A person picks the Google account there (and the channel, when the account has more than
 * one), so one sign-in is always one channel. To join another channel they simply sign in once more.
 */
import { allTicked, API, AUTHORIZE, Ended, jsonOf, reasonOf, SCOPES, says, tokens, type Login } from "../engine/platforms/google";
import { Plain } from "../engine/platform";
import { ask, at, type Door, type Found } from "./door";

const BOXES = "Google left out a permission the hub needs. Connect again, and leave all the boxes ticked.";
type Channel = { id?: string; snippet?: { title?: string; customUrl?: string; thumbnails?: Record<string, { url?: string }> }; statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean }; status?: { longUploadsStatus?: string } };
export const channelUrl = (id: string, handle?: string | null) => `https://www.youtube.com/${handle && /^@[\w.·-]{1,60}$/u.test(handle) ? handle : `channel/${encodeURIComponent(id)}`}`;

export const google: Door = {
  app: "google", name: "Google", how: "own", platforms: ["youtube"],
  async start(j) {
    if (!j.app.clientId || !j.app.clientSecret) throw new Plain("The hub's Google key is only half there. Put in both the client ID and the secret on Settings, App keys.");
    // `offline` and `consent`: only then does the lasting login always come. `select_account`: the team has more than one Google account.
    return `${at(j.env, AUTHORIZE)}?${new URLSearchParams({ client_id: j.app.clientId, redirect_uri: j.back, response_type: "code", scope: SCOPES.join(" "), access_type: "offline", prompt: "select_account consent", state: j.state })}`;
  },
  async back(j, q) {
    const code = q.get("code"); if (!code) throw new Plain("Google sent you back without a login. Connect it again."); const now = Date.now();
    const t = await tokens(j.env, j.app, { grant_type: "authorization_code", code, redirect_uri: j.back }, ask).catch((x: unknown) => { throw x instanceof Ended ? new Plain("That sign-in was used already, or took too long. Connect it again.") : x; });
    if (!allTicked(t.scope)) throw new Plain(BOXES);
    if (!t.refresh_token) throw new Plain("Google only gave the hub a login for one hour. Take the hub out at myaccount.google.com/connections, then connect it again.");
    const login: Login = { access: t.access_token, endsAt: now + (t.expires_in ?? 3600) * 1000, refresh: t.refresh_token, scope: t.scope!, since: now, stops: t.refresh_token_expires_in ? now + t.refresh_token_expires_in * 1000 : null };
    const url = `${API}/channels`, r = await ask(`${at(j.env, url)}?${new URLSearchParams({ part: "snippet,statistics,status", mine: "true" })}`, { redirect: "manual", headers: { authorization: `Bearer ${login.access}` } }), b = await jsonOf(r);
    if (!r.ok) { const reason = reasonOf(b); throw reason === "youtubeSignupRequired" ? new Plain(NONE) : says({ status: r.status, reason, url, name: "this account", now, tz: "Europe/London" }); }
    const list = (Array.isArray(b.items) ? (b.items as Channel[]) : []).filter((c) => c.id); if (!list.length) throw new Plain(NONE);
    return list.map((c): Found => ({
      platform: "youtube", externalId: c.id!, name: c.snippet?.title || c.snippet?.customUrl || "YouTube channel", handle: c.snippet?.customUrl ?? null, url: channelUrl(c.id!, c.snippet?.customUrl), pictureUrl: c.snippet?.thumbnails?.medium?.url ?? c.snippet?.thumbnails?.default?.url ?? null,
      followers: c.statistics?.hiddenSubscriberCount ? null : Number(c.statistics?.subscriberCount ?? NaN) || null, can: { post: true, numbers: true, comments: true, over15minutes: c.status?.longUploadsStatus === "allowed" }, login: login as unknown as Record<string, unknown>, endsAt: login.stops ?? null,
    }));
  },
  sorry: (code) => (code === "access_denied" ? "You said no at Google, so nothing was connected." : code === "admin_policy_enforced" ? "The company behind this Google account doesn't allow other apps. Use another Google account." : null),
};
const NONE = "That Google account has no YouTube channel. Connect again, and pick the account that has the channel.";
