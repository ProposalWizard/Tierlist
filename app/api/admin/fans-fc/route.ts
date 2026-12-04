/**
 * /api/admin/fans-fc — everything /admin/fans-fc does (Harry, 1 Dec 2026).
 *
 * GET  → the whole state (pending names too), the table, today's fixture.
 * POST { action, … }:
 *   club         set name / kit colours / crest / league name / squad strength / TikTok link
 *   vote-add     a new question + options for today
 *   vote-decide  record the winner (+ where it came from)
 *   vote-delete  take a vote back out (a typo)
 *   squad        approve / remove / back to pending a name; set its shirt number
 *   play         play today's match with the career's sim (lib/fansFc/play.ts), save it,
 *                post it in Discord #announcements when DISCORD_BOT_TOKEN is set
 *   next-day     move to the next day (only once today's match is played)
 *
 * Admins only (isAdmin). Every write uses the service key. Before the SQL is
 * run (supabase/migrations/fans_fc.sql) GET says ready:false and POST answers 503.
 */
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin";
import { botOn, postToChannel } from "@/lib/discordBot";
import { adminState, isMissingTable } from "@/lib/fansFc/server";
import { CRESTS, clubName, type FansMatch } from "@/lib/fansFc/types";
import { checkNewVote, validWinner, type FansVote } from "@/lib/fansFc/votes";
import { MATCHDAYS, computeTable } from "@/lib/fansFc/league";
import { playMatchday, todaysFixture } from "@/lib/fansFc/play";
import { matchPost } from "@/lib/fansFc/words";

export const dynamic = "force-dynamic";

const NOT_READY = "Fans FC isn't set up yet. Run supabase/migrations/fans_fc.sql in the Supabase SQL Editor first.";

async function adminId(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !(await isAdmin(user.id))) return null;
    return user.id;
  } catch {
    return null;
  }
}

const fail = (error: { code?: string; message?: string } | null, fallback = "Something went wrong") =>
  NextResponse.json({ error: isMissingTable(error) ? NOT_READY : error?.message ?? fallback }, { status: isMissingTable(error) ? 503 : 500 });
const bad = (error: string) => NextResponse.json({ error }, { status: 400 });
const refresh = () => { try { revalidatePath("/fans-fc"); } catch { /* the page is dynamic anyway */ } };

export async function GET() {
  if (!(await adminId())) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  const s = await adminState();
  const played = s.matches.some((m) => m.day === s.club.day);
  return NextResponse.json({
    ...s,
    table: computeTable(s.matches, clubName(s.club)),
    today: todaysFixture(s.club.day),
    playedToday: played,
    matchdays: MATCHDAYS,
    discordOn: botOn(),
  });
}

const HEX = /^#[0-9a-fA-F]{6}$/;

export async function POST(request: Request) {
  if (!(await adminId())) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const db = createServiceClient();
  const clubRow = await db.from("fans_fc_club").select("*").eq("id", 1).maybeSingle();
  if (clubRow.error) return fail(clubRow.error);
  if (!clubRow.data) return NextResponse.json({ error: NOT_READY }, { status: 503 });
  const club = clubRow.data as { name: string | null; day: number; squad_strength: number };

  switch (b.action) {
    case "club": {
      const name = typeof b.name === "string" ? b.name.replace(/\s+/g, " ").trim() : "";
      if (name.length > 40) return bad("The club name is 40 characters at most.");
      if (typeof b.kit_primary !== "string" || !HEX.test(b.kit_primary) || typeof b.kit_secondary !== "string" || !HEX.test(b.kit_secondary)) return bad("Pick two kit colours.");
      if (!(CRESTS as readonly unknown[]).includes(b.crest)) return bad("Pick a crest.");
      const league = typeof b.league_name === "string" ? b.league_name.replace(/\s+/g, " ").trim() : "";
      if (!league || league.length > 60) return bad("Type the league's name (60 characters at most).");
      const strength = Number(b.squad_strength);
      if (!Number.isFinite(strength) || strength < 30 || strength > 90) return bad("Squad strength is 30 to 90.");
      const tiktok = typeof b.tiktok_url === "string" ? b.tiktok_url.trim() : "";
      if (tiktok && !/^https:\/\/(www\.)?tiktok\.com\//.test(tiktok)) return bad("The TikTok link starts with https://www.tiktok.com/");
      const { error } = await db.from("fans_fc_club").update({
        name: name || null, kit_primary: b.kit_primary, kit_secondary: b.kit_secondary, crest: b.crest,
        league_name: league, squad_strength: Math.round(strength * 10) / 10, tiktok_url: tiktok || null, updated_at: new Date().toISOString(),
      }).eq("id", 1);
      if (error) return fail(error);
      refresh();
      return NextResponse.json({ ok: true, said: "Club saved." });
    }

    case "vote-add": {
      const v = checkNewVote(b.question, b.options);
      if (!v.ok) return bad(v.error);
      const { error } = await db.from("fans_fc_votes").insert({ day: club.day, question: v.question, options: v.options });
      if (error) return fail(error);
      refresh();
      return NextResponse.json({ ok: true, said: `Vote added for day ${club.day}.` });
    }

    case "vote-decide": {
      const { data, error } = await db.from("fans_fc_votes").select("*").eq("id", String(b.id ?? "")).maybeSingle();
      if (error) return fail(error);
      if (!data) return bad("That vote isn't there any more.");
      const vote = data as FansVote;
      const w = b.winning_option === null ? null : Number(b.winning_option);
      if (w !== null && !validWinner(vote, w)) return bad("Pick one of the options.");
      const note = typeof b.source_note === "string" ? b.source_note.trim().slice(0, 140) : "";
      const up = await db.from("fans_fc_votes").update({ winning_option: w, source_note: note || null, decided_at: w === null ? null : new Date().toISOString() }).eq("id", vote.id);
      if (up.error) return fail(up.error);
      refresh();
      return NextResponse.json({ ok: true, said: w === null ? "Vote opened again." : `Winner saved: ${vote.options[w]}.` });
    }

    case "vote-delete": {
      const { error } = await db.from("fans_fc_votes").delete().eq("id", String(b.id ?? ""));
      if (error) return fail(error);
      refresh();
      return NextResponse.json({ ok: true, said: "Vote deleted." });
    }

    case "squad": {
      const status = b.status;
      if (status !== "approved" && status !== "removed" && status !== "pending") return bad("Approve or remove.");
      const shirt = b.shirt_number === undefined || b.shirt_number === null || b.shirt_number === "" ? null : Number(b.shirt_number);
      if (shirt !== null && (!Number.isInteger(shirt) || shirt < 1 || shirt > 99)) return bad("Shirt numbers are 1 to 99.");
      const patch: Record<string, unknown> = { status, reviewed_at: new Date().toISOString() };
      if (b.shirt_number !== undefined) patch.shirt_number = shirt;
      const { error } = await db.from("fans_fc_squad").update(patch).eq("id", String(b.id ?? ""));
      if (error) return error.code === "23505" ? bad("Someone already has that shirt number.") : fail(error);
      refresh();
      return NextResponse.json({ ok: true, said: status === "approved" ? "Approved: the name shows on the page now." : status === "removed" ? "Removed: the name is off the page." : "Back to waiting." });
    }

    case "play": {
      const have = await db.from("fans_fc_matches").select("id").eq("day", club.day).maybeSingle();
      if (have.error) return fail(have.error);
      if (have.data) return bad(`Day ${club.day}'s match has already been played. Press "Start day ${club.day + 1}" first.`);
      const squad = await db.from("fans_fc_squad").select("id, display_name, position, joined_at, shirt_number, status").eq("status", "approved");
      if (squad.error) return fail(squad.error);
      const m = playMatchday({ day: club.day, strength: Number(club.squad_strength), squad: squad.data ?? [], seed: (Date.now() ^ (club.day * 2654435761)) >>> 0 });
      if (!m) return bad(`The season has ${MATCHDAYS} matchdays; day ${club.day} has no match. (Promotion and a new season come later.)`);
      const ins = await db.from("fans_fc_matches").insert(m);
      if (ins.error) return ins.error.code === "23505" ? bad("That match has just been played.") : fail(ins.error);
      refresh();
      let discord = "Not posted on Discord (no bot token).";
      if (botOn()) {
        const r = await postToChannel("announcements", { content: matchPost(clubName(club), m as FansMatch), allowed_mentions: { parse: [] } });
        discord = r === "ok" ? "Posted in #announcements." : "The Discord post failed.";
      }
      return NextResponse.json({ ok: true, said: `Played: ${m.home ? `${clubName(club)} ${m.goals_for}-${m.goals_against} ${m.opponent}` : `${m.opponent} ${m.goals_against}-${m.goals_for} ${clubName(club)}`}. ${discord}` });
    }

    case "next-day": {
      const have = await db.from("fans_fc_matches").select("id").eq("day", club.day).maybeSingle();
      if (have.error) return fail(have.error);
      if (!have.data) return bad(`Play day ${club.day}'s match first.`);
      const { error } = await db.from("fans_fc_club").update({ day: club.day + 1, updated_at: new Date().toISOString() }).eq("id", 1).eq("day", club.day);
      if (error) return fail(error);
      refresh();
      return NextResponse.json({ ok: true, said: `It's day ${club.day + 1}.` });
    }
  }
  return bad("Unknown action.");
}
