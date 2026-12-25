/**
 * A Facebook Page: Reels, longer videos, and posts with one or more pictures.
 *
 * Everything goes up ahead, where nobody can see it. The hub keeps the time itself: Facebook could, but it is written nowhere how to take a time
 * off again, and a post that was cancelled must not go out.
 *
 * Why nothing goes out twice: whatever goes out has a number before it goes out, and only that one is ever asked for.
 *   A Reel or a video   an upload that is started once. The last request finishes it, and Facebook finishes one upload once.
 *   Pictures            a hidden post, made ten minutes before. At its time it is shown. Showing it twice is showing it once.
 * When an answer is missing, the hub looks at that very number first. And a "yes" isn't believed either until the post can be seen: until then, and as long
 * as Facebook shows something else, nothing is thrown away and nothing new is made (./once.ts).
 *
 * Facebook works on a video only after the last request, so a Reel is there a minute or two after its time.
 */
import { hashed, token } from "../../lib/secret";
import type * as T from "../../../shared/types";
import type { Engine } from "../engine";
import { Lost, Plain, type Adapter, type Going, type Next, type Undone } from "../platform";
import { GRAPH, isId, Meta, NotAllowed, rest, says, Trouble, UPLOADS, VIDEOS, type Login } from "./graph";
import { pageNumbers } from "./meta-numbers";
import { BEFORE, denied, notDenied, sinceTold, SURE, tell, type Told } from "./once";

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN, MB = 1024 ** 2;
/** When the hub starts, and when it makes the hidden post. */
const EARLY = 40 * MIN, HIDDEN = 10 * MIN;
/** Facebook throws away pictures nobody used after a day. The hub starts over before that. */
const KEEPS = 20 * HOUR;
/** How many pieces of a long video, and how many pictures, in one step. */
export const PIECES = 2; const AT_ONCE = 5;

/** What the hub writes down about one post. */
interface S extends Told {
  /** Which files are up there. */ file?: string; since?: number; /** How often it had to start over. */ n?: number;
  /** The video, and whether Facebook has all of it. `got`: when Facebook was asked to fetch it. */ id?: string; up?: boolean; got?: number;
  /** A long video goes in pieces: which upload, how big, and where the next piece starts and ends. */ session?: string; bytes?: number; from?: number; to?: number;
  /** The pictures, and the hidden post they are in. `making`: it was asked for, and there was no answer yet. */ photos?: string[]; making?: number; post?: string; /** A print of the words it has. */ words?: string;
  /** Facebook doesn't show a hidden post later, so this one is posted at its time. `tried`: when that was first asked for. */ direct?: boolean; tried?: number;
  /** The cover it has. The one Facebook didn't take before it was out, the one it didn't take at all, and why. */ cover?: string; early?: string; no?: string; why?: string; tries?: number;
  /** When the hub asked for it to go out: the first time, and the last, and how often. */ first?: number; asked?: number; asks?: number;
  /** How many of those Facebook didn't refuse. A "yes" stays counted, just like no answer at all: from the first one on it may be out. */ open?: number;
  /** The last one never got an answer. */ mute?: boolean; /** Why Facebook refused one, after another that may have got through. */ said?: string;
}
/** Nobody asked for it to go out, or Facebook refused every time. */
const NEVER = { first: undefined, asked: undefined, asks: undefined, open: undefined, mute: undefined, said: undefined, more: undefined, denies: undefined } as const;
type Phase = { status?: string; publish_status?: string; publish_time?: string | number; error?: { code?: number }; errors?: { code?: number }[] };
interface Video { id?: string; status?: { video_status?: string; uploading_phase?: Phase; processing_phase?: Phase; publishing_phase?: Phase }; permalink_url?: string; published?: boolean }
interface Post { id?: string; is_published?: boolean; permalink_url?: string; created_time?: string; attachments?: { data?: Attached[] } }
interface Attached { target?: { id?: string }; subattachments?: { data?: Attached[] } }
const MISSING = "A file is missing. Upload it again as a new version.", DELETED = "This post isn't on Facebook any more, and it never went out. Somebody may have deleted it there. Try again to make it once more.", CHANGED = "Something was changed after the yes, so the hub didn't ask Facebook again.", LOSES = "Facebook keeps losing this video. Upload it again as a new version, or post it by hand.", NO_VIDEO = "Facebook can't use this video file. Export it again as an MP4 (H.264, with AAC sound) and upload it as a new version.";
export const timeOf = (s: string | number | undefined) => { const t = typeof s === "number" ? s * 1000 : Date.parse((s ?? "").replace(/([+-]\d\d)(\d\d)$/, "$1:$2")); return Number.isNaN(t) ? null : t; };
export const facebookLink = (s: string | undefined | null) => { const u = !s ? null : s.startsWith("/") ? `https://www.facebook.com${s}` : s; return u && /^https:\/\/([a-z0-9-]+\.)*facebook\.com\//.test(u) ? u : null; };
export const videoLink = (id: string, reel: boolean) => (reel ? `https://www.facebook.com/reel/${encodeURIComponent(id)}` : `https://www.facebook.com/watch/?v=${encodeURIComponent(id)}`);
/** Every picture and video a post has in it. */
export const insideOf = (p: Post): string[] => (p.attachments?.data ?? []).flatMap((a) => [a.target?.id, ...(a.subattachments?.data ?? []).map((x) => x.target?.id)]).filter(isId);

const wanted = (g: Going) => ({ reel: g.post.kind === "short", file: g.version.files.join(","), text: g.text.text, title: g.text.title.trim(), words: hashed(g.text.text).slice(0, 16), ai: g.options.ai === true, cover: g.post.kind === "static" ? null : g.video.coverId });
type Wanted = ReturnType<typeof wanted>;

async function advance(g: Going): Promise<Next> {
  const fb = new Meta(g.e, g.account, g.login as unknown as Login), w = wanted(g), { now, at } = g; let s = g.step as S, stills = g.post.kind === "static"; if (s.asked) { s = sinceTold(g) as S; return stills ? afterPost(g, fb, s, w) : afterVideo(g, fb, s, w); } if (!g.yes) return { wait: now + 20 * SEC };
  // Other files, or too old by the time it is needed: that one is cleared away, and it starts again. Nobody has seen it.
  if (s.file && (s.file !== w.file || Math.max(now, at) - (s.since ?? 0) > KEEPS)) { if (s.id || s.post || s.making) g.leave(g.step); else g.save({}, "preparing"); return { wait: now }; }
  if (!s.file) {
    if (at - now > EARLY + 5 * MIN) return { wait: at - EARLY }; if (!g.files.length || g.files.length !== g.version.files.length) throw new Plain(MISSING);
    g.save({ ...(s.n ? { n: s.n } : {}), ...(s.direct ? { direct: true } : {}), file: w.file, since: now } satisfies S, "preparing"); s = g.step as S;
  }
  return stills ? pictures(g, fb, s, w) : video(g, fb, s, w);
}
/** It starts over, but not for ever. What was made is cleared away, also a hidden post that may have been made without an answer; nobody has seen it. */
function over(g: Going, s: S, why: string, more: Partial<S> = {}): Next {
  const n = (s.n ?? 0) + 1; if (s.id || s.post || s.making) g.leave(g.step); if (n > 4) { g.save({}, "preparing"); throw new Plain(why); } g.save({ n, ...more } satisfies S, "preparing"); return { wait: g.now + rest(n, g.now >= g.at) };
}

/* ------------------------------------------------------------ asking for it to go out */
/** Written down before the one request that makes it public. The engine looks at the yes and the time once more in here. */
const asking = (g: Going, s: S): S => { const now = g.e.now; g.save({ ...s, asked: now, first: s.first ?? now, asks: (s.asks ?? 0) + 1, open: (s.open ?? 0) + 1, mute: true }, "sending"); return g.step as S; };
/** A clear no to this one. With everything else it may have been done. */
const isNo = (x: unknown): x is Error => x instanceof Lost || (x instanceof Trouble && x.sure), ended = (x: Error) => x instanceof Lost && !(x instanceof NotAllowed);
/** Facebook refused this one, and that says nothing: another one may have got through, and "no" is also what something gets that is out already. So the hub looks. The reason is kept for when it isn't out. */
function doubt(g: Going, s: S, x: Error): Next {
  const good = ended(x) || (x instanceof Trouble && x.retry); g.save({ ...s, mute: undefined, ...(good ? {} : { said: /\(number \d|can't find this/.test(x.message) ? "" : x.message }) }); if (ended(x)) throw x; return { wait: g.e.now + 20 * SEC, state: "checking" };
}
/** Somebody looked and said "once more", and a quarter of an hour after it was last asked for it still isn't out. What Facebook has goes again. When that is no use any more, it starts from the beginning. */
function onceMore(g: Going, s: S, w: Wanted, usable: boolean): Next {
  if (usable && s.file === w.file) { g.save({ ...s, ...NEVER }, "preparing"); return { wait: g.now }; } g.leave(g.step); if (s.direct) g.save({ direct: true } satisfies S, "preparing"); return { wait: g.now };
}

/* ------------------------------------------------------------ Reels and videos */
async function video(g: Going, fb: Meta, s: S, w: Wanted): Promise<Next> {
  const { now, at } = g, f = g.files[0]; if (!s.up) { if (!f) throw new Plain(MISSING); return w.reel ? fetched(g, fb, s, f) : pieces(g, fb, s, f); }
  if (w.cover && s.cover !== w.cover && s.no !== w.cover && s.early !== w.cover) { await setCover(g, fb, s, w.cover, false); return { wait: g.e.now }; }
  if (now < at) {
    if (at - now > 12 * MIN) return { wait: at - 10 * MIN, state: "ready" };
    // One last look, so there is still time when something is wrong.
    if (at - now > MIN) { const v = await gone(look(fb, s.id!)), x = v && stateOf(v); if (!x || x.is === "bad") return over(g, s, !x || x.gone ? LOSES : NO_VIDEO); } return { wait: at, state: "ready" };
  }
  return publish(g, fb, s, w);
}
/** A Reel: Facebook gets a link and fetches the file from the hub itself. */
async function fetched(g: Going, fb: Meta, s: S, f: T.FileRow): Promise<Next> {
  if (!s.id) { const r = await fb.call<{ video_id?: string }>("POST", `${fb.me}/video_reels`, { form: { upload_phase: "start" } }); if (!isId(r.video_id)) throw new Trouble("Facebook's answer made no sense.", 0, 0, 500, true); g.save({ ...s, id: r.video_id }); return { wait: g.e.now }; }
  if (s.got) {
    // It was asked before, and there was no answer. Facebook knows whether it has the file.
    const x = (await look(fb, s.id)).status, age = g.now - s.got; if (done(x?.uploading_phase)) { g.save({ ...s, got: undefined, up: true }); return { wait: g.now }; }
    if (x?.video_status === "expired" || x?.video_status === "error" || x?.video_status === "upload_failed") return over(g, s, "Facebook can't get this video from the hub. Upload it again as a new version, or post it by hand."); if (age < 45 * SEC || (x?.uploading_phase?.status === "in_progress" && age < 10 * MIN)) return { wait: g.now + 15 * SEC };
  }
  g.save({ ...s, got: g.e.now }); s = g.step as S;
  try { await fb.call("POST", `${UPLOADS}/${s.id}`, { headers: { file_url: g.e.link(f, 2) }, seconds: 170 }); }
  catch (x) { if (x instanceof Trouble && !x.retry && x.code === 6000) return over(g, s, "Facebook can't take in this video file. Export it again as an MP4 (H.264, with AAC sound) and upload it as a new version."); throw x; }
  g.save({ ...s, got: undefined, up: true }); return { wait: g.e.now };
}
/** A longer video goes from our storage to Facebook in pieces. Facebook says how big they are. */
async function pieces(g: Going, fb: Meta, s: S, f: T.FileRow): Promise<Next> {
  const { e } = g, url = `${VIDEOS}/${fb.me}/videos`, num = (v: unknown) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
  if (!s.session) {
    const file = await e.bucket.head(f.key); if (!file) throw new Plain(MISSING); const r = await fb.call<{ upload_session_id?: string; video_id?: string; start_offset?: string; end_offset?: string }>("POST", url, { form: { upload_phase: "start", file_size: file.size } }), from = num(r.start_offset), to = num(r.end_offset);
    if (!isId(r.upload_session_id) || !isId(r.video_id) || from == null || to == null) throw new Trouble("Facebook's answer made no sense.", 0, 0, 500, true); g.save({ ...s, session: r.upload_session_id, id: r.video_id, bytes: file.size, from, to }); return { wait: e.now };
  }
  // Big files go one at a time, or two of them would hold up everything else.
  if (e.busy.has("bytes")) return { wait: g.now + 10 * SEC }; e.busy.add("bytes");
  try {
    for (let i = 0; i < PIECES; i++) {
      const from = s.from ?? 0, size = (s.to ?? 0) - from; if (from >= s.bytes! || size <= 0) break; if (from + size > s.bytes!) throw new Error("Facebook asked for more than there is"); let next: { start_offset?: unknown; end_offset?: unknown } | null = null, wrong: Trouble | null = null;
      try { next = await fb.call("POST", url, part(e, f.key, from, size, { upload_phase: "transfer", upload_session_id: s.session!, start_offset: String(from) })); }
      catch (x) {
        // The last answer was lost, or a piece was: Facebook says itself where it wants to go on.
        if (!(x instanceof Trouble)) throw x; wrong = x; next = typeof x.data === "string" ? (safe(x.data) as typeof next) : (x.data as typeof next);
      }
      const a = num(next?.start_offset), b = num(next?.end_offset);
      if (a == null || b == null || a < 0 || b < a || b > s.bytes! || (wrong && a === from)) {
        // The same piece once more, and after a few times the whole upload.
        const tries = (s.tries ?? 0) + 1; if (tries > 3 && (!wrong || wrong.code === 6000 || wrong.code === 6001 || wrong.sub === 33)) return over(g, s, "Facebook broke off the upload of this video again and again. Try again later, or post it by hand."); g.save({ ...s, tries }); throw wrong ?? new Trouble("Facebook's answer made no sense.", 0, 0, 500, true);
      }
      g.save({ ...s, from: a, to: b, tries: undefined }); s = g.step as S;
    }
  } finally { e.busy.delete("bytes"); }
  if ((s.from ?? 0) >= s.bytes!) g.save({ ...s, from: undefined, to: undefined, up: true }); return { wait: e.now };
}
const safe = (s: string): unknown => { try { return JSON.parse(s); } catch { return null; } };
/** One piece as a form with a file in it, straight from our storage. It is never in memory as a whole: there are only 128 MB for everything. */
function part(e: Engine, key: string, from: number, size: number, fields: Record<string, string>) {
  const line = `hub${token(12).replace(/\W/g, "")}`, enc = new TextEncoder(), head = enc.encode(`${Object.entries(fields).map(([k, v]) => `--${line}\r\ncontent-disposition: form-data; name="${k}"\r\n\r\n${v}\r\n`).join("")}--${line}\r\ncontent-disposition: form-data; name="video_file_chunk"; filename="piece"\r\ncontent-type: application/octet-stream\r\n\r\n`), tail = enc.encode(`\r\n--${line}--\r\n`);
  return {
    seconds: 170, headers: { "content-type": `multipart/form-data; boundary=${line}` }, body: async (): Promise<BodyInit> => {
      const o = await e.bucket.get(key, { range: { offset: from, length: size } }); if (!o) throw new Plain(MISSING); const all = head.length + size + tail.length;
      if (typeof FixedLengthStream === "undefined") { const b = new Uint8Array(all); b.set(head); b.set(new Uint8Array(await o.arrayBuffer()), head.length); b.set(tail, head.length + size); return b; }
      const pipe = new FixedLengthStream(all), put = async (b: Uint8Array, close = false) => { const to = pipe.writable.getWriter(); await to.write(b); if (close) await to.close(); else to.releaseLock(); };
      void (async () => { try { await put(head); await o.body.pipeTo(pipe.writable, { preventClose: true }); await put(tail, true); } catch (x) { await pipe.writable.abort(x).catch(() => undefined); } })(); return pipe.readable;
    },
  };
}
/** 1 question. A video that isn't out yet has its cover, its status and little else. */
async function look(fb: Meta, id: string): Promise<Video> {
  try { return await fb.call<Video>("GET", id, { q: { fields: "status,permalink_url,published" } }); }
  // Only the status is written down in Meta's documents, so the hub can do without the other two.
  catch (x) { if (x instanceof Trouble && x.code === 100 && x.sub !== 33) return fb.call<Video>("GET", id, { q: { fields: "status" } }); throw x; }
}
/** Other words or files than the ones in the hub by now. A cover can still be put right. */
const noteOf = (s: S, w: Wanted) => (s.file !== w.file || (s.words && s.words !== w.words) ? BEFORE : undefined);
const done = (p: Phase | undefined) => p?.status === "complete" || p?.status === "completed";
function stateOf(v: Video): { is: "out"; at: number | null } | { is: "bad"; why: number; gone: boolean } | { is: "busy" | "still" } {
  const s = v.status ?? {}, u = s.uploading_phase, p = s.processing_phase, o = s.publishing_phase, hidden = o?.publish_status === "draft" || o?.publish_status === "scheduled";
  if (!hidden && (o?.publish_status === "published" || done(o) || (s.video_status === "ready" && v.published === true))) return { is: "out", at: timeOf(o?.publish_time) };
  const wrong = [u, p, o].find((x) => x?.status === "error" || x?.publish_status === "error"); if (wrong || ["error", "expired", "upload_failed"].includes(s.video_status ?? "")) return { is: "bad", why: Number(wrong?.errors?.[0]?.code ?? wrong?.error?.code ?? 0), gone: s.video_status === "expired" };
  return { is: s.video_status === "processing" || [p, o].some((x) => x?.status === "in_progress") ? "busy" : "still" };
}
async function publish(g: Going, fb: Meta, s: S, w: Wanted): Promise<Next> {
  s = asking(g, { ...s, words: w.words });
  try {
    if (w.reel) await fb.call("POST", `${fb.me}/video_reels`, { form: { upload_phase: "finish", video_id: s.id, video_state: "PUBLISHED", description: w.text, ...(w.ai ? { is_ai_generated: true } : {}) }, seconds: 90 });
    else await fb.call("POST", `${VIDEOS}/${fb.me}/videos`, { form: { upload_phase: "finish", upload_session_id: s.session, description: w.text, ...(w.title ? { title: w.title } : {}) }, seconds: 90 });
  } catch (x) {
    if (!isNo(x)) throw x; const open = (s.open ?? 1) - 1, v = !open && x instanceof Trouble && x.code === 100 ? await gone(look(fb, s.id!)) : undefined, is = v ? stateOf(v).is : null;
    if (open || is === "out" || is === "busy") return doubt(g, { ...s, open: open || 1 }, x); g.save({ ...s, ...NEVER });
    // It isn't there at all: Facebook throws away what lies around for too long.
    if (v === null) return over(g, g.step as S, LOSES); throw x;
  }
  g.save({ ...s, mute: undefined }); return { wait: g.e.now + 5 * SEC, state: "checking" };
}
async function afterVideo(g: Going, fb: Meta, s: S, w: Wanted): Promise<Next> {
  const { now } = g, age = now - s.asked!, v = await gone(look(fb, s.id!)), x = v && stateOf(v);
  if (v && x?.is === "out") {
    if (g.yes && w.cover && s.cover !== w.cover && s.no !== w.cover) { await setCover(g, fb, s, w.cover, true); return { wait: g.e.now, state: "checking" }; }
    const from = s.first ?? s.asked!; return { done: { externalId: s.id!, link: facebookLink(v.permalink_url) ?? videoLink(s.id!, w.reel), at: x.at != null && x.at >= from - MIN && x.at <= now ? x.at : now, note: noteOf(s, w) ?? (s.no && s.no === w.cover ? s.why : undefined) } };
  }
  const wait = (note: string): Next => ({ wait: now + (age < MIN ? 5 : age < 5 * MIN ? 15 : age < HOUR ? 60 : 300) * SEC, state: "checking", note: age > 5 * MIN ? note : undefined }), once = "The hub makes sure that the first one isn't out. Then it sends it once more.";
  if (x?.is === "busy") { notDenied(g); return wait("Facebook is still working on this video. It goes out as soon as that is done."); }
  const no = denied(g, s.asked!), sure = no >= SURE; s = g.step as S;
  if (x?.is === "bad") {
    // It is not out, and it never will be: Facebook couldn't use the file. People can do something about that, so they hear it soon.
    if (s.more) return sure ? onceMore(g, s, w, false) : wait(once); if (no < 90 * SEC) return wait(""); const why = says({ status: 400, code: 100, sub: x.why, on: "Facebook", name: g.account.name, now, tz: g.e.space.tz }).message;
    return tell(g, x.gone ? "Facebook lost this video before it was out." : /number 100/.test(why) ? NO_VIDEO : why);
  }
  // It lies there and isn't out, although Facebook was asked. One upload goes out once, so the hub may ask for the very same one again: soon when there was no answer, and later when Facebook said yes.
  const next = s.mute ? Math.min(SURE, 90 * SEC * 2 ** ((s.asks ?? 1) - 1)) : SURE;
  if (x && s.said === undefined && g.yes && !g.late && !(s.more && sure) && (s.asks ?? 0) < (s.mute ? 5 : 3) && no >= next) return publish(g, fb, s, w);
  if (!sure) return wait(s.more ? once : x ? "Facebook hasn't put this out yet, although the hub asked it to. The hub keeps looking." : "Facebook doesn't show this video at the moment. The hub keeps looking."); if (s.more) return onceMore(g, s, w, !!x);
  return tell(g, s.said || (!x ? "Facebook doesn't show this video any more." : g.yes ? "Facebook doesn't put this video out, and doesn't say why." : CHANGED));
}
/** A cover Facebook doesn't take never stops the post. Before it is out, Facebook may not want one yet, so it gets a second chance. */
async function setCover(g: Going, fb: Meta, s: S, id: string, out: boolean) {
  const f = g.e.t.files.get(id), skip = (why: string) => g.save({ ...s, no: id, why, tries: undefined }), body = f?.state === "ready" && /^image\/(jpeg|png)$/.test(f.type) && (f.bytes ?? 0) <= 10 * MB ? await g.e.bucket.get(f.key) : null;
  if (!f || !body) return skip("It has no cover of its own, because Facebook only takes a JPG or PNG under 10 MB. You can change it on the Page."); const bytes = await body.arrayBuffer();
  try { await fb.call("POST", `${GRAPH}/${s.id}/thumbnails`, { body: () => { const d = new FormData(); d.set("is_preferred", "true"); d.set("source", new Blob([bytes], { type: f.type }), f.type === "image/png" ? "cover.png" : "cover.jpg"); return d; } }); }
  catch (x) {
    if (x instanceof Lost && !(x instanceof NotAllowed)) throw x; const tries = (s.tries ?? 0) + 1;
    // When it is time, the post doesn't wait for its cover.
    if (!(x instanceof Trouble && x.sure) && !(x instanceof NotAllowed) && tries < 4 && (out || g.at - g.e.now > MIN)) { g.save({ ...s, tries }); throw x; } if (!out) return g.save({ ...s, early: id, tries: undefined }); return skip("Facebook didn't take the cover, so it shows a picture from the video. You can change it on the Page.");
  }
  g.save({ ...s, cover: id, early: undefined, no: undefined, why: undefined, tries: undefined });
}

/* ------------------------------------------------------------ pictures */
async function pictures(g: Going, fb: Meta, s: S, w: Wanted): Promise<Next> {
  const { e, now, at } = g; let have = s.photos ?? [];
  if (have.length < g.files.length) {
    // One by one, and hidden. A picture that got lost on the way is simply sent again.
    try { for (const f of g.files.slice(have.length, have.length + AT_ONCE)) { const r = await fb.call<{ id?: string }>("POST", `${fb.me}/photos`, { form: { url: e.link(f, 2), published: false }, seconds: 90 }); if (!isId(r.id)) throw new Trouble("Facebook's answer made no sense.", 0, 0, 500, true); have = [...have, r.id]; g.save({ ...s, photos: have, tries: undefined }); s = g.step as S; } }
    // "Missing or invalid image": that is also what it says when it couldn't get to the hub, so it gets a few more goes.
    catch (x) { const tries = (s.tries ?? 0) + 1; if (!(x instanceof Trouble) || x.retry || !(x.code === 324 || x.sub === 1366046) || tries > 4) throw x; g.save({ ...s, tries }); return { wait: e.now + rest(tries, now >= at) }; }
    return { wait: e.now };
  }
  const inside = Object.fromEntries(have.map((id, i) => [`attached_media[${i}]`, JSON.stringify({ media_fbid: id })]));
  if (s.direct) return now < at ? { wait: at, state: "ready" } : postNow(g, fb, s, w, inside);
  if (!s.post) {
    if (at - now > HIDDEN + 2 * MIN) return { wait: at - HIDDEN, state: "ready" };
    // Asked for, and no answer. Facebook's list can be a minute behind, so the hub looks for as long as there is time, before it makes another one.
    const before = s.making; if (before) { const p = await inFeed(fb, have, before); if (p) { g.save({ ...s, making: undefined, post: p.id, words: undefined }); return { wait: now }; } if (now - before < (at - now > 3 * MIN ? 3 * MIN : 40 * SEC)) return { wait: now + 15 * SEC }; }
    g.save({ ...s, making: e.now }); s = g.step as S; let r: { id?: string };
    try { r = await fb.call("POST", `${fb.me}/feed`, { form: { message: w.text, published: false, ...inside } }); }
    // The pictures are in a hidden post already, one the hub never heard about. Nobody can see that one, so it starts again with new ones.
    catch (x) { if (x instanceof Trouble && x.sure && x.code === 100 && (before || x.sub === 1366051 || x.sub === 33)) return over(g, s, "Facebook keeps losing the pictures of this post. Try again later, or post it by hand."); if (x instanceof Lost || (x instanceof Trouble && x.sure)) g.save({ ...s, making: undefined }); throw x; }
    if (!isId(r.id)) throw new Trouble("Facebook's answer made no sense.", 0, 0, 500, true); g.save({ ...s, making: undefined, post: r.id, words: w.words }); return { wait: e.now };
  }
  if (s.words !== w.words) { if (!(await gone(fb.call("POST", s.post, { form: { message: w.text } })))) { g.save({}, "preparing"); throw new Plain(DELETED); } g.save({ ...s, words: w.words }); return { wait: e.now }; }
  return now < at ? { wait: at, state: "ready" } : show(g, fb, s);
}
/** A post with these very pictures in it, hidden or not. */
async function inFeed(fb: Meta, photos: string[], from: number): Promise<Post | null> {
  const l = (await fb.call<{ data?: Post[] }>("GET", `${fb.me}/feed`, { q: { fields: "id,is_published,permalink_url,created_time,attachments{target{id},subattachments{target{id}}}", since: Math.floor((from - 5 * MIN) / 1000), limit: 25 } })).data ?? []; return l.find((p) => isId(p.id) && insideOf(p).some((x) => photos.includes(x))) ?? null;
}
/** The hidden post is shown. It is one post, whatever happens to the answer. */
async function show(g: Going, fb: Meta, s: S): Promise<Next> {
  s = asking(g, s);
  try { await fb.call("POST", s.post!, { form: { is_published: true } }); }
  catch (x) {
    // Facebook may not do this for this post, and then it goes another way. But that throws this one away, so the hub looks first whether it is out.
    if (!isNo(x)) throw x; const open = (s.open ?? 1) - 1, other = x instanceof NotAllowed || (x instanceof Trouble && x.code === 100), p = !open && other ? await gone(fb.call<Post>("GET", s.post!, { q: { fields: "is_published" } })) : null;
    if (open || p?.is_published) return doubt(g, { ...s, open: open || 1 }, x); g.save({ ...s, ...NEVER }); if (!other) throw x;
    if (!p) { g.save({}, "preparing"); throw new Plain(DELETED); } g.leave(g.step); g.save({ direct: true } satisfies S, "preparing"); return { wait: g.e.now };
  }
  g.save({ ...s, mute: undefined }); return { wait: g.e.now + 2 * SEC, state: "checking" };
}
/** The other way: one request that makes the post and shows it. When its answer is lost, the hub only looks. It never sends it again by itself. */
async function postNow(g: Going, fb: Meta, s: S, w: Wanted, inside: Record<string, string>): Promise<Next> {
  // Facebook refused it a moment ago. Another one is only made after a look, whatever it said.
  const before = s.tried ? await inFeed(fb, s.photos ?? [], s.tried) : null; s = asking(g, { ...s, words: w.words, tried: s.tried ?? g.e.now, ...(before ? { post: before.id } : {}) }); if (before) return { wait: g.e.now, state: "checking" }; let r: { id?: string };
  try { r = await fb.call("POST", `${fb.me}/feed`, { form: { message: w.text, ...inside }, seconds: 90 }); } catch (x) { if (isNo(x)) g.save({ ...s, ...NEVER }); throw x; }
  g.save({ ...s, mute: undefined, ...(isId(r.id) ? { post: r.id } : {}) }); return { wait: g.e.now + 2 * SEC, state: "checking" };
}
async function afterPost(g: Going, fb: Meta, s: S, w: Wanted): Promise<Next> {
  const { now } = g, age = now - s.asked!; let p: Post | null;
  if (s.post) p = await gone(fb.call<Post>("GET", s.post, { q: { fields: "is_published,permalink_url,created_time" } })); else { p = await inFeed(fb, s.photos ?? [], s.first ?? s.asked!); if (p) { g.save({ ...s, post: p.id }); s = g.step as S; } }
  // Facebook says it is out. That it is also in the list of what the Page has posted is the proof that people can see it.
  const there = !!s.post && ((await fb.call<{ data?: Post[] }>("GET", `${fb.me}/published_posts`, { q: { fields: "id", limit: 25 } })).data ?? []).some((x) => x.id === s.post);
  if (there || p?.is_published) {
    if (!there && age < 4 * MIN) return { wait: now + 20 * SEC, state: "checking" };
    return { done: { externalId: s.post!, link: facebookLink(p?.permalink_url) ?? `https://www.facebook.com/${s.post}`, at: s.first ?? s.asked!, note: noteOf(s, w) ?? (there ? undefined : "Facebook says it is out, but it isn't in the list of the Page's posts yet. Have a look at it.") } };
  }
  const sure = denied(g, s.asked!) >= SURE; s = g.step as S;
  // It is one post, so the hub may ask to show it again. Not the one that should have been out at once: nobody knows what Facebook did with that.
  const same = !!p && !s.direct, next = [MIN, 2 * MIN, 5 * MIN, 10 * MIN][(s.asks ?? 1) - 1];
  if (same && s.said === undefined && g.yes && !g.late && !(s.more && sure) && next != null && age >= next) return show(g, fb, s);
  if (!sure) return { wait: now + (age < 2 * MIN ? 10 : 30) * SEC, state: "checking", note: age < 2 * MIN ? undefined : s.more ? "The hub makes sure that the first one isn't out. Then it posts it once more." : p ? "Facebook keeps this post hidden, although the hub asked it to show it. The hub keeps looking." : "Facebook doesn't show this post at the moment. The hub keeps looking." };
  if (s.more) return onceMore(g, s, w, same); return tell(g, s.said || (!p ? (s.post ? "Facebook doesn't show this post any more." : "Facebook never said whether it took this post, and the hub doesn't see it on the Page.") : g.yes ? "Facebook keeps this post hidden, although the hub asked it to show it." : CHANGED));
}

/* ------------------------------------------------------------ taking back */
/**
 * What nobody can see is thrown away as far as Facebook lets us; what it doesn't let us stays hidden. What is out stays out: the hub doesn't take things off
 * the Page, people do. So it looks first, also when it never asked for it to go out: somebody may have put a hidden post out there themselves.
 */
async function tidy(e: Engine, a: T.Account, login: Record<string, unknown>, step: Record<string, unknown>): Promise<Undone | void> {
  const s = step as S, fb = new Meta(e, a, login as unknown as Login), id = s.id ?? s.post; let from = s.asked ? Math.max(s.asked, s.denies ?? 0) : -Infinity; if (!id && !s.asked && !s.making) return;
  if (s.post || !id) {
    const p = s.post ? await gone(fb.call<Post>("GET", s.post, { q: { fields: "is_published,permalink_url" } })) : await inFeed(fb, s.photos ?? [], s.first ?? s.asked ?? s.making!); if (p && (p.is_published || (s.asked && p.is_published === undefined))) return { live: { externalId: s.post ?? p.id!, link: facebookLink(p.permalink_url) ?? `https://www.facebook.com/${s.post ?? p.id}`, at: s.first } };
    // The hidden post that was asked for without an answer. Only a list knows it, and that can be behind.
    if (!id && !s.asked) { if (!p) throw new Plain("Facebook doesn't show it.", true); try { await fb.call("DELETE", p.id!); } catch (x) { small(x); } return; }
  }
  // Still at work on it: then it can't be out yet, and it is stopped in time.
  else if (s.asked || s.up) { const v = await gone(look(fb, id)), x = v && stateOf(v); if (x?.is === "busy") from = s.asked ?? -Infinity; if (x?.is === "out") return { live: { externalId: id, link: facebookLink(v!.permalink_url) ?? videoLink(id, !s.session), at: x.at ?? s.first } }; }
  // It may be out all the same, and Facebook only doesn't show it yet.
  if (e.now - from < SURE) throw new Plain("Facebook doesn't say whether it is out.", true); if (!id) return;
  // Its answer to a cancel that got through already: that upload can't be used any more.
  if (s.session && !s.asked) { await fb.call("POST", `${VIDEOS}/${fb.me}/videos`, { form: { upload_phase: "cancel", upload_session_id: s.session } }).catch((x: unknown) => { if (!(x instanceof Trouble && x.code === 6000)) small(x); }); return; }
  // Asked for, and not out: then it can still go out by itself, unless Facebook throws it away now.
  try { await fb.call("DELETE", id); } catch (x) { if (!s.asked) small(x); else if (!(x instanceof Trouble && x.sub === 33)) throw x instanceof Error && ended(x) ? x : new Plain("Facebook may still put it out, and doesn't let the hub stop it.", true); }
}
const gone = async <V>(p: Promise<V>): Promise<V | null> => { try { return await p; } catch (x) { if (x instanceof Trouble && x.sub === 33) return null; throw x; } };
/** Hidden leftovers harm nobody. Only a login that has ended, or a Facebook that doesn't answer, is worth another try. */
const small = (x: unknown) => { if ((x instanceof Lost && !(x instanceof NotAllowed)) || !(x instanceof Error) || (x instanceof Trouble && !x.sure) || !(x instanceof Plain || x instanceof Lost)) throw x; };

export const facebook: Adapter = { advance, maybeLive: (s) => !!(s as S).asked, tidy, numbers: pageNumbers };
