/**
 * lib/publish/analyticsLive.ts — SERVER ONLY. The real reader for Marketing → YouTube (lib/publish/analytics.ts): the set's
 * saved YouTube login, opened and refreshed the way posting does it (live.ts youtubeToken), used only to read.
 * The login goes to Google in a request header and nowhere else: never into an address, an answer, an error or a log.
 */
import { channelText, emptyChannelReport, emptyVideoReport, googleError, problemFor, readChannel, readVideo, videoText, type Ask, type ChannelReport, type VideoReport } from "./analytics";
import { youtubeToken } from "./live";
import type { Space } from "./types";

export const askGoogle = (access: string): Ask => async (url) => {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${access}` }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
  const answer = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw googleError(res.status, answer);
  return answer;
};

/** Whatever stops the read comes back as an empty report that says what is wrong and what to press. */
export async function channelReport(space: Space): Promise<ChannelReport> {
  const now = new Date();
  try { return await readChannel(askGoogle(await youtubeToken(space)), space, now); }
  catch (e) { const out = emptyChannelReport(space, now); out.problems.push(problemFor(e, space)); return { ...out, text: channelText(out) }; }
}
export async function videoReport(space: Space, id: string): Promise<VideoReport> {
  const now = new Date();
  try { return await readVideo(askGoogle(await youtubeToken(space)), space, id, now); }
  catch (e) { const out = emptyVideoReport(space, now); out.problems.push(problemFor(e, space)); return { ...out, text: videoText(out) }; }
}
