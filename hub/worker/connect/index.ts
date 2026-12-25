/**
 * Joining accounts: the platform's own sign-in pages, and the messages platforms send back.
 *   GET  /connect/<app>?space=…[&platform=…][&account=…][&group=…]   a button on the Accounts page: off to the platform
 *   GET  /connect/<app>/back?…                                        the platform sends them back here
 *   GET  /connect/found?space=…&id=…                                  several accounts were found: which ones?
 *   POST /connect/pick   { space, id, picks: [{ platform, externalId, accountId?, groupId? }] }
 *   POST /hook/<app>                                                  a message from the platform
 * Back on the Accounts page the address says what happened: ?joined=<account id>, ?choose=<id>, or ?said=1 with a sentence in
 * a one-minute cookie (never in the address, so nobody can put their own words on our page with a link; lib/said.ts reads it).
 */
import type { Actor } from "../core/kit";
import { HUB } from "../core/kit";
import { directory, spaceOf, type Env } from "../env";
import { Plain } from "../engine/platform";
import { answer, attemptLater, got, json, refuse, type Reply } from "../lib/reply";
import { hashed, readTicket, same, seal, ticket, token, unseal } from "../lib/secret";
import { cardFor, isCard } from "../../shared/account";
import { PLATFORMS, type Platform } from "../../shared/lists";
import type * as T from "../../shared/types";
import type { Entry } from "../core/book";
import type { ResultOf } from "../core/areas";
import { readBody } from "../connector/signin";
import type { Door, Found, Joining } from "./door";
import { google } from "./google";
import { meta } from "./meta";
import { service } from "./service";

const DOORS: Record<string, Door> = { google, meta, service }, MIN = 60_000;
/** What goes to the platform and must come back untouched. Signed, so nobody can change it. */
interface Note { app: string; person: string; space: string; account: string | null; group: string | null; platform: Platform | null; nonce: string }
/** Found accounts waiting for someone to pick, sealed. */
interface Kept { person: string; app: string; platform?: Platform | null; account: string | null; group: string | null; found: Found[] }

const cookie = (env: Env) => (env.SITE.startsWith("https:") ? "__Host-hub-join" : "hub-join");
const read = (req: Request, name: string) => (req.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? null;
const go = (to: string, head: Record<string, string> = {}) => new Response(null, { status: 302, headers: { location: to, "cache-control": "no-store", "referrer-policy": "no-referrer", ...head } });
const accountsPage = (env: Env, handle: string, { why, ...q }: Record<string, string>) => go(`${env.SITE}/${handle}/accounts?${new URLSearchParams(why ? { said: "1" } : q)}`, why ? { "set-cookie": `hub-said=${encodeURIComponent(why.slice(0, 500))}; Path=/; SameSite=Lax; Max-Age=60${env.SITE.startsWith("https:") ? "; Secure" : ""}` } : {});
const lostPage = (env: Env, why: string) => new Response(`<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>Not connected</title><body style="font:17px/1.5 system-ui;max-width:32em;margin:15vh auto;padding:0 20px;color-scheme:light dark"><h1 style="font-size:24px">Not connected</h1><p>${why}</p><p><a href="${env.SITE}/">Back to the hub</a></p>`, { status: 400, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'" } });

async function keysOf(env: Env, app: string): Promise<Record<string, string> | null> { const s = await directory(env).appSealed(app); return s ? unseal<Record<string, string>>(env.HUB_SECRET, `app/${app}`, s) : null; }
async function enter(env: Env, session: string | null, space: string): Promise<Entry | null> { if (!session || !space) return null; const r = (await directory(env).enter(session, space)) as Reply<Entry | null>; return r.ok ? r.value : null; }
const accountsOf = async (env: Env, space: string, who: Actor): Promise<T.Account[]> => (got((await spaceOf(env, space).run(who, "accounts.list", {})) as Reply<ResultOf<"accounts.list">>)).accounts;
/** Profiles never mix. Which of this person's other profiles have that account already? Only profiles they can see are asked, so the answer gives nothing away. */
async function elsewhere(env: Env, session: string | null, space: string): Promise<(f: Found) => string[]> {
  const others = ((session && (await directory(env).everywhere(session))) || []).filter((o) => o.space.id !== space), has = await Promise.all(others.slice(0, 20).map(async (o) => ({ name: o.space.name, accounts: await accountsOf(env, o.space.id, o.actor) })));
  return (f) => has.filter((o) => o.accounts.some((a) => a.platform === f.platform && a.externalId === f.externalId)).map((o) => o.name);
}
const sentence = (e: unknown) => { if (e instanceof Plain || (e instanceof Error && e.name === "Oops")) return e.message; console.warn("connect", e instanceof Error ? `${e.name}: ${e.message}` : String(e)); return "The sign-in page didn't answer properly. Try again in a moment."; };

export async function connect(req: Request, env: Env, url: URL, o: { session: string | null; ours: boolean }): Promise<Response> {
  const [, area, name = "", step] = url.pathname.split("/"), door = Object.hasOwn(DOORS, name) ? DOORS[name]! : null;
  if (area === "hook") return door?.hook ? door.hook(req, env, url) : refuse("gone", "There is nothing at that address.");
  if (name === "found" && req.method === "GET") return found(env, url, o.session); if (name === "pick" && req.method === "POST") return o.ours ? pick(req, env, o.session) : refuse("no", "Open this from the hub.");
  if (!door || req.method !== "GET") return refuse("gone", "There is nothing at that address."); return step === "back" ? back(req, env, url, door, o.session) : step ? refuse("gone", "There is nothing at that address.") : start(env, url, door, o);
}

async function start(env: Env, url: URL, door: Door, o: { session: string | null; ours: boolean }): Promise<Response> {
  const q = url.searchParams, e = await enter(env, o.session, q.get("space") ?? ""); if (!e) return go(`${env.SITE}/`); if (!o.ours) return lostPage(env, "Start from the Accounts page in the hub.");
  const no = (why: string) => accountsPage(env, e.space.handle, { why }); if (e.actor.role === "viewer") return no("You can look here, but not connect accounts.");
  const app = await keysOf(env, door.app); if (!app) return no(`The hub doesn't have its ${door.name === "The posting service" ? "posting service" : door.name} key yet. Add it on Settings, App keys.`);
  const id = q.get("account"), account = id ? ((await accountsOf(env, e.space.id, e.actor)).find((a) => a.id === id) ?? null) : null; if (id && !account) return no("That account is gone.");
  const want = account?.platform ?? q.get("platform"), platform = PLATFORMS.includes(want as Platform) ? (want as Platform) : null; if (platform && !door.platforms.includes(platform)) return no("That kind of account is connected another way.");
  const nonce = token(18), note: Note = { app: door.app, person: e.actor.personId, space: e.space.id, account: account?.id ?? null, group: q.get("group"), platform, nonce: hashed(nonce) };
  const j: Joining = { env, app, back: `${env.SITE}/connect/${door.app}/back`, state: ticket(env.HUB_SECRET, "join", note as unknown as Record<string, unknown>, Date.now() + 20 * MIN), space: e.space, person: { id: e.actor.personId, name: e.actor.name }, platform, account };
  try { return go(await door.start(j), { "set-cookie": `${cookie(env)}=${nonce}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1200${env.SITE.startsWith("https:") ? "; Secure" : ""}` }); } catch (x) { return no(sentence(x)); }
}

async function back(req: Request, env: Env, url: URL, door: Door, session: string | null): Promise<Response> {
  const q = url.searchParams, state = q.get("state") ?? "", note = readTicket<Note>(env.HUB_SECRET, "join", state, Date.now()), nonce = read(req, cookie(env));
  // The same browser that started has to be the one that comes back, signed in as the same person.
  if (!note || note.app !== door.app || !nonce || !same(hashed(nonce), note.nonce)) return lostPage(env, "That sign-in took too long, or was started twice. Go back to Accounts and try once more.");
  const e = await enter(env, session, note.space); if (!e || e.actor.personId !== note.person || e.actor.role === "viewer") return lostPage(env, "You were signed out of the hub on the way. Sign in, then connect the account again.");
  const done = (to: Record<string, string>) => { const r = accountsPage(env, e.space.handle, to); r.headers.append("set-cookie", `${cookie(env)}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${env.SITE.startsWith("https:") ? "; Secure" : ""}`); return r; };
  const code = q.get("error"); if (code) return done({ why: door.sorry?.(code, q) ?? (/denied|cancel/i.test(code) ? "You closed the sign-in page, so nothing was connected." : `${door.name} said no (${code.slice(0, 60)}). Nothing was connected.`) });
  try {
    const app = await keysOf(env, door.app); if (!app) return done({ why: "The app key was removed while you were signing in." });
    const have = await accountsOf(env, e.space.id, e.actor), account = note.account ? (have.find((a) => a.id === note.account) ?? null) : null; if (note.account && !account) return done({ why: "Somebody put that card away while you were signing in. Nothing was connected." });
    const all = await door.back({ env, app, back: `${env.SITE}/connect/${door.app}/back`, state, space: e.space, person: { id: e.actor.personId, name: e.actor.name }, platform: note.platform, account }, q);
    const asked = all.filter((f) => !note.platform || f.platform === note.platform), can = asked.filter((f) => !f.stop);
    if (!can.length) return done({ why: asked[0]?.stop ?? all.find((f) => f.stop)?.stop ?? `${door.name} let you in, but there was no account to connect there.` });
    if (account?.externalId) {
      const mine = can.find((f) => f.externalId === account.externalId); if (!mine) return done({ why: `You signed in to ${can.map((f) => f.name).slice(0, 4).join(", ")}, but this card is for ${account.name}. Sign in to ${account.name}, or add the other one as a new account.` });
      return done({ joined: await join(env, e, door, mine, { id: account.id }) });
    }
    // Which card is it? Only when there is no doubt does the hub decide: a video on the wrong account can't be called back.
    const here = (f: Found) => have.some((a) => a.id !== account?.id && a.platform === f.platform && a.externalId === f.externalId), only = can.length === 1 ? can[0]! : null, fits = account ? can.filter((f) => isCard(account, f)) : [];
    // One sign-in at Facebook shows the Pages and the Instagram accounts. Somebody who is adding can take them all at once.
    const more = account ? [] : all.filter((f) => !f.stop && !asked.includes(f) && !here(f));
    const one = !account ? (more.length ? null : only) : fits.length === 1 ? fits[0]! : only && (here(only) || (isCard(account, only) !== false && !cardFor(have.filter((a) => a.id !== account.id), only))) ? only : null;
    // In another profile already: with several logins in one browser that is easily the wrong one, so a person says so first.
    if (one && (here(one) || !(await elsewhere(env, session, e.space.id))(one).length)) return done({ joined: await join(env, e, door, one, { id: (account ?? cardFor(have, one))?.id, groupId: note.group ?? undefined }) });
    const id = token(12), kept: Kept = { person: note.person, app: door.app, platform: note.platform, account: note.account, group: note.group, found: [...asked, ...more] };
    await spaceOf(env, e.space.id).keep(`join:${id}`, seal(env.HUB_SECRET, `${e.space.id}/join/${id}`, kept), Date.now() + 20 * MIN); return done({ choose: id });
  } catch (x) { return done({ why: sentence(x) }); }
}
/** Seals the login for exactly this account in exactly this profile, and joins it. Gives back the account's id. */
async function join(env: Env, e: Entry, door: Door, f: Found, to: { id?: string; groupId?: string }): Promise<string> {
  const sealed = seal(env.HUB_SECRET, `${e.space.id}/${f.platform}/${f.externalId}`, f.login);
  const r = got((await spaceOf(env, e.space.id).run(HUB, "account.joined", { ...to, platform: f.platform, how: door.how, externalId: f.externalId, name: f.name, handle: f.handle ?? null, url: f.url ?? null, pictureUrl: f.pictureUrl ?? null, can: f.can, personId: e.actor.personId, sealed, endsAt: f.endsAt ?? null })) as Reply<T.Account>); return r.id;
}

async function keptFor(env: Env, session: string | null, space: string, id: string): Promise<{ e: Entry; kept: Kept } | null> {
  const e = await enter(env, session, space); if (!e || !/^[\w-]{8,40}$/.test(id)) return null; const s = await spaceOf(env, e.space.id).kept(`join:${id}`); if (!s) return null;
  try { const kept = unseal<Kept>(env.HUB_SECRET, `${e.space.id}/join/${id}`, s); return kept.person === e.actor.personId ? { e, kept } : null; } catch { return null; }
}
const GONE = "That list has run out. Connect again from Accounts.";
async function found(env: Env, url: URL, session: string | null): Promise<Response> {
  const k = await keptFor(env, session, url.searchParams.get("space") ?? "", url.searchParams.get("id") ?? ""); if (!k) return refuse("gone", GONE);
  const have = await accountsOf(env, k.e.space.id, k.e.actor), there = await elsewhere(env, session, k.e.space.id);
  return json({ value: { platform: k.kept.platform ?? null, account: k.kept.account, group: k.kept.group, found: k.kept.found.map((f) => { const { login: _never, endsAt: _e, ...shown } = f; return { ...shown, already: have.find((a) => a.platform === f.platform && a.externalId === f.externalId)?.id ?? null, elsewhere: there(f) }; }) } });
}
async function pick(req: Request, env: Env, session: string | null): Promise<Response> {
  // Read with a limit: this comes in before the hub knows who is asking.
  let b: { space?: string; id?: string; picks?: { platform?: string; externalId?: string; accountId?: string | null; groupId?: string | null }[] } = {}; try { b = (JSON.parse((await readBody(req, 50_000)) || "{}") as typeof b | null) ?? {}; } catch { /* the same as nothing */ }
  const k = await keptFor(env, session, String(b.space ?? ""), String(b.id ?? "")); if (!k) return refuse("gone", GONE);
  if (k.e.actor.role === "viewer") return refuse("no", "You can look here, but not connect accounts."); const picks = Array.isArray(b.picks) ? b.picks.filter((p) => p && typeof p === "object").slice(0, 40) : []; if (!picks.length) return refuse("bad", "Tick at least one account.");
  return answer(await attemptLater(async () => {
    const joined: string[] = [];
    for (const p of picks) { const f = k.kept.found.find((x) => x.platform === p.platform && x.externalId === p.externalId && !x.stop); if (f) joined.push(await join(env, k.e, DOORS[k.kept.app]!, f, { id: p.accountId ?? undefined, groupId: p.groupId ?? k.kept.group ?? undefined })); }
    await spaceOf(env, k.e.space.id).forget(`join:${b.id}`); return { joined };
  }));
}
