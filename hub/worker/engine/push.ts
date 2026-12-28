/**
 * Wakes the phones. The message is empty and signed with the hub's own key (RFC 8030 and RFC 8292), so Google, Apple, Mozilla and Microsoft learn
 * that there is something, never what. The phone then asks the hub itself (worker/core/push.ts says what is worth it, web/public/sw.js shows it).
 */
import { PHONE_HOSTS } from "../core/book";
import { anyStands } from "../core/push";
import { directory } from "../env";
import { STEP_CALLS, type Engine, type Handler } from "./engine";

const SEC = 1000, MIN = 60 * SEC, HOUR = 60 * MIN;
const b64 = (b: ArrayBuffer | Uint8Array | string) => Buffer.from(b as Uint8Array).toString("base64url"), P256 = { name: "ECDSA", namedCurve: "P-256" } as const;

/** The hub's own pair of keys. Every phone is told the public half when messages are switched on, and only takes messages signed with the other. */
export interface PushKey { public: string; private: JsonWebKey }
export async function newPushKey(): Promise<PushKey> { const k = (await crypto.subtle.generateKey(P256, true, ["sign", "verify"])) as CryptoKeyPair; return { public: b64((await crypto.subtle.exportKey("raw", k.publicKey)) as ArrayBuffer), private: (await crypto.subtle.exportKey("jwk", k.privateKey)) as JsonWebKey }; }

const kept = new Map<string, { at: number; v: string }>();
/** Says who is sending, to one message service. Good for twelve hours (a day is the most they take), and used again for one, as the standard advises. */
export async function vapid(k: PushKey, endpoint: string, sub: string, now: number): Promise<string> {
  const aud = new URL(endpoint).origin, id = `${k.public} ${aud} ${sub}`, had = kept.get(id); if (had && now >= had.at && now - had.at < HOUR) return had.v;
  const part = (o: unknown) => b64(JSON.stringify(o)), text = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub })}`, key = await crypto.subtle.importKey("jwk", k.private, P256, false, ["sign"]);
  const v = `vapid t=${text}.${b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(text)))}, k=${k.public}`; if (kept.size > 20) kept.clear(); kept.set(id, { at: now, v }); return v;
}

/** An event's turn has come. The rules decide whether, when and for whom; what goes out is a job of its own, so a restart never forgets it. */
export const pushSend: Handler = async (e, j) => e.do("push.go", { event: Number(j.key) }) ?? undefined;

interface Out { /** the events it is about */ events: number[]; people: string[]; /** something that can't wait */ now: boolean; at: number; /** phones that need nothing more */ done?: string[]; /** and those tried in this round */ tried?: string[]; /** how long one of them asked for */ after?: number; n?: number }
const AGAIN = [30 * SEC, 2 * MIN, 10 * MIN, 30 * MIN, 2 * HOUR];
type Said = "ok" | "gone" | "no" | { after: number };
/** Its address came from a browser and works like a password: only the four known services, no going on to another address, a time limit, and never in the log. */
async function wake(e: Engine, k: PushKey, endpoint: string, now: boolean): Promise<Said> {
  if (!PHONE_HOSTS.test(endpoint)) return "no"; const sub = e.env.SITE.startsWith("https://") ? e.env.SITE : "https://hub.invalid";
  const r = await e.fetch(e.env.PRETEND ? e.host(endpoint) : endpoint, { method: "POST", redirect: "manual", body: new Uint8Array(0), headers: {
    authorization: await vapid(k, endpoint, sub, e.now), /** A phone that is off gets it for half a day: what is no longer true by then isn't shown. */ ttl: String(12 * 3600), urgency: now ? "high" : "normal", /** A newer one takes the place of one that wasn't fetched yet. */ topic: now ? "hub-now" : "hub",
  } }, 10).catch(() => null); void r?.body?.cancel().catch(() => undefined);
  if (r && r.status >= 200 && r.status < 300) return "ok"; if (r?.status === 404 || r?.status === 410) return "gone"; if (r && r.status !== 429 && r.status < 500) { console.warn("a phone's message service said", r.status); return "no"; }
  const said = r?.headers.get("retry-after"), ms = said ? (/^\d+$/.test(said) ? Number(said) * SEC : Date.parse(said) - e.now) : 0; return { after: Number.isFinite(ms) ? Math.min(Math.max(ms, 0), 2 * HOUR) : 0 };
}
export const pushOut: Handler = async (e, j) => {
  const d = j.data as unknown as Out | null; if (!d || e.now - d.at > 6 * HOUR || !e.within((c) => anyStands(c, d.events))) return;
  // Asked for now, so somebody who was taken out of the profile or signed out in the meantime gets nothing.
  const book = directory(e.env), done = new Set(d.done), tried = new Set(d.tried), left = (await book.phonesOf(e.space.id)).filter((p) => d.people.includes(p.personId) && !done.has(p.id)); if (!left.length) return;
  const k = await e.app<PushKey>("push"); if (!k) return; const fresh = left.filter((p) => !tried.has(p.id)), some = fresh.slice(0, STEP_CALLS); let after = d.after ?? 0;
  await Promise.all(some.map(async (p) => { const s = await wake(e, k, p.endpoint, d.now); tried.add(p.id); if (typeof s === "object") { after = Math.max(after, s.after); return; } done.add(p.id); if (s !== "no") await book.phoneState(p.id, s === "ok"); }));
  const data = { ...d, done: [...done], tried: [...tried], after }; if (fresh.length > some.length) return { again: e.now, data }; if (left.every((p) => done.has(p.id))) return;
  const n = d.n ?? 0; if (n >= AGAIN.length) return; return { again: e.now + Math.max(AGAIN[n]!, after), data: { ...data, tried: [], after: 0, n: n + 1 } };
};
