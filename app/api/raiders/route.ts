/**
 * POST /api/raiders : real players' grounds in Football Raiders.
 *   { do: "keep", name, rating, ground, finds }   your ground as it stands
 *   { do: "find" }                                somebody near your rating to raid
 *   { do: "revenge", id }                         back to the one who came
 *   { do: "done", id, told, won }                 how your raid went (the server plays it again)
 *   { do: "news" }                                who came to you since you last looked
 * The rules are in lib/royale/grounds.ts, the tables in supabase/migrations/raiders_grounds.sql. Until that file has been run (or with no server key) every answer is { on: false } and the game gives made-up clubs.
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isGuestUser } from "@/lib/guest/config";
import { GroundsDesk, type Ground, type Reply, type Visit, type Yard } from "@/lib/royale/grounds";

export const dynamic = "force-dynamic";
/** the tables are not there, or cannot be used */ class Shut extends Error {}
const need = <T,>(r: { data: T; error: unknown }): T => { if (r.error) throw new Shut(JSON.stringify(r.error)); return r.data; };
const G = "raiders_grounds", V = "raiders_visits", iso = (t: number) => new Date(t).toISOString();
type Row = Record<string, never>;
const ground = (r: Row): Ground => ({ user: r.user_id, name: r.name, rating: r.rating, ground: r.ground, finds: r.finds, shield: Date.parse(r.shield), at: Date.parse(r.updated_at) });
const visit = (r: Row): Visit => ({ id: r.id, by: r.by_user, on: r.on_user, seed: Number(r.seed), ground: r.ground, finds: r.finds, byName: r.by_name, onName: r.on_name, byRating: r.by_rating, onRating: r.on_rating, opened: Date.parse(r.opened_at), done: r.done_at ? Date.parse(r.done_at) : null, stars: r.stars, share: r.share, told: r.told, seen: r.seen });
function yard(): Yard {
  const db = createServiceClient();
  return {
    async ground(u) { const r = need(await db.from(G).select("*").eq("user_id", u).maybeSingle()); return r && ground(r as Row); },
    async keep(g) { need(await db.from(G).upsert({ user_id: g.user, name: g.name, rating: g.rating, ground: g.ground, finds: g.finds, shield: iso(g.shield), updated_at: iso(g.at) })); },
    async near(u, lo, hi, since, now) { return (need(await db.from(G).select("*").neq("user_id", u).gte("rating", lo).lte("rating", hi).gt("updated_at", iso(since)).lte("shield", iso(now)).order("updated_at", { ascending: false }).limit(40)) ?? []).map((r) => ground(r as Row)); },
    async open(v) { need(await db.from(V).insert({ id: v.id, by_user: v.by, on_user: v.on, seed: v.seed, ground: v.ground, finds: v.finds, by_name: v.byName, on_name: v.onName, by_rating: v.byRating, on_rating: v.onRating, opened_at: iso(v.opened) })); },
    async visit(id) { const r = need(await db.from(V).select("*").eq("id", id).maybeSingle()); return r && visit(r as Row); },
    async close(v) { return (need(await db.from(V).update({ done_at: iso(v.done!), stars: v.stars, share: v.share, told: v.told }).eq("id", v.id).is("done_at", null).select("id")) ?? []).length === 1; },
    async been(u, since) { return (need(await db.from(V).select("on_user").eq("by_user", u).gt("opened_at", iso(since)).limit(200)) ?? []).map((r) => r.on_user as string); },
    async news(u) { return (need(await db.from(V).select("*").eq("on_user", u).eq("seen", false).not("done_at", "is", null).order("done_at", { ascending: false }).limit(6)) ?? []).map((r) => visit(r as Row)); },
    async saw(u, ids) { need(await db.from(V).update({ seen: true }).eq("on_user", u).in("id", ids)); },
  };
}
const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);
export async function POST(req: Request) {
  const say = (a: Reply) => NextResponse.json(a), off = () => say({ on: false }), what = () => NextResponse.json({ error: "Not understood." }, { status: 400 }); if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return off();
  let q: Record<string, unknown>; try { const t = await req.text(); if (t.length > 40_000) return NextResponse.json({ error: "Too long." }, { status: 413 }); q = JSON.parse(t) as Record<string, unknown>; if (!q || typeof q !== "object") return what(); } catch { return what(); }
  try {
    const { data: { user } } = await (await createClient()).auth.getUser(); if (!user || isGuestUser(user)) return say({ on: true, signedIn: false }); const desk = new GroundsDesk(yard(), () => crypto.randomUUID()), now = Date.now(), yes = { on: true, signedIn: true } as const;
    if (q.do === "keep") return say({ ...yes, ok: await desk.keep(user.id, q.name, q.rating, q.ground, q.finds, now) }); if (q.do === "find") return say({ ...yes, met: await desk.find(user.id, now) }); if (q.do === "news") return say({ ...yes, came: await desk.news(user.id) });
    if (q.do === "revenge" && isId(q.id)) return say({ ...yes, met: await desk.revenge(user.id, q.id, now) }); if (q.do === "done" && isId(q.id)) return say({ ...yes, ok: await desk.done(user.id, q.id, q.told, q.won === true, now) }); return what();
  } catch (e) { if (!(e instanceof Shut)) console.error(e); return off(); }
}
