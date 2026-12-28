/**
 * TikTok and X are joined on the posting service's own page (docs/providers-zernio.md, part 2). Nothing here has met a real account yet;
 * ASSUMED marks each place where that document doesn't say it in so many words.
 *
 * Every hub profile has a folder of its own there, found by the hub profile's id. Only accounts inside that folder can ever be joined, so
 * two profiles never mix. The address people come back with is somebody's text: it only says which sign-in to ask the service about.
 *
 * POST /hook/service is where the service tells us that something happened. It is only believed that far: the hub looks sooner than it would have.
 */
import { createHmac } from "node:crypto";
import { HUB } from "../core/kit";
import { Plain } from "../engine/platform";
import { ask, refusal, rowsOf, THERE, type AccountThere, type Line, type No, type Page } from "../engine/platforms/service";
import { directory, hostOf, spaceOf, type Env } from "../env";
import { got, json, refuse, type Reply } from "../lib/reply";
import { hashed, same, sign } from "../lib/secret";
import { PLATFORM, type Platform } from "../../shared/lists";
import { ask as fetched, type Door, type Found, type Joining } from "./door";

const SEC = 1000, MIN = 60 * SEC;
interface Folder { id: string; externalId?: string | null }
interface SignIn { id: string; platform?: string; profileId?: string; status?: string; accountIds?: string[]; authUrl?: string; error?: { code?: string } | null }
const line = (j: Pick<Joining, "env" | "app">): Line => ({ key: j.app.key ?? "", host: (real) => hostOf(j.env, real), fetch: (url, init, seconds) => fetched(url, init, Math.min(seconds ?? 15, 15)) });
const later = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));
/** Someone is looking at the screen, so it says what to do now. */
function no(r: No, p: Platform): Plain {
  const at = PLATFORM[p].name; if (r.status === 0 || r.status >= 500 || r.status === 408) return new Plain("The posting service didn't answer. Try again in a moment."); if (r.status === 429) return new Plain("The posting service is busy. Try again in a minute.");
  if (r.status === 402 && r.details.paymentReason === "twitter_passthrough") return new Plain("For X the posting service needs a payment method. Harry can add one on its website.");
  if (r.status === 401 || r.status === 402 || r.status === 403) return new Plain(refusal(r, { platform: p, name: at }).fail); console.warn("posting service", "join", r.status, r.code.slice(0, 60)); return new Plain(`The posting service said no, so ${at} was not connected. Try again in a few minutes.`);
}

/* ------------------------------------------------ this profile's folder */
/** ASSUMED: the list of folders shows the `externalId` they were made with. */
async function folderOf(l: Line, j: Joining, p: Platform): Promise<string | null> {
  let cursor: string | undefined; for (let i = 0; i < 5; i++) { const r = await ask<Page<Folder>>(l, "GET", "/profiles", { q: { limit: 100, cursor } }); if (!r.ok) throw no(r, p); const mine = rowsOf(r.v).find((f) => f.externalId === j.space.id); if (mine) return mine.id; cursor = r.v.pagination?.nextCursor ?? undefined; if (!cursor) break; } return null;
}
/** Two people who start at the same moment send the same key, so they get the same folder. `again`: the first one was thrown away over there. */
async function newFolder(l: Line, j: Joining, p: Platform, again = false): Promise<string> {
  const key = `hub-profile-${j.space.id}${again ? `-${Math.floor(Date.now() / MIN)}` : ""}`, body = { name: j.space.name.slice(0, 100), timezone: (j.space as { tz?: string }).tz ?? "Europe/London", externalId: j.space.id };
  for (let i = 0; ; i++) { const r = await ask<Folder>(l, "POST", "/profiles", { key, body }); if (r.ok) return r.v.id; if (r.code !== "idempotency_conflict" || i > 4) throw no(r, p); await later(SEC); }
}
/** What the service has in this folder, and nowhere else. */
async function accountsIn(l: Line, folder: string, p: Platform): Promise<AccountThere[]> {
  const r = await ask<Page<AccountThere>>(l, "GET", "/accounts", { q: { profileId: folder, platform: THERE[p], limit: 100 } }); if (!r.ok) throw no(r, p); return rowsOf(r.v).filter((x) => x.profileId === folder && x.platform === THERE[p]);
}
/** The platform's own number for the account. It stays the same when somebody joins it again. */
const idOf = (x: AccountThere) => String(x.platformUserId || x.id).slice(0, 200);
const web = (u: string | null | undefined, most: number) => (u && /^https:\/\//.test(u) && u.length <= most ? u : null);

async function start(j: Joining): Promise<string> {
  const p = j.platform; if (!p || !THERE[p]) throw new Plain("Pick TikTok or X first."); const l = line(j), was = await folderOf(l, j, p); let folder = was ?? (await newFolder(l, j, p));
  // A card that was joined before keeps its account there, so its numbers and its place in the service's bill stay the same.
  const mine = was && j.account?.externalId ? (await accountsIn(l, was, p)).find((x) => idOf(x) === j.account!.externalId || x.id === j.account!.externalId) : undefined;
  // ASSUMED: the service keeps our `state` and adds its own words behind it. If it only glues "?…" to the end, that lands in `from` and does no harm.
  const go = () => ask<SignIn>(l, "POST", "/connections", { body: { platform: THERE[p], profileId: folder, redirectUrl: `${j.back}?${new URLSearchParams({ state: j.state, from: "service" })}`, ...(mine ? { reconnectAccountId: mine.id } : {}) } });
  let r = await go(); if (!r.ok && r.status === 404 && !mine) { folder = await newFolder(l, j, p, true); r = await go(); } if (!r.ok) throw no(r, p);
  const to = r.v.authUrl ?? ""; if (!/^https:\/\//.test(to) && !(j.env.PRETEND && to.startsWith(j.env.PRETEND))) throw new Plain("The posting service didn't give a sign-in page. Try again in a moment."); return to;
}

/** They are back. The service itself says whether it worked, and for which account. */
async function back(j: Joining, q: URLSearchParams): Promise<Found[]> {
  const p = j.platform; if (!p || !THERE[p]) throw new Plain("Pick TikTok or X first."); const l = line(j), at = PLATFORM[p].name, folder = await folderOf(l, j, p); if (!folder) throw new Plain(`The posting service doesn't know this profile any more. Connect ${at} again from Accounts.`);
  const id = q.get("connectionId") ?? "", ids = /^[\w-]{1,100}$/.test(id) ? await joined(l, id, folder, p) : [], [all] = await Promise.all([accountsIn(l, folder, p), listen(l, j.env)]);
  const hint = q.get("accountId"), some = ids.length ? all.filter((x) => ids.includes(x.id)) : hint && all.some((x) => x.id === hint) ? all.filter((x) => x.id === hint) : all;
  if (ids.length && !some.length) throw new Plain(`The posting service has that ${at} account in another folder already. Take it out there first, or connect another one.`);
  return some.map((x) => foundAs(x, p, folder, j.account));
}
/** The accounts this sign-in brought. Empty when the service can't say: then the folder itself is looked at, which holds only this profile's accounts. */
async function joined(l: Line, id: string, folder: string, p: Platform): Promise<string[]> {
  const at = PLATFORM[p].name;
  for (let i = 0; ; i++) {
    const r = await ask<SignIn>(l, "GET", `/connections/${encodeURIComponent(id)}`); if (!r.ok) { if (i < 1 && r.status !== 404) { await later(SEC); continue; } if (r.status === 401 || r.status === 403) throw no(r, p); return []; }
    // Somebody else's sign-in, pasted into our address.
    if (r.v.profileId !== folder || (r.v.platform && r.v.platform !== THERE[p])) throw new Plain("That sign-in was for something else, so nothing was connected. Start again from Accounts.");
    if (r.v.status === "connected") return (r.v.accountIds ?? []).filter((x) => typeof x === "string"); if (r.v.status === "failed") throw new Plain(sorry(r.v.error?.code ?? "", new URLSearchParams({ platform: THERE[p]! })) ?? `${at} didn't let the hub in, so nothing was connected. Try again in a few minutes.`);
    if (r.v.status === "expired") throw new Plain(`That sign-in took too long. Connect ${at} again from Accounts.`); if (i >= 5) throw new Plain(`${at} hasn't confirmed it yet. Wait a minute, then connect again.`); await later(SEC);
  }
}
function foundAs(x: AccountThere, p: Platform, folder: string, card: Joining["account"]): Found {
  const at = PLATFORM[p].name, name = (x.displayName || x.username || at).slice(0, 200), off = x.status === "parked" ? `The posting service has parked ${name}. Harry can switch it on again on its website.` : x.status !== "connected" || x.needsReconnection ? `${at} didn't let the hub in for ${name}. Try again.` : null;
  return { platform: p, externalId: card?.externalId === x.id ? x.id : idOf(x), name, handle: x.username ? `@${x.username}`.slice(0, 200) : null, url: web(x.profileUrl, 500), pictureUrl: web(x.profilePicture, 2000), followers: typeof x.followersCount === "number" ? x.followersCount : null, can: {}, login: { accountId: x.id, profileId: folder }, stop: off };
}

/** What went wrong over there, in our own words. The rest of the address is never shown. */
function sorry(code: string, q: URLSearchParams): string | null {
  const at = q.get("platform") === "twitter" ? "X" : q.get("platform") === "tiktok" ? "TikTok" : "The other side";
  if (/^missing_\w*permissions$/.test(code)) return `${at} was told not to give the hub everything it needs. Connect again and leave every box ticked.`;
  if (code === "reconnect_account_mismatch") return `You signed in to another account than the one on this card. Open ${at}, change to the right account, then connect again.`;
  if (code === "oauth_denied" && q.get("platform_error")) return `${at} had a problem on its side, so nothing was connected. Try again in a few minutes.`; if (/denied|cancel/i.test(code)) return "You closed the sign-in page, so nothing was connected.";
  if (/expired|timeout/i.test(code)) return `That sign-in took too long. Connect ${at} again from Accounts.`; if (code === "free_tier_exceeded") return refusal({ ok: false, status: 402, code, message: "", details: {}, wait: null }, { platform: "tiktok", name: at }).fail; return code ? `${at} said no, so nothing was connected. Try again in a few minutes.` : null;
}

/* ------------------------------------------------ what the service tells us by itself */
const TELL = ["post.platform.published", "post.platform.failed", "post.platform.deleted", "post.cancelled", "post.tiktok.url_resolved", "account.connected", "account.disconnected", "account.recovered", "account.restricted"];
/** Made from the hub's master secret, so it is nowhere written down and the same after every start. */
export const hookSecret = (env: Pick<Env, "HUB_SECRET">) => `whsec_${Buffer.from(sign(env.HUB_SECRET, "service-hook", "1"), "base64url").toString("base64")}`;
/** Asks the service to tell us when something happens. It only helps the hub to look sooner, so trouble here is no reason to stop. */
async function listen(l: Line, env: Env): Promise<void> {
  if (!env.SITE.startsWith("https://") && !env.PRETEND) return; const url = `${env.SITE}/hook/service`, r = await ask<Page<{ url?: string }>>(l, "GET", "/webhooks"); if (!r.ok || rowsOf(r.v).some((w) => w.url === url)) return;
  await ask(l, "POST", "/webhooks", { key: `hub-hook-${hashed(url).slice(0, 24)}`, body: { name: "Content hub", url, events: TELL, secret: hookSecret(env) } });
}
/** The body exactly as it came, or null when it is too long to be one of these. */
async function rawOf(req: Request, most: number): Promise<Uint8Array | null> {
  if (Number(req.headers.get("content-length") ?? 0) > most) return null; if (!req.body) return new Uint8Array(); const r = req.body.getReader(), all: Uint8Array[] = []; let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.byteLength; if (n > most) { await r.cancel().catch(() => undefined); return null; } all.push(value); } return Buffer.concat(all);
}
/** Is this from the service, and from just now? Standard Webhooks: the signature covers the message's number, its time and the raw body. */
export function trueHook(secret: string, h: Headers, raw: Uint8Array, now: number): boolean {
  const id = h.get("webhook-id") ?? "", at = h.get("webhook-timestamp") ?? "", given = (h.get("webhook-signature") ?? "").slice(0, 2000).split(" ").slice(0, 10); if (!id || id.length > 200 || !/^\d{9,11}$/.test(at) || Math.abs(now - Number(at) * SEC) > 5 * MIN) return false;
  const key = secret.startsWith("whsec_") ? Buffer.from(secret.slice(6), "base64") : Buffer.from(secret, "utf8"), want = createHmac("sha256", key).update(`${id}.${at}.`).update(raw).digest("base64"); let ok = false;
  for (const g of given) if (g.startsWith("v1,") && same(g.slice(3), want)) ok = true; return ok;
}
/** Our own name on a post there: which profile, and which account's place in which post (platforms/service.ts writes it). */
const OURS = /^hub-([a-z0-9]+)-([a-z0-9]+)-\d+-[a-z0-9]+$/i;
async function hook(req: Request, env: Env): Promise<Response> {
  if (req.method !== "POST") return refuse("bad", "That address needs a POST."); const raw = await rawOf(req, 1_000_000); if (!raw) return refuse("bad", "That is too long."); if (!trueHook(hookSecret(env), req.headers, raw, Date.now())) return refuse("no", "That signature is not right.");
  const fine = json({ value: { ok: true } }), message = req.headers.get("webhook-id")!; let m: { type?: unknown; data?: { object?: { externalId?: unknown; platform?: unknown; platformUserId?: unknown; id?: unknown } } }; try { m = JSON.parse(new TextDecoder().decode(raw)) as typeof m; } catch { return fine; }
  const o = m?.data?.object, type = typeof m?.type === "string" ? m.type : ""; if (!o || typeof o !== "object") return fine;
  // Nothing in it is believed. It only names what to look at, and only what is really there is looked at.
  const hear = async (space: string, what: { targetId?: string; platform?: Platform; externalId?: string }) => got((await spaceOf(env, space).run(HUB, "service.heard", { message, ...what })) as Reply<unknown>);
  try {
    if (type.startsWith("post.")) { const [, space, targetId] = OURS.exec(typeof o.externalId === "string" ? o.externalId.slice(0, 255) : "") ?? []; if (space && targetId && targetId.length <= 40 && (await directory(env).allSpaces()).includes(space)) await hear(space, { targetId }); }
    else if (type.startsWith("account.")) { const platform = (Object.keys(THERE) as Platform[]).find((k) => THERE[k] === o.platform), ids = [o.platformUserId, o.id].filter((x): x is string => typeof x === "string" && !!x && x.length <= 200); if (platform) for (const space of (await directory(env).allSpaces()).slice(0, 40)) for (const externalId of ids) await hear(space, { platform, externalId }); }
  } catch (x) { console.warn("posting service", "message", x instanceof Error ? x.name : "failed"); return json({ code: "slow", message: "Send it again in a minute." }, 503); }
  return fine;
}

export const service: Door = { app: "service", name: "The posting service", how: "service", platforms: ["tiktok", "x"], start, back, sorry, hook };
