/**
 * lib/publish/codeLists.ts — the ONE list of what each part of a Knowitball video code may be (Harry, 10 Dec 2026:
 * "a serious naming convention like Untamed does ... hook type, audience type, a bunch of data that can be analysed
 * later"). The code itself is lib/publish/code.ts; the plan is the "Marketing Studio plan" artifact, v4.
 *
 * Rules (from Zocialgen's naming lessons, docs/processes/ad-naming-spec.md in that repo):
 *   - Add a value as a NEW line. Never rename or reuse a short form: old codes must keep their meaning.
 *   - Short forms are capitals and digits only (2-5 characters), so they read the same in a file name and on every app.
 *   - Nobody types a code: the chat and the preview page build it from these lists.
 */

export interface CodeValue { short: string; name: string; note?: string }

/** f: what kind of cut the video is. */
export const FORMATS: CodeValue[] = [
  { short: "SH", name: "Short", note: "upright 9:16, 3 minutes or less (YouTube Short, Reel, TikTok)" },
  { short: "LF", name: "Long video", note: "wide 16:9, any length (YouTube long form)" },
  { short: "ST", name: "Still picture" },
  { short: "CR", name: "Carousel", note: "several pictures in one post" },
];

/** a: who it is made for. */
export const AUDIENCES: CodeValue[] = [
  { short: "CAS", name: "Casual fans" },
  { short: "NERD", name: "Tactics and stats fans" },
  { short: "FPL", name: "Fantasy players" },
  { short: "GAME", name: "Gamers", note: "people who play football games" },
  { short: "CLUB", name: "One club's fans", note: "the club goes in s:" },
  { short: "KIDS", name: "Young fans" },
];

/** t: what kind of video it is (the series). */
export const TYPES: CodeValue[] = [
  { short: "TW", name: "Statistical twin" },
  { short: "EX", name: "Explainer", note: "the knowitball-explainer format" },
  { short: "PN", name: "Patch notes", note: "what changed in the game" },
  { short: "CH", name: "Analysed like chess" },
  { short: "RK", name: "Ranking", note: "top 5, top 10, tier list" },
  { short: "QZ", name: "Quiz" },
  { short: "TT", name: "Then and now", note: "e.g. Palmer 10 years ago" },
  { short: "RP", name: "Replacement", note: "how do you replace a player" },
  { short: "POV", name: "Point of view", note: "referee, keeper, fan POV" },
  { short: "GP", name: "Gameplay", note: "clips of our own game" },
  { short: "OT", name: "Other" },
];

/** h: how the first 2 seconds grab you. */
export const HOOKS: CodeValue[] = [
  { short: "NUM", name: "A number", note: "opens on a stat" },
  { short: "QST", name: "A question" },
  { short: "CLM", name: "A bold claim" },
  { short: "VS", name: "Versus", note: "two players or teams side by side" },
  { short: "FACE", name: "A face first" },
  { short: "RVL", name: "A reveal", note: "guess who, hidden name" },
  { short: "HOT", name: "A hot take", note: "something people will argue with" },
  { short: "STORY", name: "A story", note: "opens mid-moment" },
];

/** v: whose voice. */
export const VOICES: CodeValue[] = [
  { short: "AI", name: "AI voice" },
  { short: "REAL", name: "Real voice" },
  { short: "NONE", name: "No voice", note: "captions and music only" },
];

export const CODE_LISTS = { f: FORMATS, a: AUDIENCES, t: TYPES, h: HOOKS, v: VOICES } as const;
export type ListTag = keyof typeof CODE_LISTS;
export const LIST_NAMES: Record<ListTag, string> = { f: "Format", a: "Audience", t: "Type", h: "Hook", v: "Voice" };
