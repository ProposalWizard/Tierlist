/**
 * /api/admin/launch — the launch switch, for Admin → Launch (Harry, 28 Nov 2026).
 *
 * GET  → { mode, dbMode, envMode, migrationMissing, links, players }
 * POST { mode }  → { ok, mode }   (live | coming_soon | closed_beta | open_beta)
 * POST { links: { appStore?, steam? } } → { ok, links }   (https only; "" clears one)
 * POST { page: { mode, id } } → { ok, pages }   (which page the home shows in Coming soon / Closed beta; "0" = today's)
 * POST { waveSize } → { ok, waveSize }   (places in the next wave, 1 to 500; the home shows it)
 *
 * `players` (Harry, 5 Dec 2026: "super simple to track how many people are
 * currently playing"): how many cloud saves (star_careers rows) were written
 * in the last 15 minutes, day and week, and how many there are. The game saves
 * as you play, so "saved in the last 15 minutes" is who is playing now. Counts
 * only: no save is read.
 *
 * Admins only (isAdmin). Writes the one site_settings row with the service key
 * (supabase/migrations/site_settings.sql), then clears the cached mode so the
 * home page and the game's lock follow within about a minute.
 * Before the SQL is run: GET says migrationMissing, POST answers 503.
 */
import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { isAdmin } from "@/lib/admin";
import { APP_LINK_KEYS, DEFAULT_NEXT_WAVE, LOCKED_MODES, LOCK_PAGE_KEYS, TODAYS_PAGES, cleanLockPage, NO_APP_LINKS, WAVE_SIZE_KEY, cleanLink, cleanWaveSize, parseMode, resolveMode, type AppLinkId, type AppLinks, type LockPageChoice } from "@/lib/beta/launchMode";
import { forgetLaunchMode, LAUNCH_MODE_TAG } from "@/lib/beta/launchModeServer";

export const dynamic = "force-dynamic";

const NOT_READY = "The launch switch isn't set up yet. Run supabase/migrations/site_settings.sql in the Supabase SQL Editor first.";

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

const isMissing = (e: { code?: string; message?: string } | null) =>
  !!e && (e.code === "42P01" || e.code === "PGRST205" || /site_settings|schema cache|does not exist/i.test(e.message ?? ""));

type Svc = ReturnType<typeof createServiceClient>;

async function readLinks(svc: Svc): Promise<AppLinks> {
  const links: AppLinks = { ...NO_APP_LINKS };
  const { data } = await svc.from("site_settings").select("key, value").in("key", Object.values(APP_LINK_KEYS));
  for (const row of (data ?? []) as { key: string; value: string }[]) {
    if (row.key === APP_LINK_KEYS.appStore) links.appStore = cleanLink(row.value);
    if (row.key === APP_LINK_KEYS.steam) links.steam = cleanLink(row.value);
  }
  return links;
}

async function readWaveSize(svc: Svc): Promise<number> {
  const { data } = await svc.from("site_settings").select("value").eq("key", WAVE_SIZE_KEY).maybeSingle();
  return data ? cleanWaveSize((data as { value: string }).value) : DEFAULT_NEXT_WAVE;
}

async function readPages(svc: Svc): Promise<LockPageChoice> {
  const pages: LockPageChoice = { ...TODAYS_PAGES };
  const { data } = await svc.from("site_settings").select("key, value").in("key", Object.values(LOCK_PAGE_KEYS));
  for (const row of (data ?? []) as { key: string; value: string }[]) {
    for (const m of LOCKED_MODES) if (row.key === LOCK_PAGE_KEYS[m]) pages[m] = cleanLockPage(row.value);
  }
  return pages;
}

export interface PlayerCounts { now: number | null; day: number | null; week: number | null; saves: number | null }

/** Counts of cloud saves by when they were last written. null = couldn't count. */
async function playerCounts(svc: Svc): Promise<PlayerCounts> {
  const since = (ms: number) => new Date(Date.now() - ms).toISOString();
  const count = async (from: string | null): Promise<number | null> => {
    try {
      let q = svc.from("star_careers").select("user_id", { count: "exact", head: true });
      if (from) q = q.gte("updated_at", from);
      const { count: n, error } = await q;
      return error ? null : n ?? 0;
    } catch { return null; }
  };
  const [now, day, week, saves] = await Promise.all([count(since(15 * 60_000)), count(since(86_400_000)), count(since(7 * 86_400_000)), count(null)]);
  return { now, day, week, saves };
}

export async function GET() {
  if (!(await adminId())) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  const envMode = parseMode(process.env.NEXT_PUBLIC_LAUNCH_MODE);
  const none = { links: NO_APP_LINKS, waveSize: DEFAULT_NEXT_WAVE, pages: TODAYS_PAGES, players: { now: null, day: null, week: null, saves: null } as PlayerCounts };
  try {
    const svc = createServiceClient();
    const players = await playerCounts(svc);
    const { data, error } = await svc.from("site_settings").select("value, updated_at").eq("key", "launch_mode").maybeSingle();
    if (error) return NextResponse.json({ mode: resolveMode(null, envMode), dbMode: null, envMode, migrationMissing: isMissing(error), updatedAt: null, ...none, players });
    const dbMode = parseMode(data?.value);
    return NextResponse.json({ mode: resolveMode(dbMode, envMode), dbMode, envMode, migrationMissing: false, updatedAt: data?.updated_at ?? null, links: await readLinks(svc), waveSize: await readWaveSize(svc), pages: await readPages(svc), players });
  } catch {
    return NextResponse.json({ mode: resolveMode(null, envMode), dbMode: null, envMode, migrationMissing: true, updatedAt: null, ...none });
  }
}

export async function POST(request: Request) {
  const uid = await adminId();
  if (!uid) return NextResponse.json({ error: "Admins only" }, { status: 403 });
  const body = (await request.json().catch(() => ({}))) as { mode?: unknown; links?: unknown; waveSize?: unknown; page?: { mode?: unknown; id?: unknown } };

  if (body.page && typeof body.page === "object") {
    const m = LOCKED_MODES.find((x) => x === body.page!.mode), id = cleanLockPage(body.page.id);
    if (!m || (!id && body.page.id !== "0")) return NextResponse.json({ error: "Pick one of the pages." }, { status: 400 });
    const svc = createServiceClient();
    const { error } = id
      ? await svc.from("site_settings").upsert({ key: LOCK_PAGE_KEYS[m], value: id, updated_at: new Date().toISOString(), updated_by: uid }, { onConflict: "key" })
      : await svc.from("site_settings").delete().eq("key", LOCK_PAGE_KEYS[m]);
    if (error) return NextResponse.json({ error: isMissing(error) ? NOT_READY : error.message }, { status: isMissing(error) ? 503 : 500 });
    forgetLaunchMode();
    try { revalidateTag(LAUNCH_MODE_TAG); revalidatePath("/"); } catch { /* clears itself within a minute */ }
    return NextResponse.json({ ok: true, pages: await readPages(svc) });
  }

  if (body.waveSize !== undefined) {
    const n = Math.floor(Number(body.waveSize));
    if (!Number.isFinite(n) || n < 1 || n > 500) return NextResponse.json({ error: "Type a number from 1 to 500." }, { status: 400 });
    const { error } = await createServiceClient().from("site_settings").upsert({ key: WAVE_SIZE_KEY, value: String(n), updated_at: new Date().toISOString(), updated_by: uid }, { onConflict: "key" });
    if (error) return NextResponse.json({ error: isMissing(error) ? NOT_READY : error.message }, { status: isMissing(error) ? 503 : 500 });
    forgetLaunchMode();
    try { revalidateTag(LAUNCH_MODE_TAG); revalidatePath("/"); } catch { /* clears itself within a minute */ }
    return NextResponse.json({ ok: true, waveSize: n });
  }

  // The app links: each one given is saved (https only) or, when empty, cleared.
  if (body.links && typeof body.links === "object") {
    const given = body.links as Record<string, unknown>;
    const svc = createServiceClient();
    for (const id of Object.keys(APP_LINK_KEYS) as AppLinkId[]) {
      if (!(id in given)) continue;
      const raw = typeof given[id] === "string" ? (given[id] as string).trim() : "";
      const link = cleanLink(raw);
      if (raw && !link) return NextResponse.json({ error: "That link doesn't look right. It must start with https://" }, { status: 400 });
      const { error } = link
        ? await svc.from("site_settings").upsert({ key: APP_LINK_KEYS[id], value: link, updated_at: new Date().toISOString(), updated_by: uid }, { onConflict: "key" })
        : await svc.from("site_settings").delete().eq("key", APP_LINK_KEYS[id]);
      if (error) return NextResponse.json({ error: isMissing(error) ? NOT_READY : error.message }, { status: isMissing(error) ? 503 : 500 });
    }
    forgetLaunchMode();
    try { revalidateTag(LAUNCH_MODE_TAG); revalidatePath("/"); } catch { /* clears itself within a minute */ }
    return NextResponse.json({ ok: true, links: await readLinks(svc) });
  }

  const mode = parseMode(body.mode);
  if (!mode) return NextResponse.json({ error: "Pick one of the four positions." }, { status: 400 });
  const { error } = await createServiceClient()
    .from("site_settings")
    .upsert({ key: "launch_mode", value: mode, updated_at: new Date().toISOString(), updated_by: uid }, { onConflict: "key" });
  if (error) {
    if (isMissing(error)) return NextResponse.json({ error: NOT_READY }, { status: 503 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  forgetLaunchMode();
  try { revalidateTag(LAUNCH_MODE_TAG); revalidatePath("/"); } catch { /* the cache clears itself within a minute anyway */ }
  return NextResponse.json({ ok: true, mode });
}
