/**
 * THE TEST CAREER'S SWITCH (Harry, 28 Nov 2026: "Just give me a test account on my account that always has
 * everything unlocked"). Tiny on purpose: no imports, so every feature flag can read it without a cycle.
 *
 * The test career lives in its own save slot, TEST_SLOT, beside the player's three (storage.ts slotScope):
 * it never overwrites a real career and never goes to the cloud. The page turns `testCareerOn()` on while
 * that slot is the one on screen and its career carries `testCareer: true` (lib/star/testCareer.ts).
 * While it is on, the switches that are OFF for real players read ON: the drive to training
 * (drive3d/careerFlag.ts), garden levels and riding (garden3d/levelsFlag.ts), transition clips
 * (transitions/flag.ts) and the living world (life/flag.ts lifeInCareer). In every real career it is off.
 */

/** The test career's save slot: outside 1..MAX_SAVE_SLOTS (3), so no real slot can ever be it. */
export const TEST_SLOT = 9;

let on = false;

/** Set by the page on every render: true only while the test career is the career on screen. */
export function setTestCareerOn(v: boolean): void { on = v; }

/** Is the test career the one being played right now? */
export function testCareerOn(): boolean { return on; }
