/**
 * TEST SWITCHES ARE FOR THE TEAM ONLY (card E4). Settings used to show every player five switches that are really
 * tests: Transition clips, Full highlights rebuild, Real moment highlights, Chances, 3D camera height. The middle three
 * are simply the match now, with no switch (card M67); the other two show to admins only, so a player who had changed one could never change it back. This puts his phone back on the normal
 * setting: once per phone, and only when the server has said he is not an admin (lib/useIsAdmin.ts surelyNotAdmin).
 */
import { TRANSITIONS_KEY, setTransitionsOn } from "./transitions/flag";
import { camHeightTest, setCamHeightTest } from "./style3d/camZoom";

export const TEAM_SWITCHES_KEY = "kib-team-switches-v1";

/** Every test switch back on what the game ships with. */
export function resetTeamSwitches(): void {
  if (localStorage.getItem(TRANSITIONS_KEY) === "on") setTransitionsOn(false);
  if (camHeightTest() !== 0) setCamHeightTest(0);
}

/** Once per phone, for a player who is certainly not on the team. True when it ran. */
export async function resetTeamSwitchesOnce(notAdmin: () => Promise<boolean>): Promise<boolean> {
  try {
    if (localStorage.getItem(TEAM_SWITCHES_KEY)) return false;
    if (!(await notAdmin())) return false;
    resetTeamSwitches();
    localStorage.setItem(TEAM_SWITCHES_KEY, "1");
    return true;
  } catch { return false; }
}
