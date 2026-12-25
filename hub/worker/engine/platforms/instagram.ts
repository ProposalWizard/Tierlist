/**
 * Instagram: Reels, pictures and carousels.
 *
 * Instagram fetches the files from the hub itself and makes a "container" of them. The hub asks for that about half an hour ahead, so there is
 * time to work on a video, and to say so when something is wrong with it. Nobody can see a container, and it is gone after a day. When it is
 * time, one request puts it out. Instagram has no timer of its own, so a post that is moved or cancelled before that needs nothing taken back.
 *
 * Why nothing goes out twice: one container goes out once. Its number is written down first, and when an answer is missing the hub asks
 * Instagram what became of that very container. It is asked for again only when Instagram says it is still waiting, and then it is the same one.
 * Another one is only made when Instagram said itself that this one is not out and can't go out any more.
 *
 * What one post costs: about 6 to 12 questions, more while a long video is being worked on. Instagram lets other apps put out 50 posts in 24 hours.
 */
import type * as T from "../../../shared/types";
import { hashed } from "../../lib/secret";
import type { Engine } from "../engine";
import { Lost, Plain, type Adapter, type Going, type Next, type Undone } from "../platform";
import { isId, Meta, rest, says, Trouble, type Login } from "./graph";
import { instagramNumbers } from "./meta-numbers";

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, MB = 1024 ** 2;
/** When the hub starts. */
const EARLY = 40 * MIN;
/** Instagram forgets a container after 24 hours. The hub makes a new one before that. */
const KEEPS = 20 * HOUR;
/** How many containers in one step: every one is a call, and Instagram fetches a picture while we wait. */
const AT_ONCE = 5;

/** What the hub writes down about one post. */
interface S {
  /** A print of what the container was made of: files, words, cover and options. Nothing of it can change afterwards. */ made?: string; since?: number;
  /** The pictures of a carousel: each has a container of its own, and the post is made of those. */ kids?: string[];
  box?: string; /** Instagram is done with it. */ ready?: boolean; /** How often Instagram couldn't work with one. */ n?: number;
  /** The cover it didn't take, and what to tell people. */ no?: string; why?: string;
  /** When the hub asked for it to go out: the first time, and the last. How often, and how many of those never got an answer. */ first?: number; asked?: number; asks?: number; open?: number;
  /** It is out, and this is its number. */ media?: string;
}
interface Media { id?: string; caption?: string; permalink?: string; timestamp?: string; media_product_type?: string }
const MISSING = "A file is missing. Upload it again as a new version.";
const timeOf = (s: string | undefined) => { const t = Date.parse((s ?? "").replace(/([+-]\d\d)(\d\d)$/, "$1:$2")); return Number.isNaN(t) ? null : t; }, plain = (s: string | undefined | null) => (s ?? "").replace(/\s+/g, " ").trim();

/** What was approved, the way Instagram wants it. */
function wanted(g: Going, s: S) {
  const o = g.options, reel = g.post.kind !== "static", cover = reel && g.video.coverId && g.video.coverId !== s.no ? g.video.coverId : null, at = reel && !cover && o.coverAt != null ? Math.round(o.coverAt * 1000) : null;
  return { reel, cover, at, caption: g.text.text, trial: reel && o.trial === true, feed: o.shareToFeed !== false, ai: o.ai === true, print: hashed(JSON.stringify([g.version.files, g.text.text, cover, at, reel && o.trial === true, o.shareToFeed !== false, o.ai === true])).slice(0, 16) };
}
type Wanted = ReturnType<typeof wanted>;

/* ------------------------------------------------------------ asking Instagram */
type Box = { is: "working" | "ready" | "out" | "gone" | "unknown" } | { is: "bad"; why: number };
/** What Instagram says about a container. "Unknown": it can't find it. That says nothing about whether it went out: Instagram answers the same when it doesn't trust the login. */
async function look(ig: Meta, box: string): Promise<Box> {
  let r: { status_code?: string; status?: string }; try { r = await ig.call("GET", box, { q: { fields: "status_code,status" } }); } catch (x) { if (x instanceof Trouble && (x.sub === 2207006 || (x.code === 100 && x.sub === 33))) return { is: "unknown" }; throw x; } return boxOf(r);
}
const boxOf = (r: { status_code?: string; status?: string }): Box => (r.status_code === "PUBLISHED" ? { is: "out" } : r.status_code === "FINISHED" ? { is: "ready" } : r.status_code === "EXPIRED" ? { is: "gone" } : r.status_code === "ERROR" ? { is: "bad", why: Number(/\b2\d{6}\b/.exec(r.status ?? "")?.[0] ?? 0) } : { is: "working" });
/** The post itself, among the newest of the account. A container doesn't say what its post is called, so it is found by its moment, its kind and its words. */
async function find(ig: Meta, target: string, reel: boolean, caption: string, from: number, sure: boolean): Promise<Media | null> {
  const l = (await ig.call<{ data?: Media[] }>("GET", `${ig.me}/media`, { q: { fields: "id,caption,permalink,timestamp,media_product_type", limit: 20 } })).data ?? [];
  // One that belongs to another post of the hub is not ours, however alike they are. (The numbers may have seen ours first.)
  const others = (m: Media) => !!ig.e.t.published.first("accountId=? AND externalId=? AND targetId IS NOT NULL AND targetId<>?", ig.a.id, m.id!, target), mine = l.filter((m) => isId(m.id) && (timeOf(m.timestamp) ?? 0) >= from - MIN && (m.media_product_type === "REELS") === reel && !others(m)), same = mine.filter((m) => plain(m.caption) === plain(caption));
  // Without its words only when Instagram says that it is out, and nothing else is.
  return same.at(-1) ?? (sure && mine.length === 1 && !plain(mine[0]!.caption) ? mine[0]! : null);
}
const make = async (ig: Meta, form: Record<string, string | number | boolean | undefined>, seconds = 90): Promise<string> => { const r = await ig.call<{ id?: string }>("POST", `${ig.me}/media`, { form, seconds }); if (!isId(r.id)) throw new Trouble("Instagram's answer made no sense.", 0, 0, 500, true); return r.id; };

/* ------------------------------------------------------------ the next step */
async function advance(g: Going): Promise<Next> {
  const ig = new Meta(g.e, g.account, g.login as unknown as Login), { now, at } = g; let s = g.step as S; if (s.asked) return after(g, ig, s); if (!g.yes) return { wait: now + 20 * SEC };
  const w = wanted(g, s);
  // Made of something else, or too old by the time it is needed. Nobody can see it, and it goes away by itself.
  if (s.made && (s.made !== w.print || Math.max(now, at) - (s.since ?? 0) > KEEPS)) { g.save(s.no === g.video.coverId && s.no ? { no: s.no, why: s.why } : {}, "preparing"); s = g.step as S; }
  if (!s.made && at - now > EARLY + 5 * MIN) return { wait: at - EARLY };
  if (!s.box) return build(g, ig, s, w);

  const box = await look(ig, s.box), age = now - (s.since ?? now);
  if (box.is === "out") return after(g, ig, { ...s, asked: s.since, first: s.since });
  if (box.is === "gone" || box.is === "unknown") { g.save({ ...carried(s), n: (s.n ?? 0) + 1 }, "preparing"); return again(g, says({ status: 400, code: -2, sub: 2207020, on: "Instagram", name: g.account.name, now, tz: g.e.space.tz })); }
  if (box.is === "bad") return spoiled(g, s, w, box.why);
  if (box.is === "working") {
    if (age > 45 * MIN) return spoiled(g, s, w, 0); return { wait: now + (age < MIN ? 5 : age < 10 * MIN ? 15 : 40) * SEC, note: age > 5 * MIN ? "Instagram is still working on this. It goes out as soon as that is done." : undefined };
  }
  if (!s.ready) { g.save({ ...s, ready: true }, "ready"); s = g.step as S; }
  // One last look ten minutes before, so there is still time when something is wrong.
  if (now < at) return { wait: at - now > 12 * MIN ? at - 10 * MIN : at, state: "ready" };
  return publish(g, ig, s);
}
const carried = (s: S): S => ({ ...(s.no ? { no: s.no, why: s.why } : {}), ...(s.n ? { n: s.n } : {}) });

async function build(g: Going, ig: Meta, s: S, w: Wanted): Promise<Next> {
  const { e, now } = g, link = (f: T.FileRow) => e.link(f, 2); if (!g.files.length || g.files.length !== g.version.files.length) throw new Plain(MISSING);
  if (!s.made) { g.save({ ...carried(s), made: w.print, since: now } satisfies S, "preparing"); s = g.step as S; }
  const words = { caption: w.caption, ...(w.ai ? { is_ai_generated: true } : {}) }; let box: string;
  if (w.reel) {
    const f = w.cover ? e.t.files.get(w.cover) : null, cover = f?.state === "ready" && f.type === "image/jpeg" && (f.bytes ?? 0) <= 8 * MB ? f : null;
    if (w.cover && !cover) { g.save({ ...s, made: undefined, since: undefined, no: w.cover, why: "It has no cover of its own, because Instagram only takes a JPG under 8 MB. You can change the cover in the Instagram app." }); return { wait: now }; }
    // A trial Reel only goes to people who don't follow the account, so whether it is in the feed makes no difference there.
    box = await make(ig, { media_type: "REELS", video_url: link(g.files[0]!), ...words, ...(w.trial ? { trial_params: JSON.stringify({ graduation_strategy: "MANUAL" }) } : { share_to_feed: w.feed }), ...(cover ? { cover_url: link(cover) } : w.at != null ? { thumb_offset: w.at } : {}) });
  } else if (g.files.length === 1) box = await make(ig, { image_url: link(g.files[0]!), ...words });
  else {
    const have = s.kids ?? []; let done = 0;
    for (const f of g.files.slice(have.length)) { if (done === AT_ONCE) return { wait: now }; const kid = await make(ig, { image_url: link(f), is_carousel_item: true }); done++; g.save({ ...s, kids: [...(s.kids ?? []), kid] }); s = g.step as S; }
    if (done) return { wait: e.now + 2 * SEC };
    const l = (await ig.many(have.map((k) => ({ path: k, q: { fields: "status_code,status" } })))).map((x) => { if (!(x instanceof Error)) return boxOf(x); if (x instanceof Trouble && !x.sure) throw x; return { is: "gone" } as Box; }), bad = l.find((x) => x.is === "bad" || x.is === "gone" || x.is === "out");
    if (bad) return spoiled(g, s, w, bad.is === "bad" ? bad.why : 2207006); if (l.some((x) => x.is === "working")) { if (now - (s.since ?? now) > 20 * MIN) return spoiled(g, s, w, 0); return { wait: now + 5 * SEC }; }
    box = await make(ig, { media_type: "CAROUSEL", children: have.join(","), ...words });
  }
  g.save({ ...s, box, since: s.since ?? now }); return { wait: e.now + (w.reel ? 10 : 2) * SEC };
}
/** Instagram couldn't work with it. A cover or a bad moment is worth another go, a video it can't read is not. */
function spoiled(g: Going, s: S, w: Wanted, why: number): Next {
  const x = says({ status: 400, code: 0, sub: why, on: "Instagram", name: g.account.name, now: g.now, tz: g.e.space.tz }) as Plain, n = (s.n ?? 0) + 1, away = why === 2207003 || why === 2207052, picture = w.cover && ([2207004, 2207005, 2207009].includes(why) || (n >= (away ? 4 : 2) && x.retry));
  if (picture) { g.save({ no: w.cover!, why: "Instagram didn't take the cover, so it shows a picture from the video. You can change that in the Instagram app.", n }, "preparing"); return { wait: g.now + 5 * SEC }; }
  if (!x.retry) { g.save({ ...carried({ ...s, n: undefined }) }, "preparing"); throw x; }
  // It couldn't get to the hub. That passes, so the hub goes on until an hour after its time. If it is no better without the cover, it wasn't the cover.
  if (away) { g.save({ n }, "preparing"); throw new Plain(x.message, true, g.now + rest(n, g.now >= g.at)); } g.save({ ...carried(s), n }, "preparing"); return again(g, x);
}
/** Once more, but not for ever. */
function again(g: Going, x: Error): Next {
  const n = (g.step as S).n ?? 0; if (n < 5) return { wait: g.now + rest(n, g.now >= g.at) }; g.save({ ...carried({ ...(g.step as S), n: undefined }) }, "preparing");
  throw new Plain(`${x.message.replace(/\.$/, "")}, again and again. ${g.post.kind === "static" ? "Upload the pictures again as a new version" : "Export the video again as an MP4 (H.264, with AAC sound) and upload it as a new version"}, or post it by hand.`);
}

/* ------------------------------------------------------------ putting it out */
async function publish(g: Going, ig: Meta, s: S): Promise<Next> {
  const now = g.e.now; g.save({ ...s, asked: now, first: s.first ?? now, asks: (s.asks ?? 0) + 1, open: (s.open ?? 0) + 1 }, "sending"); s = g.step as S; let r: { id?: string; config_issue?: string };
  try { r = await ig.call("POST", `${ig.me}/media_publish`, { form: { creation_id: s.box }, seconds: 90 }); }
  catch (x) {
    // A clear no: then nothing went out, and nobody has to wonder. "No such container" is not one: that is also what a container that is out already gets.
    const no = x instanceof Lost || (x instanceof Trouble && x.sure); if (!no) throw x; const refused = { ...s, open: (s.open ?? 1) - 1 };
    // Neither is any other "no" when one before it never got an answer.
    if (refused.open || (x instanceof Trouble && (x.sub === 2207008 || x.sub === 2207006))) { g.save(refused); if (x instanceof Lost) throw x; return { wait: g.e.now + 20 * SEC, state: "checking" }; } g.save({ ...refused, asked: undefined, ...(x instanceof Trouble && x.sub === 2207027 ? { ready: undefined } : {}) }); throw x;
  }
  const lost = r.config_issue === "CAPTION_NOT_ATTACHED" ? "It went out without its words, because Instagram dropped them. Add them in the Instagram app." : r.config_issue === "USER_TAGGING_FAILURE" ? "Instagram didn't tag the people in it." : undefined;
  g.save({ ...s, ...(isId(r.id) ? { media: r.id } : {}), ...(lost ? { why: [s.why, lost].filter(Boolean).join(" ") } : {}) }); return isId(r.id) ? out(g, ig, g.step as S) : { wait: g.e.now + 5 * SEC, state: "checking" };
}
/** It was asked for, and nobody knows yet what came of it. */
async function after(g: Going, ig: Meta, s: S): Promise<Next> {
  if (s.media || !s.box) return out(g, ig, s); const { now } = g, asked = s.asked ?? now, from = s.first ?? asked, age = now - asked, reel = g.post.kind !== "static", box = await look(ig, s.box);
  const m = box.is === "out" || age >= 45 * SEC ? await find(ig, g.target.id, reel, g.text.text, from, box.is === "out") : null; if (m) { g.save({ ...s, media: m.id }); return out(g, ig, g.step as S, m); }
  if (box.is === "out") return now - from < 30 * MIN ? { wait: now + (age < 2 * MIN ? 10 : 60) * SEC, state: "checking", note: age > 2 * MIN ? "It is out. Instagram hasn't said yet where." : undefined } : { done: { externalId: null, link: null, at: from, note: "Instagram didn't say where it is. Look at the account." } };
  // It takes a moment before Instagram says that something is out. Nothing is asked again before that, and the more often it was asked, the longer that is.
  const often = (s.asks ?? 0) >= 3; if (age < (often ? 15 * MIN : 90 * SEC) || box.is === "working") return { wait: now + (age < 5 * MIN ? 15 : 60) * SEC, state: "checking" }; if (box.is === "unknown") return { wait: now + Math.min(10 * MIN, 30 * SEC + age / 4), state: "checking" };
  const step = { ...s, asked: undefined }; if (box.is === "bad" || box.is === "gone") { g.save({ ...carried(s), n: (s.n ?? 0) + 1 }); return { wait: now }; }
  if (g.late || !g.yes) { if (age < 10 * MIN) return { wait: now + 30 * SEC, state: "checking" }; g.save(step); return { wait: now }; }
  // One of them never got an answer, so it may be out after all. Nobody should be able to send it again with one press, so the hub goes on asking for this very one, until it is too late.
  if (!often || s.open) { g.save(step, "ready"); return publish(g, ig, g.step as S); }
  // Said no every time, and never left us without an answer: then a new container is safe, and it is what Instagram says to do.
  if ((s.n ?? 0) < 2) { g.save({ ...carried(s), n: (s.n ?? 0) + 1 }, "ready"); return { wait: now }; }
  g.save({ ...step, asks: undefined }); throw new Plain("Instagram doesn't put this out, and doesn't say why. Look in the Instagram app before you try again.");
}
/** It is out. Where? */
async function out(g: Going, ig: Meta, s: S, m?: Media): Promise<Next> {
  if (!m?.permalink && isId(s.media)) try { m = await ig.call<Media>("GET", s.media, { q: { fields: "permalink,timestamp" } }); } catch { if (g.e.now - (s.asked ?? 0) < 3 * MIN) return { wait: g.e.now + 15 * SEC, state: "checking" }; }
  const link = m?.permalink && /^https:\/\/(www\.)?instagram\.com\//.test(m.permalink) ? m.permalink : null, said = timeOf(m?.timestamp) ?? 0, from = s.first ?? s.asked ?? g.now; return { done: { externalId: s.media ?? null, link, at: said >= from - MIN && said <= g.e.now ? said : from, note: s.why } };
}

/* ------------------------------------------------------------ taking back */
/** A container that was never asked for needs nothing: nobody can see it, and Instagram throws it away. What is out stays out: the hub doesn't take things off Instagram, people do. */
async function tidy(e: Engine, a: T.Account, login: Record<string, unknown>, step: Record<string, unknown>): Promise<Undone | void> {
  const s = step as S; if (!s.asked && !s.media) return; const ig = new Meta(e, a, login as unknown as Login), age = e.now - (s.asked ?? 0);
  // When Instagram never says, people should hear that it may be up, and look.
  if (!s.media) { const box = s.box ? await look(ig, s.box) : ({ is: "gone" } as Box); if (box.is !== "out" && (age < 5 * MIN || (box.is === "unknown" && age < 30 * MIN))) throw new Plain("Instagram doesn't say whether it is out.", true); if (box.is !== "out" && box.is !== "unknown") return; }
  let m: Media | null = null; if (s.media) try { m = await ig.call<Media>("GET", s.media, { q: { fields: "permalink,timestamp" } }); } catch (x) { if (x instanceof Trouble && x.code === 100 && x.sub === 33) return; throw x; }
  return { live: { externalId: s.media ?? null, link: m?.permalink ?? null, at: timeOf(m?.timestamp) ?? s.first } };
}

export const instagram: Adapter = { advance, maybeLive: (s) => !!(s as S).asked, tidy, numbers: instagramNumbers };
