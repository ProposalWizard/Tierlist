/**
 * Game hub: "screens" — the latest pictures and clips of work in progress.
 * No table: a screen is a file, and its name says what it is:
 *   hub/<Person>/<time>__<area>__<title-words>.<jpg|png|webp|mp4>
 * Pure.
 */
import { AREAS } from "./areas";

export const SCREEN_AREAS: string[] = [...AREAS.map((a) => a.key), "video"];
export const SCREEN_TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4" };
export const KEEP_PER_PERSON = 12;

export interface Screen { person: string; area: string; title: string; url: string; at: string; video: boolean }

/** The office's rooms, and which areas each one shows. */
export const ROOMS = [
  { key: "match", name: "Match engine", areas: ["match"], colour: "#1f9d55" },
  { key: "3d", name: "3D and cut scenes", areas: ["3d"], colour: "#7c5cff" },
  { key: "career", name: "Career and screens", areas: ["career", "money", "screens", "website", "media", "admin"], colour: "#e58a2b" },
  { key: "video", name: "Videos", areas: ["video", "marketing"], colour: "#e0415a" },
] as const;
export type RoomKey = (typeof ROOMS)[number]["key"];
export const roomOf = (area: string | null | undefined): RoomKey | null =>
  ROOMS.find((r) => (r.areas as readonly string[]).includes(area ?? ""))?.key ?? null;

const slug = (s: string) => s.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "work";

export const screenFile = (area: string, title: string, ext: string, now: number) => `${now}__${area}__${slug(title)}.${ext}`;

export function parseScreen(person: string, name: string, url: string): Screen | null {
  const m = /^(\d+)__([a-z0-9]+)__([A-Za-z0-9-]+)\.(jpg|png|webp|mp4)$/.exec(name);
  if (!m) return null;
  return { person, area: m[2], title: m[3].replace(/-/g, " "), url, at: new Date(Number(m[1])).toISOString(), video: m[4] === "mp4" };
}
