/**
 * GET /api/admin/publish/cover?space=&key=<video key> — a video's cover picture (saved beside it as <key>.cover.jpg):
 * a redirect to a one-hour signed link, never through the site. 404 when the video has no cover yet (the page then
 * shows the video's first frame instead). Admins (football and content: only the Publish owner), or a chat.
 */
import { NextResponse } from "next/server";
import { NOT_YOURS, mayUse, whoIs } from "@/lib/publish/auth";
import { coverKeyFor } from "@/lib/publish/library";
import { isPublishVideo, locate, storeOf } from "@/lib/publish/storage";
import { isSpace } from "@/lib/publish/types";
import { playUrl } from "@/lib/marketing/r2";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const who = await whoIs(req, ["admin", "agent"]);
  const q = new URL(req.url).searchParams;
  const sp = q.get("space");
  const space = isSpace(sp) ? sp : "kib";
  if (!mayUse(who, space)) return NextResponse.json({ error: NOT_YOURS }, { status: 403 });
  const key = q.get("key") ?? "";
  if (!isPublishVideo(key)) return NextResponse.json({ error: "That is not a video." }, { status: 400 });
  const { source, key: plain } = locate(key);
  const cfg = storeOf(source)?.config;
  if (!cfg) return NextResponse.json({ error: "That storage is not connected here." }, { status: 503 });
  return NextResponse.redirect(playUrl(cfg, coverKeyFor(plain), new Date()), { status: 302, headers: { "Cache-Control": "private, max-age=600" } });
}
