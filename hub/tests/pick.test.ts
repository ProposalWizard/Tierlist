/** "Which accounts?" after a sign-in that brought several: who may answer it, and what an answer can and can't do. */
import { describe, expect, it } from "vitest";
import { run } from "../worker/core/areas";
import type { Actor } from "../worker/core/kit";
import { attempt } from "../worker/lib/reply";
import { seal } from "../worker/lib/secret";
import { harry, mikey, viewer, world } from "./world";

/** Written for Cloudflare's own types, which the tests don't load. */
const { connect } = (await import("../worker/connect/index" as string)) as { connect: (req: Request, env: unknown, url: URL, o: { session: string | null; ours: boolean }) => Promise<Response> };
const SITE = "https://hub.test", SECRET = "a secret that only exists in this test, long enough", ID = "list-of-harry-1", at = (id: string, name: string, stop: string | null = null) => ({ platform: "youtube", externalId: id, name, can: { post: true }, login: { access: "a login nobody may see" }, stop });
function site() {
  const w = world(), WHO: Record<string, Actor> = { "s-harry": harry, "s-mikey": mikey, "s-vee": viewer }, kept = new Map<string, string>(); kept.set(`sp1/join:${ID}`, seal(SECRET, `sp1/join/${ID}`, { person: harry.personId, app: "google", account: null, group: null, found: [at("UC-one", "One"), at("UC-two", "Two"), at("UC-shut", "Shut", "YouTube has closed it.")] }));
  const env = { SITE, HUB_SECRET: SECRET, DIRECTORY: { idFromName: () => "d", get: () => ({ enter: async (t: string, id: string) => ({ ok: true, value: WHO[t] ? { actor: WHO[t], space: { id, handle: id, name: id, tz: "Europe/London" } } : null }), everywhere: async () => [] }) }, SPACE: { idFromName: (id: string) => id, get: (id: string) => ({ run: async (who: Actor, name: string, args: unknown) => attempt(() => run(w.db, who, w.out, name as never, args as never).result), kept: async (n: string) => kept.get(`${id}/${n}`) ?? null, forget: async (n: string) => { kept.delete(`${id}/${n}`); } }) } };
  const pick = async (session: string | null, body: unknown, ours = true) => { const url = new URL(`${SITE}/connect/pick`), r = await connect(new Request(url, { method: "POST", ...(body instanceof ReadableStream ? { body, duplex: "half" } : { body: JSON.stringify(body) }) } as RequestInit), env, url, { session, ours }); return { status: r.status, text: await r.text() }; };
  const list = async (session: string | null, space = "sp1") => { const url = new URL(`${SITE}/connect/found?space=${space}&id=${ID}`), r = await connect(new Request(url), env, url, { session, ours: true }); return { status: r.status, text: await r.text() }; };
  return { w, pick, list, accounts: () => w.as(harry, "accounts.list", {}).accounts };
}
const one = { platform: "youtube", externalId: "UC-one" };

describe("which accounts?", () => {
  it("a stranger's endless letter is not read to its end", async () => {
    const s = site(); let sent = 0; const letter = () => new ReadableStream<Uint8Array>({ pull(c) { sent += 65_536; if (sent > 40e6) c.close(); else c.enqueue(new Uint8Array(65_536).fill(97)); } });
    for (const who of [null, "made-up", "s-harry"]) { sent = 0; expect((await s.pick(who, letter())).status).toBe(404); expect(sent).toBeLessThan(500_000); }
    for (const odd of [null, [], "x", { space: "sp1", id: ID, picks: "all" }, { space: "sp1", id: ID, picks: [null] }, { space: {}, id: [] }]) expect((await s.pick("s-harry", odd)).status).toBeGreaterThanOrEqual(400); expect(s.accounts()).toHaveLength(0);
  });
  it("only the person who signed in can see the list or answer it, only in that profile, and only from our own page", async () => {
    const s = site(), all = { space: "sp1", id: ID, picks: [one] }; for (const who of [null, "s-mikey", "s-vee"]) { expect((await s.list(who)).status).toBe(404); expect((await s.pick(who, all)).status).toBe(404); }
    expect((await s.list("s-harry", "sp2")).status).toBe(404); expect((await s.pick("s-harry", { ...all, space: "sp2" })).status).toBe(404); expect((await s.pick("s-harry", all, false)).status).toBe(403); expect(s.accounts()).toHaveLength(0);
    const l = await s.list("s-harry"); expect(l.text).toContain("UC-one"); expect(l.text).not.toMatch(/login|nobody may see/);
  });
  it("a login never lands on a card of another kind, and nothing joins that wasn't found", async () => {
    const s = site(), card = s.w.as(harry, "account.add", { platform: "tiktok", name: "Clips" });
    expect((await s.pick("s-harry", { space: "sp1", id: ID, picks: [{ platform: "youtube", externalId: "UC-other" }, { platform: "youtube", externalId: "UC-shut" }, { ...one, accountId: card.id }] })).status).toBe(200);
    const now = s.accounts(); expect(now.map((a) => [a.platform, a.externalId])).toEqual(expect.arrayContaining([["tiktok", null], ["youtube", "UC-one"]])); expect(now).toHaveLength(2);
    expect((await s.pick("s-harry", { space: "sp1", id: ID, picks: [{ platform: "youtube", externalId: "UC-two" }] })).status).toBe(404); // the list works once
  });
});
