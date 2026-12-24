/**
 * POST /api/admin/publish/upload — how a Claude chat puts a finished video into Marketing storage to post it.
 * Body {name, size}. Answers with a 15-minute signed link the file is PUT to (straight into R2, never through
 * the site) and the key to queue it with. Admins can use it too, but Marketing → Uploads is the usual way.
 * Same file rules as Uploads (videos only here, 500 MB at most); goes in the folder "publish" of Mikey's own
 * bucket when PUBLISH_R2_* is set (lib/publish/storage.ts), else the team's Marketing bucket. The Publish page's
 * Upload button uses it too.
 */
import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { NOT_YOURS, mayUse, whoIs } from "@/lib/publish/auth";
import { spaceOf } from "@/lib/publish/types";
import { COVER_SUFFIX } from "@/lib/publish/library";
import { OWN, isPublishVideo, locate, storeOf, uploadTarget } from "@/lib/publish/storage";
import { CAPS, checkUpload, isVideoKey, uploadUrl, videoKey } from "@/lib/marketing/r2";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const who = await whoIs(req, ["admin", "agent"]);
  const b = (await req.json().catch(() => ({}))) as { name?: unknown; size?: unknown; space?: unknown; cover_for?: unknown };
  const space = spaceOf(b.space);
  if (!mayUse(who, space)) return NextResponse.json({ error: NOT_YOURS }, { status: 403 });
  // A cover picture for a video already in storage: saved beside it as <video key>.cover.jpg (a small picture, 2 MB at most).
  if (b.cover_for !== undefined) {
    if (!isPublishVideo(b.cover_for)) return NextResponse.json({ error: "That is not a video key." }, { status: 400 });
    const size = typeof b.size === "number" && Number.isFinite(b.size) ? Math.floor(b.size) : -1;
    if (size <= 0 || size > 2 * 1024 * 1024) return NextResponse.json({ error: "A cover picture must be under 2 MB." }, { status: 413 });
    const { source, key: plain } = locate(b.cover_for);
    const cfg = storeOf(source)?.config;
    if (!cfg) return NextResponse.json({ error: "That storage is not connected here." }, { status: 503 });
    const coverPlain = plain + COVER_SUFFIX;
    if (!isVideoKey(coverPlain)) return NextResponse.json({ error: "That video key cannot have a cover." }, { status: 400 });
    return NextResponse.json({ key: coverPlain, url: uploadUrl(cfg, coverPlain, size, new Date()) });
  }
  const target = uploadTarget(space);
  if (!target || !target.store.config) return NextResponse.json({ error: "No video storage is connected here (PUBLISH_R2_ settings, or the Marketing R2 settings)." }, { status: 503 });
  const config = target.store.config;
  const check = checkUpload({ name: b.name, size: b.size, folder: target.folder }, { files: 0, bytes: 0 });
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status });
  if (check.kind !== "video") return NextResponse.json({ error: "Only videos can be posted." }, { status: 415 });
  const now = new Date();
  const key = videoKey(check.folder, check.name, now, randomBytes(4).toString("hex"));
  return NextResponse.json({ key: (target.source === "own" ? OWN : "") + key, source: target.source, url: uploadUrl(config, key, check.size, now), expiresAt: new Date(now.getTime() + CAPS.putSeconds * 1000).toISOString() }, { headers: { "Cache-Control": "no-store" } });
}
