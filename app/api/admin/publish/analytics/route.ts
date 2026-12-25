/**
 * GET /api/admin/publish/analytics?space=kib[&video=<YouTube video id>] — Marketing → YouTube (lib/publish/analytics.ts).
 * How a set's connected YouTube channel and its latest 25 videos are doing; with a video, that one with its retention line
 * and where its viewers came from. It only reads. Admins, or a chat with the agent key, as on every Publish route.
 * "text" is the same report in plain words, to paste into a chat. When Google (or the login) says no, the answer is still
 * 200 and "problems" says what is wrong and what to press. Never a token.
 */
import { NextResponse } from "next/server";
import { isVideoId } from "@/lib/publish/analytics";
import { channelReport, videoReport } from "@/lib/publish/analyticsLive";
import { NOT_YOURS, mayUse, whoIs } from "@/lib/publish/auth";
import { spaceOf } from "@/lib/publish/types";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function GET(req: Request) {
  const who = await whoIs(req, ["admin", "agent"]);
  const q = new URL(req.url).searchParams, space = spaceOf(q.get("space")), video = q.get("video");
  if (!mayUse(who, space)) return json({ error: NOT_YOURS }, 403);
  if (video === null) return json(await channelReport(space));
  if (!isVideoId(video)) return json({ error: "That is not a YouTube video id." }, 400);
  return json(await videoReport(space, video));
}
