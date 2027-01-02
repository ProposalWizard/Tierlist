/**
 * POST /api/football-chess/rated : the rating for online Football Chess.
 *   { do: "mine" }                          your number
 *   { do: "sit", id, seed, side }           you have sat down to a match from Find a match
 *   { do: "report", id, winner, moves }     what this phone says happened
 *   { do: "look", id }                      how that match stands
 * The rules are in lib/footballchess/rated.ts, the sums in elo.ts, the tables in supabase/migrations/football_chess_ratings.sql.
 * Until that file has been run (or with no server key) every answer is { on: false } and the game plays on, unrated.
 */
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isGuestUser } from "@/lib/guest/config";
import { RatedDesk, type Answer, type Match, type Store } from "@/lib/footballchess/rated";
import type { Side } from "@/lib/footballchess/rules";

export const dynamic = "force-dynamic";
/** the tables are not there, or cannot be used */ class Shut extends Error {}
const need = <T,>(r: { data: T; error: unknown }): T => { if (r.error) throw new Shut(JSON.stringify(r.error)); return r.data; };
const R = "football_chess_ratings", M = "football_chess_matches";

function shop(): Store {
  const db = createServiceClient();
  return {
    async standing(u) { return need(await db.from(R).select("rating, games, won").eq("user_id", u).maybeSingle()); },
    async match(id) {
      const m = need(await db.from(M).select("*").eq("id", id).maybeSingle()); if (!m) return null; const a = (m.moves0 ?? []) as number[], b = (m.moves1 ?? []) as number[];
      return { id, seed: Number(m.seed), seats: [m.seat0, m.seat1], says: [m.says0, m.says1], saidAt: m.said_at ? Date.parse(m.said_at) : null, moves: a.length >= b.length ? a : b, done: !!m.done_at, winner: m.winner, before: m.winner === null ? null : [m.before0, m.before1], after: m.winner === null ? null : [m.after0, m.after1] } as Match;
    },
    async open(id, seed) { need(await db.from(M).upsert({ id, seed }, { onConflict: "id", ignoreDuplicates: true })); },
    async take(id, side, u) { need(await db.from(M).update({ [`seat${side}`]: u }).eq("id", id).is(`seat${side}`, null).is("done_at", null).or(`seat${1 - side}.is.null,seat${1 - side}.neq.${u}`)); },
    async say(id, side, winner, moves, now) { need(await db.from(M).update({ [`says${side}`]: winner, [`moves${side}`]: moves }).eq("id", id).is(`says${side}`, null)); need(await db.from(M).update({ said_at: new Date(now).toISOString() }).eq("id", id).is("said_at", null)); },
    async met(a, b, since) { const r = await db.from(M).select("id", { count: "exact", head: true }).in("seat0", [a, b]).in("seat1", [a, b]).not("winner", "is", null).gt("done_at", new Date(since).toISOString()); need({ data: null, error: r.error }); return r.count ?? 0; },
    async close(m, w, was, now) { return need(await db.rpc("football_chess_close", { p_id: m.id, p_winner: w, p_before0: was[0], p_before1: was[1], p_after0: now[0], p_after1: now[1] })) === true; },
  };
}
const side = (v: unknown): v is Side => v === 0 || v === 1, whole = (v: unknown, hi: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < hi;

export async function POST(req: Request) {
  const say = (a: Answer) => NextResponse.json(a), off = () => say({ on: false }); if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return off();
  let q: Record<string, unknown>; try { const t = await req.text(); if (t.length > 40_000) return NextResponse.json({ error: "Too long." }, { status: 413 }); q = JSON.parse(t) as Record<string, unknown>; } catch { return NextResponse.json({ error: "Not understood." }, { status: 400 }); } if (!q || typeof q !== "object") return NextResponse.json({ error: "Not understood." }, { status: 400 });
  try {
    const { data: { user } } = await (await createClient()).auth.getUser(), desk = new RatedDesk(shop());
    // with nobody signed in, first see whether there is anything to sign in for
    if (!user || isGuestUser(user)) { need(await createServiceClient().from(R).select("rating").limit(1)); return say({ on: true, signedIn: false }); }
    const id = typeof q.id === "string" ? q.id : "";
    if (q.do === "sit" && whole(q.seed, 2147483648) && side(q.side)) return say(await desk.sit(user.id, id, q.seed, q.side));
    if (q.do === "report" && side(q.winner) && Array.isArray(q.moves) && q.moves.length <= 3000 && q.moves.every((m) => whole(m, 128 * 128))) return say(await desk.report(user.id, id, q.winner, q.moves as number[]));
    if (q.do === "look") return say(await desk.look(user.id, id)); if (q.do === "mine") return say(await desk.mine(user.id)); return NextResponse.json({ error: "Not understood." }, { status: 400 });
  } catch (e) { if (!(e instanceof Shut)) console.error(e); return off(); }
}
