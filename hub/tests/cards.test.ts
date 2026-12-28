/** Somebody comes back from a platform's sign-in page: which card on the Accounts page is it? A video that goes to the wrong account can't be called back. */
import { describe, expect, it, vi } from "vitest";
import type { Platform } from "../shared/lists";
import { cardFor, isCard } from "../shared/account";
import { run } from "../worker/core/areas";
import type { Actor } from "../worker/core/kit";
import { attempt } from "../worker/lib/reply";
import { seal } from "../worker/lib/secret";
import { harry, mikey, world } from "./world";

/** What the platforms show after signing in. Each test says so. */
const there = vi.hoisted(() => ({ found: [] as unknown[] }));
vi.mock("../worker/connect/google", () => ({ google: { app: "google", name: "Google", how: "own", platforms: ["youtube", "tiktok"], start: async (j: { state: string }) => `https://there.test/?state=${encodeURIComponent(j.state)}`, back: async () => there.found } }));
vi.mock("../worker/connect/meta", () => ({ meta: { app: "meta", name: "Meta", how: "own", platforms: ["instagram", "facebook_page"], start: async (j: { state: string }) => `https://there.test/?state=${encodeURIComponent(j.state)}`, back: async () => there.found } }));
/** Written for Cloudflare's own types, which the tests don't load. */
const { connect } = (await import("../worker/connect/index" as string)) as { connect: (req: Request, env: unknown, url: URL, o: { session: string | null; ours: boolean }) => Promise<Response> };

const SITE = "https://hub.test", SECRET = "a secret that only exists in this test, long enough";
const seen = (platform: Platform, name: string, handle: string | null, more: { externalId?: string; stop?: string } = {}) => ({ platform, name, handle, externalId: `${platform}-${name}-${handle}`, can: { post: true }, login: { token: "a login nobody may see" }, ...more });
function site(who: Actor = harry) {
  // Two profiles. Harry is in both, everybody else only in the first.
  const w = world(), two = world(), kept = new Map<string, string>(), space = (id: string) => (id === "sp2" ? { id, handle: "harry", name: "Harry", tz: "Europe/London" } : { id, handle: "kib", name: "Knowitball", tz: "Europe/London" });
  const env = { SITE, HUB_SECRET: SECRET, DIRECTORY: { idFromName: () => "d", get: () => ({ enter: async (t: string, id: string) => ({ ok: true, value: t === "s-me" && (id === "sp1" || who === harry) ? { actor: who, space: space(id) } : null }), everywhere: async (t: string) => (t !== "s-me" ? null : (who === harry ? ["sp1", "sp2"] : ["sp1"]).map((id) => ({ actor: who, space: space(id) }))), appSealed: async (n: string) => seal(SECRET, `app/${n}`, { key: "x" }) }) }, SPACE: { idFromName: (id: string) => id, get: (id: string) => ({ run: async (as: Actor, name: string, args: unknown) => attempt(() => run((id === "sp2" ? two : w).db, as, w.out, name as never, args as never).result), keep: async (n: string, v: string) => { kept.set(`${id}/${n}`, v); }, kept: async (n: string) => kept.get(`${id}/${n}`) ?? null, forget: async (n: string) => { kept.delete(`${id}/${n}`); } }) } };
  const ask = (path: string, o: { cookie?: string; body?: unknown } = {}) => { const url = new URL(SITE + path); return connect(new Request(url, { ...(o.body ? { method: "POST", body: JSON.stringify(o.body) } : {}), headers: o.cookie ? { cookie: o.cookie } : {} }), env, url, { session: "s-me", ours: true }); };
  /** The whole way: the button, the platform's page, and back. Gives what the address says then, and the list to pick from if there is one. */
  const through = async (platform: Platform, found: unknown[], { in: at = "sp1", ...o }: { account?: string; group?: string; in?: "sp1" | "sp2" } = {}) => {
    there.found = found; const app = platform === "instagram" || platform === "facebook_page" ? "meta" : "google", off = await ask(`/connect/${app}?${new URLSearchParams({ space: at, platform, ...o })}`), state = new URL(off.headers.get("location")!).searchParams.get("state")!, cookie = off.headers.get("set-cookie")!.split(";")[0]!;
    const back = await ask(`/connect/${app}/back?${new URLSearchParams({ code: "x", state })}`, { cookie }), q = new URL(back.headers.get("location")!).searchParams, choose = q.get("choose"), list = choose ? (await (await ask(`/connect/found?space=${at}&id=${choose}`)).json() as { value: { platform: string | null; account: string | null; found: { platform: string; name: string; externalId: string; already: string | null; elsewhere: string[] }[] } }).value : null;
    return { joined: q.get("joined"), choose, list, said: /hub-said=([^;]*)/.exec(back.headers.get("set-cookie") ?? "")?.[1] ? decodeURIComponent(/hub-said=([^;]*)/.exec(back.headers.get("set-cookie")!)![1]!) : null, pick: async (picks: unknown[]) => { const r = await ask("/connect/pick", { body: { space: at, id: choose, picks } }); return { status: r.status, ...((await r.json()) as { value?: { joined: string[] }; message?: string }) }; } };
  };
  const add = (platform: Platform, name: string, handle?: string, more: { byHand?: boolean; url?: string } = {}) => w.as(harry, "account.add", { platform, name, handle: handle ?? null, ...more });
  return { w, two, add, through, accounts: (of = w) => of.as(harry, "accounts.list", {}).accounts.map((a) => ({ id: a.id, name: a.name, handle: a.handle, state: a.state })) };
}

describe("is this card that account?", () => {
  const card = (name: string, handle: string | null = null, url: string | null = null) => ({ id: name, platform: "tiktok" as const, name, handle, url, how: "service" as const, externalId: null });
  it("by the handle when both have one, by the name when they don't, and it says when it can't tell", () => {
    expect(isCard(card("Clips", "@KnowItBall"), { platform: "tiktok", name: "Know It Ball", handle: "@knowitball" })).toBe(true); expect(isCard(card("Know It Ball", "@know_it_ball"), { platform: "tiktok", name: "Know It Ball", handle: "@knowitball" })).toBe(false);
    expect(isCard(card("Know It Ball"), { platform: "tiktok", name: "KnowItBall", handle: "@kib" })).toBe(true); expect(isCard(card("Clips"), { platform: "tiktok", name: "KnowItBall", handle: "@knowitball" })).toBe(null);
    expect(isCard(card("Clips", null, "https://www.tiktok.com/@knowitball"), { platform: "tiktok", name: "Other", handle: "@other" })).toBe(false); expect(isCard(card("Clips", null, "https://www.facebook.com/profile.php?id=1"), { platform: "tiktok", name: "Other", handle: "@other" })).toBe(null); expect(isCard(card("🎉"), { platform: "tiktok", name: "⚽", handle: null })).toBe(null);
  });
  it("the one with the handle comes before the one that only has the name, and two that fit equally are nobody", () => {
    const f = { platform: "tiktok" as const, name: "KnowItBall", handle: "@knowitball" }; expect(cardFor([card("KnowItBall"), card("Clips", "@knowitball")], f)?.name).toBe("Clips"); expect(cardFor([card("KnowItBall"), { ...card("Knowitball"), id: "two" }], f)).toBe(null);
    expect(cardFor([{ ...card("KnowItBall"), externalId: "x" }, { ...card("KnowItBall"), how: "hand" as const }, { ...card("KnowItBall"), platform: "x" as const }], f)).toBe(null);
  });
});

describe("adding an account", () => {
  it("uses the card that waits for exactly this account, so there is never a second one", async () => {
    const s = site(), c = s.add("youtube", "Main channel", "@KnowItBall"), r = await s.through("youtube", [seen("youtube", "Know It Ball", "@knowitball")]); expect(r.joined).toBe(c.id); expect(s.accounts()).toEqual([{ id: c.id, name: "Main channel", handle: "@knowitball", state: "ok" }]);
    const n = await s.through("youtube", [seen("youtube", "Other", "@other")]); expect(n.joined).not.toBe(c.id); expect(s.accounts()).toHaveLength(2);
  });
  it("one sign-in at Facebook shows everything it can take, and why not only for what was asked. What is here already isn't offered again", async () => {
    const s = site(), all = [seen("facebook_page", "The Page", "@thepage"), seen("instagram", "clips", "@clips"), seen("facebook_page", "Old", null, { stop: "You can look at Old, but not post there." }), seen("instagram", "none", null, { stop: "No Instagram account is tied to Old." })];
    const r = await s.through("instagram", all); expect(r.joined).toBe(null); expect(r.list!.found.map((f) => f.name)).toEqual(["clips", "none", "The Page"]); expect(r.list!.platform).toBe("instagram"); expect((await r.pick(r.list!.found.filter((f) => f.name !== "none"))).value!.joined).toHaveLength(2);
    const again = await s.through("instagram", all); expect(again.joined).toBeTruthy(); expect(s.accounts()).toHaveLength(2);
  });
  it("when nothing of that kind can be connected it says why, and never takes something else instead", async () => {
    const s = site(), r = await s.through("instagram", [seen("facebook_page", "The Page", "@thepage"), seen("instagram", "none", null, { stop: "No Instagram account is tied to The Page." })]); expect(r.said).toBe("No Instagram account is tied to The Page."); expect(s.accounts()).toHaveLength(0);
  });
});

describe("connecting a card", () => {
  it("goes straight on when the account fits, also when the login shows more than one", async () => {
    const s = site(), c = s.add("instagram", "Our Instagram", "@clips"), r = await s.through("instagram", [seen("instagram", "clips", "@clips"), seen("instagram", "other", "@other"), seen("facebook_page", "The Page", null)], { account: c.id }); expect(r.joined).toBe(c.id); expect(s.accounts()).toEqual([{ id: c.id, name: "Our Instagram", handle: "@clips", state: "ok" }]);
    const plain = s.add("youtube", "Second channel"), q = await s.through("youtube", [seen("youtube", "Whatever", "@whatever")], { account: plain.id }); expect(q.joined).toBe(plain.id);
  });
  it("asks when the card says another handle: nothing is connected until somebody says yes", async () => {
    const s = site(), c = s.add("tiktok", "Main TikTok", "@knowitball"), f = seen("tiktok", "Team Clips", "@teamclips"), r = await s.through("tiktok", [f], { account: c.id }); expect(r.joined).toBe(null); expect(r.list).toMatchObject({ account: c.id, found: [{ name: "Team Clips", already: null }] }); expect(s.accounts()[0]!.state).toBe("off");
    expect((await r.pick([{ platform: "tiktok", externalId: f.externalId, accountId: c.id }])).value!.joined).toEqual([c.id]); expect(s.accounts()).toEqual([{ id: c.id, name: "Main TikTok", handle: "@teamclips", state: "ok" }]);
  });
  it("asks when another card waits for that account", async () => {
    const s = site(), main = s.add("tiktok", "Main TikTok", "@knowitball"), roblox = s.add("tiktok", "Roblox TikTok"), r = await s.through("tiktok", [seen("tiktok", "Know It Ball", "@knowitball")], { account: roblox.id }); expect(r.joined).toBe(null); expect(r.choose).toBeTruthy(); expect(s.accounts().map((a) => a.state)).toEqual(["off", "off"]); expect(main.id).not.toBe(roblox.id);
  });
  it("signed in to an account that has a card already: it says so, and no card and no post moves", async () => {
    const s = site(), f = seen("tiktok", "Know It Ball", "@knowitball"), main = s.add("tiktok", "Main TikTok", "@knowitball"), roblox = s.add("tiktok", "Roblox TikTok"); expect((await s.through("tiktok", [f], { account: main.id })).joined).toBe(main.id);
    const v = s.w.as(harry, "video.create", { kind: "short", title: "For Roblox" }); s.w.upload(harry, v.id); const at = s.w.clock.now + 86_400_000, p = s.w.as(harry, "post.prepare", { videoId: v.id, at, accounts: [{ accountId: roblox.id }] });
    const r = await s.through("tiktok", [f], { account: roblox.id }); expect(r.joined).toBe(null); expect(r.said).toBe("You signed in to Main TikTok, and that one is connected already. Sign in to the other one on TikTok first, then connect Roblox TikTok again.");
    expect(s.accounts().map((a) => [a.name, a.state])).toEqual([["Main TikTok", "ok"], ["Roblox TikTok", "off"]]); expect(s.w.as(harry, "post.get", { id: p.id }).targets.map((t) => t.accountId)).toEqual([roblox.id]);
  });
  it("an account that was put away comes back with its results when a new card for it is connected", async () => {
    const s = site(), f = seen("youtube", "Know It Ball", "@knowitball"), old = s.add("youtube", "Old card"); await s.through("youtube", [f], { account: old.id }); s.w.as(harry, "account.archive", { id: old.id }); const fresh = s.add("youtube", "New card");
    expect((await s.through("youtube", [f], { account: fresh.id })).joined).toBe(old.id); expect(s.accounts().map((a) => a.name)).toEqual(["Old card"]);
  });
});

describe("an account that another profile has already", () => {
  const f = seen("youtube", "Know It Ball", "@knowitball"), other = seen("youtube", "Harry", "@harry");
  it("isn't connected here before somebody says that it belongs here too", async () => {
    const s = site(); expect((await s.through("youtube", [f])).joined).toBeTruthy(); const r = await s.through("youtube", [f], { in: "sp2" }); expect(r.joined).toBe(null); expect(s.accounts(s.two)).toHaveLength(0);
    expect(r.list!.found).toMatchObject([{ name: "Know It Ball", already: null, elsewhere: ["Knowitball"] }]); expect((await r.pick([f])).value!.joined).toHaveLength(1); expect(s.accounts(s.two)).toMatchObject([{ name: "Know It Ball", state: "ok" }]);
    // Said once is enough: connecting it again asks nothing, on either side.
    for (const at of ["sp1", "sp2"] as const) expect((await s.through("youtube", [f], { in: at })).joined).toBeTruthy(); const card = s.accounts(s.two)[0]!; expect((await s.through("youtube", [f], { in: "sp2", account: card.id })).joined).toBe(card.id); expect(s.accounts().length + s.accounts(s.two).length).toBe(2);
  });
  it("is asked about on a card too, also when the name fits", async () => {
    const s = site(); await s.through("youtube", [f]); const card = s.two.as(harry, "account.add", { platform: "youtube", name: "Know It Ball", handle: "@knowitball" }); const r = await s.through("youtube", [f], { in: "sp2", account: card.id }); expect(r.joined).toBe(null); expect(r.list).toMatchObject({ account: card.id, found: [{ elsewhere: ["Knowitball"] }] }); expect(s.accounts(s.two)[0]!.state).toBe("off");
    expect((await r.pick([{ platform: "youtube", externalId: f.externalId, accountId: card.id }])).value!.joined).toEqual([card.id]);
  });
  it("one that no other profile has goes straight on, and one that was put away there doesn't count", async () => {
    const s = site(), was = await s.through("youtube", [f]); expect((await s.through("youtube", [other], { in: "sp2" })).joined).toBeTruthy(); s.w.as(harry, "account.archive", { id: was.joined! }); expect((await s.through("youtube", [f], { in: "sp2" })).joined).toBeTruthy(); expect(s.accounts(s.two)).toHaveLength(2);
  });
  it("somebody who isn't in the other profile is told nothing about it", async () => {
    const s = site(mikey); s.two.hub("account.joined", { platform: "youtube", how: "own", externalId: f.externalId, name: f.name, personId: harry.personId, sealed: "x" }); expect((await s.through("youtube", [f])).joined).toBeTruthy();
    const r = await s.through("instagram", [seen("instagram", "clips", "@clips"), seen("facebook_page", "The Page", null)]); expect(r.list!.found.map((x) => x.elsewhere)).toEqual([[], []]);
  });
});
