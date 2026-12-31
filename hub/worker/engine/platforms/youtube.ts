/**
 * YouTube: Shorts and long videos.
 *
 * A video goes up as private, hours before its time and in pieces. Then YouTube gets the time and puts it out by itself, so it is on time even
 * when the hub is not there. Only when there is no time left for that, or when not everybody may see it, does the hub change it itself, at the
 * moment. Every step looks at the video first, does one thing, and comes back.
 *
 * Why nothing goes out twice: a video is only ever made by the last piece of one upload, and it is private then. The address of that upload is
 * written down before the first piece, and when it is asked again it gives the same video back. What goes out is always that one video, by its id.
 * A second upload (another version, say) starts only after the time is off the first, and the engine then clears the first away.
 *
 * What one post costs of the 10,000 units a day that the whole hub shares: 1 for a look, 50 for the time, 50 for a cover, 50 for changed words.
 * So 130 to 250 in all. Uploads are counted apart: 100 a day.
 */
import { niceDay, clockOf, dayOf } from "../../../shared/time";
import type * as T from "../../../shared/types";
import { hashed, seal, unseal } from "../../lib/secret";
import type { Engine } from "../engine";
import { Lost, Plain, Stopped, type Adapter, type Going, type Next, type Step } from "../platform";
import { API, Google, isGoogles, jsonOf, Trouble, UPLOAD, type Login } from "./google";
import { BEFORE, denied, notDenied, sinceTold, SURE, tell, type Told } from "./once";
import { numbers } from "./youtube-numbers";
import { shownToAll } from "./youtube-open";

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, DAY = 24 * HOUR;
/** Pieces are multiples of 256 KB. Two in one step: a 1 GB video takes about eleven steps, and there is room for other posts in between. (Tests make them small.) */
export const PIECE = { size: 48 * 1024 ** 2, atOnce: 2 };
/** With less time than this left, the hub keeps the time itself. YouTube puts a video out at once when it gets a time that has passed. */
const CLOSE = 3 * MIN;
/** A new video can take this long to show up. */
const SLOW = 10 * MIN;
/** YouTube is given this long to put it out at its time, before the hub does it itself. */
const GRACE = 5 * MIN;

/** What the hub writes down about one video. */
interface S extends Told {
  /** Which file, and whether subscribers hear of it. Neither can change on a video that is up. */ file?: string;
  /** The upload that is running. Its address works like a key, so it is sealed. */ up?: { to: string; bytes: number; sent: number }; /** Uploads YouTube broke off. */ n?: number;
  id?: string; /** Since when it is there. */ made?: number;
  /** Prints of what the hub sent last. When a person changes the video in YouTube Studio, that stays. */ words?: string; ai?: boolean;
  /** The cover it has. The one YouTube didn't take, and why. */ cover?: string; no?: string; why?: string; tries?: number; list?: string;
  /** The time YouTube was asked to put it out, the time it had before that, and when YouTube said yes to it. */ goes?: number; was?: number; set?: number; /** The hub is taking the time off, or was when it stopped. Without this it would think a person did. */ off?: boolean;
  /** YouTube doesn't take a time for this one, so the hub keeps it. */ own?: boolean;
  /** When the hub asked for it to be public: the first time, and the last. Its own time on YouTube counts too, once that has come. */ first?: number; asked?: number;
  /** How often YouTube was asked for the same thing without doing it. It costs 50 units a time, so that has an end. */ asks?: number;
  /** Why YouTube said no to one of those, after another that may have got through. */ said?: string;
  /** It must be gone. The hub only keeps an eye on it, in case it isn't. */ gone?: boolean;
}
const NO_TIME = { goes: undefined, was: undefined, set: undefined, off: undefined, first: undefined, asked: undefined, said: undefined, denies: undefined } as const;

export interface Video {
  id: string; snippet: { publishedAt: string; title: string; description?: string; tags?: string[]; categoryId?: string; defaultLanguage?: string; defaultAudioLanguage?: string; liveBroadcastContent?: string; thumbnails?: Record<string, { url?: string } | undefined> };
  status: { uploadStatus?: string; failureReason?: string; rejectionReason?: string; privacyStatus: "public" | "private" | "unlisted"; publishAt?: string; license?: string; embeddable?: boolean; publicStatsViewable?: boolean };
  contentDetails?: { duration?: string }; processingDetails?: { processingStatus?: string }; player?: { embedWidth?: string; embedHeight?: string }; statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
}
/** "PT1H2M3S" in seconds. YouTube says "P0D" while it doesn't know yet. */
export const secondsOf = (d: string | undefined): number | null => { const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?)?$/.exec(d ?? ""), n = m ? Number(m[1] ?? 0) * 86_400 + Number(m[2] ?? 0) * 3600 + Number(m[3] ?? 0) * 60 + Number(m[4] ?? 0) : 0; return n > 0 ? n : null; };
/** YouTube has no "this is a Short": it is one when it is square or tall and three minutes at most. Null when nobody knows the size yet. */
export function isShort(v: Video, own?: Pick<T.Version, "width" | "height" | "seconds"> | null): boolean | null {
  const w = own?.width || Number(v.player?.embedWidth ?? 0), h = own?.height || Number(v.player?.embedHeight ?? 0), s = own?.seconds ?? secondsOf(v.contentDetails?.duration); return !w || !h || s == null ? null : h >= w && s <= 180.5;
}
export const linkTo = (id: string, short: boolean) => (short ? `https://www.youtube.com/shorts/${encodeURIComponent(id)}` : `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`);
const linkOf = (v: Video, own: T.Version | null, kind: string) => linkTo(v.id, isShort(v, own) ?? kind === "short");

const near = (a: number | null | undefined, b: number | null | undefined) => a != null && b != null && Math.abs(a - b) < MIN, timeOf = (s: string | undefined) => { const t = Date.parse(s ?? ""); return Number.isNaN(t) ? null : t; };
const processed = (v: Video) => v.status.uploadStatus === "processed" || v.processingDetails?.processingStatus === "succeeded";
/** Out, as far as the hub is concerned. "Only people with the link" counts when that is what was asked. */
const isOut = (v: Video, unlisted: boolean) => v.status.privacyStatus === "public" || (unlisted && v.status.privacyStatus === "unlisted");
/** Private, and dated later than its upload: then it was public once. */
const wasOut = (s: S, v: Video | null) => !!v && !v.status.publishAt && (timeOf(v.snippet.publishedAt) ?? 0) > (s.made ?? Infinity) + 30 * SEC;
const studio = (id: string) => `https://studio.youtube.com/video/${encodeURIComponent(id)}/edit`;
const MISSING = "The video file is missing. Upload it again as a new version.";

/** What was approved, the way YouTube wants it. */
function wanted(g: Going) {
  const snippet = { title: g.text.title, description: g.text.text, tags: g.target.words.tags ?? [], categoryId: g.options.category || "17", /* Everything here is spoken in English, and YouTube's automatic dubbing goes wrong when it has to guess. */ defaultLanguage: "en", defaultAudioLanguage: "en" };
  return { file: `${g.version.files[0] ?? ""}${g.options.notify === false ? "/quiet" : ""}`, snippet, words: hashed(JSON.stringify(snippet)).slice(0, 16), ai: g.options.ai === true, see: g.options.visibility ?? ("public" as const), cover: g.video.coverId, list: g.options.playlist?.trim() || null };
}
type Wanted = ReturnType<typeof wanted>;
/** YouTube has something else than was approved. Words can still be put right when it is out, this can't. */
const other = (s: S, w: Wanted) => s.file !== w.file || !!(s.cover && !w.cover) || w.see !== "public";
/** When YouTube may put it out by itself: at the time it has, or the one it had before, until it says that one is gone. */
const goesAt = (s: S) => (s.goes == null ? null : Math.min(s.goes, s.was ?? s.goes));

/* ------------------------------------------------------------ asking YouTube */
/** 1 unit. Null: YouTube doesn't have it. */
async function look(yt: Google, id: string): Promise<Video | null> { const r = await yt.call<{ items?: Video[] }>("GET", `${API}/videos`, { q: { part: "snippet,status,contentDetails,processingDetails,player", id, maxHeight: 1000 } }), v = r.items?.find((x) => x.id === id); return v?.status && v.snippet && v.status.uploadStatus !== "deleted" ? v : null; }
/** 50 units. YouTube turns off or clears whatever is left out, so all of it goes along every time, and what a person set in Studio stays. */
async function setStatus(yt: Google, v: Video, o: { see: "public" | "private" | "unlisted"; at?: number; ai?: boolean }): Promise<Partial<Video["status"]>> {
  const status = { privacyStatus: o.see, ...(o.at != null ? { publishAt: new Date(o.at).toISOString() } : {}), license: v.status.license ?? "youtube", embeddable: v.status.embeddable ?? true, publicStatsViewable: v.status.publicStatsViewable ?? true, selfDeclaredMadeForKids: false, ...(o.ai != null ? { containsSyntheticMedia: o.ai } : {}) };
  return (await yt.call<{ status?: Video["status"] }>("PUT", `${API}/videos`, { q: { part: "status" }, json: { id: v.id, status } })).status ?? {};
}
/** 50 units. Only the words: this never touches who can see it, so it is safe at any moment. */
const setWords = (yt: Google, v: Video, w: Wanted) => yt.call("PUT", `${API}/videos`, { q: { part: "snippet" }, json: { id: v.id, snippet: { ...w.snippet, ...(v.snippet.defaultLanguage ? { defaultLanguage: v.snippet.defaultLanguage } : {}), ...(v.snippet.defaultAudioLanguage ? { defaultAudioLanguage: v.snippet.defaultAudioLanguage } : {}) } } });
/** Private, and without a time. */
async function quiet(yt: Google, v: Video) { const r = await setStatus(yt, v, { see: "private" }); if (r.privacyStatus !== "private" || r.publishAt) throw new Plain("YouTube didn't take the time off.", true); }
/** A piece of a file, straight from our storage to YouTube. It is never in memory as a whole: there are only 128 MB for everything. */
async function piece(e: Engine, key: string, offset: number, length: number): Promise<BodyInit> {
  const o = await e.bucket.get(key, { range: { offset, length } }); if (!o) throw new Plain(MISSING); if (typeof FixedLengthStream === "undefined") return o.arrayBuffer();
  const pipe = new FixedLengthStream(length); void o.body.pipeTo(pipe.writable).catch(() => undefined); return pipe.readable;
}

/* ------------------------------------------------------------ getting it there */
const sealedFor = (a: T.Account) => `youtube-upload/${a.id}`;
async function upload(g: Going, yt: Google, s: S, w: Wanted): Promise<Next> {
  const { e } = g, f = g.files[0]; if (!f || g.files.length !== g.version.files.length) throw new Plain(MISSING);
  // Another version was picked while this one was going up. Its last piece may have arrived, so it gets looked after.
  if (s.up && s.file !== w.file) { g.leave(g.step); return { wait: g.now }; }
  if (!s.up) {
    if ((s.n ?? 0) > 3) { g.save({}); throw new Plain("YouTube broke off the upload four times. Look at the video file, or try again later."); }
    const file = await e.bucket.head(f.key); if (!file) throw new Plain(MISSING);
    if ((g.version.seconds ?? 0) > 15 * 60) { const c = await yt.call<{ items?: { status?: { longUploadsStatus?: string } }[] }>("GET", `${API}/channels`, { q: { part: "status", mine: "true" } }), long = c.items?.[0]?.status?.longUploadsStatus; if (long === "eligible" || long === "disallowed") throw new Plain(`${g.account.name} can't take videos over 15 minutes yet. Verify the channel at youtube.com/verify, then try again.`); }
    // Private and without a time. Whatever goes wrong from here on, nobody can see it.
    const r = await yt.raw("POST", `${UPLOAD}/videos`, { q: { uploadType: "resumable", part: "snippet,status,paidProductPlacementDetails", notifySubscribers: String(g.options.notify !== false) }, headers: { "x-upload-content-length": String(file.size), "x-upload-content-type": f.type.startsWith("video/") ? f.type : "video/*" }, json: { snippet: w.snippet, status: { privacyStatus: "private", license: "youtube", embeddable: true, publicStatsViewable: true, selfDeclaredMadeForKids: false, containsSyntheticMedia: w.ai }, paidProductPlacementDetails: { hasPaidProductPlacement: false } } });
    if (!r.ok) throw await yt.trouble(r); const to = r.headers.get("location"); if (!to || !isGoogles(e.env, to)) throw new Plain("YouTube didn't say where the video should go.", true);
    g.save({ ...(s.n ? { n: s.n } : {}), file: w.file, words: w.words, ai: w.ai, up: { to: seal(e.env.HUB_SECRET, sealedFor(g.account), to), bytes: file.size, sent: 0 } } satisfies S); return { wait: g.now };
  }
  // Big files go one at a time, or two of them would hold up everything else.
  if (e.busy.has("bytes")) return { wait: g.now + 10 * SEC };
  e.busy.add("bytes"); try { return await pieces(g, yt, s, f); } finally { e.busy.delete("bytes"); }
}
async function pieces(g: Going, yt: Google, s: S, f: T.FileRow): Promise<Next> {
  const { e } = g, up = s.up!, to = unseal<string>(e.env.HUB_SECRET, sealedFor(g.account), up.to);
  // YouTube always knows better than we do how much it has, and whether it is finished.
  let r = await yt.raw("PUT", to, { headers: { "content-range": `bytes */${up.bytes}` } }), had = -1;
  for (let i = 0; ; i++) {
    if (r.ok) { const v = (await jsonOf(r)) as { id?: string }; if (!v.id) throw new Plain("YouTube took the video, but its answer made no sense.", true); const { up: _up, n: _n, ...rest } = s; g.save({ ...rest, id: v.id, made: e.now } satisfies S); return { wait: e.now + 3 * SEC }; }
    // The address has run out. Nothing was made of it, so it simply starts again.
    if (r.status === 404 || r.status === 410) { g.save({ n: (s.n ?? 0) + 1 } satisfies S); return { wait: e.now + 5 * SEC }; }
    if (r.status !== 308) { const x = await yt.trouble(r); if (x instanceof Trouble && !x.retry) g.save({ n: (s.n ?? 0) + 1 } satisfies S); throw x; }
    const last = /(\d+)\s*$/.exec(r.headers.get("range") ?? ""), next = last ? Number(last[1]) + 1 : 0; if (next <= had) throw new Plain("YouTube didn't take a piece of the video.", true); had = next;
    if (i === PIECE.atOnce) { g.save({ ...s, up: { ...up, sent: had } } satisfies S); return { wait: e.now }; }
    const size = Math.min(PIECE.size, up.bytes - had); if (size <= 0) throw new Plain("YouTube has the whole video, but doesn't say so yet.", true);
    r = await yt.raw("PUT", to, { headers: { "content-range": `bytes ${had}-${had + size - 1}/${up.bytes}`, "content-type": f.type }, body: () => piece(e, f.key, had, size), seconds: 170 });
  }
}

/* ------------------------------------------------------------ the next step */
async function advance(g: Going): Promise<Next> {
  const yt = new Google(g.e, g.account, g.login as unknown as Login), w = wanted(g), { now, at } = g; let s = g.step as S; if (!s.id) return upload(g, yt, s, w);
  // YouTube has a time that nobody's yes covers any more. Whether it went out before that or after is for the job that takes the time off to say.
  const goes = s.asked ? null : goesAt(s), loose: Next = { wait: now + Math.min(10 * MIN, Math.max(20 * SEC, (now - (goes ?? now)) / 6)), hold: true }; if (goes != null && !g.yes) return loose;
  // The hub asked for it to be public, or its time on YouTube has come. Then it may be out, whatever YouTube shows for a while: nothing is thrown away and nothing new is made until a person has looked and says "once more".
  if (s.asked) s = sinceTold(g) as S; const id = s.id!; let v: Video | null; try { v = await look(yt, id); }
  catch (x) {
    // The sign-in has ended, and this one may be out. Then YouTube's public list knows, so nobody has to wonder until somebody connects it again.
    const seen = x instanceof Lost && (s.asked || (goes === at && now >= at && !other(s, w))) ? await shownToAll(g.e, g.account, id) : null; if (!seen) throw x;
    return { done: { externalId: id, link: seen.link, at: seen.at > (s.made ?? 0) ? Math.min(seen.at, g.e.now) : (s.first ?? at), note: s.file !== w.file ? BEFORE : noteOf(s, w) } };
  }
  // It had another time there than the one that is wanted now, or the hub was taking it off just as that time came. When YouTube doesn't say what became of it, the job that takes times off finds out: it knows when things were changed, and tells people.
  const shown = timeOf(v?.status.publishAt), lost = goes !== at && (!v || (goes != null && goes <= now && shown == null)); if (goes != null && !(v && isOut(v, false)) && (lost || (s.off && goes <= now))) return loose;
  const age = now - (s.made ?? 0), ran = goes === at && now >= at, from = s.first ?? s.asked ?? (ran ? at : null), may = from != null && !s.more, last = Math.max(from ?? 0, s.asked ?? 0), once = "The hub makes sure that the first one isn't out. Then it sends the new one.";
  /** The hub can't tell, so a person looks. The time on YouTube has done its work by now, one way or the other. */
  const stop = (why: string) => { if (ran) g.save({ ...(g.step as S), ...NO_TIME, denies: (g.step as S).denies, first: at, asked: at }, "checking"); return tell(g, why); };
  if (!v) {
    // A new video takes a moment to show up, and a list can be wrong for once: with a time on it, it goes out all the same. So it is only gone when YouTube keeps saying so. Trying again puts up a second one, so people look first.
    if (age < SLOW) return { wait: now + 20 * SEC }; if (denied(g, last) < SURE) return { wait: now + 30 * SEC, state: ran ? "checking" : undefined, note: "YouTube doesn't show this video at the moment. The hub keeps looking." };
    if (may) return stop("YouTube doesn't show this video any more. Somebody may have deleted it there."); g.leave(g.step); if (s.more) return { wait: now }; throw new Plain(`This video isn't on YouTube any more. Somebody may have deleted it there. Look on ${g.account.name} first, then try again to put it up once more.`);
  }
  if (isOut(v, w.see === "unlisted")) {
    // Out at the time from before it was moved, or with the file from before.
    if (goes != null && (goes !== at ? now < at : other(s, w))) return loose;
    return finish(g, yt, s, v, w);
  }
  /* From here on it is private. */
  const { uploadStatus: is, failureReason: why } = v.status, broke = is === "rejected" ? refused(v.status.rejectionReason, g.account.name) : is === "failed" ? new Plain(why === "emptyFile" || why === "tooSmall" ? "YouTube says the video file is empty or broken. Upload it again as a new version." : "YouTube can't read this video file. Export it again as an MP4 (H.264) and upload it as a new version.") : null;
  if (broke) {
    if (from != null) {
      const no = denied(g, last); s = g.step as S;
      // YouTube couldn't use it. People can do something about that, so they hear it soon, also when it may be out.
      if (may) { if (broke instanceof Lost) throw broke; return no < 90 * SEC ? { wait: now + 20 * SEC, state: "checking" } : stop(broke.message); }
      // Somebody said "once more", but the first one may be out all the same. It is only thrown away when YouTube has said for a quarter of an hour that it is broken.
      if (no < SURE) return { wait: now + 30 * SEC, state: "checking", note: once };
    }
    if (is === "failed") { g.leave({ id }); if (s.more) return { wait: now }; if (why === "uploadAborted" && (s.n ?? 0) < 3) { g.save({ n: (s.n ?? 0) + 1 } satisfies S); return { wait: now }; } throw broke; }
    if (s.file !== w.file) { g.leave({ id }); return { wait: now }; }
    // It stays there without a time, so people can read why in YouTube Studio. The hub forgets it: trying again puts it up afresh.
    if (s.goes != null) try { await quiet(yt, v); } catch (x) { if (!(x instanceof Trouble) || x.retry) throw x; }
    g.save({}, "preparing"); if (s.more) return { wait: now }; throw broke;
  }
  if (from == null) { notDenied(g); s = g.step as S; }
  if (s.asked) {
    // Asked, and it isn't public. YouTube gets a moment; after that it is asked again, for the same video.
    const since = now - s.asked, asks = s.asks ?? 1, next = [30 * SEC, 2 * MIN, 5 * MIN][asks - 1], late = now - from! > 2 * MIN;
    if (s.more && since >= SURE) { g.save({ ...s, ...NO_TIME, asks: undefined, more: undefined }, "preparing"); return { wait: now }; }
    // The very same video can be asked for again at any moment.
    if (s.more && g.yes && !g.late && now >= at && !other(s, w)) return putOut(g, yt, { ...s, more: undefined }, v, w, 1);
    if (!s.more && s.said === undefined && g.yes && !g.late && next != null && since >= next) return putOut(g, yt, s, v, w, asks + 1);
    if (s.more || now - from! < SURE) return { wait: now + (late ? 30 : 10) * SEC, state: "checking", note: s.more ? once : late ? "YouTube keeps this video private, although the hub asked it to put it out. The hub keeps looking." : undefined };
    return tell(g, s.said ?? (g.yes ? "YouTube keeps this video private, although the hub asked it to put it out. The reason is in YouTube Studio, and you can put it out there." : "Something was changed after the yes, so the hub didn't ask YouTube again."));
  }
  if (!g.yes) return { wait: now + 20 * SEC };

  /** Takes the time off. True: that time came while the hub was at it, so it may have been public for a moment. */
  const clear = async (): Promise<boolean> => { if (s.goes == null) { if (shown != null) await quiet(yt, v); return false; } if (!s.off) g.save({ ...s, off: true }); await quiet(yt, v); if (goes != null && goes <= g.e.now) return true; g.save({ ...(g.step as S), ...NO_TIME }, "preparing"); s = g.step as S; return false; };
  if (s.off) return (await clear()) ? loose : { wait: now };
  if (s.goes != null && near(shown, s.goes) && !s.set) { g.save({ ...s, was: undefined, set: now }); s = g.step as S; }
  if (s.goes === at && s.set && !near(shown, at) && now - s.set > 5 * MIN) {
    // YouTube had our time, and now it says something else: a person did that in YouTube Studio, and theirs stands.
    if ((timeOf(v.snippet.publishedAt) ?? 0) >= at - MIN) return finish(g, yt, s, v, w);
    if (shown != null && now < shown + 3 * SLOW) return { wait: shown > now ? Math.min(shown + 3 * SEC, now + HOUR) : now + MIN, state: "ready", note: `Somebody gave it another time in YouTube Studio: ${niceDay(dayOf(shown, g.e.space.tz))} at ${clockOf(shown, g.e.space.tz)}. The hub leaves that as it is.` };
    if (now < at) { if (await clear()) return loose; throw new Plain("Somebody took the time off in YouTube Studio, so it stays private. Give it a new time here, or put it out there."); }
    // Its time has gone by, so it may be out, and YouTube only doesn't say so yet.
    if (shown != null) return stop("Somebody gave it another time in YouTube Studio, and YouTube didn't put it out then."); if (now >= at + SURE) return stop("YouTube keeps this video private, and has no time for it any more. Somebody may have taken it off in YouTube Studio.");
    if (now >= at + GRACE) return { wait: now + 30 * SEC, state: "checking", note: "YouTube hasn't put this out yet. The hub keeps looking." };
  }
  if (g.late) return (await clear()) ? loose : { wait: now, state: "preparing" };
  if (s.goes === at && now >= at && now < at + (shown != null || s.set ? GRACE : MIN)) return { wait: now + (now < at + MIN ? 5 : 20) * SEC, state: "checking", note: now > at + 2 * MIN ? "YouTube is slow to put it out. The hub keeps looking." : undefined };

  // Another file, or a cover that has to go: YouTube can't change those, so it goes up again. First the time comes off this one.
  if (s.file !== w.file || (s.cover && !w.cover)) { if (await clear()) return loose; g.leave({ id: s.id }); return { wait: now }; }
  if (s.words !== w.words) { await setWords(yt, v, w); g.save({ ...s, words: w.words }); return { wait: now }; }

  // When YouTube is far too slow, the hub puts it out itself. It isn't made private first, because it may be out by now.
  const mine = s.goes === at && !!s.set, slowly = ran && w.see === "public", timer = !ran && w.see === "public" && !s.own && at - now <= DAY && (mine || at - now >= CLOSE);
  if (!timer && !slowly && s.goes != null) return (await clear()) ? loose : { wait: now };
  if ((timer && !mine) || (s.ai !== w.ai && !slowly)) {
    if ((s.asks ?? 0) > 4) { if (await clear()) return loose; g.save({ ...s, own: true, asks: undefined }); return { wait: now }; }
    // The old time counts until YouTube says it has the new one.
    if (timer && s.goes !== at) g.save({ ...s, goes: at, was: s.goes == null ? undefined : Math.min(s.goes, s.was ?? s.goes), set: undefined }, "ready");
    let r: Partial<Video["status"]>; try { r = await setStatus(yt, v, { see: "private", ai: w.ai, ...(timer ? { at } : {}) }); }
    // It was public once: then YouTube never takes a time again.
    catch (x) { if (!timer || !(x instanceof Trouble) || x.reason !== "invalidPublishAt") throw x; s = g.step as S; if (await clear()) return loose; g.save({ ...s, own: true }); return { wait: now }; }
    s = g.step as S; const sure = !timer || near(timeOf(r.publishAt), at); g.save({ ...s, ai: w.ai, ...(!timer ? {} : sure ? { was: undefined, set: g.e.now, asks: undefined } : { asks: (s.asks ?? 0) + 1 }) }); return { wait: sure ? now : now + 15 * SEC };
  }

  const ready = processed(v), short = isShort(v, g.version) ?? g.post.kind === "short", cover = w.cover && s.cover !== w.cover && s.no !== w.cover ? w.cover : null, note = noteOf(s, w);
  // A Short takes a cover only when YouTube has finished with the video.
  if (cover && (ready || !short)) { await setCover(g, yt, s, cover); return { wait: g.e.now }; }
  if (w.list && s.list !== w.list) { await addToList(g, yt, s, w.list); return { wait: g.e.now }; }
  const soon = now + (age < 3 * MIN ? 10 : age < 15 * MIN ? 30 : 120) * SEC, slow = age > 20 * MIN ? "YouTube is still working on this video." : undefined;
  if (now < at) {
    if (!ready) return { wait: Math.min(timer ? at + 3 * SEC : at, soon), state: "ready", note: slow ?? note };
    // Two last looks, so there is still time when something is wrong: the first is early enough to be sure that a video is really gone.
    return { wait: timer ? (at - now > SURE + 12 * MIN ? at - SURE - SLOW : at - now > 12 * MIN ? at - SLOW : at + 3 * SEC) : at - now > DAY ? at - 3 * HOUR : at, state: "ready", note };
  }
  /* Its time, and the hub is the one who puts it out. */
  if (w.see === "private") return finish(g, yt, s, v, w);
  if (!ready && now < Math.max(at, s.made ?? at) + 30 * MIN) return { wait: soon, note: age > 3 * MIN ? "YouTube is still working on this video. It goes out as soon as that is done." : note };
  return putOut(g, yt, s, v, w, 1);
}
/** The one request that makes it public. YouTube's answer says what the video is now. */
async function putOut(g: Going, yt: Google, s: S, v: Video, w: Wanted, asks: number): Promise<Next> {
  // Its own time on YouTube has come: then that was the first time it was asked for.
  const { now } = g.e, first = s.first ?? s.asked ?? (s.goes != null && s.goes <= now ? s.goes : now); g.save({ ...s, ...NO_TIME, first, asked: now, asks }, "sending"); let r: Partial<Video["status"]>;
  try { r = await setStatus(yt, v, { see: w.see, ai: w.ai }); }
  catch (x) {
    if (!(x instanceof Trouble) || x.status >= 500 || x.status === 408) throw x;
    // A clear no. When it was never asked for before, nothing has changed, and nobody has to wonder. Otherwise it says nothing: one before it may have got through, and then this is what YouTube says about a video that is out.
    if (first === now) { g.save({ ...(g.step as S), first: undefined, asked: undefined, asks: undefined }); throw x; } if (x.retry) throw x; g.save({ ...(g.step as S), said: x.message }); return { wait: g.e.now + 20 * SEC, state: "checking" };
  }
  return r.privacyStatus === w.see ? finish(g, yt, g.step as S, { ...v, status: { ...v.status, ...r } }, w) : { wait: g.e.now + 10 * SEC, state: "checking" };
}

/** Something small that didn't work, as long as it is still about what is wanted. */
const noteOf = (s: S, w: Wanted) => (s.why && ((s.no && s.no === w.cover) || (s.list && s.list === w.list)) ? s.why : undefined);
/** It is where it should be. */
async function finish(g: Going, yt: Google, s: S, v: Video, w: Wanted): Promise<Next> {
  let note = s.file !== w.file ? BEFORE : noteOf(s, w); const since = s.first ?? s.asked ?? s.goes ?? g.now;
  if (g.yes && w.cover && s.cover !== w.cover && s.no !== w.cover) {
    if (processed(v)) { await setCover(g, yt, s, w.cover); return { wait: g.e.now, state: "checking" }; }
    if (g.now < since + 40 * MIN) return { wait: g.now + (g.now < since + SLOW ? 20 : 60) * SEC, state: "checking", note: "It is out. Its cover follows as soon as YouTube is done with the video." }; note ??= "It has no cover yet, because YouTube is still working on it. Set the cover in YouTube Studio.";
  }
  // Words that were approved at the very moment YouTube put it out.
  if (g.yes && (s.words !== w.words || s.ai !== w.ai)) try { if (s.words !== w.words) await setWords(yt, v, w); if (s.ai !== w.ai) await setStatus(yt, v, { see: v.status.privacyStatus, ai: w.ai }); g.save({ ...s, words: w.words, ai: w.ai }); }
  catch (x) { if (x instanceof Stopped) throw x; note = "It went out with the words from before the last change. Put the new ones in with YouTube Studio."; }
  const said = timeOf(v.snippet.publishedAt) ?? 0, at = v.status.privacyStatus !== "unlisted" && said > (s.made ?? 0) + 30 * SEC ? said : since;
  return { done: { externalId: v.id, link: linkOf(v, g.version, g.post.kind), at: Math.min(at, g.e.now), note } };
}
function refused(reason: string | undefined, name: string): Error {
  if (reason === "uploaderAccountSuspended" || reason === "uploaderAccountClosed") return new Lost(`YouTube has closed or suspended ${name}. Look in YouTube Studio for its message, and connect it again when that is sorted.`);
  return new Plain(reason === "duplicate" ? "YouTube refused this video, because the same one is on the channel already. Look in YouTube Studio for the other one." : reason === "length" ? `This video is too long for ${name}. Verify the channel at youtube.com/verify, then try again.` : reason === "copyright" || reason === "claim" ? "YouTube blocked this video for copyright. Look in YouTube Studio for what it found, and upload a version without it." : "YouTube refused this video: it says it breaks its rules. Look in YouTube Studio for the reason.");
}

/** 50 units. A cover YouTube doesn't take never stops the post: it goes out without, and people are told. */
async function setCover(g: Going, yt: Google, s: S, id: string) {
  const f = g.e.t.files.get(id), file = f?.state === "ready" ? await g.e.bucket.head(f.key) : null, skip = (why: string) => g.save({ ...s, no: id, why, tries: undefined });
  if (!f || !file) return skip("It has no cover: the picture is missing. Set one in YouTube Studio."); if (!/^image\/(jpeg|png)$/.test(f.type)) return skip("It has no cover: YouTube only takes JPG and PNG. Set one in YouTube Studio."); if (file.size > 50 * 1024 ** 2) return skip("It has no cover: the picture is over 50 MB. Set a smaller one in YouTube Studio.");
  try { await yt.call("POST", `${UPLOAD}/thumbnails/set`, { q: { videoId: s.id }, headers: { "content-type": f.type }, body: () => piece(g.e, f.key, 0, file.size) }); }
  catch (x) {
    if (x instanceof Lost || x instanceof Stopped) throw x; const t = x instanceof Trouble ? x : null, tries = (s.tries ?? 0) + 1;
    if (!t || (t.retry && t.reason !== "quotaExceeded" && tries < 4)) { if (tries >= 4) return skip("YouTube didn't take the cover. Set it in YouTube Studio."); g.save({ ...s, tries }); throw t ?? x; }
    return skip(t.status === 403 && t.reason !== "quotaExceeded" ? "YouTube didn't take the cover: this channel may not set its own yet. Verify it at youtube.com/verify, or set the cover in YouTube Studio." : t.reason === "invalidImage" || t.reason === "mediaBodyRequired" ? "YouTube couldn't read the cover. Set one in YouTube Studio." : "YouTube didn't take the cover. Set it in YouTube Studio.");
  }
  const { no: _no, why: _why, tries: _tries, ...rest } = s; g.save({ ...rest, cover: id } satisfies S);
}
/** 1 unit to look, 50 to add it. Looked first, so it is never in the list twice. */
async function addToList(g: Going, yt: Google, s: S, list: string) {
  let why: string | undefined; const url = `${API}/playlistItems`;
  try { if (!/^[\w-]{10,60}$/.test(list)) why = "It isn't in the playlist: that isn't a playlist of this channel. Add it in YouTube Studio."; else if (!(await yt.call<{ items?: unknown[] }>("GET", url, { q: { part: "id", playlistId: list, videoId: s.id, maxResults: 1 } })).items?.length) await yt.call("POST", url, { q: { part: "snippet" }, json: { snippet: { playlistId: list, resourceId: { kind: "youtube#video", videoId: s.id } } } }); }
  catch (x) { if (!(x instanceof Trouble) || (x.retry && x.reason !== "quotaExceeded" && (s.tries ?? 0) < 3)) { if (x instanceof Trouble) g.save({ ...s, tries: (s.tries ?? 0) + 1 }); throw x; } why = "YouTube didn't put it in the playlist. Add it in YouTube Studio."; }
  g.save({ ...s, list, tries: undefined, ...(why && !s.why ? { why } : {}) });
}

/* ------------------------------------------------------------ taking back */
/**
 * YouTube shows no such video. One answer like that proves nothing: with a time on it, it would go out with nobody there to see it. So it is made private without a
 * look, and it is only gone when YouTube has said so for a quarter of an hour without a break. Even then the hub keeps an eye on it.
 */
async function missing(e: Engine, yt: Google, s: S): Promise<"private" | "gone" | { step: Step; again: number }> {
  const goes = goesAt(s), denies = s.denies ?? e.now, sure = goes == null ? e.now - (s.made ?? 0) >= SLOW : e.now - Math.max(denies, goes <= e.now ? goes : 0) >= SURE;
  // 50 units, so only the first time, around its time, and at the end.
  if (s.gone ? near(goes, e.now) : s.denies == null || sure || near(goes, e.now)) try { await quiet(yt, { id: s.id!, status: {} } as Video); return "private"; } catch (x) { if (!(x instanceof Trouble) || x.status !== 404) throw x; }
  return sure ? "gone" : { step: { ...s, denies }, again: e.now + 30 * SEC };
}
const live = (v: Video, at: number | null) => ({ externalId: v.id, link: linkOf(v, null, "short"), at: at ?? undefined });
export const youtube: Adapter = {
  advance, numbers,
  maybeLive: (s) => !!(s as S).asked,
  goesAt: (s) => goesAt(s as S),
  old: (g) => { const s = g.step as S, w = wanted(g); return s.goes != null && (other(s, w) || s.words !== w.words || s.ai !== w.ai); },
  where: (s) => ((s as S).id ? studio((s as S).id!) : null),
  async hold(e, a, login, step, since, save) {
    const yt = new Google(e, a, login as unknown as Login), s = step as S, { goes: _g, was: _w, set: _s, off: _o, asked, denies: _d, ...rest } = s; if (!s.id) return { step: rest };
    const v = await look(yt, s.id), out = !!v && isOut(v, !!asked), at = out ? timeOf(v.snippet.publishedAt) : null, goes = goesAt(s) ?? 0, denies = s.denies ?? e.now;
    if (out && at != null && at < since) return { step: rest, live: { ...live(v, at), note: BEFORE } };
    // The hub has touched nothing yet, so a person made it private again.
    if (!out && !s.off && wasOut(s, v)) return { step: { ...rest, own: true } };
    // Its time came while there still was a yes. Then it may be out, as it should be, and YouTube only doesn't say so yet. With that time still on it, it isn't.
    if (!out && !s.off && goes <= e.now && goes <= since && !v?.status.publishAt && e.now - Math.max(denies, goes) < SURE) return { step: { ...s, denies }, again: e.now + 20 * SEC };
    // YouTube has shown nothing of it for a quarter of an hour, and it had its yes when its time came. So it may well be out, and that would be right: from here on it is looked for like anything the hub asked for, and people hear where to look.
    if (!v && !s.off && goes <= e.now && goes <= since) return { step: { ...rest, first: goes, asked: goes, denies }, again: e.now };
    if (!s.off) save({ ...s, off: true });
    // Also when the look says there is no time on it: that can be a minute old. And its time may have come between the look and this.
    if (v) { await quiet(yt, v); return out || (goes <= e.now && wasOut(s, await look(yt, s.id))) ? { step: { ...rest, own: true }, hidden: true } : { step: rest }; }
    const is = await missing(e, yt, { ...s, off: true }); if (is === "gone") return { step: {}, left: { ...s, off: true, denies, gone: true } };
    return is !== "private" ? is : goes <= e.now ? { step: { ...rest, own: true }, hidden: true } : { step: rest };
  },
  async tidy(e, a, login, step, keepLive) {
    const yt = new Google(e, a, login as unknown as Login), s = step as S; let id = s.id;
    if (!id) {
      // The last piece may have arrived without an answer. Then there is a video, and YouTube says which.
      if (!s.up) return; let to: string; try { to = unseal<string>(e.env.HUB_SECRET, sealedFor(a), s.up.to); } catch { return; }
      const r = await yt.raw("PUT", to, { headers: { "content-range": `bytes */${s.up.bytes}` } }); if (r.status >= 500) throw await yt.trouble(r); if (r.ok) id = ((await jsonOf(r)) as { id?: string }).id; if (!id) return;
    }
    // It was asked for a moment ago, or its time there has just come. Then it may be out, and YouTube only doesn't show it yet.
    const v = await look(yt, id), goes = goesAt(s), due = v && timeOf(v.status.publishAt), from = s.asked ?? (goes != null && goes <= e.now ? goes : null), wait = () => { if (from != null && e.now - Math.max(from, s.denies ?? 0) < SURE) throw new Plain("YouTube doesn't say whether it is out.", true); };
    if (!v) {
      wait(); if (keepLive && !(goes != null && goes > e.now)) throw new Plain("YouTube doesn't show the video.", true); const is = await missing(e, yt, { ...s, id });
      if (is === "gone") return goes == null ? undefined : { left: { ...s, id, gone: true } }; if (is !== "private") return is; if (from != null) return { hidden: true };
      // It is there, and it can't go out any more. What is left is to clear it away.
      if (goes != null) return { step: { ...s, ...NO_TIME, id }, again: e.now + 30 * SEC }; throw new Plain("YouTube doesn't show the video yet.", true);
    }
    if (isOut(v, !!s.asked)) { if (keepLive) return { live: live(v, timeOf(v.snippet.publishedAt)) }; await quiet(yt, v); return { hidden: true }; }
    // They took it over themselves, and gave it a time in YouTube Studio.
    if (keepLive && due != null && !near(due, s.goes)) return;
    // Its time is close, or has just come: that comes off first, or it could go out between two requests, with nobody the wiser.
    if (goes != null && due != null && due - e.now < CLOSE) { await quiet(yt, v); if (due <= e.now && wasOut(s, await look(yt, id))) return { hidden: true }; } else wait();
    const r = await yt.raw("DELETE", `${API}/videos`, { q: { id } }); if (!r.ok && r.status !== 404) throw await yt.trouble(r);
  },
};
