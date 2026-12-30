/**
 * THE NEW SETTINGS: THE ONE SWITCH (card C4; Harry, 29 Dec 2026: "saves should have it's own setting section with account
 * settings (settings needs a complete overhaul anyway)"). One structure, three looks to pick from on /star-settings-dev.
 *
 * null = the game keeps the Settings it has today (SettingsScreen, GlobalSettingsScreen, the ⚙ sheet over a match).
 * A look = all three open components/star/settings/ instead. To switch the game over, this one line changes. No setting
 * is stored anywhere new: every row reads and writes the same place as before (device.ts).
 */
export type SettingsLook = "ground" | "pictures" | "colours";
export const SETTINGS_LOOKS: { id: SettingsLook; label: string }[] = [
  { id: "ground", label: "Your ground" }, { id: "pictures", label: "Picture tiles" }, { id: "colours", label: "Club colours" },
];

export const SETTINGS_LOOK: SettingsLook | null = null;

/** The team trying a look in the game itself, on this device only: set and cleared on /star-settings-dev, nowhere else. */
export const SETTINGS_TRY_KEY = "star-settings-try-v1";
export function settingsLook(): SettingsLook | null {
  if (SETTINGS_LOOK) return SETTINGS_LOOK;
  try { const v = localStorage.getItem(SETTINGS_TRY_KEY); return SETTINGS_LOOKS.find((l) => l.id === v)?.id ?? null; } catch { return null; }
}

/**
 * Deleting an account really works. FALSE: nothing is built behind it yet, so the row is only on the test page and the
 * game never shows it. What it needs: docs in /star-settings-dev's guide and the Brain note.
 */
export const DELETE_ACCOUNT_READY = false;
