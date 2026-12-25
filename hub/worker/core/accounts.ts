/** Groups of accounts and the accounts in them. Logins are never here: they are sealed in their own table and no answer has them in it. */
import { canRead, goalsWith, timesWith, wordsWith } from "../../shared/account";
import { KINDS, PLATFORM, PLATFORMS } from "../../shared/lists";
import type * as T from "../../shared/types";
import { one } from "./db";
import { action, newId, oops, query, z, zClock, zId, zMaybe, zText, zUrl, type Ctx } from "./kit";
import { takingBack, wakeTargets } from "./posts";
import { urlOf } from "./views";
import { refitAccount } from "./words";
import { weekStart } from "../../shared/time";

const acc = (c: Ctx, id: string) => { const a = c.t.accounts.get(id); if (!a) throw oops("gone", "That account is gone."); return a; };
const zTarget = z.partialRecord(z.enum(KINDS), z.number().int().min(0).max(70));
const zAccWords = z.object({ hashtags: z.array(z.string().max(60)).max(30).optional(), footer: z.string().max(1500).optional() }).strict();
const nextSort = (c: Ctx, t: "accounts" | "groups") => c.count(`SELECT coalesce(max(sort),0)+1 n FROM ${t}`);
const group = (c: Ctx, id?: string) => { const g = id ? c.t.groups.get(id) : c.t.groups.first("1=1 ORDER BY sort"); if (id && !g) throw oops("gone", "That group is gone."); return g ?? c.t.groups.insert({ id: newId("g"), name: "Main", sort: 1, at: c.now }); };

/** Only ever yes or no. What is in the login never leaves its own table. */
const hasLogin = (c: Ctx, id: string) => c.count("SELECT count(*) n FROM secrets WHERE name=?", `account:${id}`) > 0;
/** The group an account sat in may have been taken away while it was gone. */
const home = (c: Ctx, x: T.Account) => { if (!c.t.groups.get(x.groupId)) c.db.run("UPDATE accounts SET groupId=? WHERE id=?", group(c).id, x.id); };

export interface AccountView extends T.Account { picture: string | null; thisWeek: Partial<Record<(typeof KINDS)[number], number>>; lastPostAt: number | null; followers: number | null }
export function accountViews(c: Ctx, as: T.Account[]): AccountView[] {
  const pics = c.t.files.many(as.map((a) => a.pictureId)), from = c.moment(weekStart(c.today), "00:00");
  // Counted here, and the newest of each looked up account by account: left to the database, all three go through everything that was ever posted.
  const week = new Map<string, AccountView["thisWeek"]>(); for (const p of c.db.all<{ accountId: string; kind: (typeof KINDS)[number] }>("SELECT accountId, kind FROM published WHERE at>=? AND goneAt IS NULL", from)) { const w = week.get(p.accountId) ?? {}; w[p.kind] = (w[p.kind] ?? 0) + 1; week.set(p.accountId, w); }
  const last = (id: string) => one<{ at: number }>(c.db, "SELECT at FROM published WHERE accountId=? AND goneAt IS NULL ORDER BY at DESC LIMIT 1", id)?.at ?? null, followers = (id: string) => one<{ n: number }>(c.db, "SELECT followers n FROM days WHERE accountId=? AND followers IS NOT NULL ORDER BY day DESC LIMIT 1", id)?.n ?? null;
  return as.map((a) => ({ ...a, /** Its own picture there, fresh from every reading. */ picture: urlOf(c, pics.get(a.pictureId ?? "")) ?? a.pictureUrl, lastPostAt: last(a.id), followers: followers(a.id), thisWeek: week.get(a.id) ?? {} }));
}

export const accountRules = {
  "group.save": action(z.object({ id: zId.optional(), name: zText(60) }).strict(), { site: true }, (c, a) => {
    if (a.id) group(c, a.id); const same = c.t.groups.first("lower(name)=lower(?) AND id<>?", a.name, a.id ?? ""); if (same) throw oops("clash", `There is already a group called ${same.name}.`);
    c.touch("accounts"); if (a.id) return c.t.groups.patch(a.id, { name: a.name });
    return c.t.groups.insert({ id: newId("g"), name: a.name, sort: nextSort(c, "groups"), at: c.now });
  }),
  "group.order": action(z.object({ ids: z.array(zId).max(100) }).strict(), { site: true }, (c, a) => { a.ids.forEach((id, i) => c.db.run("UPDATE groups SET sort=? WHERE id=?", i + 1, id)); c.touch("accounts"); return { ok: true }; }),
  "group.remove": action(z.object({ id: zId }).strict(), { site: true }, (c, a) => { group(c, a.id); if (c.count("SELECT count(*) n FROM accounts WHERE groupId=? AND archivedAt IS NULL", a.id)) throw oops("no", "Move or take out the accounts in this group first."); c.t.groups.remove(a.id); c.touch("accounts"); return { ok: true }; }),

  /** Adds an account by name. Ones that post by themselves are then connected with the platform's own sign-in page. */
  "account.add": action(z.object({ groupId: zId.optional(), platform: z.enum(PLATFORMS), name: zText(80), handle: zMaybe(80).optional(), url: zUrl.nullable().optional(), byHand: z.boolean().optional(), target: zTarget.optional() }).strict(), { site: true }, (c, a) => {
    const how = a.byHand ? "hand" : PLATFORM[a.platform].how, g = group(c, a.groupId), same = c.t.accounts.first("platform=? AND groupId=? AND lower(name)=lower(?) AND archivedAt IS NULL", a.platform, g.id, a.name); if (same) throw oops("clash", `${same.name} is already in ${g.name}.`);
    const row = c.t.accounts.insert({ id: newId("a"), groupId: g.id, platform: a.platform, name: a.name, handle: a.handle ?? null, url: a.url ?? null, pictureId: null, pictureUrl: null, how, externalId: null, state: how === "hand" || how === "practice" ? "ok" : "off", stateNote: null, can: null, target: a.target ?? null, times: null, words: null, sort: nextSort(c, "accounts"), by: c.who.personId, at: c.now, connectedBy: null, connectedAt: null, syncedAt: null, syncNote: null, archivedAt: null });
    c.event("account_added", { accountId: row.id, text: `${row.name} (${PLATFORM[row.platform].name})` }); c.touch("accounts"); if (how === "practice") c.job("account.sync", row.id); return row;
  }),
  "account.update": action(z.object({ id: zId, name: zText(80).optional(), handle: zMaybe(80).optional(), url: zUrl.nullable().optional(), groupId: zId.optional(), byHand: z.boolean().optional(), target: zTarget.nullable().optional(), times: z.array(zClock).max(12).nullable().optional(), addTime: zClock.optional(), dropTime: zClock.optional(), words: zAccWords.nullable().optional() }).strict(), { site: true }, (c, a) => {
    const was = acc(c, a.id), { id, byHand, addTime, dropTime, ...rest } = a; if (a.groupId) group(c, a.groupId);
    const set: Record<string, unknown> = { ...rest };
    if (byHand !== undefined) { const how = byHand ? "hand" : PLATFORM[was.platform].how; set.how = how; // Back to posting by itself: only "connected" when its login is still here and still good.
      set.state = how === "hand" || how === "practice" ? "ok" : !hasLogin(c, id) ? "off" : was.stateNote ? "lost" : "ok"; if (canRead({ ...was, how, state: set.state as T.Account["state"] })) c.job("account.sync", id); }
    if (a.target !== undefined) set.target = goalsWith(was.target, a.target); if (a.words !== undefined) set.words = wordsWith(was.words, a.words);
    if (a.times) set.times = timesWith(a.times); if (addTime || dropTime) { const ts = timesWith(was.times, addTime, dropTime); if ((ts?.length ?? 0) > 12) throw oops("bad", "That is 12 times already. Take one out first."); set.times = ts; }
    for (const [k, v] of Object.entries(set)) if (v !== undefined) c.db.run(`UPDATE accounts SET ${k}=? WHERE id=?`, v === null ? null : typeof v === "object" ? JSON.stringify(v) : (v as string), id);
    if (byHand !== undefined && byHand !== (was.how === "hand")) wakeTargets(c, id);
    if (a.words !== undefined) refitAccount(c, id);
    c.touch("accounts", "posts"); return acc(c, id);
  }),
  "account.order": action(z.object({ ids: z.array(zId).max(200) }).strict(), { site: true }, (c, a) => { a.ids.forEach((id, i) => c.db.run("UPDATE accounts SET sort=? WHERE id=?", i + 1, id)); c.touch("accounts"); return { ok: true }; }),
  /** Takes an account off the hub. Its results stay. Its login is deleted. */
  "account.archive": action(z.object({ id: zId, on: z.boolean().default(true) }).strict(), { site: true, may: "own" }, (c, a) => {
    const x = acc(c, a.id);
    if (a.on) { if (c.count("SELECT count(*) n FROM targets t JOIN posts p ON p.id=t.postId WHERE t.accountId=? AND t.state IN ('waiting','preparing','ready','sending','checking') AND p.state IN ('approved','sending')", x.id)) throw oops("no", `${x.name} has a post on its way. Cancel it first.`);
      // Something is still being taken back there, and that needs the login.
      if (x.state === "ok" && takingBack(c, x.id)) throw oops("no", `The hub is still taking a post back from ${x.name}. Try again in a few minutes.`);
      // The platform may have to be told as well. That takes the login, so the job keeps it, sealed, until it is done (worker/engine/bye.ts).
      const kept = c.db.all<{ sealed: string }>("SELECT sealed FROM secrets WHERE name=?", `account:${x.id}`)[0]; if (kept) c.job("account.bye", x.id, c.now, { sealed: kept.sealed }); c.db.run("DELETE FROM secrets WHERE name=?", `account:${x.id}`); c.dropJob("account.sync", x.id); c.db.run("UPDATE accounts SET state=? WHERE id=?", x.how === "hand" || x.how === "practice" ? "ok" : "off", x.id); }
    c.db.run("UPDATE accounts SET archivedAt=? WHERE id=?", a.on ? c.now : null, x.id); if (!a.on) { home(c, x); if (canRead({ ...x, archivedAt: null })) c.job("account.sync", x.id); } c.touch("accounts", "posts"); return { ok: true };
  }),
  "account.sync": action(z.object({ id: zId.optional() }).strict(), {}, (c, a) => { const as = a.id ? [acc(c, a.id)] : c.t.accounts.where("archivedAt IS NULL").filter(canRead); for (const x of as) c.job("account.sync", x.id, c.now, { asked: true }); return { ok: true, accounts: as.length }; }),

  /** The platform said yes: the account is joined. Only the hub's own sign-in pages call this. */
  "account.joined": action(z.object({ id: zId.optional(), groupId: zId.optional(), platform: z.enum(PLATFORMS), how: z.enum(["own", "service"]), externalId: z.string().min(1).max(200), name: z.string().min(1).max(200), handle: z.string().max(200).nullable().optional(), url: z.string().max(500).nullable().optional(), pictureUrl: z.string().max(2000).nullable().optional(), can: z.record(z.string(), z.unknown()).optional(), personId: zId, sealed: z.string().max(20_000), endsAt: z.number().nullable().optional() }).strict(), { hub: true }, (c, a) => {
    const same = c.t.accounts.first("platform=? AND externalId=?", a.platform, a.externalId), asked = a.id ? c.t.accounts.get(a.id) : null;
    if (asked?.externalId && asked.externalId !== a.externalId) throw oops("clash", `You signed in to ${a.name}, but this card is for ${asked.name}. Sign in to ${asked.name} instead, or add ${a.name} as a new account.`);
    // The browser was still signed in to another account of ours. Folding the two cards together would point this one's prepared posts at it.
    if (same && asked && same.id !== asked.id && !same.archivedAt) throw oops("clash", `You signed in to ${same.name}, and that one is connected already. Sign in to the other one on ${PLATFORM[a.platform].name} first, then connect ${asked.name} again.`);
    const to = same ?? (asked && asked.platform === a.platform ? asked : null);
    const facts = { how: a.how, externalId: a.externalId, handle: a.handle ?? null, url: a.url ?? null, pictureUrl: a.pictureUrl ?? null, state: "ok" as const, can: a.can ?? null, connectedBy: a.personId, connectedAt: c.now };
    const row = to ? c.t.accounts.patch(to.id, facts) : c.t.accounts.insert({ id: newId("a"), groupId: group(c, a.groupId).id, platform: a.platform, name: a.name, pictureId: null, stateNote: null, target: null, times: null, words: null, sort: nextSort(c, "accounts"), by: a.personId, at: c.now, syncedAt: null, syncNote: null, archivedAt: null, ...facts });
    c.db.run("UPDATE accounts SET stateNote=NULL, archivedAt=NULL WHERE id=?", row.id); home(c, row);
    // The same account came back from being put away: it keeps its own card with its results, and takes over what waited on the new one.
    if (same && asked && asked.id !== same.id && !asked.externalId) { c.db.run("UPDATE OR IGNORE targets SET accountId=? WHERE accountId=?", same.id, asked.id); c.db.run("UPDATE accounts SET archivedAt=? WHERE id=?", c.now, asked.id); }
    c.db.run("INSERT INTO secrets (name,sealed,hint,by,at,endsAt) VALUES (?,?,?,?,?,?) ON CONFLICT(name) DO UPDATE SET sealed=excluded.sealed, by=excluded.by, at=excluded.at, endsAt=excluded.endsAt", `account:${row.id}`, a.sealed, null, a.personId, c.now, a.endsAt ?? null);
    c.dropJob("account.bye", row.id); wakeTargets(c, row.id); c.job("account.sync", row.id); c.event("account_added", { accountId: row.id, text: `${row.name} (${PLATFORM[row.platform].name}) connected` }); c.touch("accounts", "posts"); return c.t.accounts.get(row.id)!;
  }),
  "account.lost": action(z.object({ id: zId, why: z.string().max(500) }).strict(), { hub: true }, (c, a) => { const x = c.t.accounts.get(a.id); if (!x || x.archivedAt || x.state === "lost") return { ok: true }; c.t.accounts.patch(x.id, { state: "lost", stateNote: a.why }); c.event("account_lost", { accountId: x.id, text: `${x.name}: ${a.why}` }); c.touch("accounts", "posts"); return { ok: true }; }),

  /* service: the posting service (worker/engine/platforms/service.ts, worker/connect/service.ts) */
  /** A lost login works again without joining: the posting service lets a person mend it on its own website. */
  "account.back": action(z.object({ id: zId }).strict(), { hub: true }, (c, a) => { const x = c.t.accounts.get(a.id); if (!x || x.archivedAt || x.state !== "lost") return { ok: true }; c.db.run("UPDATE accounts SET state='ok', stateNote=NULL WHERE id=?", x.id); wakeTargets(c, x.id); c.touch("accounts", "posts"); return { ok: true }; }),
  /** The posting service sent a message about a post or an account. All it does is make the hub look now instead of in a while: nothing in the message is believed. */
  "service.heard": action(z.object({ message: z.string().min(1).max(200), targetId: zId.optional(), platform: z.enum(PLATFORMS).optional(), externalId: z.string().max(200).optional() }).strict(), { hub: true }, (c, a) => {
    const seen = c.meta<string[]>("service.heard") ?? []; if (seen.includes(a.message)) return { looks: 0 }; let looks = 0;
    const t = a.targetId ? c.t.targets.get(a.targetId) : null, own = t && c.t.accounts.get(t.accountId);
    if (t && own?.how === "service" && (t.state === "sending" || t.state === "checking") && c.count("SELECT count(*) n FROM jobs WHERE id=? AND runAt>?", `post.step:${t.id}`, c.now)) { c.db.run("UPDATE jobs SET runAt=? WHERE id=?", c.now, `post.step:${t.id}`); looks++; }
    const as = t?.state === "done" && own?.how === "service" ? [own] : !t && a.platform && a.externalId ? c.t.accounts.where("how='service' AND archivedAt IS NULL AND platform=? AND externalId=?", a.platform, a.externalId) : [];
    for (const x of as) if (!c.count("SELECT count(*) n FROM jobs WHERE id=? AND runAt<=?", `account.sync:${x.id}`, c.now + 60_000)) { c.job("account.sync", x.id, c.now + 5000); looks++; }
    if (looks) c.setMeta("service.heard", [a.message, ...seen].slice(0, 60)); return { looks };
  }),

  "accounts.list": query(["accounts", "results", "numbers"], z.object({ archived: z.boolean().optional() }).strict(), (c, a) => ({ groups: c.t.groups.where("1=1 ORDER BY sort"), accounts: accountViews(c, c.t.accounts.where(`archivedAt IS ${a.archived ? "NOT " : ""}NULL ORDER BY sort`)) })),
};
