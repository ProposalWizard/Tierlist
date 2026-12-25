/** Sealing, signing and hashing. One master secret (HUB_SECRET), a different key made from it for each job. */
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const keys = new Map<string, Buffer>();
const keyFor = (secret: string, job: string) => { const id = `${job}\0${secret}`; let k = keys.get(id); if (!k) { if (!secret || secret.length < 32) throw new Error("HUB_SECRET is missing or too short"); keys.set(id, (k = createHmac("sha256", secret).update(`hub/${job}/v1`).digest())); } return k; };

export const token = (bytes = 32) => randomBytes(bytes).toString("base64url");
export const hashed = (s: string) => createHash("sha256").update(s).digest("base64url");
export const sign = (secret: string, job: string, text: string) => createHmac("sha256", keyFor(secret, `sign/${job}`)).update(text).digest("base64url");
export function same(a: string, b: string): boolean { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }

/** Seals something so only this server can read it, and only in the place it was sealed for. */
export function seal(secret: string, place: string, value: unknown): string {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", keyFor(secret, "seal"), iv); c.setAAD(Buffer.from(place));
  const body = Buffer.concat([c.update(JSON.stringify(value), "utf8"), c.final()]); return `1.${Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url")}`;
}
export function unseal<V = Record<string, unknown>>(secret: string, place: string, sealed: string): V {
  const b = Buffer.from(sealed.slice(2), "base64url"), d = createDecipheriv("aes-256-gcm", keyFor(secret, "seal"), b.subarray(0, 12)); d.setAAD(Buffer.from(place)); d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8")) as V;
}

/** A small signed note: { data } that nobody can change, good until `e`. */
export function ticket(secret: string, job: string, data: Record<string, unknown>, until: number): string { const b = Buffer.from(JSON.stringify({ ...data, e: Math.round(until / 1000) })).toString("base64url"); return `${b}.${sign(secret, job, b)}`; }
export function readTicket<V>(secret: string, job: string, t: string, now: number): V | null {
  const [b, s] = t.split("."); if (!b || !s || !same(s, sign(secret, job, b))) return null;
  try { const v = JSON.parse(Buffer.from(b, "base64url").toString("utf8")) as V & { e: number }; return v.e * 1000 > now ? v : null; } catch { return null; }
}

export function passwordHash(password: string): string { const salt = randomBytes(16); return `s1.${salt.toString("base64url")}.${scryptSync(password.normalize("NFKC"), salt, 32, { N: 16384, r: 8, p: 1 }).toString("base64url")}`; }
export function passwordRight(password: string, hash: string): boolean { const [v, salt, want] = hash.split("."); if (v !== "s1" || !salt || !want) return false; return same(scryptSync(password.normalize("NFKC"), Buffer.from(salt, "base64url"), 32, { N: 16384, r: 8, p: 1 }).toString("base64url"), want); }
