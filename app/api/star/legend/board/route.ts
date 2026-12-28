import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isGuestUser } from "@/lib/guest/config";
import { parseLegendCode } from "@/lib/star/legendShare";
import { sanitizeHallBook } from "@/lib/star/hallOfFame";
import { BOARD_SIZE, boardLine, boardProblem, rankBoard, type BoardRow } from "@/lib/star/legendBoard";

/**
 * THE LEADERBOARD OF RETIRED CAREERS. See lib/star/legendBoard.ts and
 * supabase/migrations/star_legend_board.sql.
 *
 * GET     anyone: the top BOARD_SIZE, and your own row when signed in.
 * POST    { code } — a career you share. The score is worked out here from
 *         the stored career, never taken from the phone.
 * DELETE  take yourself off.
 * The account id is never sent to anyone.
 */
export const dynamic = "force-dynamic";

const TABLE = "star_legend_board";
const COLS = "user_id, code, name, club, title, score, goals, trophies, golden_balls";
interface Row { user_id: string; code: string; name: string; club: string; title: string; score: number; goals: number; trophies: number; golden_balls: number }

function missing(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  return err.code === "42P01" || err.code === "PGRST205" || /does not exist|could not find the table/i.test(err.message ?? "");
}
const off = () => NextResponse.json({ error: "The leaderboard isn't switched on yet.", migrationMissing: true }, { status: 503 });
const line = (r: Row) => ({ code: r.code, name: r.name, club: r.club, title: r.title, score: r.score, goals: r.goals, trophies: r.trophies, goldenBalls: r.golden_balls });

async function me(): Promise<string | null> {
  try {
    const { data: { user } } = await (await createClient()).auth.getUser();
    return user && !isGuestUser(user) ? user.id : null;
  } catch { return null; }
}

export async function GET() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return off();
  const db = createServiceClient();
  const [top, id] = await Promise.all([
    db.from(TABLE).select(COLS).order("score", { ascending: false }).order("golden_balls", { ascending: false })
      .order("trophies", { ascending: false }).order("goals", { ascending: false }).limit(BOARD_SIZE),
    me(),
  ]);
  if (top.error) return missing(top.error) ? off() : NextResponse.json({ error: "Could not read the leaderboard." }, { status: 500 });
  const data = (top.data ?? []) as Row[];
  const rows: BoardRow[] = rankBoard(data.map((r) => ({ ...line(r), ...(r.user_id === id ? { mine: true } : {}) })));
  let mine = rows.find((r) => r.mine) ?? null;
  if (id && !mine) {
    const { data: own } = await db.from(TABLE).select(COLS).eq("user_id", id).maybeSingle();
    if (own) {
      const o = own as Row;
      const { count } = await db.from(TABLE).select("code", { count: "exact", head: true }).gt("score", o.score);
      mine = { ...line(o), rank: Math.max(BOARD_SIZE, count ?? BOARD_SIZE) + 1, mine: true };
    }
  }
  return NextResponse.json({ rows, mine });
}

export async function POST(req: Request) {
  const id = await me();
  if (!id) return NextResponse.json({ error: "Sign in to join the leaderboard." }, { status: 401 });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return off();
  let body: { code?: unknown } | null = null;
  try { body = await req.json(); } catch { /* handled below */ }
  const code = parseLegendCode(typeof body?.code === "string" ? body.code : null);
  if (!code) return NextResponse.json({ error: "That is not a shared career." }, { status: 400 });

  const db = createServiceClient();
  const share = await db.from("star_legend_shares").select("entry").eq("code", code).eq("user_id", id).maybeSingle();
  if (share.error) return missing(share.error) ? off() : NextResponse.json({ error: "Could not read that career." }, { status: 500 });
  const entry = share.data ? sanitizeHallBook({ entries: [share.data.entry], removed: [] }).entries[0] : undefined;
  if (!entry) return NextResponse.json({ error: "Share that career first." }, { status: 404 });

  const why = boardProblem(entry.career);
  if (why === "name") return NextResponse.json({ error: "That player's name can't go on a public board." }, { status: 422 });
  if (why) return NextResponse.json({ error: "That career can't go on the leaderboard." }, { status: 422 });
  // A save the guard called a cheat (star_save_flags) keeps the account off.
  // If the flags can't be read, nobody joins: the board is only as good as this check.
  const flags = await db.from("star_save_flags").select("id", { count: "exact", head: true }).eq("user_id", id).eq("verdict", "cheat");
  if (flags.error) return NextResponse.json({ error: "Couldn't check that career. Try again later." }, { status: 503 });
  if ((flags.count ?? 0) > 0) {
    console.warn(`[legend board] account ${id} turned away: ${flags.count} save flags`);
    return NextResponse.json({ error: "That career can't go on the leaderboard." }, { status: 422 });
  }

  const l = boardLine(entry.career);
  const { error } = await db.from(TABLE).upsert({
    user_id: id, code, name: l.name, club: l.club, title: l.title, score: l.score,
    goals: l.goals, trophies: l.trophies, golden_balls: l.goldenBalls, joined_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  if (error) return missing(error) ? off() : NextResponse.json({ error: "Couldn't join the leaderboard. Try again." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const id = await me();
  if (!id) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return off();
  const { error } = await createServiceClient().from(TABLE).delete().eq("user_id", id);
  if (error) return missing(error) ? off() : NextResponse.json({ error: "Could not take it off." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
