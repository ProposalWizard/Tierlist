/**
 * Looks at saved links: the title, who made it, how long it is and a picture. One job for the whole profile: it takes a few links from the
 * front of the line, keeps everything it learnt in one go (open screens refresh once, not once per link), and comes back for the rest.
 */
import { cleanLink, siteOf } from "../../shared/link";
import { fileRules } from "../core/files";
import { Oops } from "../core/kit";
import { swipeRules } from "../core/swipes";
import type { Engine, Handler } from "./engine";
import { Later, lookAtSome, notHome, type Door, type Looked } from "./lookup";

/** Says plainly what it is. It never pretends to be a person's browser. */
export const AGENT = "Mozilla/5.0 (compatible; ContentHub/1.0; link preview)";
const BACK = [20_000, 2 * 60_000, 10 * 60_000], PAUSE = 1500;
/** The one way out, for every step of every link. */
export const door = (e: Engine): Door => notHome(e.env.SITE, { get: (real, o) => { const u = new URL(real); return e.fetch(e.env.PRETEND ? e.host(real) + u.search : real, { redirect: "manual", headers: { accept: o.accept, "accept-language": "en-GB,en;q=0.8", "user-agent": AGENT } }, o.seconds); } });
/** What a log may say: our own words, or only the kind of trouble. Other people's errors can hold a private link. */
export const said = (x: unknown) => (x instanceof Later || x instanceof Oops ? x.message : x instanceof Error ? x.name : "trouble");
/** A developer's machine without the pretend platforms never touches a real website. */
export const alone = (e: Engine) => !e.env.PRETEND && /^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|$)/.test(e.env.SITE);

export const swipeLook: Handler = async (e) => {
  const line = e.t.swipes.where("lookAt<=? ORDER BY lookAt, rowid LIMIT 12", e.now).filter((s) => s.url), waiting = line.map((s) => ({ id: s.id, url: s.url!, pictured: !!s.thumbId, seconds: s.seconds, thumbUrl: s.thumbUrl, tries: s.lookTries ?? 0 }));
  const looked: Looked<(typeof waiting)[number]>[] = alone(e) ? waiting.map((s) => ({ s, found: { url: cleanLink(s.url), pictures: [] } })) : await lookAtSome(waiting, door(e));
  // The pictures go into our own store first, because links to them elsewhere run out. Nothing on screen changes yet.
  const kept = new Map<string, { id: string; bytes: number }>();
  for (const { s, picture: p } of looked) if (p) try { const f = e.do("file.start", { name: `picture.${p.ext}`, type: p.type, bytes: p.bytes.length, what: { to: "swipe-thumb", swipeId: s.id } }); await e.bucket.put(f.key, p.bytes, { httpMetadata: { contentType: p.type }, customMetadata: { name: f.name } }); kept.set(s.id, { id: f.id, bytes: p.bytes.length }); } catch (x) { console.warn("swipe picture", s.id, said(x)); }
  if (looked.length) e.within((c) => {
    for (const { s, found: f, trouble } of looked) {
      if (!f) { const again = BACK[s.tries]; console.warn("swipe look", s.id, "try", s.tries + 1, said(trouble)); swipeRules["swipe.found"].run(c, again ? { id: s.id, again: c.now + again } : { id: s.id, note: "It didn't answer when we looked. The link still works.", failed: true }); continue; }
      const { pictures, note, kind, ...says } = f, long = siteOf(s.url) === "youtube" && (s.seconds ?? f.seconds ?? 0) > 180, file = kept.get(s.id);
      const at = swipeRules["swipe.found"].run(c, { id: s.id, ...says, kind: kind ?? (long ? "long" : undefined), note, failed: !!note && !f.title, ...(!file && pictures.length ? { thumbUrl: pictures.at(-1)! } : {}) });
      if (file) { if (at.id && at.picture) fileRules["file.ready"].run(c, file); else { c.t.files.patch(file.id, { state: "gone" }); c.job("file.remove", file.id); } }
    }
  });
  const next = e.db.all<{ at: number | null }>("SELECT min(lookAt) at FROM swipes WHERE lookAt IS NOT NULL")[0]?.at; if (next != null) return { again: Math.max(next, e.now + PAUSE) };
};
