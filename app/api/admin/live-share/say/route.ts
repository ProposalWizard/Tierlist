/**
 * /api/admin/live-share/say — the build chat talks back into a live share.
 *
 *   POST (form)  code, key (this share's own key, lib/livePass.ts), text,
 *                state ("here" | "doing" | "done" | "live" | "problem" |
 *                "note"), job (its number), picture (a JPEG or PNG, optional)
 *
 * Adds one note to live/<code>/say.json. The browser that is sharing reads it,
 * says the text out loud and shows the picture. No sign-in: a Claude chat has
 * none. The key only works for its own share and only while it is running.
 */
import { NextRequest, NextResponse } from "next/server";
import { LIVE_CODE, SAY_FILE, addSay, cleanSays, isOver, livePath, type LiveState } from "@/lib/liveShare";
import { liveStore } from "@/lib/liveShareStore";
import { shareKeyOk } from "@/lib/livePass";

export const dynamic = "force-dynamic";

const MAX_PICTURE_BYTES = 3_000_000;
const bad = (error: string, status: number) => NextResponse.json({ error }, { status });
const parse = <T,>(s: string | null): T | null => { try { return s ? (JSON.parse(s) as T) : null; } catch { return null; } };

export async function POST(req: NextRequest) {
  let form: FormData;
  try { form = await req.formData(); } catch { return bad("Couldn't read what was sent.", 400); }
  const code = String(form.get("code") ?? "");
  if (!LIVE_CODE.test(code) || !shareKeyOk(code, String(form.get("key") ?? ""))) return bad("Wrong code or key for this share.", 403);
  const store = liveStore();
  if (!store) return bad("The site has no storage key.", 503);

  const state = parse<LiveState>(await store.read(livePath(code, "state.json")));
  if (!state) return bad("That share hasn't started.", 404);
  if (isOver(state, Date.now())) return bad("The share has ended.", 410);

  const list = cleanSays(parse<unknown>(await store.read(livePath(code, SAY_FILE))) ?? []);
  const pic = form.get("picture");
  let picture: string | null = null;
  if (pic instanceof Blob && pic.size > 0) {
    if (pic.size > MAX_PICTURE_BYTES) return bad("The picture is over 3 MB. Send a smaller one.", 400);
    const body = await pic.arrayBuffer(), b = new Uint8Array(body);
    // What it really is, from its first bytes, not from what it says it is.
    const kind = b[0] === 0xff && b[1] === 0xd8 ? "jpg" : b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 ? "png" : null;
    if (!kind) return bad("The picture has to be a JPEG or a PNG.", 400);
    picture = `say${String((list[list.length - 1]?.n ?? 0) + 1).padStart(6, "0")}.${kind}`;
    const err = await store.put(livePath(code, picture), body, kind === "jpg" ? "image/jpeg" : "image/png", false);
    if (err) return bad(err, 500);
  }
  const next = addSay(list, { text: form.get("text"), state: form.get("state"), job: form.get("job") }, Date.now(), picture);
  if (!next) return bad("Nothing to say.", 400);
  const err = await store.put(livePath(code, SAY_FILE), JSON.stringify(next), "application/json", true);
  return err ? bad(err, 500) : NextResponse.json({ ok: true, n: next[next.length - 1].n });
}
