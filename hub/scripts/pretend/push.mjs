// Pretend message services for phones: Google's, Mozilla's, Apple's and Microsoft's, as strict as the standards about who is asking (RFC 8030 and
// RFC 8292). Nothing arrives anywhere: GET /_/save shows what was sent under `push.got`, and a test wakes its own browser with it.
// Trouble on demand, POST /_/set {"push": {…}}: gone: ["<end of an address>"], busy: 2 (that many 429s, `after` seconds), down: 2 (500s),
// refuse: 403, only: "<end of an address>" keeps the trouble to one phone.
import { Buffer } from "node:buffer";

const HOSTS = ["fcm.googleapis.com", "android.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com", "wns2-ln2p.notify.windows.com"];
const no = (status, why, headers = {}) => Response.json({ error: why }, { status, headers }), json = (s) => { try { return JSON.parse(Buffer.from(s, "base64url").toString("utf8")); } catch { return null; } };

/** What is wrong with "vapid t=…, k=…" for this service, or null. `aud` is its own address, `now` in milliseconds. */
export async function wrongWith(header, aud, now) {
  const m = /^vapid (?=.*\bt=([\w-]+)\.([\w-]+)\.([\w-]+))(?=.*\bk=([\w-]+))/.exec(header ?? ""); if (!m) return "no vapid header"; const [, h, b, s, k] = m, head = json(h), claims = json(b);
  if (head?.typ !== "JWT" || head?.alg !== "ES256") return "not an ES256 token"; if (claims?.aud !== aud) return `made for ${claims?.aud}, not for ${aud}`;
  if (!Number.isInteger(claims.exp) || claims.exp <= now / 1000) return "run out"; if (claims.exp > now / 1000 + 86400) return "good for more than a day"; if (!/^(mailto:.+@.+|https:\/\/.+)/.test(claims.sub ?? "")) return "no address to reach the sender";
  const raw = Buffer.from(k, "base64url"); if (raw.length !== 65 || raw[0] !== 4) return "that key isn't a public P-256 key"; const sig = Buffer.from(s, "base64url"); if (sig.length !== 64) return "a signature has 64 bytes";
  const key = await crypto.subtle.importKey("raw", raw, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]).catch(() => null); if (!key) return "that key isn't on the curve";
  return (await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, sig, Buffer.from(`${h}.${b}`))) ? null : "the signature isn't right";
}
export const stateOf = (ctx) => (ctx.save.push ??= { got: [], keys: {}, n: 0 });

async function push(req, url, ctx) {
  const s = stateOf(ctx), how = ctx.how.push ?? {}, at = url.pathname, mine = !how.only || at.endsWith(how.only), now = ctx.now(); if (req.method !== "POST") return no(405, "only POST");
  if (req.headers.has("content-length") ? req.headers.get("content-length") !== "0" : (await req.arrayBuffer()).byteLength) return no(req.headers.has("content-encoding") ? 413 : 400, "words have to be encrypted, and the hub sends none"); if (/^[a-z]/i.test(req.headers.get("content-type") ?? "")) return no(400, "a type without words");
  const ttl = req.headers.get("ttl"), urgency = req.headers.get("urgency"), topic = req.headers.get("topic"); if (!/^\d+$/.test(ttl ?? "")) return no(400, "TTL is missing");
  if (urgency && !["very-low", "low", "normal", "high"].includes(urgency)) return no(400, "that isn't an urgency"); if (topic && !/^[\w-]{1,32}$/.test(topic)) return no(400, "that isn't a topic");
  const bad = await wrongWith(req.headers.get("authorization"), url.origin, now); if (bad) return no(url.hostname.endsWith("mozilla.com") ? 401 : 403, bad);
  // A phone only takes messages signed with the key it was told about.
  const k = /\bk=([\w-]+)/.exec(req.headers.get("authorization"))[1]; if ((s.keys[at] ??= k) !== k) return no(403, "another key than this phone knows");
  if ((how.gone ?? []).some((x) => at.endsWith(x))) return no(url.hostname.endsWith("googleapis.com") ? 410 : 404, "gone"); if (mine && how.refuse) return no(how.refuse, "refused");
  if (mine && how.busy > 0) { how.busy--; return no(429, "too many", { "retry-after": String(how.after ?? 60) }); } if (mine && how.down > 0) { how.down--; return no(500, "broken"); }
  s.got.push({ host: url.hostname, path: at, urgency, topic, ttl: Number(ttl), at: now }); return new Response(null, { status: 201, headers: { location: `${url.origin}/m/${++s.n}` } });
}
export const hosts = Object.fromEntries(HOSTS.map((h) => [h, push]));
