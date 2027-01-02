/**
 * The address book of the whole hub: people, sign-ins, invites, profiles, who is in which, keys for chats and bots,
 * app keys, phones. Synchronous like the other rules. Nothing about videos is here.
 */
import { hashed, passwordHash, passwordRight, same, token } from "../lib/secret";
import { KEY_JOB_IDS, keyJob, onlyFor, type KeyJobId } from "../../shared/jobs";
import { COLOURS, PERSON_COLOURS, type Role } from "../../shared/lists";
import { one, type Db } from "./db";
import { newId, oops, z, zId, zText, type Actor } from "./kit";
import { turn, type Meter, type Tally } from "./meter";

export const BOOK_MIGRATIONS: string[] = [
  /* 1 */ `
CREATE TABLE people (id TEXT PRIMARY KEY, name TEXT NOT NULL, colour TEXT NOT NULL, login TEXT, hash TEXT, admin INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, seenAt INTEGER, goneAt INTEGER);
CREATE UNIQUE INDEX people_login ON people (login);
CREATE TABLE sessions (id TEXT PRIMARY KEY, personId TEXT NOT NULL, at INTEGER NOT NULL, seenAt INTEGER NOT NULL, endsAt INTEGER NOT NULL, device TEXT);
CREATE INDEX sessions_person ON sessions (personId);
CREATE TABLE invites (id TEXT PRIMARY KEY, hash TEXT NOT NULL, personId TEXT, name TEXT, spaceId TEXT, role TEXT NOT NULL, canApprove INTEGER NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL, endsAt INTEGER NOT NULL, usedAt INTEGER);
CREATE UNIQUE INDEX invites_hash ON invites (hash);
CREATE TABLE spaces (id TEXT PRIMARY KEY, handle TEXT NOT NULL, name TEXT NOT NULL, colour TEXT NOT NULL, tz TEXT NOT NULL, sort INTEGER NOT NULL, by TEXT NOT NULL, at INTEGER NOT NULL, archivedAt INTEGER);
CREATE UNIQUE INDEX spaces_handle ON spaces (handle);
CREATE TABLE members (spaceId TEXT NOT NULL, personId TEXT NOT NULL, role TEXT NOT NULL, canApprove INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (spaceId, personId)) WITHOUT ROWID;
CREATE TABLE keys (id TEXT PRIMARY KEY, hash TEXT NOT NULL, spaceId TEXT NOT NULL, personId TEXT NOT NULL, label TEXT NOT NULL, kind TEXT NOT NULL, mayApprove INTEGER NOT NULL DEFAULT 0, job TEXT NOT NULL, tail TEXT NOT NULL, at INTEGER NOT NULL, usedAt INTEGER, revokedAt INTEGER);
CREATE UNIQUE INDEX keys_hash ON keys (hash);
CREATE TABLE apps (name TEXT PRIMARY KEY, sealed TEXT NOT NULL, hint TEXT, by TEXT NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID;
CREATE TABLE phones (id TEXT PRIMARY KEY, personId TEXT NOT NULL, session TEXT NOT NULL, endpoint TEXT NOT NULL, name TEXT, at INTEGER NOT NULL, okAt INTEGER);
CREATE UNIQUE INDEX phones_endpoint ON phones (endpoint);
CREATE TABLE tries (key TEXT PRIMARY KEY, n INTEGER NOT NULL, first INTEGER NOT NULL, until INTEGER) WITHOUT ROWID;
-- connector: apps that may ask to come in, codes that work once, joined chats and their tokens. Only fingerprints of codes and tokens are kept.
CREATE TABLE clients (id TEXT PRIMARY KEY, name TEXT NOT NULL, redirects TEXT NOT NULL, at INTEGER NOT NULL, usedAt INTEGER) WITHOUT ROWID;
CREATE TABLE codes (hash TEXT PRIMARY KEY, personId TEXT NOT NULL, clientId TEXT NOT NULL, client TEXT NOT NULL, via TEXT NOT NULL, redirect TEXT NOT NULL, challenge TEXT NOT NULL, spaces TEXT NOT NULL, job TEXT NOT NULL, mayApprove INTEGER NOT NULL, endsAt INTEGER NOT NULL, usedAt INTEGER, chatId TEXT) WITHOUT ROWID;
CREATE TABLE chats (id TEXT PRIMARY KEY, personId TEXT NOT NULL, clientId TEXT NOT NULL, client TEXT NOT NULL, via TEXT NOT NULL, spaces TEXT NOT NULL, job TEXT NOT NULL, mayApprove INTEGER NOT NULL, at INTEGER NOT NULL, usedAt INTEGER, endsAt INTEGER NOT NULL);
CREATE INDEX chats_person ON chats (personId);
CREATE TABLE tokens (hash TEXT PRIMARY KEY, chatId TEXT NOT NULL, kind TEXT NOT NULL, endsAt INTEGER NOT NULL, swappedAt INTEGER) WITHOUT ROWID;
CREATE INDEX tokens_chat ON tokens (chatId);
`,
];

const DAY = 86_400_000, MIN = 60_000;
export interface BookPerson { id: string; name: string; colour: string; admin: boolean }
export interface MySpace { id: string; handle: string; name: string; colour: string; tz: string; role: Role; canApprove: boolean }
export interface Me { person: BookPerson & { login: string | null }; spaces: MySpace[]; session: string }
export interface Entry { actor: Actor; space: { id: string; handle: string; name: string; tz: string } }
/** Where a request comes from, for counting. One IPv6 home owns the whole second half of its address and can change it at will, so only the first half counts. */
export function placeOf(ip: string): string {
  if (!ip.includes(":") || ip.includes(".")) return ip; const [a = "", b = ""] = ip.toLowerCase().split("::"), l = a.split(":").filter(Boolean), r = b.split(":").filter(Boolean);
  return [...l, ...Array<string>(Math.max(0, 8 - l.length - r.length)).fill("0"), ...r].slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":");
}
const LABELS = { claude: "Claude", bot: "Bot", browser: "Browser button" } as const;
export type KeyKind = keyof typeof LABELS;

/* ---- chats that join through the connector's own sign-in (worker/connector) ---- */
/** An app that asked to be let in: its name for itself, and the only addresses it may be sent back to. */
export interface Client { id: string; name: string; redirects: string[] }
/** What a person said yes to on the allow page. */
export interface Allowed { clientId: string; client: string; via: "claude" | "bot"; redirect: string; challenge: string; spaces: string[]; job: "helper" | "look"; mayApprove: boolean }
export interface ChatTokens { access: string; refresh: string; seconds: number }
/** What an app brings to the token door: a code it was just given, or its last refresh token. */
export type Swap = { clientId: string } & ({ code: string; redirect: string; verifier: string } | { refresh: string });
/** Who is at the connector's door, and as whom it may act in each profile it was given. */
export interface Knock { id: string; kind: "key" | "chat"; entries: Entry[]; busy: boolean }
/** Codes last 2 minutes, access an hour, and a chat nobody uses for 90 days ends. The last refresh token still works for a minute, for a reply that got lost. */
export const CODE_LIFE = 2 * MIN, ACCESS_LIFE = 60 * MIN, CHAT_LIFE = 90 * DAY, GRACE = MIN, MOST_CALLS = 240, MOST_WRONG = 60;
interface ChatRow { id: string; personId: string; clientId: string; client: string; via: "claude" | "bot"; spaces: string; job: KeyJobId; mayApprove: number; at: number; usedAt: number | null; endsAt: number }

/** The message services of the browsers there are: Chrome and Android, Apple, Firefox, Edge. A phone's address is typed in by a browser, so nothing else is ever called. */
export interface Phone { id: string; personId: string; endpoint: string }
export const PHONE_HOSTS = /^https:\/\/([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|mozilla\.com|windows\.com)\//;
export class Book {
  constructor(readonly db: Db, readonly now: () => number) {}
  migrate() {
    this.db.run("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID");
    const at = Number(one<{ value: string }>(this.db, "SELECT value FROM meta WHERE key='schema'")?.value ?? 0);
    for (let i = at; i < BOOK_MIGRATIONS.length; i++) this.db.tx(() => { for (const s of BOOK_MIGRATIONS[i]!.split(/;\s*\n/)) if (s.trim()) this.db.run(s); this.db.run("INSERT INTO meta (key,value) VALUES ('schema',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", String(i + 1)); });
  }

  /* ------------------------------------------------ slowing down guesses */
  private blocked(key: string) { const t = one<{ until: number | null }>(this.db, "SELECT until FROM tries WHERE key=?", key); return !!t?.until && t.until > this.now(); }
  private miss(key: string, most: number, wait: number): number {
    const now = this.now(), t = one<{ n: number; first: number }>(this.db, "SELECT n,first FROM tries WHERE key=?", key), fresh = !t || now - t.first > 60 * MIN, n = fresh ? 1 : t.n + 1;
    this.db.run("INSERT INTO tries (key,n,first,until) VALUES (?,?,?,?) ON CONFLICT(key) DO UPDATE SET n=excluded.n, first=excluded.first, until=excluded.until", key, n, fresh ? now : t!.first, n >= most ? now + wait : null); return n;
  }
  private hit(...keys: string[]) { for (const k of keys) this.db.run("DELETE FROM tries WHERE key=?", k); }
  /** Places a person has signed in from, kept half a year, next to the wrong tries. */
  private knows(login: string, from: string) { return this.blocked(`known:${login}:${from}`); }
  private know(login: string, from: string) { const now = this.now(); this.db.run("INSERT INTO tries (key,n,first,until) VALUES (?,0,?,?) ON CONFLICT(key) DO UPDATE SET until=excluded.until", `known:${login}:${from}`, now, now + 180 * DAY); }
  private sweep() { const now = this.now(); this.db.run("DELETE FROM tries WHERE first<? AND coalesce(until,0)<?", now - 60 * MIN, now); }

  /* ------------------------------------------------ signing in */
  private login(s: string) { return s.trim().toLowerCase(); }
  private startSession(personId: string, device: string): string {
    const t = token(), now = this.now(); this.db.run("DELETE FROM sessions WHERE endsAt<?", now);
    this.db.run("INSERT INTO sessions (id,personId,at,seenAt,endsAt,device) VALUES (?,?,?,?,?,?)", hashed(t), personId, now, now, now + 180 * DAY, device.slice(0, 200)); this.db.run("UPDATE people SET seenAt=? WHERE id=?", now, personId); return t;
  }
  signIn(a: { login: string; password: string; from: string; device: string }): string {
    const login = this.login(a.login).slice(0, 40), from = placeOf(a.from), k1 = `in:${login}:${from}`, k2 = `in:${login}`, k3 = `from:${from}`, k4 = "in";
    // k2 and k4 stop guessing from many places at once. A stranger can set those two off, so they never shut a person out of a place they have signed in from before.
    if (this.blocked(k1) || this.blocked(k3) || ((this.blocked(k2) || this.blocked(k4)) && !this.knows(login, from))) throw oops("slow", "Too many wrong tries. Wait 15 minutes, then try again.");
    const p = one<{ id: string; hash: string | null }>(this.db, "SELECT id,hash FROM people WHERE login=? AND goneAt IS NULL", login);
    // The same work is done for a name that does not exist, so nobody can tell from the time it takes.
    const right = passwordRight(a.password.slice(0, 500), p?.hash ?? DUMMY); if (!p?.hash || !right) { this.miss(k1, 8, 15 * MIN); this.miss(k2, 40, 15 * MIN); this.miss(k3, 40, 15 * MIN); if (this.miss(k4, 100, 15 * MIN) === 1) this.sweep(); throw oops("login", "That name and password don't match."); }
    this.hit(k1, k2); this.sweep(); this.know(login, from); return this.startSession(p.id, a.device);
  }
  /** The password asked for once more before a change. Wrong ones are counted, like at the door. */
  checkAgain(personId: string, password: string) {
    const k = `again:${personId}`; if (this.blocked(k)) throw oops("slow", "Too many wrong tries. Wait 15 minutes, then try again.");
    if (!passwordRight(password.slice(0, 500), one<{ hash: string | null }>(this.db, "SELECT hash FROM people WHERE id=?", personId)?.hash ?? DUMMY)) { this.miss(k, 8, 15 * MIN); throw oops("no", "The old password isn't right."); } this.hit(k);
  }
  signOut(t: string) { this.db.run("DELETE FROM sessions WHERE id=?", hashed(t)); }
  private session(t: string): { personId: string; id: string } | null {
    const id = hashed(t), now = this.now(), s = one<{ personId: string; seenAt: number; endsAt: number }>(this.db, "SELECT personId,seenAt,endsAt FROM sessions WHERE id=?", id); if (!s || s.endsAt < now) return null;
    if (now - s.seenAt > 60 * MIN) { this.db.run("UPDATE sessions SET seenAt=?, endsAt=? WHERE id=?", now, now + 180 * DAY, id); this.db.run("UPDATE people SET seenAt=? WHERE id=?", now, s.personId); } return { personId: s.personId, id };
  }
  private person(id: string) { return one<{ id: string; name: string; colour: string; login: string | null; admin: number; hash: string | null }>(this.db, "SELECT * FROM people WHERE id=? AND goneAt IS NULL", id); }
  spacesOf(personId: string): MySpace[] { return this.db.all<Omit<MySpace, "canApprove"> & { canApprove: number }>("SELECT s.id,s.handle,s.name,s.colour,s.tz,m.role,m.canApprove FROM members m JOIN spaces s ON s.id=m.spaceId WHERE m.personId=? AND s.archivedAt IS NULL ORDER BY s.sort", personId).map((s) => ({ ...s, canApprove: !!s.canApprove })); }
  me(t: string): Me | null { const s = this.session(t), p = s && this.person(s.personId); return p ? { person: { id: p.id, name: p.name, colour: p.colour, admin: !!p.admin, login: p.login }, spaces: this.spacesOf(p.id), session: s!.id } : null; }

  /** Phones of the people in a profile, where they are still signed in. */
  phonesOf(spaceId: string): Phone[] { return this.db.all("SELECT f.id,f.personId,f.endpoint FROM phones f JOIN members m ON m.personId=f.personId AND m.spaceId=? JOIN sessions s ON s.id=f.session AND s.personId=f.personId AND s.endsAt>? JOIN people p ON p.id=f.personId AND p.goneAt IS NULL ORDER BY f.at", spaceId, this.now()); }
  /** Adds what was counted since last time, and gives back what the whole hub used today and on the days before. Cloudflare counts a whole account together, so the count is kept here, once. */
  tally(t: Tally): Meter {
    const m: Meter = { day: "", read: 0, wrote: 0, days: [], ...(JSON.parse(one<{ value: string }>(this.db, "SELECT value FROM meta WHERE key='meter'")?.value ?? "{}") as Partial<Meter>) }; turn(m, this.now()); m.read += t.read; m.wrote += t.wrote;
    this.db.run("INSERT INTO meta (key,value) VALUES ('meter',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", JSON.stringify(m)); return m;
  }

  /** Who is this, in this profile? The one gate between a sign-in and a profile's data. */
  enter(t: string, space: string): Entry | null {
    const m = this.me(t); if (!m) return null; const s = m.spaces.find((x) => x.id === space || x.handle === space); if (!s) throw oops("no", "You're not in that profile.");
    return { actor: { personId: m.person.id, name: m.person.name, via: "site", role: s.role, canApprove: s.canApprove && s.role !== "viewer", label: null, only: null }, space: { id: s.id, handle: s.handle, name: s.name, tz: s.tz } };
  }
  /** What a chat or bot acting for a person may do in a profile. Never more than the person. */
  actFor(personId: string, spaceId: string, o: { via: "claude" | "bot" | "browser"; label: string; mayApprove: boolean; only: string[] | null }): Entry | null {
    const p = this.person(personId), s = p && this.spacesOf(personId).find((x) => x.id === spaceId || x.handle === spaceId); if (!p || !s) return null;
    return { actor: { personId: p.id, name: p.name, via: o.via, role: s.role === "owner" ? "member" : s.role, canApprove: o.mayApprove && s.canApprove && s.role !== "viewer", label: o.label, only: o.only }, space: { id: s.id, handle: s.handle, name: s.name, tz: s.tz } };
  }
  enterKey(key: string): Entry | null {
    if (!/^hub_[A-Za-z0-9_-]{20,}$/.test(key)) return null; const k = one<{ id: string; spaceId: string; personId: string; label: string; kind: KeyKind; mayApprove: number; job: KeyJobId; usedAt: number | null }>(this.db, "SELECT * FROM keys WHERE hash=? AND revokedAt IS NULL", hashed(key)); if (!k) return null;
    if (this.now() - (k.usedAt ?? 0) > 5 * MIN) this.db.run("UPDATE keys SET usedAt=? WHERE id=?", this.now(), k.id);
    return this.actFor(k.personId, k.spaceId, { via: k.kind, label: k.label, mayApprove: !!k.mayApprove && keyJob(k.job).yes, only: onlyFor(k.job) });
  }

  /* ------------------------------------------------ chats joined through the connector (worker/connector) */
  client(id: string): Client | null { const c = one<{ id: string; name: string; redirects: string }>(this.db, "SELECT id,name,redirects FROM clients WHERE id=?", id); return c ? { ...c, redirects: JSON.parse(c.redirects) as string[] } : null; }
  /** An app introduces itself. That alone lets it do nothing: a person still has to allow it. */
  addClient(o: { name: string; redirects: string[] }, from: string): Client {
    const k = `join:${placeOf(from)}`, now = this.now(); if (this.blocked(k)) throw oops("slow", "Too many apps from there. Wait an hour, then try again."); this.miss(k, 30, 60 * MIN);
    this.db.run("DELETE FROM clients WHERE usedAt IS NULL AND at<?", now - DAY); const id = `app_${token(18)}`;
    this.db.run("INSERT INTO clients (id,name,redirects,at) VALUES (?,?,?,?)", id, o.name, JSON.stringify(o.redirects), now); return { id, name: o.name, redirects: o.redirects };
  }
  /** The person pressed Allow. Gives back a code that works once, for two minutes. */
  allowChat(t: string, a: Allowed): string {
    const m = this.me(t), now = this.now(); if (!m) throw oops("login", "You're signed out. Sign in again."); const want = [...new Set(a.spaces)], mine = m.spaces.filter((s) => want.includes(s.id));
    if (!want.length) throw oops("bad", "Tick at least one profile."); if (mine.length !== want.length) throw oops("no", "You're not in that profile.");
    const yes = a.mayApprove && keyJob(a.job).yes && mine.some((s) => s.canApprove && s.role !== "viewer"), code = `hubc_${token(32)}`; this.db.run("DELETE FROM codes WHERE endsAt<?", now - 10 * MIN);
    this.db.run("INSERT INTO codes (hash,personId,clientId,client,via,redirect,challenge,spaces,job,mayApprove,endsAt) VALUES (?,?,?,?,?,?,?,?,?,?,?)", hashed(code), m.person.id, a.clientId, a.client, a.via, a.redirect, a.challenge, JSON.stringify(mine.map((s) => s.id)), a.job, yes ? 1 : 0, now + CODE_LIFE); return code;
  }
  private chat(id: string) { const c = one<ChatRow>(this.db, "SELECT * FROM chats WHERE id=?", id); return c && c.endsAt > this.now() ? c : null; }
  private mint(chatId: string): ChatTokens {
    const now = this.now(), access = `hubt_${token(32)}`, refresh = `hubr_${token(32)}`; this.db.run("DELETE FROM tokens WHERE endsAt<? OR swappedAt<?", now, now - 7 * DAY); this.db.run("DELETE FROM chats WHERE endsAt<?", now);
    for (const [t, kind, life] of [[access, "access", ACCESS_LIFE], [refresh, "refresh", CHAT_LIFE]] as const) this.db.run("INSERT INTO tokens (hash,chatId,kind,endsAt) VALUES (?,?,?,?)", hashed(t), chatId, kind, now + life);
    this.db.run("UPDATE chats SET endsAt=? WHERE id=?", now + CHAT_LIFE, chatId); return { access, refresh, seconds: ACCESS_LIFE / 1000 };
  }
  endChat(id: string) { this.db.run("DELETE FROM tokens WHERE chatId=?", id); this.db.run("DELETE FROM chats WHERE id=?", id); }
  endChatsOf(personId: string) { for (const c of this.db.all<{ id: string }>("SELECT id FROM chats WHERE personId=?", personId)) this.endChat(c.id); this.db.run("DELETE FROM codes WHERE personId=?", personId); }
  /** Counted in memory: enough to stop a loop or a guesser, and it costs no writes. */
  private counts = new Map<string, { n: number; at: number }>();
  private count(key: string, per: number, add = 1): number { const now = this.now(); if (this.counts.size > 2000) this.counts.clear(); const was = this.counts.get(key), k = was && now - was.at < per ? was : { n: 0, at: now }; k.n += add; if (add) this.counts.set(key, k); return k.n; }
  /** The token door. null: refused. "slow": too many wrong tries from there. */
  swap(a: Swap, from: string): ChatTokens | "slow" | null {
    // Claude's own servers share their addresses, so one stranger there must never stop everybody's refresh. Only codes are counted.
    if (!("code" in a)) return this.swapRefresh(a); const k = `swap:${placeOf(from)}`; if (this.count(k, 15 * MIN, 0) >= MOST_WRONG) return "slow"; const r = this.swapCode(a); if (!r) this.count(k, 15 * MIN); return r;
  }
  /** A code for tokens. A code is spent by its first try, right or wrong. One that comes back a second time may be stolen, so the chat it made ends too. */
  private swapCode(a: Extract<Swap, { code: string }>): ChatTokens | null {
    const now = this.now(), h = hashed(a.code), c = one<Omit<ChatRow, "id" | "at" | "usedAt"> & { redirect: string; challenge: string; usedAt: number | null; chatId: string | null }>(this.db, "SELECT * FROM codes WHERE hash=?", h); if (!c) return null;
    if (c.usedAt) { if (c.chatId) this.endChat(c.chatId); return null; }
    this.db.run("UPDATE codes SET usedAt=? WHERE hash=?", now, h); if (c.endsAt < now || c.clientId !== a.clientId || c.redirect !== a.redirect || !same(hashed(a.verifier), c.challenge)) return null;
    return this.db.tx(() => {
      const id = newId("c"); this.db.run("INSERT INTO chats (id,personId,clientId,client,via,spaces,job,mayApprove,at,endsAt) VALUES (?,?,?,?,?,?,?,?,?,?)", id, c.personId, c.clientId, c.client, c.via, c.spaces, c.job, c.mayApprove, now, now + CHAT_LIFE);
      this.db.run("UPDATE codes SET chatId=? WHERE hash=?", id, h); this.db.run("UPDATE clients SET usedAt=? WHERE id=?", now, c.clientId); return this.mint(id);
    });
  }
  /** A refresh token for a new pair. An old one that comes back after the grace means two people hold it, so the chat ends for both. */
  private swapRefresh(a: Extract<Swap, { refresh: string }>): ChatTokens | null {
    const now = this.now(), h = hashed(a.refresh), r = one<{ chatId: string; endsAt: number; swappedAt: number | null }>(this.db, "SELECT chatId,endsAt,swappedAt FROM tokens WHERE hash=? AND kind='refresh'", h), c = r && this.chat(r.chatId); if (!r || !c || c.clientId !== a.clientId || r.endsAt < now) return null;
    if (r.swappedAt && now - r.swappedAt > GRACE) { this.endChat(c.id); return null; } if (!this.entriesOf(c).length) return null;
    return this.db.tx(() => { this.db.run("UPDATE tokens SET swappedAt=coalesce(swappedAt,?) WHERE hash=?", now, h); return this.mint(c.id); });
  }
  /** Worked out fresh every time, so leaving a profile or losing a right counts at once. */
  private entriesOf(c: ChatRow): Entry[] { const p = this.person(c.personId); return p ? (JSON.parse(c.spaces) as string[]).map((id) => this.actFor(p.id, id, { via: c.via, label: `${p.name}'s ${c.client}`, mayApprove: !!c.mayApprove && keyJob(c.job).yes, only: onlyFor(c.job) })).filter((e): e is Entry => !!e) : []; }
  /** Who is at the connector's door: a joined chat or a key. Calls are counted, so a chat stuck in a loop can't wear the hub out. */
  knock(bearer: string): Knock | null {
    const now = this.now(); let id: string, kind: Knock["kind"], entries: Entry[];
    if (/^hub_/.test(bearer)) { const e = this.enterKey(bearer); if (!e || e.actor.via === "browser") return null; id = hashed(bearer); kind = "key"; entries = [e]; }
    else {
      const t = /^hubt_[A-Za-z0-9_-]{40,}$/.test(bearer) ? one<{ chatId: string }>(this.db, "SELECT chatId FROM tokens WHERE hash=? AND kind='access' AND endsAt>?", hashed(bearer), now) : null, c = t && this.chat(t.chatId); if (!c) return null;
      id = c.id; kind = "chat"; entries = this.entriesOf(c); if (now - (c.usedAt ?? 0) > 5 * MIN) this.db.run("UPDATE chats SET usedAt=? WHERE id=?", now, c.id);
    }
    return entries.length ? { id, kind, entries, busy: this.count(`call:${id}`, MIN) > MOST_CALLS } : null;
  }
  /** A person's joined chats, for Settings. */
  chatsOf(personId: string) {
    const mine = new Map(this.spacesOf(personId).map((s) => [s.id, s]));
    return this.db.all<ChatRow>("SELECT * FROM chats WHERE personId=? AND endsAt>? ORDER BY coalesce(usedAt,at) DESC", personId, this.now()).flatMap((c) => {
      const ss = (JSON.parse(c.spaces) as string[]).map((id) => mine.get(id)).filter((s): s is MySpace => !!s); if (!ss.length) return [];
      return [{ id: c.id, client: c.client, spaceId: ss[0]!.id, spaceName: ss.map((s) => s.name).join(" and "), spaces: ss.map((s) => ({ id: s.id, name: s.name })), job: c.job, mayApprove: !!c.mayApprove && ss.some((s) => s.canApprove && s.role !== "viewer"), at: c.at, usedAt: c.usedAt }];
    });
  }

  /* ------------------------------------------------ invites */
  freshInvite(o: { personId: string | null; name: string | null; spaceId: string | null; role: Role; canApprove: boolean; by: string; days?: number }): { id: string; token: string } {
    const t = token(24), id = newId("n"), now = this.now(); this.db.run("INSERT INTO invites (id,hash,personId,name,spaceId,role,canApprove,by,at,endsAt) VALUES (?,?,?,?,?,?,?,?,?,?)", id, hashed(t), o.personId, o.name, o.spaceId, o.role, o.canApprove ? 1 : 0, o.by, now, now + (o.days ?? 14) * DAY); return { id, token: t };
  }
  private invite(t: string) { const i = one<{ id: string; personId: string | null; name: string | null; spaceId: string | null; role: Role; canApprove: number; by: string; endsAt: number; usedAt: number | null }>(this.db, "SELECT * FROM invites WHERE hash=?", hashed(t)); if (!i || i.usedAt || i.endsAt < this.now() || (i.spaceId && !one(this.db, "SELECT 1 FROM spaces WHERE id=? AND archivedAt IS NULL", i.spaceId))) throw oops("gone", "This invite link has been used or has run out. Ask for a new one."); return i; }
  lookInvite(t: string, session: string | null) {
    const i = this.invite(t), p = i.personId ? this.person(i.personId) : null, s = i.spaceId ? one<{ name: string; handle: string }>(this.db, "SELECT name,handle FROM spaces WHERE id=?", i.spaceId) : null, by = this.person(i.by), me = session ? this.me(session) : null;
    return { name: p?.name ?? i.name ?? "", login: p?.login ?? null, space: s?.name ?? null, /** Its place in the address, so whoever joins lands there. */ handle: s?.handle ?? null, by: by?.name ?? "Harry", reset: !!p?.hash, signedInAs: me && !i.personId ? me.person.name : null, /** They opened their own invite by mistake: nothing to join. */ alreadyIn: !!me && !i.personId && me.spaces.some((x) => x.id === i.spaceId) };
  }
  acceptInvite(t: string, a: { name?: string; login?: string; password?: string; asMe?: string | null; device: string; from?: string }): string | null {
    return this.db.tx(() => {
      const i = this.invite(t), now = this.now(), me = a.asMe ? this.me(a.asMe) : null; let id = i.personId, out: string | null = null;
      if (!id && me) { const here = me.spaces.find((x) => x.id === i.spaceId); if (here) throw oops("clash", `You're already in ${here.name}. This link is for someone else, and it still works.`); id = me.person.id; }
      else {
        const login = this.login(a.login ?? ""), pw = a.password ?? ""; if (!/^[a-z0-9][a-z0-9._-]{1,30}$/.test(login)) throw oops("bad", "Pick a sign-in name with 2 to 31 letters or numbers, no spaces.");
        if (pw.length < 10) throw oops("bad", "The password needs at least 10 letters. Three random words work well."); if (pw.length > 200) throw oops("bad", "That password is too long."); if (COMMON.test(pw) || pw.toLowerCase().includes(login) && pw.length < login.length + 6) throw oops("bad", "That password is easy to guess. Three random words work well.");
        const taken = one<{ id: string }>(this.db, "SELECT id FROM people WHERE login=?", login); if (taken && taken.id !== id) throw oops("clash", "Someone already uses that sign-in name.");
        if (id) { this.db.run("UPDATE people SET login=?, hash=? WHERE id=?", login, passwordHash(pw), id); this.db.run("DELETE FROM sessions WHERE personId=?", id); this.endChatsOf(id); }
        else { id = newId("u"); const name = (a.name ?? i.name ?? "").trim(); if (!name) throw oops("bad", "What should we call you?"); this.db.run("INSERT INTO people (id,name,colour,login,hash,admin,at) VALUES (?,?,?,?,?,0,?)", id, name.slice(0, 60), this.nextColour(), login, passwordHash(pw), now); }
        out = this.startSession(id, a.device); this.hit(`in:${login}`); if (a.from) this.know(login, placeOf(a.from));
      }
      if (i.spaceId) this.db.run("INSERT INTO members (spaceId,personId,role,canApprove,at) VALUES (?,?,?,?,?) ON CONFLICT(spaceId,personId) DO UPDATE SET role=excluded.role, canApprove=excluded.canApprove", i.spaceId, id, i.role, i.canApprove, now);
      this.db.run("UPDATE invites SET usedAt=? WHERE id=?", now, i.id); return out;
    });
  }
  private nextColour() { return PERSON_COLOURS[Number(one<{ n: number }>(this.db, "SELECT count(*) n FROM people")!.n) % PERSON_COLOURS.length]!; }

  /* ------------------------------------------------ first set-up, run once from the deploy script */
  addPerson(name: string, admin = false): string { const was = one<{ id: string }>(this.db, "SELECT id FROM people WHERE lower(name)=lower(?) AND goneAt IS NULL", name); if (was) return was.id; const id = newId("u"); this.db.run("INSERT INTO people (id,name,colour,admin,at) VALUES (?,?,?,?,?)", id, name, this.nextColour(), admin ? 1 : 0, this.now()); return id; }
  addSpace(o: { name: string; handle?: string; colour?: string; by: string }): string {
    let handle = (o.handle ?? o.name).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30) || "profile"; const taken = (h: string) => RESERVED.has(h) || !!one(this.db, "SELECT 1 FROM spaces WHERE handle=?", h); const base = handle; for (let n = 2; taken(handle); n++) handle = `${base}-${n}`;
    const id = newId("sp"), count = Number(one<{ n: number }>(this.db, "SELECT count(*) n FROM spaces")!.n), now = this.now(); this.db.run("INSERT INTO spaces (id,handle,name,colour,tz,sort,by,at) VALUES (?,?,?,?,?,?,?,?)", id, handle, o.name, o.colour ?? COLOURS[count % COLOURS.length]!, "Europe/London", count + 1, o.by, now); this.setMember(id, o.by, "owner", true); return id;
  }
  /** A new profile also reaches every connected app of its maker's that was let into all their other profiles. One where only some were ticked stays as it is. */
  reachChats(id: string, personId: string) {
    const rest = this.spacesOf(personId).map((s) => s.id).filter((x) => x !== id); if (!rest.length) return;
    for (const c of this.db.all<{ id: string; spaces: string }>("SELECT id,spaces FROM chats WHERE personId=? AND endsAt>?", personId, this.now())) { const in_ = JSON.parse(c.spaces) as string[]; if (rest.every((x) => in_.includes(x))) this.db.run("UPDATE chats SET spaces=? WHERE id=?", JSON.stringify([...in_, id]), c.id); }
  }
  setMember(spaceId: string, personId: string, role: Role, canApprove: boolean) { this.db.run("INSERT INTO members (spaceId,personId,role,canApprove,at) VALUES (?,?,?,?,?) ON CONFLICT(spaceId,personId) DO UPDATE SET role=excluded.role, canApprove=excluded.canApprove", spaceId, personId, role, canApprove && role !== "viewer" ? 1 : 0, this.now()); }
  /** Links someone made end when they no longer run the profile: an old one would be their way back in. */
  endLinksOf(personId: string, spaceId: string) { this.db.run("DELETE FROM invites WHERE by=? AND usedAt IS NULL AND (spaceId=? OR personId IN (SELECT personId FROM members WHERE spaceId=?))", personId, spaceId, spaceId); }
  inviteFor(personId: string, by: string, days = 30): string { this.db.run("UPDATE invites SET usedAt=? WHERE personId=? AND usedAt IS NULL", this.now(), personId); return this.freshInvite({ personId, name: null, spaceId: null, role: "member", canApprove: false, by, days }).token; }
  /** What a profile's own database needs to know about its people. */
  sheet(spaceId: string) {
    const s = one<{ id: string; handle: string; name: string; colour: string; tz: string }>(this.db, "SELECT id,handle,name,colour,tz FROM spaces WHERE id=?", spaceId); if (!s) return null;
    return { space: { ...s }, people: this.db.all<{ id: string; name: string; colour: string; role: Role; canApprove: number }>("SELECT p.id,p.name,p.colour,m.role,m.canApprove FROM members m JOIN people p ON p.id=m.personId WHERE m.spaceId=? AND p.goneAt IS NULL ORDER BY p.name", spaceId).map((p) => ({ ...p, canApprove: !!p.canApprove })) };
  }
  allSpaces(): string[] { return this.db.all<{ id: string }>("SELECT id FROM spaces WHERE archivedAt IS NULL ORDER BY sort").map((s) => s.id); }
}
const DUMMY = "s1.AAAAAAAAAAAAAAAAAAAAAA.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
const COMMON = /^(password|qwerty|letmein|welcome|football|knowitball|iloveyou|abc123|admin|123)/i;
const RESERVED = new Set(["api", "app", "in", "m", "u", "mcp", "token", "authorize", "register", "connect", "hook", "save", "login", "signin", "settings", "new", "assets", "help", "me", "profile", "profiles", "sw", "manifest"]);

/* ------------------------------------------------ what a signed-in person can ask the address book */
type BookDef<S extends z.ZodType, R> = { args: S; run: (b: Book, me: Me, a: z.output<S>) => R; /** The profiles whose open screens should hear about it. */ changes?: (r: R, a: z.output<S>) => string[]; /** Done before the change and kept even when the answer is no: counting wrong tries. */ first?: (b: Book, me: Me, a: z.output<S>) => void };
const ask = <S extends z.ZodType, R>(args: S, run: (b: Book, me: Me, a: z.output<S>) => R, changes?: (r: R, a: z.output<S>) => string[], first?: (b: Book, me: Me, a: z.output<S>) => void): BookDef<S, R> => ({ args, run, changes, first });
const inSpace = (me: Me, id: string) => { const s = me.spaces.find((x) => x.id === id); if (!s) throw oops("no", "You're not in that profile."); return s; };
const runs = (me: Me, id: string) => { const s = inSpace(me, id); if (s.role !== "owner") throw oops("no", "Only someone who runs this profile can do that."); return s; };
const zRole = z.enum(["owner", "member", "viewer"]), zColour = z.string().regex(/^#[0-9a-f]{6}$/i), none = z.object({}).strict();
/** Why this person can't be given a new sign-in link by me, or null when they can. A new link is the same as being them, so it takes someone who already runs everything they are in. */
const noLink = (b: Book, me: Me, personId: string): string | null => { if (me.person.admin) return null; if (one<{ admin: number }>(b.db, "SELECT admin FROM people WHERE id=?", personId)?.admin) return "Only the person who runs the hub can do that."; return b.spacesOf(personId).some((s) => !me.spaces.some((m) => m.id === s.id && m.role === "owner")) ? "That person is in a profile you don't run. Ask the person who runs the hub." : null; };
const owners = (b: Book, spaceId: string) => b.db.all<{ personId: string }>("SELECT personId FROM members WHERE spaceId=? AND role='owner'", spaceId).map((x) => x.personId);

export const BOOK = {
  "me.update": ask(z.object({ name: zText(60).optional(), colour: zColour.optional() }).strict(), (b, me, a) => { if (a.name) b.db.run("UPDATE people SET name=? WHERE id=?", a.name, me.person.id); if (a.colour) b.db.run("UPDATE people SET colour=? WHERE id=?", a.colour, me.person.id); return me.spaces.map((s) => s.id); }, (r) => r),
  "me.password": ask(z.object({ old: z.string().max(500), next: z.string().max(200) }).strict(), (b, me, a) => { const h = one<{ hash: string }>(b.db, "SELECT hash FROM people WHERE id=?", me.person.id)!.hash; if (!passwordRight(a.old, h)) throw oops("no", "The old password isn't right."); if (a.next.length < 10) throw oops("bad", "The password needs at least 10 letters. Three random words work well."); if (COMMON.test(a.next)) throw oops("bad", "That password is easy to guess. Three random words work well."); b.db.run("UPDATE people SET hash=? WHERE id=?", passwordHash(a.next), me.person.id); b.db.run("DELETE FROM sessions WHERE personId=? AND id<>?", me.person.id, me.session); b.endChatsOf(me.person.id); return { ok: true }; }, undefined, (b, me, a) => b.checkAgain(me.person.id, a.old)),
  "me.devices": ask(none, (b, me) => b.db.all<{ id: string; at: number; seenAt: number; device: string | null }>("SELECT id,at,seenAt,device FROM sessions WHERE personId=? ORDER BY seenAt DESC LIMIT 50", me.person.id).map((s) => ({ ...s, here: s.id === me.session }))),
  "me.signOutDevice": ask(z.object({ id: z.string().max(100) }).strict(), (b, me, a) => { b.db.run("DELETE FROM sessions WHERE id=? AND personId=?", a.id, me.person.id); return { ok: true }; }),
  /** Everywhere except here. */
  "me.signOutOthers": ask(none, (b, me) => { b.db.run("DELETE FROM sessions WHERE personId=? AND id<>?", me.person.id, me.session); return { ok: true }; }),
  /** What a page needs to know about the whole hub to say the right thing: is the app key there, and who can put it there. Names only. */
  "hub.about": ask(none, (b) => ({ apps: b.db.all<{ name: string }>("SELECT name FROM apps WHERE name IN ('google','meta','service') ORDER BY name").map((x) => x.name), admins: b.db.all<{ name: string }>("SELECT name FROM people WHERE admin=1 AND goneAt IS NULL ORDER BY name COLLATE NOCASE").map((x) => x.name) })),

  "space.create": ask(z.object({ name: zText(40), colour: zColour.optional() }).strict(), (b, me, a) => { if (!me.person.admin) throw oops("no", "Only the person who runs the hub can add a profile."); const id = b.addSpace({ name: a.name, colour: a.colour, by: me.person.id }); b.reachChats(id, me.person.id); return b.sheet(id)!.space; }, (r) => [r.id]),
  "space.update": ask(z.object({ id: zId, name: zText(40).optional(), colour: zColour.optional(), tz: z.string().max(60).refine((t) => { try { new Intl.DateTimeFormat("en", { timeZone: t }); return true; } catch { return false; } }, "That time zone isn't known.").optional() }).strict(), (b, me, a) => { runs(me, a.id); for (const k of ["name", "colour", "tz"] as const) if (a[k]) b.db.run(`UPDATE spaces SET ${k}=? WHERE id=?`, a[k]!, a.id); return b.sheet(a.id)!.space; }, (r) => [r.id]),
  "space.archive": ask(z.object({ id: zId, name: z.string() }).strict(), (b, me, a) => { const s = runs(me, a.id); if (!me.person.admin) throw oops("no", "Only the person who runs the hub can close a profile."); if (me.spaces.length < 2) throw oops("clash", "This is the only profile you have. Make another one first."); if (a.name.trim().toLowerCase() !== s.name.toLowerCase()) throw oops("bad", `Type "${s.name}" to be sure.`); b.db.run("UPDATE spaces SET archivedAt=? WHERE id=?", b.now(), a.id); return { ok: true }; }),
  /** Profiles that were put away, for the person who runs the hub. Nothing in them was thrown out. */
  "space.closed": ask(none, (b, me) => (me.person.admin ? b.db.all<{ id: string; name: string; colour: string; archivedAt: number }>("SELECT id,name,colour,archivedAt FROM spaces WHERE archivedAt IS NOT NULL ORDER BY name COLLATE NOCASE") : [])),
  "space.open": ask(z.object({ id: zId }).strict(), (b, me, a) => { if (!me.person.admin) throw oops("no", "Only the person who runs the hub can bring a profile back."); if (!one(b.db, "SELECT 1 FROM spaces WHERE id=? AND archivedAt IS NOT NULL", a.id)) throw oops("gone", "That profile isn't put away."); b.db.run("UPDATE spaces SET archivedAt=NULL WHERE id=?", a.id); return b.sheet(a.id)!.space; }, (r) => [r.id]),

  /** Everyone sees who is here. Only someone who runs the profile sees sign-in names, open invites and who may be given a new link. */
  "people.list": ask(z.object({ space: zId }).strict(), (b, me, a) => {
    const own = inSpace(me, a.space).role === "owner";
    return {
      people: b.db.all<{ id: string; name: string; colour: string; role: Role; canApprove: number; seenAt: number | null; joined: number; login: string | null }>("SELECT p.id,p.name,p.colour,p.login,m.role,m.canApprove,p.seenAt,(p.hash IS NOT NULL) joined FROM members m JOIN people p ON p.id=m.personId WHERE m.spaceId=? AND p.goneAt IS NULL ORDER BY p.name COLLATE NOCASE", a.space).map((p) => ({ ...p, login: own || p.id === me.person.id ? p.login : null, canApprove: !!p.canApprove, joined: !!p.joined, mayLink: own && p.id !== me.person.id && !noLink(b, me, p.id) })),
      invites: own ? b.db.all<{ id: string; name: string | null; role: Role; canApprove: number; at: number; endsAt: number }>("SELECT id,name,role,canApprove,at,endsAt FROM invites WHERE spaceId=? AND usedAt IS NULL AND endsAt>? ORDER BY at DESC", a.space, b.now()).map((i) => ({ ...i, canApprove: !!i.canApprove })) : [],
    };
  }),
  "people.known": ask(none, (b, me) => b.db.all<{ id: string; name: string; colour: string }>("SELECT DISTINCT p.id,p.name,p.colour FROM people p JOIN members m ON m.personId=p.id WHERE p.goneAt IS NULL AND m.spaceId IN (SELECT spaceId FROM members WHERE personId=?) ORDER BY p.name COLLATE NOCASE", me.person.id)),
  /** Gives back a private link once. Whoever opens it first gets in, so send it to that person only. */
  "people.invite": ask(z.object({ space: zId, name: zText(60), role: zRole.default("member"), canApprove: z.boolean().default(false) }).strict(), (b, me, a) => { runs(me, a.space); const known = one<{ id: string }>(b.db, "SELECT p.id FROM people p JOIN members m ON m.personId=p.id WHERE lower(p.name)=lower(?) AND m.spaceId=?", a.name, a.space); if (known) throw oops("clash", `${a.name} is already here.`); const t = b.freshInvite({ personId: null, name: a.name, spaceId: a.space, role: a.role, canApprove: a.canApprove && a.role !== "viewer", by: me.person.id }); return { token: t.token }; }, (_r, a) => [a.space]),
  "people.uninvite": ask(z.object({ space: zId, id: zId }).strict(), (b, me, a) => { runs(me, a.space); b.db.run("DELETE FROM invites WHERE id=? AND spaceId=?", a.id, a.space); return { ok: true }; }, (_r, a) => [a.space]),
  /** Someone lost their password: a new private link for them. */
  "people.newLink": ask(z.object({ space: zId, personId: zId }).strict(), (b, me, a) => { runs(me, a.space); if (!one(b.db, "SELECT 1 FROM members WHERE spaceId=? AND personId=?", a.space, a.personId)) throw oops("gone", "That person isn't here."); const why = noLink(b, me, a.personId); if (why) throw oops("no", why); return { token: b.inviteFor(a.personId, me.person.id, 7) }; }),
  "people.add": ask(z.object({ space: zId, personId: zId, role: zRole.default("member"), canApprove: z.boolean().default(false) }).strict(), (b, me, a) => { runs(me, a.space); if (!b.db.all("SELECT 1 FROM members WHERE personId=? AND spaceId IN (SELECT spaceId FROM members WHERE personId=?)", a.personId, me.person.id).length) throw oops("gone", "That person isn't in the hub."); if (one(b.db, "SELECT 1 FROM members WHERE spaceId=? AND personId=?", a.space, a.personId)) throw oops("clash", "That person is already here."); b.setMember(a.space, a.personId, a.role, a.canApprove); return { ok: true }; }, (_r, a) => [a.space]),
  /** Only what is named changes, so an old page can't give back a right that somebody else just took away. */
  "people.set": ask(z.object({ space: zId, personId: zId, role: zRole.optional(), canApprove: z.boolean().optional() }).strict(), (b, me, a) => {
    runs(me, a.space); const was = one<{ role: Role; canApprove: number }>(b.db, "SELECT role,canApprove FROM members WHERE spaceId=? AND personId=?", a.space, a.personId); if (!was) throw oops("gone", "That person isn't here any more.");
    const role = a.role ?? was.role, os = owners(b, a.space); if (os.length === 1 && os[0] === a.personId && role !== "owner") throw oops("no", "Someone has to run the profile. Make another person run it first.");
    if (role !== "owner") b.endLinksOf(a.personId, a.space); b.setMember(a.space, a.personId, role, a.canApprove ?? !!was.canApprove); return { ok: true };
  }, (_r, a) => [a.space]),
  "people.remove": ask(z.object({ space: zId, personId: zId }).strict(), (b, me, a) => { if (a.personId !== me.person.id) runs(me, a.space); const os = owners(b, a.space); if (os.length === 1 && os[0] === a.personId) throw oops("no", "Someone has to run the profile. Make another person run it first."); b.endLinksOf(a.personId, a.space); b.db.run("DELETE FROM members WHERE spaceId=? AND personId=?", a.space, a.personId); b.db.run("UPDATE keys SET revokedAt=? WHERE spaceId=? AND personId=? AND revokedAt IS NULL", b.now(), a.space, a.personId); return { ok: true }; }, (_r, a) => [a.space]),

  "keys.list": ask(z.object({ space: zId }).strict(), (b, me, a) => { const s = inSpace(me, a.space); return b.db.all<{ id: string; label: string; kind: KeyKind; personId: string; person: string; mayApprove: number; job: KeyJobId; tail: string; at: number; usedAt: number | null }>(`SELECT k.id,k.label,k.kind,k.personId,p.name person,k.mayApprove,k.job,k.tail,k.at,k.usedAt FROM keys k JOIN people p ON p.id=k.personId WHERE k.spaceId=? AND k.revokedAt IS NULL ${s.role === "owner" ? "" : "AND k.personId=?"} ORDER BY k.at DESC`, a.space, ...(s.role === "owner" ? [] : [me.person.id])).map((k) => ({ ...k, mayApprove: !!k.mayApprove })); }),
  /** The key is shown once and never again. It only works in this one profile, and only for its job (shared/jobs.ts). */
  "keys.create": ask(z.object({ space: zId, label: zText(60), kind: z.enum(["claude", "bot", "browser"]), job: z.enum(KEY_JOB_IDS).default("helper"), mayApprove: z.boolean().default(false) }).strict(), (b, me, a) => { const s = inSpace(me, a.space); if (s.role === "viewer") throw oops("no", "You can look here, but not make keys."); if (a.mayApprove && !s.canApprove) throw oops("no", "You can't approve posts here, so a key of yours can't either."); if (a.kind === "browser") { a.mayApprove = false; a.job = "button"; } else if (a.job === "button") a.job = "scout"; if (a.mayApprove && !keyJob(a.job).yes) throw oops("no", `A key that ${keyJob(a.job).name.toLowerCase()} has no posts to say yes to.`); const key = `hub_${token(27)}`, id = newId("y"); b.db.run("INSERT INTO keys (id,hash,spaceId,personId,label,kind,mayApprove,job,tail,at) VALUES (?,?,?,?,?,?,?,?,?,?)", id, hashed(key), a.space, me.person.id, a.label, a.kind, a.mayApprove ? 1 : 0, a.job, key.slice(-4), b.now()); return { id, key }; }),
  "keys.revoke": ask(z.object({ id: zId }).strict(), (b, me, a) => { const k = one<{ spaceId: string; personId: string }>(b.db, "SELECT spaceId,personId FROM keys WHERE id=?", a.id); if (!k) throw oops("gone", "That key is gone."); if (k.personId !== me.person.id) runs(me, k.spaceId); b.db.run("UPDATE keys SET revokedAt=? WHERE id=?", b.now(), a.id); return { ok: true }; }),

  /** Claude chats joined to the hub through the connector's own sign-in (worker/connector). A person sees and ends only their own. */
  "chats.list": ask(none, (b, me) => b.chatsOf(me.person.id)),
  "chats.end": ask(z.object({ id: zId }).strict(), (b, me, a) => { if (!b.chatsOf(me.person.id).some((c) => c.id === a.id)) throw oops("gone", "That chat has already ended."); b.endChat(a.id); return { ok: true }; }),

  /* A phone gets messages for as long as somebody is signed in on it: signing out there, or from another device, silences it. It keeps its place, so signing in again on it is enough. */
  "phones.list": ask(none, (b, me) => b.db.all<{ id: string; name: string | null; at: number; okAt: number | null; session: string }>("SELECT id,name,at,okAt,session FROM phones f WHERE personId=? AND EXISTS (SELECT 1 FROM sessions s WHERE s.id=f.session AND s.personId=f.personId AND s.endsAt>?) ORDER BY at DESC", me.person.id, b.now()).map(({ session, ...f }) => ({ ...f, /** the one this is asked from */ here: session === me.session }))),
  /**
   * `was`: the address this phone had. The browser asks this by itself, after a new sign-in or when its address changed. It only goes on when nobody took
   * the phone out meanwhile (`out` says somebody did). `dead`: messages can't reach that address any more, so the browser has to make a new one.
   */
  "phones.add": ask(z.object({ endpoint: z.string().url().max(1000).refine((u) => PHONE_HOSTS.test(u), "That phone's message service isn't one we know."), was: z.string().max(1000).optional(), name: z.string().max(120).optional() }).strict(), (b, me, a) => {
    const name = a.name ?? one<{ device: string | null }>(b.db, "SELECT device FROM sessions WHERE id=?", me.session)?.device ?? null, had = a.was === undefined ? null : one<{ id: string; session: string }>(b.db, "SELECT id,session FROM phones WHERE endpoint=? AND personId=?", a.was, me.person.id); if (a.was !== undefined && !had) return { is: "out" as const };
    if (had) { if (had.session === "" && a.was === a.endpoint) return { is: "dead" as const }; b.db.run("DELETE FROM phones WHERE endpoint=? AND id<>?", a.endpoint, had.id); b.db.run("UPDATE phones SET endpoint=?, session=?, name=? WHERE id=?", a.endpoint, me.session, name, had.id); return { is: "on" as const }; }
    b.db.run("INSERT INTO phones (id,personId,session,endpoint,name,at) VALUES (?,?,?,?,?,?) ON CONFLICT(endpoint) DO UPDATE SET personId=excluded.personId, session=excluded.session, name=excluded.name, at=excluded.at, okAt=NULL", newId("o"), me.person.id, me.session, a.endpoint, name, b.now());
    // The oldest make room: every message is one call for each phone, and nobody has more than ten in use.
    b.db.run("DELETE FROM phones WHERE personId=? AND id NOT IN (SELECT id FROM phones WHERE personId=? ORDER BY session='', max(at,ifnull(okAt,0)) DESC, rowid DESC LIMIT 10)", me.person.id, me.person.id); return { is: "on" as const };
  }),
  "phones.remove": ask(z.object({ id: zId.optional(), endpoint: z.string().max(1000).optional() }).strict(), (b, me, a) => { b.db.run("DELETE FROM phones WHERE personId=? AND (id=? OR endpoint=?)", me.person.id, a.id ?? "", a.endpoint ?? ""); return { ok: true }; }),
};
export type BookRules = typeof BOOK;
export type BookName = keyof BookRules;
export type BookArgs<N extends BookName> = z.input<BookRules[N]["args"]>;
export type BookResult<N extends BookName> = ReturnType<BookRules[N]["run"]>;
