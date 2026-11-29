/**
 * lib/publish/spaceVideos.ts — SERVER ONLY. The videos in one space's storage (Mikey's own bucket for football and
 * content, the team's Cloudflare bucket for kib), newest first, each with the key the posting queue uses.
 * The one place that decides this, so the Publish page and the Library page always list the same videos.
 */
import { itemsFromList, type MediaItem } from "@/lib/marketing/r2";
import { COVER_SUFFIX, isCoverKey } from "./library";
import { OWN, listPrefixes, uploadTarget } from "./storage";
import type { Space } from "./types";

export type SpaceVideo = MediaItem & { source: "own" | "kib"; /** a cover picture is saved beside it */ cover: boolean };

export async function listSpaceVideos(space: Space): Promise<{ videos: SpaceVideo[]; storage: "own" | "kib" | "off"; error?: string }> {
  const target = uploadTarget(space);
  if (!target) return { videos: [], storage: "off" };
  const videos: SpaceVideo[] = [];
  const covers = new Set<string>();
  const errors: string[] = [];
  for (const prefix of listPrefixes(space)) {
    try {
      const items = itemsFromList(await target.store.list(prefix));
      const mark = target.source === "own" ? OWN : "";
      for (const v of items) if (v.kind === "image" && isCoverKey(v.key)) covers.add(mark + v.key.slice(0, -COVER_SUFFIX.length));
      for (const v of items.filter((x) => x.kind === "video")) videos.push({ ...v, key: mark + v.key, source: target.source, cover: false });
    } catch (e) { errors.push((e as Error).message); }
  }
  for (const v of videos) v.cover = covers.has(v.key);
  videos.sort((a, b) => String(b.uploaded).localeCompare(String(a.uploaded)));
  return { videos: videos.slice(0, 500), storage: target.source, ...(errors.length ? { error: errors.join(" ") } : {}) };
}
