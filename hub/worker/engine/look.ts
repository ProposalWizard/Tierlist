/** Looks at a saved link: its title, who made it, how long it is and a picture. */
import { cleanLink, siteOf } from "../../shared/link";
import type { Engine, Handler } from "./engine";
import { lookUp, pictureFrom, Refused, type Door, type Found } from "./lookup";

/** Says plainly what it is. It never pretends to be a person's browser. */
const AGENT = "Mozilla/5.0 (compatible; ContentHub/1.0; link preview)";
const door = (e: Engine): Door => ({ get: (real, o) => { const u = new URL(real); return e.fetch(e.env.PRETEND ? e.host(real) + u.search : real, { redirect: "manual", headers: { accept: o.accept, "accept-language": "en-GB,en;q=0.8", "user-agent": AGENT } }, o.seconds); } });
/** A developer's machine without the pretend platforms never touches a real website. */
const alone = (e: Engine) => !e.env.PRETEND && /^http:\/\/(127\.0\.0\.1|localhost|\[::1\])(:|$)/.test(e.env.SITE);

/** Two steps, so the title is on the card before the picture has arrived. */
export const swipeLook: Handler = async (e, j) => {
  const s = e.t.swipes.get(j.key); if (!s?.url || s.joinedTo) return; if (alone(e)) { e.do("swipe.found", { id: s.id, url: cleanLink(s.url) }); return; }
  let f: Found, failed = false;
  try { f = await lookUp(s.url, door(e), { length: !s.seconds }); }
  catch (x) { const no = x instanceof Refused; if (!no && j.tries < 3) throw x; failed = true; f = { pictures: [], note: no ? x.message : "It didn't answer when we looked. The link still works." }; }
  const { pictures, note, kind, ...says } = f, long = siteOf(s.url) === "youtube" && (s.seconds ?? f.seconds ?? 0) > 180;
  const { id } = e.do("swipe.found", { id: s.id, ...says, kind: kind ?? (long ? "long" : undefined), keepTitle: j.data?.keepTitle === true, done: false }), now = e.t.swipes.get(id);
  if (now && !now.thumbId) {
    const from = now.thumbUrl && !pictures.includes(now.thumbUrl) ? [...pictures, now.thumbUrl] : pictures, p = await pictureFrom(from, door(e));
    if (p) { const file = e.do("file.start", { name: `picture.${p.ext}`, type: p.type, bytes: p.bytes.length, what: { to: "swipe-thumb", swipeId: id } }); await e.bucket.put(file.key, p.bytes, { httpMetadata: { contentType: p.type }, customMetadata: { name: file.name } }); e.do("file.ready", { id: file.id, bytes: p.bytes.length }); }
    else if (pictures.length) e.do("swipe.found", { id, thumbUrl: pictures.at(-1)!, done: false });
  }
  e.do("swipe.found", { id, note, failed: failed || (!!note && !f.title) });
};
