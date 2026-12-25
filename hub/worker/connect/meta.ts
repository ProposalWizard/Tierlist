/**
 * The door to Facebook Pages and the Instagram accounts tied to them. One sign-in at Facebook shows them all, and the person picks.
 *
 * What the hub keeps is the login of the one Page, which has no end. The person's own login, which could do more, is used for a moment here
 * and then forgotten.
 */
import { DIALOG, FOR_BOTH, FOR_INSTAGRAM, FOR_PAGE, GRAPH, SCOPES, says, type Json, type Login } from "../engine/platforms/graph";
import { jsonOf } from "../engine/platforms/google";
import { Lost, Plain } from "../engine/platform";
import { ask, at, type Door, type Found, type Joining } from "./door";

interface Insta { id?: string; username?: string; name?: string; profile_picture_url?: string; followers_count?: number }
interface Page { id?: string; name?: string; username?: string; link?: string; access_token?: string; tasks?: string[]; followers_count?: number; fan_count?: number; picture?: { data?: { url?: string } }; instagram_business_account?: Insta; connected_instagram_account?: { id?: string } }
/** Somebody with more Pages than this doesn't need a list, but a search. */
const PAGES = 50, ROUNDS = 4;

async function get(j: Joining, path: string, token: string, q: Record<string, string> = {}): Promise<Json> {
  const more = new URLSearchParams(q).toString(), r = await ask(`${at(j.env, `${GRAPH}/${path}`)}${more ? `?${more}` : ""}`, { redirect: "manual", headers: { authorization: `Bearer ${token}` } }), b = await jsonOf(r); if (r.ok && !b.error) return b; throw no(r.status, b);
}
/** The app's secret and the logins go in the body, never in an address. */
async function login(j: Joining, form: Record<string, string>): Promise<string> {
  const r = await ask(at(j.env, `${GRAPH}/oauth/access_token`), { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: j.app.appId ?? "", client_secret: j.app.appSecret ?? "", ...form }).toString() }), b = await jsonOf(r);
  if (r.ok && typeof b.access_token === "string") return b.access_token; throw no(r.status, b);
}
function no(status: number, b: Json): Error {
  const e = (b.error ?? {}) as { code?: number; error_subcode?: number; is_transient?: boolean }, code = Number(e.code ?? 0), sub = Number(e.error_subcode ?? 0);
  if (sub === 36008) return new Plain("Facebook doesn't know the hub's address. Add it to the app's redirect addresses, under Facebook Login, on Meta's page for developers."); if (sub === 36007 || sub === 36009) return new Plain("That sign-in was used already, or took too long. Connect it again.");
  // Facebook has no number of its own for a wrong secret: it is "1", or "101" for an app it doesn't know.
  if (code === 101 || code === 1) return new Plain("Facebook doesn't know the hub's app. Look at the App ID and the secret on Settings, App keys, then try again.");
  const x = says({ status, code, sub, passing: e.is_transient, on: "Facebook", name: "this account", now: Date.now(), tz: "Europe/London" }); return x instanceof Lost ? new Plain("Facebook ended that sign-in. Connect it again.") : x;
}
const list = (words: string[]) => (words.length < 2 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);

export const meta: Door = {
  app: "meta", name: "Meta", how: "own", platforms: ["instagram", "facebook_page"],
  async start(j) {
    if (!j.app.appId || !j.app.appSecret) throw new Plain("The hub's Meta key is only half there. Put in both the App ID and the secret on Settings, App keys.");
    // `rerequest`: without it, Facebook never asks again for something that was left out once.
    return `${at(j.env, DIALOG)}?${new URLSearchParams({ client_id: j.app.appId, redirect_uri: j.back, response_type: "code", scope: SCOPES.join(","), auth_type: "rerequest", state: j.state })}`;
  },
  async back(j, q) {
    const code = q.get("code"); if (!code) throw new Plain("Facebook sent you back without a login. Connect it again."); const since = Date.now();
    // First a login for an hour, then one for sixty days. Only the login of a Page that comes from the second kind has no end.
    const person = await login(j, { grant_type: "fb_exchange_token", fb_exchange_token: await login(j, { code, redirect_uri: j.back }) });
    const has = new Set((((await get(j, "me/permissions", person)).data as { permission?: string; status?: string }[] | undefined) ?? []).filter((x) => x.status === "granted").map((x) => x.permission));
    if (!has.has("pages_show_list")) throw new Plain(`Facebook left out what the hub needs: to ${FOR_BOTH.pages_show_list}. Connect it again, and leave everything switched on there.`);
    const pages: Page[] = [], insta = has.has("instagram_basic"), fields = `id,name,username,link,access_token,tasks,followers_count,fan_count,picture{url}${insta ? ",instagram_business_account{id,username,name,profile_picture_url,followers_count},connected_instagram_account{id}" : ""}`; let after = "";
    for (let i = 0; i < ROUNDS; i++) { const r = (await get(j, "me/accounts", person, { fields, limit: String(PAGES), ...(after ? { after } : {}) })) as { data?: Page[]; paging?: { next?: string; cursors?: { after?: string } } }; pages.push(...(r.data ?? []).filter((p) => p.id && p.access_token)); after = r.paging?.next ? (r.paging.cursors?.after ?? "") : ""; if (!after) break; }
    if (!pages.length) throw new Plain("Facebook didn't show the hub any Page. Connect it again with somebody who manages the Page, and on Facebook's own page change the settings from last time, so that the Page is ticked.");
    const lacks = (need: Record<string, string>) => { const l = Object.entries({ ...FOR_BOTH, ...need }).filter(([k]) => !has.has(k)).map(([, v]) => v); return l.length ? `Facebook left out what the hub needs: to ${list(l)}. Connect it again, and leave everything switched on there.` : null; };
    const role = (p: Page) => { const t = p.tasks ?? []; return t.includes("MANAGE") || (t.includes("CREATE_CONTENT") && t.includes("ANALYZE")) ? null : `You can look at ${p.name}, but not post there. Ask somebody who runs the Page to give you full access, or let them connect it.`; };
    const out: Found[] = [];
    for (const p of pages) {
      const key = { token: p.access_token!, page: p.id!, since } satisfies Login, i = p.instagram_business_account, may = role(p);
      out.push({ platform: "facebook_page", externalId: p.id!, name: p.name || "Facebook Page", handle: p.username ? `@${p.username}` : null, url: p.link && /^https:\/\/([a-z0-9-]+\.)*facebook\.com\//.test(p.link) && p.link.length <= 500 ? p.link : `https://www.facebook.com/${p.id}`, pictureUrl: picture(p.picture?.data?.url), followers: p.followers_count ?? p.fan_count ?? null, can: { post: true, numbers: true, comments: true }, login: { ...key }, endsAt: null, stop: may ?? lacks(FOR_PAGE) });
      const wants = j.platform !== "facebook_page", rest = { platform: "instagram" as const, login: { ...key }, endsAt: null };
      if (i?.id) out.push({ ...rest, externalId: i.id, name: i.username || i.name || "Instagram account", handle: i.username ? `@${i.username}` : null, url: i.username && /^[\w.]{1,40}$/.test(i.username) ? `https://www.instagram.com/${i.username}/` : null, pictureUrl: picture(i.profile_picture_url), followers: i.followers_count ?? null, can: { post: true, numbers: true, comments: true }, stop: may ?? lacks(FOR_INSTAGRAM) });
      // Why there is no Instagram account to pick: people look for it in this list, so that is where the answer is.
      else if (wants) out.push({ ...rest, login: {}, externalId: `none/${p.id}`, name: `Instagram of ${p.name || "this Page"}`, stop: !insta ? lacks(FOR_INSTAGRAM) : p.connected_instagram_account?.id ? `The Instagram account tied to ${p.name} is a personal one, and Instagram only lets other apps post to professional ones. Change it in the Instagram app: Settings, Account type and tools, Switch to professional account. Then connect it again.` : `No Instagram account is tied to ${p.name}. Tie them together in the Instagram app (Edit profile, Page), then connect it again.` });
    }
    return out;
  },
  sorry: (code) => (code === "access_denied" ? "You said no at Facebook, so nothing was connected." : null),
};
/** Meta's own pictures are always https. The pretend ones, on this machine, are not. */
const picture = (s: string | undefined | null) => (s && /^https?:\/\//.test(s) && s.length <= 2000 ? s : null);
