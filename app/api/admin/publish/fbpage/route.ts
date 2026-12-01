/**
 * GET /api/admin/publish/fbpage?space=football|content|kib — every video and Reel on that space's connected Facebook Page,
 * with its numbers (Mikey, 1 Dec 2026). Covers videos posted to Facebook by hand, which the posting timer never sees.
 * Admins (football and content: only the Publish owner), or a chat with the agent token. Read only; nothing is saved.
 */
import { NextResponse } from "next/server";
import { NOT_YOURS, mayUse, whoIs } from "@/lib/publish/auth";
import { open } from "@/lib/publish/crypto";
import { getAccount } from "@/lib/publish/db";
import { facebookPageVideos } from "@/lib/publish/meta";
import { isSpace, type Space } from "@/lib/publish/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const who = await whoIs(req, ["admin", "agent"]);
  const sp = new URL(req.url).searchParams.get("space");
  const space: Space = isSpace(sp) ? sp : "kib";
  if (!mayUse(who, space)) return json({ error: NOT_YOURS }, 403);
  try {
    const a = await getAccount(space, "facebook");
    if (!a) return json({ error: `Facebook is not connected in the ${space} space. Connect it on Marketing → Accounts.` }, 404);
    const videos = await facebookPageVideos(a.account_id, open(a.token_enc));
    return json({ space, page: a.account_name, videos });
  } catch (e) { return json({ error: (e as Error).message }, 502); }
}
