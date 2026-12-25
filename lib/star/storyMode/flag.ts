/**
 * IS STORY MODE IN THE GAME? (RUL-UI-002: unfinished work is not in the game.) OFF on the live site until Harry says
 * the story is ready: then set STORY_MODE_LIVE to true, and that is the whole launch.
 *
 * Before that it is on the main menu only where players never are: a test build (next.config.mjs sets
 * NEXT_PUBLIC_KIB_TEST_BUILD on a Vercel preview), a developer's machine, and the admins' test career.
 * The test page /star-story-mode-dev is always there.
 */
import { testCareerOn } from "../testCareerFlag";

export const STORY_MODE_LIVE = false;

export function storyModeHere(): boolean {
  return STORY_MODE_LIVE || process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_KIB_TEST_BUILD === "1" || testCareerOn();
}
