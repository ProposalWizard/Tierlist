/**
 * Long made-up lives of a profile. People and chats do everything they can think of, the platform misbehaves in every way it can, and
 * the whole site is switched off in the middle of things. After every step the promises are checked:
 * (a) a video is never twice on one account, unless a person was asked;  (b) nothing goes out without a yes from a person for exactly that;
 * (c) nothing hangs: every post ends where a person sees it, with a plain sentence;  (d) never early, never more than three hours late;
 * (e) every failure makes one message, not none and not twenty;  (f) every ready-made card says what one made on the spot says (worker/core/cards.ts);
 * (g) a screen left open hears of everything it shows that is different now.
 */
import { describe, expect, test } from "vitest";
import { dice, FINE, HUB, MIN, SEC, seen, Site, SWEEP, world, type Dice, type Fate, type World } from "./posting/site";
import type * as T from "../shared/types";
import type { Actor, Area } from "../worker/core/kit";
import { allCards, facts, show } from "../worker/core/cards";
import { claude, harry, helper, mikey, trusted } from "./world";
import { Judge, type Ask, type Seen } from "./posting/judge";

/** Every day twelve other ones. SWEEP=full lives all 84. LIVES=1000 FROM=9000 lives a thousand new ones (ten minutes). LIVES=1 FROM=1193 lives only that one, and prints its whole story. */
const MANY = Number(process.env.LIVES ?? 0), LIVES = MANY ? Array.from({ length: MANY }, (_, i) => Number(process.env.FROM ?? 1) + i) : SWEEP.seeds(12), ONLY = MANY === 1 ? LIVES[0]! : null, STEPS = 150;
const HOUR = 60 * MIN, DAY = 24 * HOUR;
/** Ordinary days, both changes of the clocks, New Year and 29 February. */
const STARTS = ["2026-12-28T10:00:00Z", "2026-12-31T20:00:00Z", "2027-03-26T18:00:00Z", "2027-10-29T18:00:00Z", "2028-02-27T09:00:00Z"].map((s) => Date.parse(s));
/** Messages about something that has to come off a platform. They are news of their own, not a failed post. */
const TAKING_BACK = "this should not (go|have gone) out|went public on|gone public on|had already gone out|answered\\. (The time is off|It is gone)";

interface PostRow { id: string; videoId: string; versionId: string; state: string; at: number | null; approvedBy: string | null; approvedAt: number | null }
interface TargetRow { id: string; postId: string; accountId: string; state: string; error: string | null; /** Something of it is on the platform. */ step: number; videoId: string; postState: string; how: string; changedAt: number }

/** What the pages show, without what only the clock changes, and the areas that say so. */
const SHOWN: [what: string, areas: Area[], sql: string][] = [
  ["a post", ["posts"], "SELECT id,state,at,versionId,note,approvedBy,approvedAt,repeatOk FROM posts ORDER BY id"], ["a post on one account", ["posts"], "SELECT id,postId,state,error,words,options,doneAt FROM targets ORDER BY id"], ["an account", ["accounts"], "SELECT id,name,how,state,stateNote,syncNote,archivedAt FROM accounts ORDER BY id"],
  ["what is out", ["results"], "SELECT id,videoId,link,title,at,goneAt FROM published ORDER BY id"], ["the views of what is out", ["results", "numbers"], "SELECT id,views,likes FROM published ORDER BY id"], ["a video", ["videos"], "SELECT id,title,stage,archivedAt,approvedVersionId,latestVersionId,coverId FROM videos ORDER BY id"], ["what happened", ["events"], "SELECT max(id) FROM events"],
];

class Life {
  readonly w: World; readonly d: Dice; readonly sites: Site[] = []; calm = false; readonly rough: number; steps = 0; stops = 0; olds = 0; told = new Set<string>(); /** When each hub was last brought back from a copy. Messages from before that are gone from its own list. */ private readonly backs = new Map<string, number>(); private open = new Map<string, T.PostView>(); private screens = new Map<string, string[]>();
  constructor(readonly seed: number) {
    const d = (this.d = dice(seed)); this.rough = d.one([0.05, 0.2, 0.5]);
    this.w = world(d.one(STARTS) + d.n(DAY / 2), { seed, fate: (a) => this.fate(a), slow: () => d.one([2 * SEC, 8 * SEC, 40 * SEC, 6 * MIN]) });
  }
  note(s: string) { this.w.log.push(`${new Date(this.w.time.now).toISOString().slice(5, 19)} ${s}`); }
  /** What the network and the platform do to one request. */
  private fate(a: Ask): Fate {
    const d = this.d; if (this.calm) return FINE; if (!d.may(this.rough)) return { done: d.n(900), answer: d.n(2500) }; const asks = a.do === "make" || a.do === "send" || a.do === "publish";
    return d.one<Fate>([
      { done: d.n(40 * SEC), answer: d.n(55 * SEC) }, { done: 500, answer: 900, says: 500 }, { done: null, answer: 900, says: 500 }, { done: 800, answer: null }, { done: 800, answer: null }, { done: null, answer: null },
      { done: 90 * SEC + d.n(8 * MIN), answer: null }, { done: null, answer: 700, ...(asks ? { says: "no" } : { says: 500 }) }, { done: null, answer: 700, says: 401 }, { done: 400, answer: d.n(50) * MIN, deaf: true }, { done: d.may(0.5) ? 500 : null, answer: null, deaf: true },
    ]);
  }

  /* ------------------------------------------------ what people do */
  private posts = (s: Site, more = "") => s.rows<PostRow>(`SELECT id,videoId,versionId,state,at,approvedBy,approvedAt FROM posts WHERE 1=1 ${more} ORDER BY rowid`);
  private targets = (s: Site, more = "") => s.rows<TargetRow>(`SELECT t.id,t.postId,t.accountId,t.state,t.error,t.step IS NOT NULL step,t.changedAt,p.videoId,p.state postState,a.how FROM targets t JOIN posts p ON p.id=t.postId JOIN accounts a ON a.id=t.accountId WHERE 1=1 ${more} ORDER BY t.rowid`);
  private when(): { at?: number | null; now?: true } {
    const d = this.d, now = this.w.time.now, x = d.r(); if (x < 0.06) return {}; if (x < 0.1) return { now: true }; if (x < 0.13) return { at: now - 2 * HOUR }; if (x < 0.15) return { at: null };
    const at = now + (x < 0.6 ? d.n(30 * MIN) : x < 0.85 ? d.n(4 * HOUR) : d.n(40 * HOUR)); return { at: d.may(0.7) ? Math.ceil(at / MIN) * MIN : at };
  }
  private sayYes = (s: Site, who: Actor) => who.via === "site" && s.who(who).canApprove;
  /** Does one thing as one person or chat, and writes down for the judge what it means. */
  private async does(s: Site, who: Actor, name: string, args: Record<string, unknown>, sight?: T.PostView, looked: string[] = []) {
    const now = this.w.time.now, j = this.w.judge, may = s.who(who).canApprove, was = new Map(this.posts(s).map((p) => [p.id, p])), from = name === "post.retry" ? s.rows<{ postId: string }>("SELECT postId FROM targets WHERE id=?", args.targetId as string)[0]?.postId : undefined, r = await s.ask(who, name as "post.prepare", args as never);
    this.note(`${s.id} ${who.label ?? who.name} ${name} ${JSON.stringify(args)} => ${r.ok ? `ok ${(r.value as T.PostView | null)?.state ?? ""}` : r.message}`); if (!r.ok) return r;
    const v = r.value as T.PostView, mine = this.sayYes(s, who), isPost = !!v && Array.isArray((v as T.PostView).targets);
    if (name === "post.approve" && isPost) {
      // The yes is for what was on the screen, with the time that was picked in the same breath.
      const see = seen(sight!), to = seen(v).to; j.moved(sight!.id, v.id); j.says({ ...see, post: v.id, at: args.now ? now : ((args.at as number | undefined) ?? sight!.at ?? now), again: !!args.repeatOk || (sight!.state === "draft" && sight!.repeatOk), to: Object.fromEntries(Object.entries(see.to).filter(([k]) => to[k])), looked });
    } else if (isPost && ((name === "post.send") || (mine && (j.said(v.id) || name === "post.retry") && ["post.words", "post.move", "post.version", "post.accounts", "post.retry"].includes(name)))) { if (from) j.moved(from, v.id); j.says({ ...seen(v), again: name === "post.send" && !!args.repeatOk, looked }); }
    else if (isPost && name === "post.handSkip") j.still(v.id, { to: seen(v).to });
    for (const p of this.posts(s)) {
      if (p.state === "draft" || p.state === "cancelled") j.takesBack(p.id); const b = was.get(p.id);
      if (p.approvedAt !== (b?.approvedAt ?? null) && p.approvedAt === now && !may) j.wrong.push(`the hub wrote down a yes for ${p.id} after ${who.label ?? who.name} did ${name}`);
    }
    return r;
  }
  /** A careful person reads what the screen says. When it says to look on the platform first, they do. Gives the accounts they looked at, or null when they found it there and marked it. */
  private async reads(s: Site, who: Actor, p: T.PostView): Promise<string[] | null> {
    const looked: string[] = []; let found = false;
    for (const t of p.targets) {
      if (t.state === "done" || t.state === "cancelled") continue;
      const says = [t.error, ...t.problems.map((x) => x.text), ...p.problems.filter((x) => x.accountId === t.accountId).map((x) => x.text)].join(" "); if (!/\blook on\b/i.test(says) && !this.told.has(s.id)) continue;
      if (this.w.time.now - t.changedAt < 15 * MIN && t.state === "failed") return null; looked.push(t.accountId); const there = this.w.judge.sees(p.video.id, t.accountId); if (!there || p.repeatOk) continue;
      found = true; const link = `https://pretend.test/${there.box}`; if (t.state === "failed" || t.state === "hand") await this.does(s, who, "post.handDone", { targetId: t.id, link }); else { await this.does(s, who, "post.log", { accountId: t.accountId, videoId: p.video.id, link, at: there.at }); await this.does(s, who, "post.handSkip", { targetId: t.id }); }
    }
    return found ? null : looked;
  }
  private async view(s: Site, who: Actor, id: string) { const r = await s.ask(who, "post.get", { id }); if (!r.ok) throw new Error(r.message); this.open.set(id, r.value); return r.value; }
  private async approve(s: Site, who: Actor, id: string, args: Record<string, unknown>) {
    // Now and then on a screen that has been open for a while. The judge writes down what was on that screen, so the hub has to say no when anything changed since.
    const old = this.open.get(id), p = await this.view(s, who, id), sight = old && this.d.may(0.3) ? old : p, looked = await this.reads(s, who, p); if (sight === old) this.olds++;
    if (looked) await this.does(s, who, "post.approve", { id, seen: sight.print, ...args, ...(who.via === "site" ? {} : { said: "yes, post it" }) }, sight, looked);
  }

  private async act(s: Site) {
    const d = this.d, x = d.n(100), who = d.one([harry, harry, mikey, mikey, helper, claude, trusted]), boss = d.one([harry, mikey]), acc = s.rows<{ id: string; platform: T.Account["platform"]; name: string; how: string; state: string; archivedAt: number | null }>("SELECT id,platform,name,how,state,archivedAt FROM accounts ORDER BY rowid");
    const vids = s.rows<{ id: string; latestVersionId: string | null; archivedAt: number | null }>("SELECT id,latestVersionId,archivedAt FROM videos ORDER BY rowid"), vid = d.one(vids.filter((v) => !v.archivedAt)), post = d.one(this.posts(s, "AND state NOT IN ('done','cancelled')")), target = d.one(this.targets(s, "AND p.state NOT IN ('done','cancelled')"));
    const pick = () => { const live = acc.filter((a) => !a.archivedAt); const some = d.some(live, 0.45); return (some.length ? some : [d.one(live)]).map((a) => ({ accountId: a.id, ...(d.may(0.2) ? { words: { title: `T${d.n(99)}`, caption: `C${d.n(99)}` } } : {}) })); };
    if (!vid || x < 3) { if (vids.length < 7) { const v = await s.must(who, "video.create", { kind: "short", title: `Video ${vids.length + 1}`, words: { caption: `About ${vids.length + 1}` } }); await s.upload(who, v.id); this.note(`${s.id} new video ${v.id}`); } }
    else if (x < 14) await this.does(s, who, "post.prepare", { videoId: vid.id, ...this.when(), ...(d.may(0.1) ? {} : { accounts: pick() }), ...(d.may(0.1) ? { repeatOk: true } : {}) });
    else if (x < 24) {
      const args = { videoId: vid.id, accounts: pick(), ...this.when() }, r = await this.does(s, boss, "post.send", args);
      if (!r.ok && /post it again/.test(r.message) && d.may(0.4)) await this.does(s, boss, "post.send", { ...args, repeatOk: true }, undefined, args.accounts.map((a) => a.accountId));
    }
    else if (x < 40 && post) await this.approve(s, d.one([boss, boss, boss, who]), post.id, { ...(d.may(0.4) ? this.when() : {}), ...(d.may(0.15) ? { repeatOk: true } : {}) });
    else if (x < 48 && target) await this.does(s, who, "post.words", { targetId: target.id, ...(d.may(0.7) ? { words: { [d.one(["title", "caption"])]: `New ${d.n(99)}` } } : { options: { ai: d.may(0.5) } }) });
    else if (x < 54 && post) await this.does(s, who, "post.move", { id: post.id, ...this.when() });
    else if (x < 57 && post) { const f = d.may(0.6) ? await s.upload(who, post.videoId) : null, all = s.rows<{ id: string }>("SELECT id FROM versions WHERE videoId=? ORDER BY n", post.videoId); await this.does(s, who, "post.version", { id: post.id, versionId: f?.version?.id ?? d.one(all).id }); }
    else if (x < 61 && post) await this.does(s, who, "post.accounts", { id: post.id, accountIds: pick().map((a) => a.accountId) });
    else if (x < 64) {
      const had = this.posts(s, `AND state IN ('approved','sending') AND videoId='${vid.id}'`); if (d.may(0.3)) await s.must(who, "cover.clear", { videoId: vid.id }); else await s.upload(who, vid.id, "cover"); this.note(`${s.id} ${who.label ?? who.name} changed the cover of ${vid.id}`);
      for (const p of had) { const y = this.w.judge.said(p.id), v = await this.view(s, who, p.id); if (v.state === "draft") this.w.judge.takesBack(p.id); else if (y && this.sayYes(s, who)) this.w.judge.still(p.id, { cover: seen(v).cover }); }
    }
    else if (x < 69 && post) await this.does(s, who, "post.cancel", { id: post.id });
    else if (x < 78) {
      const t = d.one(this.targets(s, "AND t.state='failed'")); if (!t) return; const p = await this.view(s, who, t.postId), looked = await this.reads(s, who, p); if (looked) await this.does(s, who, "post.retry", { targetId: t.id, seen: p.print, ...(d.may(0.3) ? { all: true } : {}), ...(d.may(0.3) ? this.when() : {}) }, undefined, looked);
    }
    else if (x < 82 && target) { if (d.may(0.5)) await this.does(s, who, "post.handDone", { targetId: target.id }); else await this.does(s, who, "post.handSkip", { targetId: target.id }); }
    else if (x < 84) { const v = d.one(vids); await this.does(s, who, v.archivedAt ? "video.restore" : "video.archive", { id: v.id }); }
    else if (x < 90) {
      const a = d.one(acc), y = d.r(); if (a.archivedAt || a.state !== "ok" || y < 0.3) { if (a.how === "own" || a.how === "service") await s.join(boss, a.platform, a.name, a.id); else await this.does(s, harry, "account.archive", { id: a.id, on: false }); this.note(`${s.id} ${a.name} joined again`); }
      else if (y < 0.6) await this.does(s, harry, "account.archive", { id: a.id }); else await this.does(s, who, "account.update", { id: a.id, byHand: a.how !== "hand" });
    }
    else if (x < 92) { s.rights.set("u_mikey", !s.rights.get("u_mikey")); await s.must(HUB, "people.set", s.sheet()); this.note(`${s.id} Mikey ${s.rights.get("u_mikey") ? "can" : "can't"} approve now`); }
    else if (x < 94) await this.does(s, who, "video.update", { id: vid.id, ...(d.may(0.5) ? { title: `Video ${d.n(99)}` } : { words: { caption: `Other ${d.n(99)}` } }) });
    else if (x < 95) { const r = d.one(s.rows<{ id: string }>("SELECT id FROM versions ORDER BY rowid")); if (r) await this.does(s, boss, d.may(0.5) ? "version.unapprove" : "version.remove", { id: r.id }); }
    // The platform calls back, or somebody presses twice: the same work is asked for again while it runs.
    else if (x < 97 && target) { s.engine.within((c) => { if (["waiting", "preparing", "ready", "sending", "checking"].includes(target.state) && ["approved", "sending"].includes(target.postState)) c.job("post.step", target.id); }); void s.space.wake(); this.note(`${s.id} ${target.id} is asked for again`); }
    else if (x < 98) { this.note(`${s.id} the clock goes off early`); s.ring(); }
    // Somebody is impatient, puts the video there with their phone, and only writes it down.
    else if (x < 99) {
      const soon = d.one(this.targets(s, "AND p.state='approved' AND t.state IN ('waiting','preparing','ready') AND a.how IN ('own','service')")), a = d.one(acc.filter((q) => !q.archivedAt && q.how !== "practice")), [video, account] = soon && d.may(0.7) ? [soon.videoId, soon.accountId] : [vid.id, a.id];
      this.w.judge.byHand(video, account); const r = await this.does(s, who, "post.log", { accountId: account, videoId: video });
      // It is there already, says the hub. They did put it there once more, so they say so.
      if (!r.ok && /only if it went up there a second time/.test(r.message)) await this.does(s, who, "post.log", { accountId: account, videoId: video, again: true });
    }
    else await this.back(s);
  }
  /** Puts a night's copy back. Everybody is told, and from then on people look on the platform first. */
  private async back(s: Site) {
    const day = this.d.one([...s.files.keys()].map((k) => /(\d{4}-\d{2}-\d{2})\.json/.exec(k)![1]!)); if (!day || !this.d.may(0.4)) return; const other = this.sites.find((x) => x !== s)!, all = () => JSON.stringify(["posts", "targets", "jobs", "accounts", "published"].map((t) => other.rows(`SELECT * FROM ${t}`))), was = all(), from = s.rows<{ n: number }>("SELECT coalesce(max(n),0) n FROM _cf_seen")[0]!.n;
    const r = await s.space.restore(day); this.backs.set(s.id, this.w.time.now); s.rows("DELETE FROM _cf_seen WHERE n>? AND what='event' AND at<?", from, this.w.time.now); /* messages that were in the copy already */ this.note(`${s.id} was brought back from its copy of ${day}: ${JSON.stringify(r)}`); if (!r.ok) this.w.judge.wrong.push(`bringing it back failed: ${r.message}`);
    if (all() !== was) this.w.judge.wrong.push(`bringing ${s.id} back changed ${other.id}`); await s.must(HUB, "people.set", s.sheet()); for (const p of this.posts(s)) if (p.state === "draft") this.w.judge.takesBack(p.id); else this.w.judge.broughtBack(p.id, `backups/${s.id}/${day}.json.gz`); this.open.clear();
    if (s.rows<{ text: string }>("SELECT text FROM events WHERE text IS NOT NULL ORDER BY id DESC LIMIT 40").some((e) => /brought back.*look/i.test(e.text))) this.told.add(s.id);
  }

  /* ------------------------------------------------ the promises */
  private check(s: Site) {
    const j = this.w.judge, bad = (x: string) => j.wrong.push(x), now = this.w.time.now;
    for (const t of s.rows<{ id: string; state: string }>("SELECT t.id,t.state FROM targets t JOIN posts p ON p.id=t.postId WHERE p.state IN ('approved','sending') AND t.state IN ('waiting','preparing','ready','sending','checking') AND NOT EXISTS (SELECT 1 FROM jobs j WHERE j.id='post.step:'||t.id)")) bad(`${t.id} is ${t.state} and nothing will ever move it on`);
    const n = s.rows<{ failed: number; told: number }>(`SELECT (SELECT count(*) FROM _cf_seen WHERE what='target' AND now='failed') failed, (SELECT count(*) FROM _cf_seen WHERE what='event' AND now='post_failed') - (SELECT count(*) FROM _cf_seen WHERE what='event' AND now='post_failed' AND aside(was)) told`)[0]!; if (n.failed !== n.told) bad(`${n.failed} failures made ${n.told} messages`);
    // What can't be taken back is said when it matters and at the end, not every five minutes.
    for (const m of s.rows<{ text: string; n: number }>("SELECT text, count(*) n FROM events WHERE kind='post_failed' AND aside(text) GROUP BY text, postId, accountId HAVING n>3")) bad(`people heard this ${m.n} times: ${m.text}`);
    for (const l of j.live) { const t = this.targets(s, `AND t.id='${l.thing.target}'`)[0]; if (!t || l.loose) continue; if (t.state === "cancelled" && !this.told.has(s.id) && !(t.step && /look on/i.test(t.error ?? "")) && !s.rows("SELECT 1 FROM jobs WHERE id='post.tidy:'||?", t.id).length && !s.rows("SELECT 1 FROM events WHERE postId=? AND accountId=? AND kind='post_failed' AND text LIKE '%should not have gone out%look there.'", t.postId, t.accountId).length) bad(`${t.id} is out, but people were told it was cancelled`); if (t.state === "failed" && !/may have gone out|look on/i.test(t.error ?? "")) bad(`${t.id} is out, but people were told "${t.error}"`); }
    // A timer on the platform without a yes: something must be on its way to take it off.
    for (const b of j.boxes.values()) if (b.timer != null && b.timer > now && !j.said(b.thing.post) && b.thing.token.startsWith(`login of ${s.id} `) && !s.rows("SELECT 1 FROM jobs WHERE kind IN ('post.hold','post.tidy','post.step') AND substr(key,1,?)=?", b.thing.target.length, b.thing.target).length) bad(`${b.id} of ${b.thing.target} goes public by itself, nobody wants it, and nothing is taking it off`);
    // An open screen that lost its line asks for everything again (web/src/lib/live.ts).
    const shows = SHOWN.map(([, , sql]) => JSON.stringify(s.rows(sql))), was = this.screens.get(s.id); if (was && !s.heard.has("all")) SHOWN.forEach(([what, areas], i) => { if (shows[i] !== was[i] && !areas.some((a) => s.heard.has(a))) bad(`${what} is different, and an open screen only heard of ${[...s.heard].join(", ") || "nothing"}: ${was[i]} -> ${shows[i]}`); }); this.screens.set(s.id, shows); s.heard.clear();
    const [kept, fresh] = s.engine.within((c) => [new Map(allCards(c).all.map((v) => [v.id, { ...v, said: show(c, v).working }])), facts(c, c.t.videos.where("1=1")).map((v) => ({ ...v, said: show(c, v).working }))] as const); if (kept.size !== fresh.length) bad(`there are ${kept.size} ready-made cards for ${fresh.length} videos`);
    for (const f of fresh) { const k = kept.get(f.id) as Record<string, unknown> | undefined; for (const x of Object.keys(f)) if (JSON.stringify(k?.[x]) !== JSON.stringify(f[x as keyof typeof f])) bad(`the ready-made card of ${f.id} says ${x} is ${JSON.stringify(k?.[x])}, but it is ${JSON.stringify(f[x as keyof typeof f])}`); }
  }
  /** Two quiet days later nothing may be left hanging, and everything that went wrong says so in a sentence. */
  private end(s: Site) {
    const j = this.w.judge, bad = (x: string) => j.wrong.push(x), now = this.w.time.now;
    for (const t of this.targets(s)) {
      if (["approved", "sending"].includes(t.postState) && !["done", "hand", "cancelled", "failed"].includes(t.state)) bad(`${t.id} is still ${t.state}, days later`);
      if (t.state === "failed" && !/^[A-Z][^<>{}]{10,240}\.$/.test(t.error ?? "")) bad(`${t.id} failed with "${t.error}"`); if (t.state === "failed" && /hub will try again/i.test(t.error!)) bad(`${t.id} is given up, but it says "${t.error}"`);
      if (t.state === "done" && (t.how === "own" || t.how === "service") && !j.live.some((l) => l.thing.target === t.id) && !s.rows("SELECT 1 FROM published WHERE targetId=? AND source='hand'", t.id).length) bad(`${t.id} is called posted, but it is not there`);
    }
    for (const p of this.posts(s, "AND state IN ('approved','sending')")) if (!this.targets(s, `AND t.postId='${p.id}' AND t.state='hand'`).length) bad(`${p.id} is still ${p.state}, days later`);
    // The one exception: when its time came, the video was put away. Nobody wants a message about that.
    for (const p of this.posts(s, `AND state='draft' AND at<${now - HOUR}`)) if (!s.rows("SELECT 1 FROM _cf_seen WHERE what='event' AND now='post_missed' AND id=?", p.id).length && !s.rows<{ was: string | null }>("SELECT was FROM _cf_seen WHERE what='missed' AND id=? ORDER BY n DESC LIMIT 1", p.id)[0]?.was) bad(`${p.id} missed its time and nobody was told`);
    for (const l of j.live) if (l.loose && l.at > (this.backs.get(s.id) ?? 0) && l.thing.token.startsWith(`login of ${s.id} `) && !s.rows("SELECT 1 FROM events WHERE accountId=? AND kind IN ('post_failed','post_out') AND at>=?", l.thing.account, l.at - 4 * HOUR).length) bad(`${l.thing.target} went public by itself without a yes and nobody was told`);
  }
  /** Everything written down about the posts that are named in what went wrong. */
  private about(text: string) {
    const ids = new Set(text.match(/\b[st][a-z0-9]{9}\b/g) ?? []), out: string[] = [];
    for (const s of this.sites) for (const id of ids) for (const p of s.rows<PostRow>("SELECT * FROM posts WHERE id=? OR id IN (SELECT postId FROM targets WHERE id=?)", id, id)) out.push(JSON.stringify({ ...p, approvedPrint: undefined }), ...s.rows("SELECT * FROM targets WHERE postId=?", p.id).map((t) => `  ${JSON.stringify(t)}`), ...s.rows<{ at: number; kind: string; text: string }>("SELECT at,kind,text FROM events WHERE postId=? ORDER BY id", p.id).map((e) => `  ${new Date(e.at).toISOString().slice(5, 19)} ${e.kind}: ${e.text}`), ...s.rows("SELECT * FROM jobs WHERE key=? OR substr(key,1,10) IN (SELECT id FROM targets WHERE postId=?)", p.id, p.id).map((j) => `  job ${JSON.stringify(j)}`));
    return [...new Set(out)].join("\n");
  }
  private stopIfWrong() { if (!this.w.judge.wrong.length) return; const what = [...new Set(this.w.judge.wrong)].slice(0, 3).join("; "); throw new Error(`Life ${this.seed}, step ${this.steps}: ${what}\n${this.w.log.slice(-45).join("\n")}\n${this.about(what)}`); }

  async run() {
    const { d, w } = this;
    for (const id of ["one", "two"]) { const s = await new Site(w, id, [harry, mikey, helper]).open(); this.sites.push(s); s.db.function("aside", (x) => (new RegExp(TAKING_BACK).test(String(x)) ? 1 : 0)); s.db.exec("CREATE TRIGGER seenM AFTER DELETE ON jobs WHEN OLD.kind='post.missed' BEGIN INSERT INTO _cf_seen (what,id,was,now,at) SELECT 'missed',p.id,v.archivedAt,'',0 FROM posts p JOIN videos v ON v.id=p.videoId WHERE p.id=OLD.key; END"); await s.join(harry, "instagram", "Insta"); await s.join(harry, "tiktok", "Tik"); await s.join(harry, "youtube", "Tube"); await s.join(harry, "facebook_page", "Page"); await s.join(harry, "x", "X"); await s.join(harry, "facebook_profile", "Me"); await s.join(harry, "practice", "Practice"); }
    for (; this.steps < STEPS; this.steps++) {
      const s = this.sites[d.may(0.85) ? 0 : 1]!, x = d.r(); await w.time.on(x < 0.4 ? d.n(3 * SEC) : x < 0.65 ? d.n(MIN) : x < 0.85 ? d.n(20 * MIN) : x < 0.96 ? d.n(3 * HOUR) : d.n(12 * HOUR));
      if (d.may(0.06)) { this.stops++; const off = d.may(0.3) ? d.n(5 * HOUR) : d.n(20 * SEC); this.note(`${s.id} is switched off for ${Math.round(off / 1000)} s`); s.stop(); await w.time.on(off); s.start(d.may(0.7)); await w.time.still(); s.heard.add("all"); }
      await this.act(s); for (const q of this.sites) this.check(q); this.stopIfWrong();
    }
    this.calm = true; this.note("quiet from here on"); for (const s of this.sites) for (const a of s.rows<{ id: string; platform: T.Account["platform"]; name: string }>("SELECT id,platform,name FROM accounts WHERE state<>'ok' AND archivedAt IS NULL")) await s.join(harry, a.platform, a.name, a.id);
    // Nothing is planned more than 40 hours ahead. Numbers have been read often enough by now: that would be most of the work here.
    for (const s of this.sites) s.rows("UPDATE jobs SET runAt=runAt+? WHERE kind='account.sync'", 3 * DAY); await w.time.on(2 * DAY); for (const s of this.sites) { this.check(s); this.end(s); } this.stopIfWrong(); return { steps: this.steps, out: w.judge.live.length, stops: this.stops, olds: this.olds };
  }
}

test(ONLY == null ? `${LIVES.length} made-up lives of ${STEPS} steps, ${MANY ? `from number ${LIVES[0]}` : SWEEP.name}` : `life ${ONLY}`, async () => {
  const sum = { steps: 0, out: 0, stops: 0, olds: 0 }, wrong: string[] = [];
  for (const seed of LIVES) {
    const life = new Life(seed); try { const r = await life.run(); sum.steps += r.steps; sum.out += r.out; sum.stops += r.stops; sum.olds += r.olds; } catch (e) { wrong.push(e instanceof Error ? (e.message.startsWith("Life") ? e.message : `Life ${seed}, step ${life.steps}: ${e.stack}\n${life.w.log.slice(-10).join("\n")}`) : String(e)); } finally { life.w.end(); } if (ONLY != null) process.stderr.write(`${life.w.log.join("\n")}\n`);
  }
  if (wrong.length) throw new Error(`${wrong.length} lives went wrong. The first: ${wrong[0]}\n\nAll: ${wrong.map((x) => x.split("\n")[0]).join("\n")}`);
  process.stderr.write(`soak: ${sum.steps} steps, ${sum.out} posts went out, switched off ${sum.stops} times, ${sum.olds} times a yes on an old screen\n`); if (ONLY == null) expect(sum.out).toBeGreaterThan(LIVES.length);
}, 300_000 + MANY * 3000);

describe("the judge isn't blind", () => {
  const T0 = Date.parse("2026-12-28T10:00:00Z"), to = { title: "One", text: "Words", options: "{}" }, thing = { ...to, token: "key of a", account: "a", target: "t1", post: "s1", video: "v", files: ["f"], cover: null };
  /** Everybody did it right, up to the moment it goes out. */
  function court() {
    let now = T0; const later: { at: number; run: () => void }[] = [], j = new Judge((at, run) => { later.push({ at, run }); }, () => now, () => 0); j.tokens.set("a", "key of a");
    const to2 = (ms: number) => { now = ms; for (const x of later.splice(0)) if (x.at <= now) x.run(); else later.push(x); }, says = (more: Partial<Seen> = {}) => j.says({ post: "s1", video: "v", files: ["f"], cover: null, at: T0 + HOUR, again: false, to: { a: to }, ...more });
    const send = (a: Ask) => { j.leaves(a); return j.does(a); }, make = (more: Partial<typeof thing> = {}) => { const box = send({ do: "make", key: "k", thing: { ...thing, ...more } }).box!; to2(now); return box; }; return { j, says, send, make, to: to2 };
  }
  const CASES: [string, string | null, (c: ReturnType<typeof court>) => void][] = [
    ["everything right", null, (c) => { c.says(); const b = c.make(); c.to(T0 + HOUR); c.send({ do: "publish", box: b }); }], ["everything right, by a timer", null, (c) => { c.says(); c.send({ do: "time", box: c.make(), at: T0 + HOUR }); c.to(T0 + HOUR); }],
    ["no yes", "nobody said yes", (c) => { const b = c.make(); c.to(T0 + HOUR); c.send({ do: "publish", box: b }); }], ["the yes was taken back", "nobody said yes", (c) => { c.says(); const b = c.make(); c.j.takesBack("s1"); c.to(T0 + HOUR); c.send({ do: "publish", box: b }); }],
    ["other words", "the yes was for another text", (c) => { c.says(); const b = c.make({ text: "Other words" }); c.to(T0 + HOUR); c.send({ do: "publish", box: b }); }], ["another file", "the yes was for another files", (c) => { c.says(); const b = c.make({ files: ["g"] }); c.to(T0 + HOUR); c.send({ do: "publish", box: b }); }],
    ["too early", "too early", (c) => { c.says(); const b = c.make(); c.to(T0 + HOUR - 1000); c.send({ do: "publish", box: b }); }], ["too late", "hours late", (c) => { c.says(); const b = c.make(); c.to(T0 + 5 * HOUR); c.send({ do: "publish", box: b }); }],
    ["twice", "went out twice", (c) => { c.says(); const a = c.make(), b = c.make(); c.to(T0 + HOUR); c.send({ do: "publish", box: a }); c.send({ do: "publish", box: b }); }], ["twice, with two keys", "went out twice", (c) => { c.says(); c.to(T0 + HOUR); c.send({ do: "send", key: "1", thing }); c.send({ do: "send", key: "2", thing }); c.to(T0 + HOUR); }],
    ["the same video through two posts", "nobody was asked", (c) => { c.says(); c.says({ post: "s2" }); const a = c.make(), b = c.make({ post: "s2", target: "t2" }); c.to(T0 + HOUR); c.send({ do: "publish", box: a }); c.send({ do: "publish", box: b }); }],
    ["a login of somebody else", "login of another account", (c) => { c.says(); const b = c.make({ token: "key of b" }); c.to(T0 + HOUR); c.send({ do: "publish", box: b }); }], ["a timer for another time", "and the yes was for", (c) => { c.says(); c.send({ do: "time", box: c.make(), at: T0 + 2 * HOUR }); }],
    ["a timer nobody took off", "time enough to stop it", (c) => { c.says(); c.send({ do: "time", box: c.make(), at: T0 + HOUR }); c.j.takesBack("s1"); c.to(T0 + HOUR); }], ["it was there by phone already", "with their phone", (c) => { c.says(); const b = c.make(); c.j.byHand("v", "a"); c.to(T0 + HOUR); c.send({ do: "publish", box: b }); }],
  ];
  test("a copy that is brought back takes the yes away, and what people were asked after it was made", () => {
    for (const early of [false, true]) {
      const c = court(); c.says(); if (early) c.j.copied("copy"); c.says({ post: "s2", again: true }); if (!early) c.j.copied("copy"); const a = c.make(), b = c.make({ post: "s2", target: "t2" }); c.to(T0 + HOUR); c.send({ do: "publish", box: a });
      c.j.broughtBack("s2", "copy"); expect(c.j.said("s2")).toBeUndefined(); c.says({ post: "s2" }); c.send({ do: "publish", box: b }); expect(c.j.wrong).toHaveLength(early ? 1 : 0); if (early) expect(c.j.wrong[0]).toContain("nobody was asked");
    }
  });
  for (const [what, says, run] of CASES) test(what, () => { const c = court(); run(c); if (says) expect(c.j.wrong.join("; ")).toContain(says); else { expect(c.j.wrong).toEqual([]); expect(c.j.live.length).toBe(1); } });
});
