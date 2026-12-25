/**
 * /api/admin/live-share — the Videos page's "Live share (test)" sends its
 * pictures and lines here (lib/liveShare.ts explains the whole idea).
 *
 *   POST (form): code, state (JSON), frame (a JPEG, when the screen changed),
 *                lines (JSON, when someone spoke), drop (JSON, old picture
 *                numbers that can go). Writes live/<code>/… Answers with
 *                where the files are read from and the share's own key.
 *   DELETE ?code=K7Q2XM — deletes every file of that share.
 *
 * Admins only, or a fresh pass (lib/livePass.ts) so a picture a second isn't
 * two database trips a second (a local dev copy with offline play lets anyone, like the rest
 * of the admin). Writes with the service key into public storage; no table.
 */
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { offlineDevPlayEnabled } from "@/lib/star/devMode";
import { LIVE_CODE, LIVE_FOLDER, cleanDrop, cleanLines, cleanState, frameName, livePath } from "@/lib/liveShare";
import { liveStore } from "@/lib/liveShareStore";
import { PASS_HEADER, readPass, shareKey } from "@/lib/livePass";

export const dynamic = "force-dynamic";

const MAX_FRAME_BYTES = 1_500_000;

async function denied(): Promise<NextResponse | null> {
  if (offlineDevPlayEnabled()) return null;
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user && (await isAdmin(user.id))) return null;
  } catch { /* fall through */ }
  return NextResponse.json({ error: "Admins only." }, { status: 403 });
}

const noStore = () => NextResponse.json({ error: "Live share can't save here: the site has no storage key." }, { status: 503 });

export async function POST(req: NextRequest) {
  const no = readPass(req.headers.get(PASS_HEADER)) ? null : await denied();
  if (no) return no;
  const store = liveStore();
  if (!store) return noStore();

  let form: FormData;
  try { form = await req.formData(); } catch { return NextResponse.json({ error: "Couldn't read what was sent." }, { status: 400 }); }
  const code = String(form.get("code") ?? "");
  if (!LIVE_CODE.test(code)) return NextResponse.json({ error: "Bad code." }, { status: 400 });

  let raw: unknown = {};
  try { raw = JSON.parse(String(form.get("state") ?? "{}")); } catch { raw = {}; }
  const state = cleanState(raw, code, Date.now());

  // The picture and the words side by side, then state.json, so it never points at something that isn't there.
  const frame = form.get("frame");
  const saves: Promise<string | null>[] = [];
  if (frame instanceof Blob && frame.size > 0) {
    if (frame.size > MAX_FRAME_BYTES) return NextResponse.json({ error: "Picture too big." }, { status: 400 });
    if (state.lastFrame < 1) return NextResponse.json({ error: "No picture number." }, { status: 400 });
    saves.push(frame.arrayBuffer().then((b) => store.put(livePath(code, frameName(state.lastFrame)), b, "image/jpeg", false)));
  }
  const json = (k: string): unknown => { const v = form.get(k); if (typeof v !== "string") return null; try { return JSON.parse(v); } catch { return []; } };
  const lines = json("lines");
  if (lines) saves.push(store.put(livePath(code, "transcript.json"), JSON.stringify(cleanLines(lines)), "application/json", true));
  const err = (await Promise.all(saves)).find(Boolean) ?? await store.put(livePath(code, "state.json"), JSON.stringify(state), "application/json", true);
  if (err) return NextResponse.json({ error: err }, { status: 500 });

  const drop = cleanDrop(json("drop"), state.lastFrame).map((f) => livePath(code, f));
  if (drop.length) await store.remove(drop).catch(() => {});
  return NextResponse.json({ ok: true, base: store.readBase(req.nextUrl.origin), key: shareKey(code) });
}

export async function DELETE(req: NextRequest) {
  const no = await denied();
  if (no) return no;
  const store = liveStore();
  if (!store) return noStore();
  const code = req.nextUrl.searchParams.get("code") ?? "";
  if (!LIVE_CODE.test(code)) return NextResponse.json({ error: "Bad code." }, { status: 400 });
  // Up to 1,000 files a pass. An hour's share keeps a few hundred pictures, a very busy one more.
  let removed = 0;
  for (let pass = 0; pass < 6; pass++) {
    const files = await store.list(`${LIVE_FOLDER}/${code}`);
    if (!files.length) break;
    await store.remove(files);
    removed += files.length;
  }
  return NextResponse.json({ ok: true, removed });
}
