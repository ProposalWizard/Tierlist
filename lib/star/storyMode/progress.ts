/**
 * How far you are in the story, for the main menu: read off the save alone, so the menu never downloads the book
 * (150 KB). The save itself: save.ts.
 */
export const STORY_KEY = "knowitball:story:half-each";
export interface StoryProgress { chapter: number | null; endings: number }

export function storyProgress(): StoryProgress {
  try {
    const s = JSON.parse(window.localStorage.getItem(STORY_KEY) ?? "null") as { now?: { chapter?: unknown }; endings?: unknown } | null;
    const ch = s?.now?.chapter;
    return { chapter: typeof ch === "number" ? ch : null, endings: Array.isArray(s?.endings) ? s!.endings.length : 0 };
  } catch { return { chapter: null, endings: 0 }; }
}
export const storyLine = (p: StoryProgress): string => (p.chapter ? `Chapter ${p.chapter}` : p.endings ? `${p.endings} of 5 endings` : "Story mode");
